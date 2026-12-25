// Le décor : calculé par la puce graphique (ciel, nuages, mer), aucune image à charger.
const CIEL = {
  jambes: { c: ['#0c0828','#54217e','#ee6f9c'], s: ['#ff8260','#c4246a'], p: '#d9a0f2' },
  epaules: { c: ['#130b26','#76295c','#ff8a4c'], s: ['#ff9440','#d8352f'], p: '#ffab73' },
  dos: { c: ['#060a24','#263c92','#bd78c4'], s: ['#ff8a78','#9c2f80'], p: '#9db4ff' },
  pecs: { c: ['#110823','#6c1f70','#ff6f70'], s: ['#ff8344','#d2265e'], p: '#ff94b4' },
  or: { c: ['#120d10','#6b4030','#efb15e'], s: ['#ffb04a','#d2542e'], p: '#ffd08a' },
  rubis: { c: ['#12060f','#641a35','#e0574e'], s: ['#ff6b4a','#a8163f'], p: '#ff8a80' },
  repos: { c: ['#0a0b1a','#30305c','#94749a'], s: ['#d6917c','#84486a'], p: '#b3a5c2' } };
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rgb = h => [1,3,5].map(i => parseInt(h.slice(i, i+2), 16)), css = (c, a = 1) => `rgba(${c.map(Math.round).join()},${a})`, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const scene = (cle, o) => ({ c: CIEL[cle].c.map(rgb), s: CIEL[cle].s.map(rgb), h: .46, x: .62, y: 0, r: .2, lum: 1, decor: 1, inonde: 0, x2: 1.4, y2: -1, r2: .1, ...o });

// Un pinceau = un programme pour la puce graphique. Renvoie null si le téléphone ne sait pas faire.
function pinceau(code) {
  const c = document.createElement('canvas'); let gl, pr, lieux;
  const preparer = () => { gl = c.getContext('webgl', { alpha: true, premultipliedAlpha: false, antialias: false, preserveDrawingBuffer: false }); pr = null; lieux = {}; if (!gl) return;
    const f = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(s)); return s; };
    const q = gl.createProgram(); gl.attachShader(q, f(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')); gl.attachShader(q, f(gl.FRAGMENT_SHADER, 'precision highp float;' + code)); gl.linkProgram(q);
    if (!gl.getProgramParameter(q, gl.LINK_STATUS)) return; pr = q; gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); };
  c.addEventListener('webglcontextlost', e => { e.preventDefault(); pr = null; }); c.addEventListener('webglcontextrestored', preparer); preparer();
  return (w, h, u) => { if (!pr) return null; w = Math.round(w); h = Math.round(h); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } gl.viewport(0, 0, w, h);
    for (const n in u) { const l = lieux[n] ??= gl.getUniformLocation(pr, n), v = [u[n]].flat(); n === 'm' ? gl.uniform1fv(l, v) : n === 'ro' ? gl.uniform3fv(l, v) : gl['uniform' + v.length + 'f'](l, ...v); } gl.drawArrays(gl.TRIANGLES, 0, 3); return c; };
}
const BRUIT = `
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n2(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.7;a*=.5;}return s;}
float fb3(vec2 p){float s=0.,a=.5;for(int i=0;i<3;i++){s+=a*n2(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.7;a*=.5;}return s;}`;
const peintCiel = pinceau(BRUIT + `
uniform vec2 dim;uniform float hy,T,lum,decor,inonde,nuit;uniform vec3 c0,c1,c2,s0,s1,so,lu;uniform vec3 ro[4];
vec3 L(vec3 c){return pow(c,vec3(2.2));}
// ciel sans nuages : dégradé, brume à l'horizon, lueur du soleil
vec3 fond(vec2 p){float t=clamp(p.y/hy,0.,1.);vec3 a=L(c0),b=mix(a,L(c1),lum),c=mix(a,L(c2),lum);
  vec3 k=mix(c,b,smoothstep(0.,.52,t));k=mix(k,a*.8,smoothstep(.34,1.08,t));k+=c*.22*exp(-pow((t-.2)*5.,2.));
  float d=length((p-so.xy)*vec2(1.,1.25));k+=L(s0)*lum*(.6*exp(-d*5.)+.3*exp(-d*2.1))*(1.-.4*t);
  k+=mix(L(s0),vec3(1.,.62,.3),.3)*lum*.38*exp(-p.y*12.)*exp(-abs(p.x-so.x)*1.4);return k;}
// faisceaux de lumière qui percent les nuages
float rayons(vec2 p){vec2 v=p-so.xy;float d=length(v),an=atan(v.y,v.x);float r=fb3(vec2(an*4.2+3.,T*.035))*.65+fb3(vec2(an*11.,T*.05+5.))*.35;return smoothstep(.42,.74,r)*exp(-d*2.7)*smoothstep(so.z*.9,so.z*1.7,d);}
// crêtes au loin, noyées dans la brume
float crete(float x,float f){return (.018+.085*fbm(vec2(x*2.3+f*9.,f*3.)))*smoothstep(.34+f*.1,1.05,x)+.012*n2(vec2(x*22.,f))*smoothstep(.4,.8,x);}
vec4 nuages(vec2 p){float e=p.y+.1;vec2 q=vec2((p.x-.5)/e*.55,1./e*.9)+vec2(T*.006,2.3+T*.002);
  float d=fbm(q*vec2(1.5,1.9)+.6*fb3(q*1.1));vec2 v=normalize(so.xy-p+1e-4);
  float d2=fbm((q+vec2(v.x,-v.y)*.13)*vec2(1.5,1.9)+.6*fb3(q*1.1));
  float dens=smoothstep(.44,.78,d)*smoothstep(.0,.12,p.y),li=clamp((d-d2)*4.+.42,0.,1.);
  float pr=exp(-length(p-so.xy)*1.5);
  vec3 om=mix(L(c0),L(c1),.45*lum)*.7,cl=mix(L(c2),L(s0),.6)*(.5+1.7*pr)*lum;
  return vec4(mix(om,cl,li*(.35+.65*pr)),dens*.88);}
float amas(vec2 p){vec2 q=vec2(p.x*2.7+T*.0035,p.y*4.4);return fbm(q+vec2(3.,8.))+.16*fb3(q*3.3+vec2(0.,T*.006));}
vec4 cumulus(vec2 p){float haut=.1+.17*n2(vec2(p.x*2.1+T*.003,4.));float env=smoothstep(.006,.034,p.y)*(1.-smoothstep(haut*.6,haut*1.5,p.y));if(env<.01)return vec4(0.);
  float d=amas(p),s=.52+p.y*.62-.1*env,de=smoothstep(s,s+.05,d)*smoothstep(0.,.35,env);if(de<.004)return vec4(0.);vec2 v=normalize(so.xy+vec2(0.,.05)-p+1e-4);
  float li=clamp((d-amas(p+v*.022))*5.5+.3,0.,1.),pr=exp(-length(p-so.xy)*1.7),bord=1.-smoothstep(s+.02,s+.16,d);
  vec3 om=mix(L(c1),L(c2),.34)*(.34+.4*pr)*lum+L(c0)*.3,cl=mix(L(c2),L(s0)*1.25+vec3(.16,.07,.03),.35+.5*pr)*(.55+1.15*pr)*lum;
  return vec4(mix(om,cl,li*.75)+cl*bord*pr*.7,de*.9);}
float bandes(vec2 p){return smoothstep(.5,.72,fbm(vec2(p.x*1.7+T*.004,p.y*15.+7.)))*exp(-p.y*2.6);}
vec3 ciel(vec2 p){vec3 k=fond(p);
  float et=step(.9975,h1(floor(p*260.)))*h1(floor(p*260.)+3.)*smoothstep(.35,1.,p.y/hy)*(1.-lum*.45);k+=et*.7;
  if(lu.x<1.3){float d=length(p-lu.xy)/lu.z;vec2 m=(p-lu.xy)/lu.z;k+=vec3(.12,.2,.5)*.5*exp(-max(d-1.,0.)*2.4);
    float cr=fbm(m*2.1+4.)*.65+fbm(m*6.+1.)*.35;vec3 c=mix(vec3(.035,.06,.19),vec3(.17,.27,.62),smoothstep(.3,.66,cr))*(.62+.5*sqrt(max(0.,1.-d*d)))*(1.-.35*smoothstep(-.6,1.1,m.x-m.y));
    k=mix(k,c,(1.-smoothstep(.988,1.012,d)));}
  vec2 m=(p-so.xy)/so.z;float d=length(m);vec3 disque=mix(L(s1)*1.05,L(s0)*1.7+vec3(.6,.36,.08),smoothstep(-1.,.75,m.y))*(.74+.4*sqrt(max(0.,1.-d*d)));k+=(L(s0)*.55+vec3(.1,.04,0.))*lum*exp(-max(d-1.,0.)*3.2)+L(s0)*lum*.45*exp(-max(d-1.,0.)*16.);
  float on=1.-smoothstep(.985,1.015,d+(n2(vec2(p.y*90.,T*.25))-.5)*.03*(1.-smoothstep(0.,.12,p.y)));k=mix(k,disque*(.35+.65*lum),on);
  k+=(L(s0)*.55+vec3(.1,.05,.02))*rayons(p)*lum*(1.-.85*nuit);
  if(nuit>.01){float vl=smoothstep(.5,.8,fbm(vec2(p.x*2.+p.y*1.6,p.y*1.3-p.x*1.1)*2.2))*smoothstep(.25,.9,p.y/hy);k+=vec3(.10,.11,.24)*vl*nuit*.5;float e2=step(.9935,h1(floor(p*330.)+9.))*h1(floor(p*330.));k+=e2*(.55+.45*sin(T*2.+h1(floor(p*330.))*40.))*nuit*smoothstep(.1,.6,p.y/hy)*.8*(1.-on);
    vec2 mc=m*1.7;float cr=fbm(mc+7.)*.6+fbm(mc*3.1)*.4;k=mix(k,k*mix(.62,1.12,smoothstep(.36,.62,cr)),on*nuit);}
  vec4 n=nuages(p);k=mix(k,n.rgb,n.a*(1.-.72*on));vec4 cu=cumulus(p);k=mix(k,cu.rgb,cu.a*(1.-.75*on));
  float b=bandes(p);k=mix(k,mix(L(c1)*.55*lum+L(c0)*.5,L(s1)*.5,.35*lum),b*mix(.62,.5,on));
  if(p.y<.14)for(int i=1;i>=0;i--){float f=float(i),h=crete(p.x,f)*(.35+.65*decor),md=smoothstep(h+.0016,h-.0016,p.y);vec3 cm=mix(mix(L(c0),L(c1),.4*lum)*.6,mix(L(c2),L(s0),.25)*.62*lum,.34+.34*f-p.y*2.2);cm*=.86+.28*fbm(vec2(p.x*24.,p.y*60.));k=mix(k,cm,md);}
  k+=mix(L(s0),vec3(1.,.8,.6),.4)*lum*.13*exp(-abs(p.y-so.y)*75.)*exp(-abs(p.x-so.x)*1.7)*(1.-.5*on);return k;}
// ville au loin, prise dans la brume, avec quelques fenêtres allumées
vec4 ville(vec2 p){vec4 r=vec4(0.);for(int i=0;i<2;i++){float f=float(i),n=mix(46.,31.,f),x=p.x*n+f*17.,id=floor(x),u=fract(x);
    float env=(1.-smoothstep(.05,.62,p.x))*.7+.3*smoothstep(.55,1.,p.x)*(1.-smoothstep(.9,1.15,p.x)),h=(.012+.1*pow(h1(vec2(id,f+3.)),2.6))*env*(1.+f*.15);
    float w=.10+.24*h1(vec2(id,9.));float m=step(abs(u-.5),.5-w*.55)*step(p.y,h)+step(abs(u-.5),.045)*step(p.y,h*1.22)*step(.7,h1(vec2(id,5.)))*step(.04,h);m=min(m,1.);
    if(m>0.){vec2 g=vec2(p.x*n*6.,p.y*260.);float fe=step(.8,h1(floor(g)+id))*step(.3,fract(g.x))*step(.4,fract(g.y));
      vec3 c=mix(mix(L(c0),L(c1),.5*lum)*.55,mix(L(c2),L(s0),.3)*.5*lum,.62-.3*f-p.y*2.);c+=fe*mix(vec3(1.,.55,.25),mix(vec3(1.,.45,.6),vec3(.45,.75,1.),step(.5,h1(vec2(id,2.)))),nuit*step(.6,h1(vec2(id,4.))))*(.5+1.1*nuit)*(.45+.55*f);r=vec4(c,1.);}}
  return r;}
const mat2 R1=mat2(.8,.6,-.6,.8),R2=mat2(.28,.96,-.96,.28);
float vag(vec2 q,float pres){float s=n2(R1*q*vec2(1.,1.25)+vec2(T*.32,T*.5))*.46+n2(R2*q*2.1-vec2(T*.45,-T*.4))*.27;s+=(1.-abs(2.*n2(R1*q*vec2(4.,5.)+vec2(T*.7,T*.6))-1.))*.15;
  if(pres>.01)s+=((1.-abs(2.*n2(R2*q*9.5-vec2(T*.9,T*.8))-1.))*.1+n2(R1*q*23.+T*1.2)*.055+n2(R2*q*47.-T*1.5)*.025)*pres;return s;}
// la plage : la rive part du palmier de droite et file vers le bas à gauche, l'écume va et vient
float rive(float x){return .2+.95*pow(max(1.-x,0.),.8)+.035*(n2(vec2(x*5.,2.))-.5);}
vec3 mer(vec2 p){float y=-p.y,z=.16/(y+.0055);vec2 q=vec2((p.x-.5)*(z+.34)*13.,(z*1.25-.25*y)*14.);float e=.09+.004*z,pr=1.-smoothstep(.5,1.8,z);
  float a=vag(q,pr),gx=(vag(q+vec2(e,0.),pr)-a)/e,gy=(vag(q+vec2(0.,e),pr)-a)/e,loin=1./(1.+z*.16);
  for(int i=0;i<4;i++){if(ro[i].z<=0.)continue;float zr=.16/(ro[i].y+.0055);vec2 dv=vec2(((p.x-.5)*(z+.34)-(ro[i].x-.5)*(zr+.34))*2.6,(z-zr)*2.2);float dd=length(dv),ag=ro[i].z,on=sin((dd-ag*.42)*46.)*exp(-pow((dd-ag*.42)*7.,2.))*exp(-ag*1.1);gx+=on*dv.x/(dd+.02)*7.;gy+=on*dv.y/(dd+.02)*7.;}
  vec2 r=vec2(p.x+gx*.05*(.4+loin),y*.95+.02+abs(gy)*.16*(.35+loin));
  vec3 k=fond(r)*.78;vec4 n=nuages(vec2(r.x,r.y+.02));k=mix(k,n.rgb,n.a*.5);
  float fr=mix(.92,.2,smoothstep(0.,.62,y));k=mix(L(c0)*.35,k,fr);k*=mix(.72+.5*smoothstep(.25,.85,a),.85,smoothstep(.2,.8,y)*.6);
  // traînée du soleil : des milliers d'éclats qui s'élargissent vers nous
  float la=so.z*(.42+y*.95),dx=(p.x-so.x+gx*.035)/la,col=exp(-dx*dx*1.6);
  float ec=smoothstep(.02,.95,gy*1.1+.42*n2(q*vec2(1.3,3.)+T*.6))*col;float vis=smoothstep(-1.1,.3,so.y/so.z);
  k+=mix(L(s0),vec3(1.,.72,.45),.35)*ec*(2.*exp(-y*3.4)+.07)*lum*vis;
  if(lu.x<1.3){float d2=(p.x-lu.x+gx*.035)/(lu.z*(.42+y*.95));k+=vec3(.25,.4,.95)*exp(-d2*d2*1.6)*smoothstep(.1,.95,gy*1.1+.4*n2(q*1.7))*.7*exp(-y*3.4);}
  if(decor>.02){vec4 v=ville(vec2(p.x+gx*.012,y*1.25+gy*.01));k=mix(k,v.rgb*.7,v.a*.6*decor*exp(-y*9.));}
  if(decor>.02&&nuit>.01){float nx=floor(p.x*36.+gx*.5),li=step(.55,h1(vec2(nx,7.)))*(1.-smoothstep(.3,.62,p.x));vec3 cn=mix(vec3(1.,.5,.22),mix(vec3(.95,.3,.6),vec3(.3,.6,1.),step(.6,h1(vec2(nx,3.)))),step(.5,h1(vec2(nx,1.))));k+=cn*li*exp(-y*7.)*.34*nuit*decor*smoothstep(-.3,.9,gy+.4);}
  if(decor>.02&&y>.12){float sd=y-rive(p.x),ec2=(.4+y)*.9;if(sd>-.2){float va=sin(T*.42+p.x*2.2)*.5+sin(T*.27+1.7)*.5,bo=sd+va*.03*ec2+(fb3(vec2(p.x*9.,y*7.+T*.05))-.45)*.06*ec2;
    vec2 g=vec2(p.x,y)*vec2(150.,210.)/(.5+y);float gr=n2(g)*.5+n2(g*2.3)*.5,du=fb3(vec2(p.x*5.+y*3.,y*13.-p.x*4.));
    vec3 sec=mix(L(c0),mix(L(c2),L(s0),.45),.2*lum+.05)*(.34+.4*du)*(.76+.48*gr)+mix(L(s0),L(c2),.4)*lum*.05*smoothstep(.55,.75,du);
    float hu=1.-smoothstep(.0,.13*ec2,bo);vec3 mo=mix(sec*.55,fond(vec2(p.x,y*.8+.03))*.5,.5+.12*gr)+mix(L(s0),vec3(1.,.7,.45),.3)*exp(-dx*dx*.9)*.16*lum*vis;
    vec3 sa=mix(sec,mo,hu);float mk=smoothstep(-.004,.006,bo);
    vec2 qm=vec2(p.x,y)/(.35+y)*30.;float de=fb3(qm*1.2+T*.08),tr=1.-abs(2.*n2(R1*qm*2.6+T*.1)-1.),tr2=1.-abs(2.*n2(R2*qm*5.2-T*.08)-1.),la2=smoothstep(.62,.95,max(tr,tr2*.94)),e1=smoothstep(.007,0.,abs(bo+.003*de)/ec2-.001)*(.35+.65*smoothstep(.3,.6,de))+smoothstep(-.05*ec2,-.004,bo)*(1.-mk)*la2*.8,e2=smoothstep(.022,0.,abs(bo+.085*ec2+.012*va)/ec2)*(.35+.65*la2)*smoothstep(.36,.62,de),e3=smoothstep(-.16*ec2,0.,bo)*(1.-mk)*la2*smoothstep(.35,.7,de);
    k=mix(k,sa,mk*decor);vec3 mousse=mix(mix(L(c2),L(s0),.35),vec3(1.,.86,.8),.45)*(.18+.5*lum);k=mix(k,mousse,clamp(e1*.8+e2*.5+e3*.4,0.,.9)*decor);}}
  return k;}
void main(){vec2 f=vec2(gl_FragCoord.x,dim.y-gl_FragCoord.y)/dim.x;vec2 p=vec2(f.x,hy-f.y);vec3 k;
  if(p.y>0.){k=ciel(p);if(decor>.02){vec4 v=ville(p);k=mix(k,v.rgb,v.a*decor);}}else k=mer(p);
  float br=exp(-abs(p.y)*46.);k=mix(k,mix(L(c2),L(s0),.4)*lum*.9,br*.42);
  if(p.y<0.)k*=mix(1.,.34,smoothstep(.1,.95,-p.y/(dim.y/dim.x-hy)));
  if(inonde>.005){float d=length(p-so.xy),R=so.z+inonde*dim.y/dim.x*1.15;float an=atan(p.y-so.y,p.x-so.x),ray=.5+.5*fbm(vec2(an*5.,d*1.3-T*.7));
    vec3 e=mix(L(s0)*1.25,L(s1)*.8,smoothstep(0.,1.15,d))*(.72+.5*ray)+vec3(1.,.5,.25)*.35*exp(-d*3.2);k=mix(k,e,(1.-smoothstep(R*.72,R,d))*min(1.,inonde*4.));}
  vec2 g=f-vec2(.5,.5*dim.y/dim.x);k*=1.-.32*dot(g,g);
  k=k*(1.+k*.2)/(1.+k*.58)*1.24;k=pow(max(k,0.),vec3(1./2.2));k=mix(vec3(dot(k,vec3(.3,.59,.11))),k,1.16);
  k+=(h1(gl_FragCoord.xy+fract(T)*61.)-.5)*.014;gl_FragColor=vec4(k,1.);}`);
// Palmier en contre-jour : stipe annelé, palmes retombantes, folioles fines.
function palmier(x, px, py, h, pen, e, gr) {
  const al = n => { const v = Math.sin(n * 127.1 + gr * 311.7) * 43758.5; return v - Math.floor(v); }, cx = px + pen, cy = py - h, tr = t => [px + pen * t * t * (1.6 - .6 * t), py - h * t];
  for (let i = 0; i < 90; i++) { const t = i / 90, [a, b] = tr(t), l = (4.6 - 2.3 * t + (i % 3 ? 0 : .55) + 3.5 * Math.pow(1 - t, 9)) * e; x.beginPath(); x.ellipse(a, b, l, h / 90 * .9, pen / h * .8, 0, 7); x.fill(); }
  for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(cx + (al(i) - .5) * 13 * e, cy + (4 + al(i + 9) * 6) * e, 3.1 * e, 0, 7); x.fill(); }
  const N = 19; for (let n = 0; n < N; n++) { const a = -Math.PI * (1.17 - 1.34 * n / (N - 1)) + (al(n) - .5) * .2, L = (66 + al(n + 20) * 26) * e, ch = L * (.34 + .42 * Math.abs(Math.cos(a)) + al(n + 40) * .22), pt = t => [cx + Math.cos(a) * L * (t - .12 * t * t), cy + Math.sin(a) * L * t * .92 + ch * t * t * t * .55 + ch * t * t * .5];
    x.beginPath(); x.moveTo(cx, cy); for (let t = .05; t <= 1.001; t += .05) x.lineTo(...pt(t)); x.lineWidth = 1.5 * e; x.stroke();
    const F = 46; for (let i = 3; i < F; i++) { const t = i / F, [u, v] = pt(t), [u2, v2] = pt(t + .02), q = Math.atan2(v2 - v, u2 - u), l = L * .4 * Math.pow(Math.sin(Math.PI * Math.min(1, t * .82 + .13)), .7) * (.8 + al(n * 50 + i) * .35);
      for (const s of [-1, 1]) { const b = q + s * (.95 - t * .45) + (al(n * 90 + i * s) - .5) * .22, gx = u + Math.cos(b) * l, gy = v + Math.sin(b) * l * .8 + l * .42; x.beginPath(); x.moveTo(u - .55 * e, v); x.quadraticCurveTo(u + Math.cos(b) * l * .55, v + Math.sin(b) * l * .5, gx, gy); x.quadraticCurveTo(u + Math.cos(b) * l * .5 + .9 * e, v + Math.sin(b) * l * .5 + 1.1 * e, u + 1 * e, v + .6 * e); x.fill(); } } }
}
const feuillage = {};   // dessiné une seule fois par taille, puis recopié
function arbre(W, cote, couleur) { const k = cote + W + couleur; if (feuillage[k]) return feuillage[k]; const q = Math.min(2, devicePixelRatio || 1), c = document.createElement('canvas'), x = c.getContext('2d'), u = W / 390; c.width = W * q; c.height = W * 1.5 * q; x.scale(q, q); x.fillStyle = x.strokeStyle = couleur;
  cote ? palmier(x, W * 1.03, W * 1.42, W * .92, -W * .2, u * 1.35, 2) : palmier(x, -W * .1, W * 1.42, W * .74, W * .2, u * 1.05, 1); return feuillage[k] = c; }
// Le même arbre, couleur du soleil : dessiné juste derrière, il fait un liseré. Un seul gardé par côté.
const LISERE = [];
function lisere(W, cote, noir, couleur) { const k = W + couleur, l = LISERE[cote]; if (l?.k === k) return l.c; const a = arbre(W, cote, noir), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = a.width; c.height = a.height; x.drawImage(a, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = couleur; x.fillRect(0, 0, c.width, c.height); LISERE[cote] = { k, c }; return c; }
// La nuit tombe vers 21 h : le soleil devient une lune rousse, la ville s'allume.
const partNuit = () => { const d = new Date(Date.now()), h = d.getHours() + d.getMinutes() / 60; return h >= 21 ? Math.min(1, h - 20.5) : h < 6 ? 1 : h < 7 ? 7 - h : 0; };
// Le trafic en mer : chacun sa route, sa vitesse et sa distance. d = 1 va vers la droite, -1 vers la gauche.
const coque = (x, l) => { x.beginPath(); for (const [i, [a, b]] of l.entries()) i ? x.lineTo(a, b) : x.moveTo(a, b); x.closePath(); x.fill(); };
const BATEAUX = {
  voile(x) { x.beginPath(); x.moveTo(-13, -2.4); x.quadraticCurveTo(0, -1.6, 15, -3.2); x.lineTo(11, .8); x.lineTo(-11, .8); x.fill(); x.fillRect(.2, -33, .7, 31); x.beginPath(); x.moveTo(-.4, -31); x.quadraticCurveTo(-8, -14, -11.5, -4.4); x.lineTo(-.4, -4.4); x.fill(); x.globalAlpha *= .82; x.beginPath(); x.moveTo(1.4, -29); x.quadraticCurveTo(8, -15, 13.5, -4.6); x.lineTo(1.6, -4.6); x.fill(); return [[.6, -33.6]]; },
  yacht(x) { x.beginPath(); x.moveTo(-24, -5); x.lineTo(20, -6.5); x.quadraticCurveTo(29, -7.5, 33, -9); x.quadraticCurveTo(27, -2, 21, .8); x.lineTo(-23, .8); x.fill(); coque(x, [[-20, -5], [-18, -10.5], [9, -11], [18, -6.4]]); coque(x, [[-13, -10.5], [-10, -15], [1, -15.2], [8, -11]]); x.fillRect(-7, -21, .7, 6); x.fillRect(-10, -18.5, 7, .6); return [[-16, -7.8], [-10, -7.9], [-4, -8], [2, -8.1], [8, -8.1], [-6, -12.8], [0, -12.8]]; },
  ferry(x) { coque(x, [[-50, -8], [44, -8], [54, -12], [47, .8], [-48, .8]]); coque(x, [[-45, -8], [-45, -17], [34, -17], [40, -8]]); coque(x, [[-36, -17], [-36, -22], [28, -22], [33, -17]]); coque(x, [[-22, -22], [-20, -31], [-11, -31], [-10, -22]]); x.fillRect(22, -29, .8, 7); const l = []; for (let i = 0; i < 13; i++) { l.push([-41 + i * 6, -12.4]); if (i < 10) l.push([-32 + i * 6, -19.4]); } return l; },
  bolide(x, t) { x.rotate(-.07 + Math.sin(t * 7) * .02); x.beginPath(); x.moveTo(-13, -2); x.lineTo(5, -3.6); x.quadraticCurveTo(13, -5, 16, -6.4); x.quadraticCurveTo(11, 0, 4, .8); x.lineTo(-12, .8); x.fill(); coque(x, [[-5, -3], [-2.5, -6.6], [2, -6.8], [5, -3.6]]); x.beginPath(); x.arc(-1, -8.4, 1.5, 0, 7); x.fill(); return [[13, -5]]; } };
const ROUTES = [['ferry', 2.1, 1, .000, .42, 1500, 300], ['voile', 2.3, 1, .010, .78, 560, 250], ['yacht', 5.5, -1, .022, .74, 1300, 900], ['voile', 1.7, -1, .030, 1.05, 1050, 420], ['bolide', 46, 1, .046, 1.05, 3100, 2300]];
function trafic(x, W, hy, t, c, n, al) { const u = W / 390; for (const [q, vit, sens, y, e, tour, dep] of ROUTES) { const s = (t * vit + dep) % tour - 80; if (s > 470) continue; const X = (sens > 0 ? s : 390 - s) * u, Y = hy + y * W + Math.sin(t * .9 + dep) * .6 * u * e;
    if (q === 'bolide') { const lg = 120 * u, g = x.createLinearGradient(X - lg * sens, 0, X, 0); g.addColorStop(0, 'rgba(255,235,220,0)'); g.addColorStop(1, 'rgba(255,235,220,.75)'); x.globalAlpha = al; x.fillStyle = g; x.beginPath(); x.moveTo(X - lg * sens, Y + 3 * u); x.lineTo(X - 8 * sens * u, Y - 1.5 * u); x.lineTo(X + 4 * sens * u, Y + 1.5 * u); x.lineTo(X - 10 * sens * u, Y + 4 * u); x.fill(); }
    x.save(); x.globalAlpha = al; x.translate(X, Y); x.scale(e * u * sens, e * u); x.fillStyle = c; const feux = BATEAUX[q](x, t); if (n > .1 || q === 'ferry') { x.globalAlpha = al * Math.max(n, .35); x.fillStyle = '#ffdca0'; for (const [a, b] of feux) x.fillRect(a - .8, b - .7, 1.7, 1.4); }
    x.globalAlpha = al * .2; x.scale(1, -.5); x.fillStyle = c; BATEAUX[q](x, t); x.restore(); } x.globalAlpha = 1; }
// Un dauphin saute de temps en temps devant le soleil.
function dauphin(x, W, hy, sx, t, c, al) { for (const [dec, per] of [[0, 34], [1.1, 34]]) { const s = (t + 21 - dec) % per; if (s > 1.7) continue; const u = W / 390, f = s / 1.7, X = sx + (-46 + f * 92 - dec * 26) * u, y0 = hy + (17 + dec * 7) * u, Y = y0 - Math.sin(f * Math.PI) * 27 * u, a = Math.atan2(-Math.cos(f * Math.PI) * 27 * Math.PI, 92);
    x.save(); x.beginPath(); x.rect(0, 0, W, y0); x.clip(); x.globalAlpha = al; x.translate(X, Y); x.rotate(a); x.scale(u * .95, u * .95); x.fillStyle = c; x.beginPath(); x.moveTo(17, 1); x.quadraticCurveTo(12, -1, 11, -2.6); x.quadraticCurveTo(3, -7, -5, -3.4); x.lineTo(-15, 1.6); x.lineTo(-20, -1.4); x.lineTo(-18, 2.6); x.lineTo(-20.5, 6.4); x.lineTo(-14, 3.4); x.quadraticCurveTo(0, 5.4, 11, 2.4); x.fill(); coque(x, [[1, -5.4], [-3.5, -10.4], [-4.4, -4]]); coque(x, [[5, 3], [2, 8], [1, 3.4]]); x.restore();
    if (f < .22 || f > .8) { const k = f < .22 ? f / .22 : (f - .8) / .2, xx = sx + (f < .22 ? -46 : 46) * u - dec * 26 * u; x.fillStyle = 'rgba(255,232,215,.8)'; for (let i = 0; i < 9; i++) { x.globalAlpha = al * (1 - k); x.beginPath(); x.arc(xx + (i - 4) * 2.6 * u * (.5 + k), y0 - Math.sin(Math.min(1, k + .1 * (i % 3)) * Math.PI) * (5 + i % 4 * 2.4) * u, (.6 + i % 3 * .35) * u, 0, 7); x.fill(); } } } x.globalAlpha = 1; }
function etoileFilante(x, W, hy, t, n) { const s = t % 19; if (n < .3 || s > .9) return; const g = Math.floor(t / 19), X = W * (.15 + (g * .37) % .6), Y = hy * (.12 + (g * .23) % .3), f = s / .9, L = W * .2, x1 = X + f * W * .34, y1 = Y + f * W * .13, d = x.createLinearGradient(x1 - L * .9, y1 - L * .35, x1, y1); d.addColorStop(0, 'rgba(255,255,255,0)'); d.addColorStop(1, `rgba(255,250,235,${.9 * Math.sin(f * Math.PI)})`); x.strokeStyle = d; x.lineWidth = 1.4 * W / 390; x.beginPath(); x.moveTo(x1 - L * .9, y1 - L * .35); x.lineTo(x1, y1); x.stroke(); }
const RONDS = [];   // toucher l'eau fait des ronds
function oiseaux(x, W, hy, t, c) { x.strokeStyle = c; x.lineCap = 'round'; const u = W / 390; for (let i = 0; i < 6; i++) { const X = ((t * 9 + i * 13 + (i % 3) * 17) % 620 - 110) * u, Y = hy * (.42 + .028 * ((i * 7) % 5)) + Math.sin(t * .5 + i) * 5 * u, b = Math.sin(t * (5 + i % 3) + i * 2) * 2.6, l = (5 + i % 3) * u; x.lineWidth = 1.15 * u; x.beginPath(); x.moveTo(X - l, Y - b * u); x.quadraticCurveTo(X - l * .4, Y - 1.8 * u - b * .3 * u, X, Y); x.quadraticCurveTo(X + l * .4, Y - 1.8 * u - b * .3 * u, X + l, Y - b * u); x.stroke(); } }
// Un vol de flamants roses, une fois par minute environ.
function flamants(x, W, hy, t, c, al) { const s = (t + 40) % 64; if (s > 24) return; const u = W / 390; x.save(); x.fillStyle = x.strokeStyle = c; x.lineCap = 'round'; x.globalAlpha = al; for (let i = 0; i < 6; i++) { const r = Math.ceil(i / 2) * (i % 2 ? 1 : -1), X = (450 - s * 23 + Math.abs(r) * 19) * u, Y = hy * .56 + (r * 8.5 - s * 1.1 + Math.sin(t * 1.1 + i) * 1.6) * u, b = Math.sin(t * 6.2 + i * .8);
    x.save(); x.translate(X, Y); x.scale(u * .95, u * .95); x.beginPath(); x.ellipse(0, 0, 4.6, 1.7, .05, 0, 7); x.fill(); x.lineWidth = 1; x.beginPath(); x.moveTo(-4, -.3); x.quadraticCurveTo(-8, .9, -12.4, -.5); x.lineTo(-14.2, .7); x.stroke(); x.lineWidth = .75; x.beginPath(); x.moveTo(4, .3); x.lineTo(13, 1.3); x.stroke();
    for (const [k, a] of [[1, 1], [.8, .7]]) { x.globalAlpha = al * a; x.beginPath(); x.moveTo(-2.4, -.6); x.quadraticCurveTo(-1.5, -6 * b * k, 2.2, -9.5 * b * k - 1); x.quadraticCurveTo(2.6, -4 * b * k, 2.8, -.4); x.fill(); } x.restore(); } x.restore(); }
function peindre(x, W, H, v) {
  const hy = v.h*H, R = v.r*W, sx = v.x*W, sy = hy-v.y*R, nu = partNuit(), tps = calme ? 40 : performance.now() / 1000 % 4000;
  if (nu) v = { ...v, c: [mix(v.c[0], [5,9,38], .8*nu), mix(v.c[1], [20,38,112], .78*nu), mix(v.c[2], [78,84,176], .7*nu)], s: [mix(v.s[0], [222,206,226], .72*nu), mix(v.s[1], [150,128,186], .7*nu)] };
  const a = v.c[0], n = c => c.map(q => q / 255), q = Math.min(W > 900 ? 1 : finesse, devicePixelRatio || 1);
  const im = peintCiel(W*q, H*q, { dim: [W*q, H*q], hy: v.h*H/W, T: tps, nuit: nu, ro: [0, 1, 2, 3].flatMap(i => { const o = RONDS[i], ag = o ? performance.now() / 1000 - o.t : 9; return o && ag < 5 ? [o.x, o.y, ag + .01] : [0, 0, 0]; }), lum: v.lum, decor: v.decor, inonde: v.inonde, c0: n(a), c1: n(v.c[1]), c2: n(v.c[2]), s0: n(v.s[0]), s1: n(v.s[1]), so: [v.x, v.y*v.r, v.r], lu: [v.x2, v.y2*v.r2, v.r2] });
  if (im) x.drawImage(im, 0, 0, W, H);
  else { let g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, css(a)); g.addColorStop(v.h, css(mix(a, v.c[2], v.lum))); g.addColorStop(v.h+.01, css(mix(a, v.c[1], .4))); g.addColorStop(1, css(a)); x.fillStyle = g; x.fillRect(0, 0, W, H); x.save(); x.beginPath(); x.rect(0, 0, W, v.inonde > .01 ? H : hy); x.clip(); x.fillStyle = css(v.s[1]); x.beginPath(); x.arc(sx, sy, R+v.inonde*H*1.15, 0, 7); x.fill(); if (v.x2 < 1.3) { x.fillStyle = '#2c3f86'; x.beginPath(); x.arc(v.x2*W, hy-v.y2*v.r2*W, v.r2*W, 0, 7); x.fill(); } x.restore(); }
  if (v.decor > .02) { const o = (1-v.decor)*W*.5, c = '#07060f'; if (document.body.dataset.phase !== 'fin' && !film?.l[film.i]?.fin) trafic(x, W, hy, tps, css(mix(a, [0,0,0], .4)), nu, v.decor); if (document.body.dataset.phase === 'menu') dauphin(x, W, hy, sx, tps, '#07060f', v.decor); etoileFilante(x, W, hy, tps, nu); if (nu < .6) flamants(x, W, hy, tps, css(mix(mix(v.c[1], [255, 120, 150], .5), v.c[0], .2)), v.decor); x.globalAlpha = v.decor; if (nu < .5) oiseaux(x, W, hy, tps, css(mix(a, v.c[1], .25), .85)); x.globalAlpha = 1;
    for (const d of [0, 1]) { const vt = calme ? 0 : (Math.sin(tps * .7 + d * 1.9) * .6 + Math.sin(tps * 1.63 + d) * .4) * .011, by = hy + W * .24; x.save(); x.transform(1, 0, vt, 1, -vt * by, 0); const ou = (d ? o : -o) + (d ? 4 : -4) * W / 390, cb = v === vue ? but : v; x.globalAlpha = v.decor * .8 * v.lum; x.drawImage(lisere(W, d, c, css(mix(mix(cb.s[0], cb.c[2], .3), [150, 160, 230], .7 * nu))), ou + (d ? -1.2 : 1.2) * W / 390, hy - W*1.18 + .6 * W / 390, W, W*1.5); x.globalAlpha = v.decor; x.drawImage(arbre(W, d, c), ou, hy - W*1.18, W, W*1.5); x.restore(); } }
  return sy;
}
const cv = document.querySelector('#ciel'), cx2 = cv.getContext('2d'); let W, H, vue, but, vite = .2, tourne = false, boucle = false, avantT = 0;
function viser(s, v = .2) { but = s; vite = calme ? 1 : v; vue ??= { ...structuredClone(s), y: -1.5, lum: calme ? s.lum : .12, h: s.h + .05 };   // au lancement, le soleil se lève
  tourne = true; lancerCiel(); }
// Une seule boucle dessine le ciel : à fond quand le décor change, 30 images par seconde quand seule la mer bouge.
// Si le téléphone n'arrive pas à suivre, le décor perd un peu de finesse plutôt que de saccader.
let finesse = 1.5, lent = 0; const surveiller = dt => { if (dt > 250 || Decors.occupe()) return; lent = dt > 50 ? lent + 1 : Math.max(0, lent - 1); if (lent > 45 && finesse > 1) { finesse -= .25; lent = 0; } };
const VIVANTS = ['menu', 'fin', 'duo', 'accueil', 'film'];
const vivant = () => { const p = document.body.dataset.phase; return vue && !calme && !document.hidden && (p === 'repos' || VIVANTS.includes(p) && !document.body.classList.contains('ouvert')); };
function lancerCiel() { if (!boucle) { boucle = true; avantT = performance.now() - 16.7; requestAnimationFrame(image); } }
function image(t) {
  const repos = document.body.dataset.phase === 'repos';
  if (!tourne && !vivant()) { boucle = false; return; }
  requestAnimationFrame(image);
  if ((!tourne || repos && !calme) && t - avantT < 30) return;   // au repos, le soleil bouge sans arrêt : rythme constant, sinon la mer saccade
  if (!tourne) { surveiller(t - avantT); avantT = t; return dessiner(); }
  const k = calme ? 1 : 1 - Math.pow(1 - vite, Math.min(4, Math.max(.5, (t - avantT) / 16.7))); avantT = t; let d = 0;
  const g = (a, b) => { const n = a + (b - a) * k; d = Math.max(d, Math.abs(b - n) / (Math.abs(b) + 1)); return n; };
  for (const q of ['h','x','y','r','lum','decor','inonde','x2','y2','r2']) vue[q] = g(vue[q], but[q]);
  for (const q of ['c','s']) vue[q] = vue[q].map((c, i) => c.map((v, j) => g(v, but[q][i][j])));
  if (d < .0015) { vue = structuredClone(but); tourne = false; }
  dessiner();
}
// Hors séance et pendant la récup, la mer et les nuages bougent doucement. Pendant une série, image fixe : la batterie d'abord.
const eau = e => { if (!vue || calme || e.target.closest?.('button,input,#feuille,#voile,#prise,.panneau,.defile')) return; const y = e.clientY / W - vue.h * H / W; if (y < .01) return; RONDS.unshift({ x: e.clientX / W, y, t: performance.now() / 1000 }); RONDS.length = Math.min(4, RONDS.length); if (!boucle) { const f = () => { if (RONDS[0] && performance.now() / 1000 - RONDS[0].t < 3) { dessiner(); setTimeout(f, 40); } }; f(); } };
document.addEventListener('pointerdown', eau);
setInterval(() => { if (vivant()) lancerCiel(); }, 150);
function dessiner() { if (!W || !H) return; document.querySelector('#nb').style.transform = `translateY(${peindre(cx2, W, H, vue)}px) translateY(-50%)`; }
function taille() { const q = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W*q; cv.height = H*q; cx2.setTransform(q, 0, 0, q, 0, 0); if (vue) dessiner(); }

// ---------- feux d'artifice et braises, sur leur propre calque, avec leur reflet dans l'eau
const cf = document.querySelector('#feu'), xf = cf.getContext('2d'); let eclats = [], feuOn = false, feuT = 0;
const lancer = l => { if (calme) return; eclats.push(...l); if (!feuOn) { feuOn = true; feuT = performance.now(); const q = Math.min(2, devicePixelRatio || 1); cf.width = W * q; cf.height = H * q; xf.setTransform(q, 0, 0, q, 0, 0); requestAnimationFrame(brule); } };
function brule(t) { const dt = Math.min(.05, (t - feuT) / 1000); feuT = t; xf.clearRect(0, 0, W, H); xf.globalCompositeOperation = 'lighter'; const hy = vue.h * H;
  for (const e of eclats) { if ((e.a -= 0, e.d > 0)) { e.d -= dt; continue; } e.v -= dt / e.dur; if (e.v <= 0) { if (e.suite) eclats.push(...e.suite(e.x, e.y)); continue; } e.vx *= 1 - dt * e.f; e.vy = e.vy * (1 - dt * e.f) + e.g * dt; const ox = e.x, oy = e.y; e.x += e.vx * dt; e.y += e.vy * dt; const al = Math.min(1, e.v * 1.6) * (e.scint ? .55 + .45 * Math.sin(t * .04 + e.x) : 1); xf.strokeStyle = e.c; xf.lineWidth = e.r; xf.lineCap = 'round'; xf.globalAlpha = al; xf.beginPath(); xf.moveTo(ox - e.vx * .03, oy - e.vy * .03); xf.lineTo(e.x, e.y); xf.stroke();
    if (e.y < hy) { const ry = hy + (hy - e.y) * .42; xf.globalAlpha = al * .22; xf.beginPath(); xf.moveTo(e.x + Math.sin(ry * .3 + t * .006) * 3 - 4, ry); xf.lineTo(e.x + Math.sin(ry * .3 + t * .006) * 3 + 4, ry); xf.stroke(); } }
  eclats = eclats.filter(e => e.v > 0); if (eclats.length && document.body.dataset.phase !== 'menu') requestAnimationFrame(brule); else { eclats = []; feuOn = false; xf.clearRect(0, 0, W, H); } }
function artifice(nb, teinte) { const l = [], cs = [CIEL[teinte].p, '#ffd9a0', '#ff8f6b', '#fff3df', CIEL[teinte].s[0]]; for (let i = 0; i < nb; i++) { const x = W * (.18 + .64 * Math.random()), y = H * (.1 + .2 * Math.random()), c = cs[i % cs.length], n = 46 + Math.random() * 26 | 0, R = 95 + Math.random() * 70;
    l.push({ x: x + (Math.random() - .5) * 40, y: vue.h * H, vx: 0, vy: -(vue.h * H - y) * 1.55, g: 60, f: .5, v: 1, dur: .85, d: .15 + i * .42, a: 0, r: 1.6, c: '#ffe9c8', suite: (X, Y) => Array.from({ length: n }, (_, k) => { const a = k / n * 6.283 + Math.random() * .1, s = R * (.55 + .45 * Math.sqrt(Math.random())); return { x: X, y: Y, vx: Math.cos(a) * s * 1.7, vy: Math.sin(a) * s * 1.7, g: 42, f: 1.7, v: 1, dur: 1.3 + Math.random() * .7, d: 0, a: 0, r: 1.7, c: k % 5 ? c : '#fff', scint: k % 3 === 0 }; }) }); } lancer(l); }
function braises(x, y, n, teinte) { lancer(Array.from({ length: n }, (_, k) => { const a = -Math.PI * Math.random(), s = 120 + Math.random() * 330; return { x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 260, f: .9, v: 1, dur: .7 + Math.random() * .7, d: 0, a: 0, r: 1.4 + Math.random() * 1.8, c: ['#fff1d6', '#ffc07a', CIEL[teinte].p][k % 3] }; })); }
