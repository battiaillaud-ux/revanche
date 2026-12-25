// Les décors au choix : Corse, montagne, ville, désert, repris de la to-do list de Batti. Se charge après ciel.js.
// Le paysage est calculé en vraie 3D par la puce graphique, une seule fois, par petites bandes, puis gardé en image.
// Ensuite seuls le ciel, la mer et les détails bougent : c'est ce qui ménage la batterie. La couleur reste celle de la séance.
const LIEUX = { plage: 'Plage', corse: 'Corse', montagne: 'Montagne', ville: 'Ville', desert: 'Désert' };
const Decors = (() => {
const SOLEILS = { corse: { x: .33, y: .42, r: .19 }, montagne: { x: .55, y: 1.5, r: .13 }, ville: { x: .5, y: .62, r: .19 }, desert: { x: .37, y: .78, r: .15 } };

const SOCLE = `precision highp float;` + BRUIT + `
uniform vec2 dim;uniform float hy,nuit;uniform vec3 c0,c1,c2,s0,s1,so;
const float F=1.1;
vec3 L(vec3 c){return pow(c,vec3(2.2));}
vec3 nd(vec2 x){vec2 i=floor(x),f=fract(x),u=f*f*(3.-2.*f),du=6.*f*(1.-f);float a=h1(i),b=h1(i+vec2(1,0)),c=h1(i+vec2(0,1)),d=h1(i+vec2(1,1));return vec3(a+(b-a)*u.x+(c-a)*u.y+(a-b-c+d)*u.x*u.y,du*(vec2(b-a,c-a)+(a-b-c+d)*u.yx));}
float erode(vec2 p){float a=0.,b=1.;vec2 d=vec2(0.);for(int i=0;i<9;i++){vec3 n=nd(p);d+=n.yz;a+=b*n.x/(1.+dot(d,d));b*=.5;p=mat2(1.6,-1.2,1.2,1.6)*p;}return a;}
float crocs(vec2 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*(1.-abs(2.*n2(p)-1.));p=mat2(1.6,1.2,-1.2,1.6)*p+5.1;a*=.5;}return s;}
float smax(float a,float b,float k){float h=clamp(.5+.5*(a-b)/k,0.,1.);return mix(b,a,h)+k*h*(1.-h);}
vec3 cielr(vec2 p){float t=clamp(p.y/hy,0.,1.);vec3 k=mix(L(c2),L(c1),smoothstep(0.,.52,t));k=mix(k,L(c0)*.8,smoothstep(.34,1.08,t));float d=length((p-so.xy)*vec2(1.,1.25));return k+L(s0)*(.6*exp(-d*5.)+.3*exp(-d*2.1));}
vec3 air(vec2 p){return cielr(vec2(p.x,max(p.y,0.)*.6+.02))*.92;}
vec3 soleil(){return L(s0)*1.2+vec3(.16,.07,.03);}
`;
const FIN = `
void main(){vec3 k=vec3(0.);float al=0.;for(int i=0;i<4;i++){float fi=float(i);vec2 o=vec2(mod(fi,2.),floor(fi*.5))*.5-.25,f=vec2(gl_FragCoord.x+o.x,dim.y-gl_FragCoord.y-o.y)/dim.x,p=vec2(f.x,hy-f.y);vec4 c=scene(p);
    vec3 z=max(c.rgb,0.);if(p.y<0.)z*=mix(1.,BAS,smoothstep(.12,.9,-p.y/(dim.y/dim.x-hy)));vec2 g=f-vec2(.5,.5*dim.y/dim.x);z*=1.-.32*dot(g,g);z=z*(1.+z*.2)/(1.+z*.58)*1.24;z=pow(z,vec3(1./2.2));z=mix(vec3(dot(z,vec3(.3,.59,.11))),z,1.14);k+=z*c.a;al+=c.a;}
  gl_FragColor=vec4(k/max(al,.001)+(h1(gl_FragCoord.xy)-.5)*.012,al*.25);}`;

const SCENES = {
// ---------- Les Sanguinaires vues de la Parata : la grande île et son phare, les récifs, la colline et sa tour génoise
corse: `
const float BAS=.32;float yT;const vec2 CT=vec2(2.02,7.2);
void ile(vec2 q,vec2 c,vec2 r,float h,float e,inout float H0,inout float s){float k=1.-length((q-c)/r);s=max(s,k*min(r.x,r.y));H0=smax(H0,h*pow(max(k,0.),e),.06*h);}
// x : hauteur ; y : distance à la côte (positive à terre)
vec2 terre(vec2 q){float h=0.,s=-9.;
  if(q.y<12.){vec2 w=q+.42*(vec2(fb3(q*.9),fb3(q*.9+7.))-.45)+.10*(vec2(n2(q*4.),n2(q*4.+3.))-.5);
    ile(w,CT,vec2(w.x<CT.x?2.45:2.3,2.5),2.06,1.18,h,s);ile(w,vec2(4.9,8.3),vec2(2.8,2.6),1.5,.95,h,s);ile(w,vec2(3.2,4.4),vec2(1.75,1.5),.62,.8,h,s);ile(w,vec2(-.42,6.3),vec2(.5,.32),.2,.8,h,s);
    ile(w,vec2(-1.75,4.5),vec2(.62,.40),.20,.8,h,s);ile(w,vec2(-.95,4.9),vec2(.2,.16),.10,.8,h,s);ile(w,vec2(.55,4.2),vec2(.36,.26),.2,.7,h,s);ile(w,vec2(.95,5.2),vec2(.32,.2),.16,.7,h,s);
    float r=crocs(w*2.3);float b=smoothstep(.75,.0,s);h+=(r-.52)*mix(.12,.42,b)*smoothstep(.0,.25,h+.05)+.05;h+=.03*(crocs(q*9.)-.5);}
  else{vec2 w=q+.95*(vec2(fb3(q*.42),fb3(q*.42+7.))-.45);
    ile(w,vec2(-5.9,22.),vec2(2.9,2.6),2.15,1.1,h,s);ile(w,vec2(-3.55,22.4),vec2(1.5,1.4),1.18,1.,h,s);ile(w,vec2(-2.35,22.8),vec2(1.3,1.2),.92,1.05,h,s);ile(w,vec2(-.75,23.2),vec2(.62,.6),.3,.7,h,s);ile(w,vec2(.35,23.6),vec2(.36,.4),.2,.7,h,s);
    ile(w,vec2(-6.6,15.2),vec2(1.7,1.),.66,.62,h,s);ile(w,vec2(-4.6,15.6),vec2(.6,.5),.3,.6,h,s);
    float r=crocs(w*(q.y<18.?1.15:.8));h+=(r-.52)*(q.y<18.?.75:.42)*smoothstep(0.,.3,h)+.06;}
  h=mix(-.02,h,smoothstep(0.,q.y<12.?.16:.30,s));return vec2(s>0.?h:-.3,s);}
float H(vec2 q){return terre(q).x;}
float haut(float a){return .60-.05*step(.55,n2(vec2(a*4.,3.)))-.045*n2(vec2(a*9.,1.));}
float tour(vec3 q){vec3 d=q-vec3(CT.x,yT,CT.y);float y=d.y,r=length(d.xz),a=atan(d.x,-d.z);
  float R=y<.19?mix(.235,.190,smoothstep(-.02,.19,y)):.176-.008*smoothstep(.19,.36,y)+.026*smoothstep(.36,.55,y);R+=.013*exp(-pow((y-.192)*70.,2.));R+=.004*(n2(vec2(a*22.,y*46.))-.5);
  for(int i=0;i<2;i++){vec2 f=vec2((a+.25)*.17,y-(i==0?.30:.43));if(abs(f.x)<.02&&abs(f.y)<.032)R-=.05;}
  return max(r-R,max(y-haut(a),-y-.3));}
vec4 scene(vec2 p){yT=H(CT)-.02;vec3 ro=vec3(0.,.40,0.),rd=normalize(vec3(p.x-.5,p.y,F));float t=.45,pt=t;int m=0;
  for(int i=0;i<300;i++){vec3 q=ro+rd*t;float d=(q.y-H(q.xz))*.30,b=9.;if(q.z<8.&&q.z>6.)b=tour(q)*.6;if(min(d,b)<.0004*t){m=b<d?2:1;break;}if(t>27.||q.y<0.)break;pt=t;t+=clamp(min(d,b),.0016*t,.35);}
  if(m==0){if(p.y>=0.)return vec4(0.);float s=-ro.y/rd.y;vec2 q=ro.xz+rd.xz*s;if(s>27.)return vec4(0.);float c=terre(q).y,g=q.y<12.?1.:2.4;
    float e=smoothstep(-.20*g,-.01,c+.10*g*(fb3(q*3./g)-.5)),ec=smoothstep(.42,.72,crocs(q*vec2(5.,7.)/g))*e+smoothstep(-.045*g,-.0,c)*.8;float om=smoothstep(-.9*g,0.,c)*.38;
    vec3 f=mix(mix(L(c2),L(s0),.3),vec3(1.,.88,.84),.55)*(.62-.3*nuit);float a=clamp(ec*.85,0.,.9);return vec4(mix(L(c0)*.5,f,a/max(a+om*(1.-a),.001)),a+om*(1.-a));}
  if(m==1)for(int i=0;i<6;i++){float n=.5*(pt+t);vec3 q=ro+rd*n;if(q.y<H(q.xz))t=n;else pt=n;}
  vec3 q=ro+rd*t,n,l=normalize(vec3(-.74,.27,.52)),so3=soleil(),k,alb;float e=.0011*t,o=1.;
  if(m==2){vec2 h=vec2(.004,0.);n=normalize(vec3(tour(q+h.xyy)-tour(q-h.xyy),tour(q+h.yxy)-tour(q-h.yxy),tour(q+h.yyx)-tour(q-h.yyx)));vec3 d=q-vec3(CT.x,yT,CT.y);float a=atan(d.x,-d.z);
    vec2 u=vec2(a*13.,d.y*52.);u.x+=.5*mod(floor(u.y),2.);float pi=h1(floor(u)),jo=smoothstep(.0,.16,fract(u.y))*smoothstep(0.,.12,fract(u.x));alb=mix(mix(L(c1),L(c2),.45),vec3(.62,.5,.46),.42)*(.55+.45*pi)*(.55+.45*jo)*(d.y>.19?1.12:.86);alb*=.75+.5*fb3(vec2(a*3.,d.y*9.));
    for(int i=0;i<2;i++){vec2 f=vec2((a+.25)*.17,d.y-(i==0?.30:.43));if(abs(f.x)<.018&&abs(f.y)<.03)alb*=.08;}}
  else{n=normalize(vec3(H(q.xz-vec2(e,0.))-H(q.xz+vec2(e,0.)),2.*e,H(q.xz-vec2(0.,e))-H(q.xz+vec2(0.,e))));
    float g=q.z<12.?1.:.42,ve=smoothstep(.50,.78,n.y+.25*(fb3(q.xz*3.*g)-.4))*smoothstep(.10,.34,q.y*g*1.4+.16*(fb3(q.xz*5.*g)-.5)),bu=n2(q.xz*26.*g)*.6+n2(q.xz*61.*g)*.4;
    vec3 roc=mix(mix(L(c0),L(c1),.5),mix(mix(L(c1),L(c2),.4),vec3(.50,.40,.42),.5),.05+.7*fb3(q.xz*7.*g+q.y*4.))*(.30+.9*crocs(q.xz*11.*g+q.y*6.));vec3 maq=mix(L(c0)*.7,mix(L(c1),vec3(.30,.20,.24),.4),.06+.62*bu*bu)*vec3(1.,.84,1.12);alb=mix(roc,maq,ve);n=normalize(n+ve*.55*vec3(n2(q.xz*26.*g+3.)-.5,0.,n2(q.xz*26.*g+9.)-.5));alb*=smoothstep(-.02,.07,q.y)*.72+.28;}
  for(int i=1;i<18;i++){float s=float(i)*float(i)*.010*(q.z>12.?2.2:1.);vec3 r=q+l*(s+.015);o=min(o,(r.y-H(r.xz))/s*5.);}o=clamp(o,0.,1.);
  float di=max(dot(n,l),0.),ci=.5+.5*n.y,ri=pow(clamp(1.+dot(n,rd),0.,1.),3.)*smoothstep(-.2,.6,-n.x);
  k=alb*(mix(L(c1),L(c2),.35)*ci*1.05+L(c2)*.22*max(-n.x,0.)+so3*di*o*2.3)+so3*ri*.20*o;
  k=mix(k,air(p),1.-exp(-pow(t*.043,2.2)));return vec4(k,1.);}`,

// ---------- Les Alpes au coucher du soleil : deux grands sommets, la forêt, la piste
montagne: `
const float BAS=.12;
float pyr(vec2 q,vec2 c,float a,float r,float h,float e){vec2 d=q-c;d=mat2(cos(a),sin(a),-sin(a),cos(a))*d;float t=mix(length(d),max(abs(d.x),abs(d.y))*1.12,.72)/r;return h*pow(max(1.-t,0.),e);}
float monts(vec2 q){vec2 w=q+1.5*(vec2(fb3(q*.33),fb3(q*.33+4.))-.45)+.34*(vec2(fb3(q*1.4+2.),fb3(q*1.4+8.))-.45);
  float h=pyr(w,vec2(-4.3,13.2),.55,6.,7.3,1.22);h=smax(h,pyr(w,vec2(-6.9,12.),.2,4.6,5.2,1.1),.25);h=smax(h,pyr(w,vec2(-1.9,15.),.9,4.2,3.9,1.1),.2);h=smax(h,pyr(w,vec2(5.9,14.6),.35,6.4,7.7,1.2),.25);h=smax(h,pyr(w,vec2(3.5,15.6),.8,3.9,4.6,1.1),.2);h=smax(h,pyr(w,vec2(.9,24.),.4,8.,5.3,1.),.2);
  float k=smoothstep(.0,2.2,h);return h+k*(1.25*(erode(q*.62+3.)-.62)+.55*(crocs(q*.95)-.5));}
float sap(vec2 q,float f,float dens){vec2 g=q*f,i=floor(g);float m=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 c=i+vec2(x,y);float r=h1(c+7.);if(r>dens)continue;vec2 o=c+.5+.7*(vec2(h1(c),h1(c+3.))-.5);float d=length(g-o)/f;float ha=(.17+.17*h1(c+5.));m=max(m,ha*(1.-d/(ha*.23))*(.92+.08*sin(d*260.+r*40.)));}return m;}
float bois(vec2 q){float a=q.x/q.y*F+.5;return smoothstep(.17,.33,abs(a-.50)+.12*(n2(q*.9)-.5))*smoothstep(3.7,4.5,q.y)*(1.-smoothstep(8.0,9.2,q.y));}
float sol(vec2 q){return .26*n2(q*.5+2.)*smoothstep(1.,4.,q.y)+.55*smoothstep(.15,.6,abs(q.x/max(q.y,1.)*F-.02))*smoothstep(4.,8.,q.y)*(1.+.8*n2(q*.6))+.012*fb3(q*6.)+.1*smoothstep(4.,9.,q.y);}
float H(vec2 q){float h=sol(q);if(q.y>6.5)h=smax(h,monts(q)*smoothstep(6.5,9.5,q.y),.3);return h;}
float Hb(vec2 q){float h=H(q);if(q.y>3.6&&q.y<10.5){float b=bois(q);if(b>.05)h+=max(sap(q,3.3,b),max(sap(q+13.,4.6,b*.95)*.85,sap(q+31.,3.8,b*.8)*1.15));}return h;}
vec4 scene(vec2 p){vec3 ro=vec3(0.,1.12,0.),rd=normalize(vec3(p.x-.5,p.y,F));float t=.9,pt=t;bool ok=false;
  for(int i=0;i<300;i++){vec3 q=ro+rd*t;float d=q.y-Hb(q.xz);if(d<.0005*t){ok=true;break;}if(t>34.)break;pt=t;t+=clamp(d*(q.z<10.5?.24:.36),.0016*t,.6);}
  if(!ok)return p.y<0.?vec4(air(p),1.):vec4(0.);for(int i=0;i<6;i++){float m=.5*(pt+t);vec3 q=ro+rd*m;if(q.y<Hb(q.xz))t=m;else pt=m;}
  vec3 q=ro+rd*t;float e=.0012*t,hs=H(q.xz),ar=smoothstep(.010,.03,q.y-hs);vec3 n=normalize(vec3(Hb(q.xz-vec2(e,0.))-Hb(q.xz+vec2(e,0.)),2.*e,Hb(q.xz-vec2(0.,e))-Hb(q.xz+vec2(0.,e))));
  vec3 l=normalize(vec3(.74,.33,-.16)),so3=mix(soleil(),vec3(1.,.46,.36),.35)*1.18;float di=max(dot(n,l),0.),o=1.;for(int i=1;i<24;i++){float s=float(i)*float(i)*.013;vec3 r=q+l*(s+.02);o=min(o,(r.y-H(r.xz))/s*6.);}o=clamp(o,0.,1.);
  float loin=smoothstep(8.,10.,q.z),E=.085,gx=H(q.xz-vec2(E,0.))-H(q.xz+vec2(E,0.)),gz=H(q.xz-vec2(0.,E))-H(q.xz+vec2(0.,E)),ny=normalize(vec3(gx,2.*E,gz)).y,ne=mix(1.,smoothstep(.36,.50,mix(n.y,ny,.42)+.16*(fb3(q.xz*2.6)-.45)-.10*(crocs(vec2(q.x*3.4+q.y*.5,q.y*.55))-.5)+.05*smoothstep(1.,5.,q.y)),loin);n=normalize(mix(n,normalize(vec3(gx,2.*E,gz)),ne*.55*loin));
  vec3 roc=mix(L(c0)*1.1,mix(L(c1),vec3(.30,.20,.25),.5),.10+.6*crocs(q.xz*2.+q.y*1.6)),nei=vec3(.90,.86,.97),alb=mix(roc,nei,ne);
  vec3 omb=mix(L(c1),vec3(.15,.19,.56),.60);vec3 k=alb*(omb*(.55+.42*n.y)+L(c2)*.05+so3*di*o*1.75);
  k+=ne*so3*pow(max(dot(reflect(rd,n),l),0.),12.)*.10*o;
  if(ar>.0){float y=(q.y-hs);vec3 sa=mix(L(c0)*.55,mix(L(c1),L(c0),.4),.35)*(.6+.6*n2(q.xz*40.)),ns=nei*smoothstep(.62,.85,n.y+.35*n2(q.xz*33.))*.55;k=mix(k,(sa+ns)*(omb*.9+so3*di*o*1.5),ar);}
  if(q.z<4.6&&ar<.5){float g=h1(floor(q.xz*210.));k+=step(.988,g)*.22*so3*o;for(int i=0;i<3;i++){float fi=float(i),x=.10+.22*sin(q.z*2.1+fi*2.4)+fi*.23-.3+(q.z-3.)*(.14*fi-.1),d=min(abs(q.x-x),abs(q.x-x-.035));k*=1.-.26*smoothstep(.012,.004,d)*smoothstep(1.2,2.,q.z);}}
  k=mix(k,mix(air(p),mix(L(c1),L(c2),.45),.35)*.95,(1.-exp(-pow(max(t-3.,0.)*.036,1.9)))*.88);
  float br=exp(-pow((q.y-.55)*1.5,2.))*smoothstep(7.,11.,q.z)*(.35+.4*fb3(vec2(p.x*5.,p.y*13.)));k=mix(k,mix(L(c2),L(c1),.35)*.85,br*.7);k*=mix(1.,.42,smoothstep(.17,.50,-p.y));return vec4(k,1.);}`,

// ---------- Le grand erg : des dunes à crête vive, moitié soleil, moitié ombre
desert: `
const float BAS=.30;
float dune(vec2 q,vec2 c,float A,float f,float ph,float sl,float sr,float h,float lz){float z=q.y-c.y,cx=c.x+A*(sin(z*f+ph)-sin(ph)),u=q.x-cx,e=h*exp(-z*z/(lz*lz));return u<0.?e+u*sl-.012*u*u:e-u*sr;}
float H(vec2 q){vec2 w=q+.30*(vec2(n2(q*.55),n2(q*.55+5.))-.5);
  float g=.34*n2(q*.30+3.)+.16*n2(q*.8);float s=(w.y*.75+w.x*.42)*.62+.8*n2(q*.24),fr=fract(s),v=fr<.74?fr/.74:(1.-fr)/.26;g+=.22*v*smoothstep(3.,6.,q.y)*n2(q*.4+1.)*1.6;
  float h=dune(w,vec2(2.35,8.6),1.05,.62,.5,.30,.60,2.75,4.6);h=smax(h,dune(w,vec2(-3.9,13.5),1.2,.45,1.9,.27,.58,3.05,5.),.05);h=smax(h,dune(w,vec2(8.6,19.),1.6,.35,.2,.26,.55,4.5,7.),.05);h=smax(h,dune(w,vec2(-10.,22.),1.8,.3,1.2,.24,.5,4.6,7.),.05);
  h=smax(h,dune(w,vec2(-1.55,4.3),.55,1.05,2.6,.26,.56,.92,2.1),.04);h=smax(h,dune(w,vec2(1.25,2.9),.35,1.3,.4,.22,.5,.42,1.3),.04);return smax(h,g,.14);}
vec4 scene(vec2 p){vec3 ro=vec3(0.,1.32,0.),rd=normalize(vec3(p.x-.5,p.y,F));float t=.8,pt=t;bool ok=false;
  for(int i=0;i<260;i++){vec3 q=ro+rd*t;float d=q.y-H(q.xz);if(d<.0004*t){ok=true;break;}if(t>42.)break;pt=t;t+=clamp(d*.5,.0018*t,.8);}
  if(!ok)return p.y<0.?vec4(air(p),1.):vec4(0.);for(int i=0;i<7;i++){float m=.5*(pt+t);vec3 q=ro+rd*m;if(q.y<H(q.xz))t=m;else pt=m;}
  vec3 q=ro+rd*t;float e=.0010*t;vec3 n=normalize(vec3(H(q.xz-vec2(e,0.))-H(q.xz+vec2(e,0.)),2.*e,H(q.xz-vec2(0.,e))-H(q.xz+vec2(0.,e))));
  vec3 l=normalize(vec3(-.86,.30,.34)),so3=soleil();float o=1.;for(int i=1;i<24;i++){float s=float(i)*float(i)*.010;vec3 r=q+l*(s+.012);o=min(o,(r.y-H(r.xz))/s*9.);}o=clamp(o,0.,1.);
  // rides du vent : fines partout, plus larges au premier plan
  float ph=q.x*.92+q.z*.40+.42*fb3(q.xz*1.3)+.05*n2(q.xz*7.),fi=exp(-t*.20),r1=cos(ph*88.)*fi,r2=cos((ph*.8+.25*fb3(q.xz*.7+4.))*31.)*exp(-t*.14)*smoothstep(.25,.7,n2(q.xz*.8+2.));vec3 np=normalize(n+vec3(.92,0.,.40)*(r1*.13+r2*.20));
  float di=max(dot(np,l),0.),dg=max(dot(n,l),0.);
  vec3 sab=mix(mix(L(c2),L(s0),.55),vec3(.92,.56,.34),.30)*(.90+.16*fb3(q.xz*3.)),omb=mix(mix(L(c0),L(c1),.62),L(c2),.10);
  vec3 k=sab*(omb*(.85+.5*n.y)*1.15+L(c2)*.09+so3*smoothstep(0.,.62,di)*o*1.55);k+=so3*pow(clamp(1.+dot(n,rd),0.,1.),4.)*.20*o*step(.05,dg);k*=.93+.14*h1(floor(q.xz*260.));k+=step(.994,h1(floor(q.xz*300.)))*so3*.35*o*di*step(t,6.);
  k=mix(k,air(p),(1.-exp(-pow(t*.046,1.9)))*.93);return vec4(k,1.);}`,

// ---------- Une avenue de Miami Beach : façades art déco, néons, chaussée mouillée, la mer au bout
ville: `
const float BAS=.34;
vec3 neon(float h){return h<.36?vec3(1.,.13,.46):h<.62?vec3(.22,.46,1.):h<.82?vec3(1.,.40,.10):vec3(.62,.22,1.);}
vec4 facade(vec3 q,vec3 n,float id,float z0,float ha,float t,float rec){bool fx=abs(n.x)>.5;float y=q.y,u=fx?q.z-z0:abs(q.x)-2.05;float la=fx?1.36:9.;
  float te=h1(vec2(id,21.));vec3 pas=mix(vec3(.95,.62,.62),te<.33?vec3(.98,.72,.50):te<.66?vec3(.70,.60,.95):vec3(.95,.55,.72),.8);vec3 mur=pas*mix(L(c1),L(c2),fx?.26:.08)*(fx?.72:.42);
  if(fx)mur+=pas*soleil()*.14*smoothstep(2.,12.,q.z);
  vec3 N1=neon(h1(vec2(id,6.))),N2=neon(h1(vec2(id,15.))),k=mur;float uc=abs(u-.68),fin=fx?smoothstep(.155,.15,uc):0.;
  if(n.y>.5)return vec4(mix(L(c0),L(c1),.4)*.6,1.);
  float yy=y-.52,et=.335,fl=floor(yy/et),fy=fract(yy/et);
  if(yy>0.&&y<ha-.10){ // étages : bandeaux de fenêtres sous une visière
    float cu=fx?(uc-.19)/.147:u/.17,fcx=fract(cu),ix=floor(cu)+(u>.68?9.:0.);float dedans=(1.-fin)*step(.10,fcx)*step(fcx,.90)*step(.26,fy)*step(fy,.74)*(fx?step(uc,.63):1.);
    float al=step(.50-.16*nuit,h1(vec2(ix+id*7.,fl)));vec3 cw=mix(vec3(1.,.56,.24),mix(vec3(1.,.78,.52),vec3(.95,.45,.75),step(.82,h1(vec2(ix,fl+id)))),h1(vec2(ix+3.,fl+id)));float mo=step(.06,abs(fcx-.5))*step(.03,abs(fy-.5));
    vec3 vit=al>.5?cw*(.42+.5*h1(vec2(ix+8.,fl+id)))*(.75+.5*(fy-.26)):mix(L(c0)*.7,cielr(vec2(.5,.25)),fx?.30:.10);k=mix(k,vit*(.45+.55*mo),dedans);
    k*=1.-.42*smoothstep(.10,.0,abs(fy-.72))*(1.-fin)*(1.-dedans);k+=pas*L(c2)*.42*smoothstep(.05,.02,abs(fy-.83))*(1.-fin)*(fx?1.:.4);
    if(fin>.5)k*=.82+.26*step(.5,fract(uc*30.));}
  if(y<.52){ // rez-de-chaussée : vitrines, stores, tables éclairées
    float s=fract(u*2.206),ce=floor(u*2.206)+id*3.;vec3 cf=mix(vec3(1.,.55,.22),vec3(1.,.36,.40),h1(vec2(ce,2.)));k=mix(k*.35,cf*(.40+.55*h1(vec2(ce,5.)))*(.25+.9*smoothstep(.04,.30,y))*(.65+.35*smoothstep(.0,.2,abs(fract(s*3.)-.5))),step(.05,s)*step(s,.95)*step(.012,abs(s-.5))*step(.05,y)*step(y,.33)*(fx?1.:.4));
    if(y>.33&&y<.46)k=mix(N2,L(c0),.35)*(.10+.22*smoothstep(.33,.46,y));}
  float a1=abs(y-(ha-.045)),a2=abs(y-.495),i1=1.7+nuit*.6;k+=N1*(2.6*smoothstep(.026,.010,a1)+.80*exp(-a1*8.))*i1*.62+N2*(2.4*smoothstep(.022,.008,a2)+(y<.495?.20:.55)*exp(-a2*8.))*i1*.6;
  if(fx){float v=abs(uc-.135);k+=N1*(2.2*smoothstep(.016,.006,v)+.55*exp(-v*13.))*i1*.6*smoothstep(.5,.56,y);}
  k=mix(k,air(vec2(.5,.05))*.85,(1.-exp(-t*t*.0040))*.8);return vec4(k,1.);}
vec4 avenue(vec3 ro,vec3 rd){float best=1e3;vec4 r=vec4(0.);vec3 bq,bn;float bid=0.,bz=0.,bh=0.;for(int j=0;j<2;j++){float s=j==0?-1.:1.;if(rd.x*s<0.&&abs(ro.x)<2.)continue;for(int i=0;i<11;i++){float id=float(i)-2.+s*20.+30.,z0=-1.34+float(i)*1.42,ha=1.42+.335*floor(5.*pow(h1(vec2(id,2.)),1.1));
    for(int b=0;b<3;b++){float d=b==0?0.:b==1?.03:.075,m=b==0?.0:b==1?.30:.53,hh=ha+(b==0?0.:b==1?.13:.36);vec3 mi=vec3(s>0.?2.05-d:-8.,0.,z0+m),ma=vec3(s>0.?8.:-2.05+d,hh,z0+1.36-m),a=(mi-ro)/rd,c=(ma-ro)/rd,lo=min(a,c),hi=max(a,c);float tn=max(lo.x,max(lo.y,lo.z)),tf=min(hi.x,min(hi.y,hi.z));if(tn>tf||tn<0.||tn>best)continue;best=tn;bid=id;bz=z0;bh=hh;bn=lo.x>=tn-1e-5?vec3(-s,0.,0.):lo.y>=tn-1e-5?vec3(0.,1.,0.):vec3(0.,0.,-1.);}}}
  if(best<1e2){bq=ro+rd*best;r=facade(bq,bn,bid,bz,bh,best,0.);r.a=best;}return r;}
vec4 scene(vec2 p){vec3 ro=vec3(0.,.62,0.),rd=normalize(vec3(p.x-.5,p.y,F));vec4 b=avenue(ro,rd);if(b.a>0.)return vec4(b.rgb,1.);if(p.y>=0.)return vec4(0.);
  float t=-ro.y/rd.y;vec3 q=ro+rd*t;if(q.z>14.3)return vec4(0.);float x=abs(q.x),tr=step(1.36,x),fl=smoothstep(.40,.60,fb3(q.xz*vec2(1.9,.8)+3.));
  vec3 k=mix(mix(L(c0),L(c1),.20)*.42*(.75+.5*n2(q.xz*70.)),mix(L(c1),L(c2),.22)*.55*(.8+.2*smoothstep(.0,.03,min(fract(q.z*1.9),fract((x-1.36)*2.9)))),tr);
  float ru=mix(.20,.035,fl*(1.-tr));vec3 cr=vec3(0.);for(int i=0;i<16;i++){float fi=float(i);vec2 g=vec2(fract(h1(gl_FragCoord.xy)+fi*.618),(fi+h1(gl_FragCoord.yx+3.))/16.);float on=(n2(q.xz*vec2(24.,9.))-.5)*.018;vec3 rr=normalize(vec3(rd.x+(g.x-.5)*ru*.28+on,-rd.y+(g.y*g.y)*ru*1.1,rd.z));vec4 re=avenue(q+vec3(0.,.001,0.),rr);
    vec2 pr=vec2(rr.x/rr.z*F+.5,rr.y/rr.z*F);vec3 z=cielr(pr);z+=(soleil()*1.15+vec3(.2,.1,.02))*smoothstep(1.2,.8,length((pr-so.xy)/so.z));cr+=re.a>0.?re.rgb*1.15:z;}cr/=16.;
  float fr=mix(.16,.96,pow(1.-max(-rd.y,0.),4.5))*mix(.55,1.,fl)*mix(1.,.45,tr);k=mix(k,cr,fr);
  float li=smoothstep(.032,.022,abs(x-.05)),pa=smoothstep(.02,.012,abs(x-1.28));k=mix(k,mix(L(s0),vec3(1.,.72,.40),.5)*.62,li*.75);k=mix(k,vec3(.8,.7,.75)*.35,pa*.6);k=mix(k,L(c0)*.3,smoothstep(.035,.01,abs(x-1.36)));
  return vec4(mix(k,air(p),(1.-exp(-t*t*.0030))*.35),1.);}` };

// ---------- l'atelier : un seul contexte graphique, le paysage est peint par bandes pour ne jamais bloquer l'écran
const atelier = (() => { const c = document.createElement('canvas'); let gl, progs = {};
  const init = () => { gl = c.getContext('webgl', { alpha: true, premultipliedAlpha: false, antialias: false, preserveDrawingBuffer: true }); progs = {}; };
  c.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; }); c.addEventListener('webglcontextrestored', init);
  const prog = nom => { if (progs[nom]) return progs[nom]; const f = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(nom, gl.getShaderInfoLog(o)); return o; }, p = gl.createProgram();
    gl.attachShader(p, f(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')); gl.attachShader(p, f(gl.FRAGMENT_SHADER, SOCLE + SCENES[nom] + FIN)); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); return gl.getProgramParameter(p, gl.LINK_STATUS) ? progs[nom] = p : null; };
  let jeton = 0;
  return (nom, w, h, u, fini) => { const moi = ++jeton; if (!gl) init(); if (!gl) return fini(null); const p = prog(nom); if (!p) return fini(null);
    c.width = w; c.height = h; gl.viewport(0, 0, w, h); gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    for (const n in u) { const v = [u[n]].flat(); gl['uniform' + v.length + 'f'](gl.getUniformLocation(p, n), ...v); } gl.enable(gl.SCISSOR_TEST);
    let y = h, pas = 24; const px = new Uint8Array(4), suite = () => { if (moi !== jeton || !gl) return; const t = performance.now(), d = Math.min(pas, y); y -= d; gl.scissor(0, y, w, d); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const ms = performance.now() - t; pas = Math.max(8, Math.min(240, Math.round(pas * Math.min(2, 14 / Math.max(ms, 1)))));
      if (y > 0) return setTimeout(suite, 4); const s = document.createElement('canvas'); s.width = w; s.height = h; s.getContext('2d').drawImage(c, 0, 0); c.width = c.height = 1; fini(s); }; suite(); };
})();

// ---------- petits outils de dessin
const hasard = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5; return v - Math.floor(v); }, NOIR = '#08060f';
const couche = (l, h, f) => { const q = Math.min(2, devicePixelRatio || 1), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = Math.max(1, l * q); c.height = Math.max(1, h * q); x.scale(q, q); f(x); return c; };
const teinter = (c, coul) => { const d = document.createElement('canvas'), x = d.getContext('2d'); d.width = c.width; d.height = c.height; x.drawImage(c, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = coul; x.fillRect(0, 0, d.width, d.height); return d; };
// Ligne d'horizon du paysage : pour chaque colonne, la hauteur du premier point opaque
const crete = (c, H) => { const n = 196, t = document.createElement('canvas'), h = 424; t.width = n; t.height = h; const x = t.getContext('2d', { willReadFrequently: true }); x.drawImage(c, 0, 0, n, h); const d = x.getImageData(0, 0, n, h).data, l = []; for (let i = 0; i < n; i++) { let j = 0; while (j < h && d[(j * n + i) * 4 + 3] < 128) j++; l.push(j / h * H); } return l; };
const surCrete = (l, f) => { const a = Math.max(0, Math.min(l.length - 1.001, f * (l.length - 1))), i = Math.floor(a); return l[i] + (l[i + 1] - l[i]) * (a - i); };
const halo = (x, X, Y, r, c, a) => { const g = x.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(.25, `rgba(${c},${a * .36})`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(X - r, Y - r, 2 * r, 2 * r); };

// Épicéa chargé de neige : des centaines de rameaux, du bas vers la cime
function epicea(x, px, py, h, gr, sombre, neige, sens) { const al = n => hasard(n + gr * 91.7), R = h * .215, N = Math.round(15 + h / 17); x.lineCap = 'round'; x.strokeStyle = x.fillStyle = sombre; x.lineWidth = h * .022; x.beginPath(); x.moveTo(px, py); x.lineTo(px, py - h * .5); x.stroke(); x.beginPath(); x.moveTo(px - h * .006, py - h * .4); x.lineTo(px, py - h); x.lineTo(px + h * .006, py - h * .4); x.fill();
  for (let i = 0; i < N; i++) { const f = i / (N - 1), y0 = py - h * (.07 + .90 * f), L0 = R * Math.pow(1 - f, .82) + h * .007, nb = Math.round(9 + 8 * (1 - f)); for (let k = 0; k < nb; k++) { const an = Math.PI * (k + .5 + (al(i * 31 + k) - .5) * .8) / nb, c = Math.cos(an), L = L0 * (.78 + .4 * al(i * 17 + k * 3)), ex = px + c * L, ey = y0 + L * (.30 + .16 * al(i + k * 7)) + Math.sin(an) * L * .22, mx = px + c * L * .55, my = y0 + L * .10 + Math.sin(an) * L * .1;
      x.strokeStyle = sombre; x.lineWidth = Math.max(.7, h * .0052 * (1.5 - f)); x.beginPath(); x.moveTo(px, y0 - L * .05); x.quadraticCurveTo(mx, my, ex, ey); x.stroke(); const na = Math.round(4 + L / (h * .018)); x.lineWidth = Math.max(.55, h * .0036);
      for (let a = 1; a <= na; a++) { const t = a / na, u = 1 - t, X = u * u * px + 2 * u * t * mx + t * t * ex, Y = u * u * (y0 - L * .05) + 2 * u * t * my + t * t * ey, l = h * .026 * (1.15 - .55 * t) * (.7 + .6 * al(a + k * 13 + i)); x.beginPath(); x.moveTo(X, Y); x.lineTo(X + c * l * .45 - l * .12, Y + l); x.moveTo(X, Y); x.lineTo(X + c * l * .5 + l * .3, Y + l * .75); x.stroke(); }
      if (al(i * 5 + k * 11) > .30) { const lu = Math.max(0, c * sens); x.strokeStyle = css(mix(neige[0], neige[1], lu), .55 + .45 * lu); x.lineWidth = h * .0062 * (1.25 - .5 * f); x.beginPath(); const t0 = .34, t1 = .72 + .28 * al(k + i * 3), pt = t => { const u = 1 - t; return [u * u * px + 2 * u * t * mx + t * t * ex, u * u * (y0 - L * .05) + 2 * u * t * my + t * t * ey - h * .0042]; }; x.moveTo(...pt(t0)); x.quadraticCurveTo(...pt((t0 + t1) / 2), ...pt(t1)); x.stroke(); } } } }
// Dromadaire de profil, tourné vers la droite, pattes animées. Unité : environ 40 de haut.
function dromadaire(x, t, charge) { const j = (X, ph, av) => { const a = Math.sin(t + ph), b = Math.max(0, Math.cos(t + ph)), gx = X + a * 2.2, px = X + a * 5; x.lineWidth = 2.3; x.beginPath(); x.moveTo(X, -19); x.quadraticCurveTo(X + a * 1.2 + (av ? .4 : -1.2), -14, gx, -10 - b * 1.2); x.stroke(); x.lineWidth = 1.35; x.beginPath(); x.moveTo(gx, -10 - b * 1.2); x.lineTo(px, -.6 - b * 2.4); x.stroke(); x.lineWidth = 1.9; x.beginPath(); x.moveTo(px - .4, -.5 - b * 2.4); x.lineTo(px + 1.5, -.4 - b * 2.4); x.stroke(); };
  x.lineCap = x.lineJoin = 'round'; j(-10, 0, 0); j(-8, Math.PI, 0); j(7.5, 1.4, 1); j(9.5, 1.4 + Math.PI, 1); const q = Math.sin(t) * .5;
  x.beginPath(); x.moveTo(-13, -19 + q); x.quadraticCurveTo(-14, -25, -9, -26.5); x.quadraticCurveTo(-5, -28, -3, -32); x.quadraticCurveTo(-1, -35.500, 2, -32); x.quadraticCurveTo(4, -28, 8.5, -26.5); x.quadraticCurveTo(12.5, -25, 14.5, -22.5); x.quadraticCurveTo(18, -21.500, 20, -26); x.quadraticCurveTo(21.500, -31, 22, -34.5); x.quadraticCurveTo(22.6, -37.500, 25.500, -37.300); x.lineTo(29.6, -35.700); x.quadraticCurveTo(30.3, -34.300, 28.500, -33.700); x.lineTo(25.200, -33.500); x.quadraticCurveTo(24.6, -27, 22.300, -21.500); x.quadraticCurveTo(19.500, -16.500, 13, -17); x.quadraticCurveTo(4, -14.500, -6, -16.300); x.quadraticCurveTo(-11, -16, -13, -19 + q); x.fill(); x.lineWidth = .9; x.beginPath(); x.moveTo(-13, -23); x.quadraticCurveTo(-15.500, -19, -14.6, -14); x.stroke();
  if (charge === 1) { x.beginPath(); x.moveTo(-5.5, -30); x.quadraticCurveTo(-3.500, -41, .5, -43); x.quadraticCurveTo(5, -40, 5.500, -30); x.quadraticCurveTo(0, -26, -5.500, -30); x.fill(); x.beginPath(); x.arc(1, -45.300, 2.900, 0, 7); x.fill(); x.lineWidth = 1.5; x.beginPath(); x.moveTo(3, -38); x.lineTo(8.500, -32.500); x.stroke(); } if (charge === 2) { x.beginPath(); x.ellipse(-2.500, -26.500, 6.500, 5.200, .1, 0, 7); x.fill(); x.fillRect(-5, -36, 8.500, 6); } }
function marcheur(x, t) { x.lineCap = 'round'; const a = Math.sin(t) * 3; x.lineWidth = 1.6; x.beginPath(); x.moveTo(0, -9); x.lineTo(a, 0); x.moveTo(0, -9); x.lineTo(-a, 0); x.stroke(); x.beginPath(); x.moveTo(-3.3, -4); x.quadraticCurveTo(-3, -17, 0, -19); x.quadraticCurveTo(3.2, -17, 3.6, -4); x.fill(); x.beginPath(); x.arc(.4, -21.300, 2.500, 0, 7); x.fill(); x.lineWidth = .8; x.beginPath(); x.moveTo(5, -21); x.lineTo(5.6, 0); x.moveTo(1, -15); x.lineTo(5.200, -12); x.stroke(); }
// Voiture basse des années 80, vue de derrière (ou de face si elle arrive). Largeur : 62.
function bolide(x, arr, c, ciel2) { const pot = (l, f) => { x.fillStyle = f; coque(x, l); }; x.fillStyle = 'rgba(4,2,10,.55)'; x.beginPath(); x.ellipse(0, 1, 34, 3.6, 0, 0, 7); x.fill(); x.fillStyle = '#050309'; x.fillRect(-29, -8, 10, 9); x.fillRect(19, -8, 10, 9);
  const g = x.createLinearGradient(0, -30, 0, -4); g.addColorStop(0, css(mix(c, [255,255,255], .22))); g.addColorStop(.45, css(c)); g.addColorStop(1, css(mix(c, [0,0,0], .72))); x.fillStyle = g; x.beginPath(); x.moveTo(-31, -5); x.quadraticCurveTo(-33, -14, -30, -19); x.quadraticCurveTo(-26, -23, -20, -23.500); x.quadraticCurveTo(0, -25.500, 20, -23.500); x.quadraticCurveTo(26, -23, 30, -19); x.quadraticCurveTo(33, -14, 31, -5); x.quadraticCurveTo(0, -2.500, -31, -5); x.fill();
  x.fillStyle = css(mix(c, [0,0,0], .5)); x.beginPath(); x.moveTo(-21, -23); x.quadraticCurveTo(-16, -34, -12, -35.500); x.quadraticCurveTo(0, -37.500, 12, -35.500); x.quadraticCurveTo(16, -34, 21, -23); x.fill(); const v = x.createLinearGradient(0, -35, 0, -23); v.addColorStop(0, css(ciel2, .95)); v.addColorStop(1, css(mix(ciel2, [0,0,0], .65), .95)); x.fillStyle = v; x.beginPath(); x.moveTo(-17.500, -24); x.quadraticCurveTo(-13.500, -32.500, -11, -33.700); x.quadraticCurveTo(0, -35.300, 11, -33.700); x.quadraticCurveTo(13.500, -32.500, 17.500, -24); x.quadraticCurveTo(0, -25.500, -17.500, -24); x.fill();
  if (arr) { x.fillStyle = '#0b0710'; x.fillRect(-15, -13, 30, 5); x.fillStyle = '#fff4dc'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(s * 22.500, -15.500, 5, 2.700, 0, 0, 7); x.fill(); } } else { x.fillStyle = css(mix(c, [0,0,0], .55)); x.fillRect(-30, -27.500, 60, 2.200); x.fillRect(-24, -26, 2, 4); x.fillRect(22, -26, 2, 4); x.fillStyle = '#16040c'; x.fillRect(-28, -18.500, 56, 5.500); x.fillStyle = '#ff2f57'; x.fillRect(-27, -17.500, 17, 3.500); x.fillRect(10, -17.500, 17, 3.500); x.fillStyle = '#ffb0b8'; x.fillRect(-25, -16.500, 12, 1.200); x.fillRect(13, -16.500, 12, 1.200); x.fillStyle = 'rgba(255,240,230,.7)'; x.fillRect(-6, -11, 12, 4.500); } }

// ---------- tiroir : les derniers paysages restent sur le téléphone, pour s'afficher tout de suite. Le nom ne commence pas par « revanche- », sinon chaque mise à jour le viderait.
// Change DESSIN quand un paysage est modifié.
const DESSIN = 1, TIROIR = 'paysages-revanche', GARDES = 10, adresse = cle => 'paysage-' + DESSIN + '-' + encodeURIComponent(cle);
const sortir = async cle => { try { const r = await (await caches.open(TIROIR)).match(adresse(cle)); return r ? await createImageBitmap(await r.blob()) : null; } catch { return null; } };
const ranger = (cle, toile) => { try { toile.toBlob(async b => { try { const t = await caches.open(TIROIR); await t.put(adresse(cle), new Response(b)); const l = await t.keys(); for (const k of l.slice(0, -GARDES)) await t.delete(k); } catch { } }); } catch { } };

// ---------- état : le lieu affiché, son image, et le fondu entre deux
// Pendant une série, la récup ou un match, decor vaut 0 : il ne reste que le soleil et la mer, comme avant. Le playback du mois garde la plage.
let affiche = null, fond = null, attente = '', rate = '', voileAvant = null, voileT = 0, solT = 0; const plageSeule = peindre;
const voulu = () => { const l = (reel || db)?.lieu; return LIEUX[l] && l !== rate && document.body.dataset.phase !== 'film' ? l : 'plage'; };
const paletteNuit = (v, nu) => ({ c: nu ? [mix(v.c[0], [5,9,38], .8*nu), mix(v.c[1], [20,38,112], .78*nu), mix(v.c[2], [78,84,176], .7*nu)] : v.c, s: nu ? [mix(v.s[0], [222,206,226], .72*nu), mix(v.s[1], [150,128,186], .7*nu)] : v.s });
const tons = v => [...v.c, ...v.s].flat().map(Math.round).join();
const fondre = () => { if (affiche === null || !vue) return; voileAvant = couche(W, H, x => x.drawImage(cv, 0, 0, W, H)); voileT = performance.now(); lancerFondu(); };
function preparer(nom) { const nu = Math.round(partNuit() * 10) / 10, so = SOLEILS[nom], h = but.h, { c, s } = paletteNuit(but, nu), q = Math.min(2, devicePixelRatio || 1), w = Math.round(W * q), ht = Math.round(H * q), n = a => a.map(v => v / 255), ton = tons(but), cle = [nom, w, ht, h, nu, ton].join();
  if (fond?.cle === cle) { attente = ''; return; } if (attente === cle) return; attente = cle; const L = W, Ht = H;
  const poser = sol => { if (attente !== cle) return; attente = ''; if (!sol) { rate = nom; return dessiner(); } if (fond || affiche !== nom) fondre(); else solT = performance.now(); fond = { cle, nom, sol, h, ton, W: L, H: Ht, img: {}, crete: crete(sol, Ht) }; affiche = nom; tourne || dessiner(); lancerFondu(); };
  sortir(cle).then(image => { if (attente !== cle) return; if (image) return poser(image); atelier(nom, w, ht, { dim: [w, ht], hy: h * Ht / L, nuit: nu, c0: n(c[0]), c1: n(c[1]), c2: n(c[2]), s0: n(s[0]), s1: n(s[1]), so: [so.x, so.y * so.r, so.r] }, sol => { poser(sol); if (sol) ranger(cle, sol); }); }); }
let fondu = false; function lancerFondu() { if (fondu) return; fondu = true; const f = () => { if (!voileAvant && !solT) { fondu = false; return; } if (!tourne) dessiner(); requestAnimationFrame(f); }; requestAnimationFrame(f); }

peindre = function (x, L, Ht, v) {
  const nom = voulu();
  if (v !== vue) return nom !== 'plage' && v.decor > .5 && fond?.nom === nom && fond.ton === tons(v) ? paysage(x, L, Ht, v, {}) : plageSeule(x, L, Ht, v);   // image à partager
  if (nom === 'plage') { attente = ''; if (affiche && affiche !== 'plage') fondre(); affiche = 'plage'; }
  else { if (but.decor > .5) preparer(nom); if (affiche === null) affiche = nom; else if (affiche !== nom && fond?.nom === nom) { fondre(); affiche = nom; } }
  const y = affiche === 'plage' ? plageSeule(x, L, Ht, v) : paysage(x, L, Ht, v, fond?.img);
  if (voileAvant) { const f = calme ? 1 : (performance.now() - voileT) / 700; if (f >= 1) voileAvant = null; else { x.globalAlpha = 1 - f * f * (3 - 2 * f); x.drawImage(voileAvant, 0, 0, L, Ht); x.globalAlpha = 1; } }
  return y;
};
let cal; const calque = (l, h, k) => { cal ??= document.createElement('canvas').getContext('2d'); const a = Math.round(l * k), b = Math.round(h * k); if (cal.canvas.width !== a || cal.canvas.height !== b) { cal.canvas.width = a; cal.canvas.height = b; } cal.setTransform(k, 0, 0, k, 0, 0); cal.clearRect(0, 0, l, h); return cal; };
// Le paysage est posé sur l'horizon : si l'horizon bouge, il suit. W et H : la taille dessinée, hy : l'horizon.
function paysage(x, W, H, v0, img) {
  const nom = v0 === vue ? affiche : fond.nom, so = SOLEILS[nom], nu = partNuit(), u = W / 390, t = calme ? 40 : performance.now() / 1000 % 4000, d = v0.decor, g = (a, b) => a + (b - a) * d, v = { ...v0, x: g(v0.x, so.x), y: g(v0.y, so.y), r: g(v0.r, so.r), decor: -.538 * d }, hy = v.h * H, { c, s } = paletteNuit(v, nu), haut = plageSeule(x, W, H, v);
  if (d < .02) return haut;
  const sx = v.x * W, sy = hy - v.y * v.r * W, lis = css(mix(s[0], c[2], .25)), menu = document.body.dataset.phase === 'menu'; etoileFilante(x, W, hy, t, nu);
  x.globalAlpha = d; if (nu < .5 && nom !== 'ville') oiseaux(x, W, hy * .9, t, css(mix(c[0], c[1], .25), .85)); x.globalAlpha = 1;
  if (nom === 'corse' && document.body.dataset.phase !== 'fin') { trafic(x, W, hy, t, css(mix(c[0], [0,0,0], .4)), nu, d); if (menu) dauphin(x, W, hy, .47 * W, t, NOIR, d); }
  if (fond?.nom !== nom) return haut;
  let al = d; if (solT) { const f = calme ? 1 : Math.min(1, (performance.now() - solT) / 600); al *= f; if (f >= 1) solT = 0; }
  const { sol } = fond, k = sol.width / W, hs = fond.H * W / fond.W, hf = fond.h * hs; x.save(); x.translate(0, hy - hf); x.globalAlpha = al;
  if (nom === 'corse') { // reflet de la côte, ondulé par les vagues
    const pas = 2.2 * u; for (let i = 0; i < 46; i++) { const y = hf + 2 * u + i * pas, src = hf - i * pas * 1.7 - 1; if (src < pas * 1.7) break; const dx = (Math.sin(t * 1.5 + i * .75) + Math.sin(t * 2.3 + i * 1.9) * .6) * (.35 + i * .06) * u; x.globalAlpha = al * .5 * (1 - i / 46); x.drawImage(sol, 0, (src - pas * 1.7) * k, W * k, pas * 1.7 * k, dx, y, W, pas + .6); } x.globalAlpha = al; }
  // pendant un fondu, paysage et détails passent ensemble par un calque, sinon les détails apparaîtraient d'un coup
  const y = al < .98 ? calque(W, hs, k) : x; if (y !== x) y.globalAlpha = 1; y.drawImage(sol, 0, 0, W, hs);
  DETAILS[nom]?.(y, { W, H: hs, u, t, hy: hf, sx, sy: sy - hy + hf, c, s, nu, lis, img, al: 1, ligne: fond.crete.map(q => q * hs / fond.H) });
  if (y !== x) { x.globalAlpha = al; x.drawImage(y.canvas, 0, 0, W, hs); }
  // la lumière déborde sur les silhouettes, comme dans un objectif
  x.globalCompositeOperation = 'screen'; x.globalAlpha = al; halo(x, sx, sy - hy + hf, W * .72, mix(s[0], [255,190,140], .35).map(Math.round), .34 - .1 * nu); x.restore(); x.globalAlpha = 1; return haut;
}

const DETAILS = {
  corse(x, { W, u, t, hy, c, s, nu, ligne }) { // le phare de la grande île
    let b = 0; for (let i = 0; i < ligne.length; i++) { const f = i / (ligne.length - 1); if (f > .08 && f < .34 && ligne[i] < (b ? surCrete(ligne, b) : 1e9)) b = f; } const X = b * W, Y = surCrete(ligne, b) + 1.8 * u, mur = css(mix(mix(c[1], c[2], .35), c[0], .35)), cl = css(mix(mix(c[2], s[0], .5), [255,240,230], .25)); x.save(); x.translate(X, Y); x.scale(u * .62, u * .62);
    x.fillStyle = mur; x.fillRect(-8, -4.200, 16, 5.500); coque(x, [[-2.3, -4], [-1.9, -15], [1.9, -15], [2.3, -4]]); x.fillRect(-2.9, -16, 5.800, 1.300); x.fillRect(-1.300, -19, 2.600, 3); coque(x, [[-1.800, -19], [0, -21.300], [1.800, -19]]); x.fillStyle = cl; x.globalAlpha *= .8; x.fillRect(-2.2, -15, .9, 11); x.fillRect(-8, -4.200, 1, 5);
    const f = Math.pow(Math.max(0, Math.sin(t * 1.25)), 8); x.globalAlpha = .5 + .5 * f; x.fillStyle = '#ffe6b0'; x.fillRect(-.9, -18.600, 1.800, 2.200); x.globalCompositeOperation = 'screen'; x.globalAlpha = 1; halo(x, 0, -17.500, 26, '255,226,170', f * (.45 + .5 * nu)); x.restore(); },
  montagne(x, { W, H, u, t, hy, c, s, nu, img }) {
    const A = [-.08 * W, hy + .235 * W], B = [1.08 * W, hy - .06 * W], cab = f => [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f + Math.abs(Math.sin(f * Math.PI * 4)) * 5 * u], fer = css(mix(c[0], [0,0,0], .35));
    x.strokeStyle = x.fillStyle = fer; x.lineWidth = .7 * u; for (const f of [.25, .5, .75]) { const [a, b] = cab(f), e = u * (1.15 - .55 * f); coque(x, [[a - 1.8 * e, b + 46 * e], [a - .9 * e, b - 2 * e], [a + .9 * e, b - 2 * e], [a + 1.8 * e, b + 46 * e]]); x.fillRect(a - 6.500 * e, b - 3 * e, 13 * e, 1.700 * e); }
    for (const d of [0, 2.2]) { x.beginPath(); for (let i = 0; i <= 80; i++) { const [a, b] = cab(i / 80); i ? x.lineTo(a, b - d * u) : x.moveTo(a, b - d * u); } x.stroke(); }
    for (let i = 0; i < 9; i++) { const f = (i / 9 + t * .006) % 1, [a, b] = cab(f), e = u * (.95 - .45 * f); x.save(); x.translate(a, b); x.rotate(Math.sin(t * 1.1 + i) * .05); x.scale(e, e); x.lineWidth = 1; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, 10); x.moveTo(-6, 20); x.lineTo(-6, 11); x.quadraticCurveTo(0, 9, 6, 11); x.lineTo(6, 20); x.stroke(); x.fillRect(-7, 19, 14, 1.800); if (i % 3) for (const k of i % 2 ? [-3, 3] : [0]) { x.beginPath(); x.arc(k, 11.800, 1.800, 0, 7); x.fill(); x.beginPath(); x.moveTo(k - 1.900, 19.500); x.quadraticCurveTo(k - 2.200, 13.500, k, 13.300); x.quadraticCurveTo(k + 2.200, 13.500, k + 1.900, 19.500); x.fill(); x.fillRect(k - 1.300, 20, 1, 5); x.fillRect(k + .400, 20, 1, 5); x.fillRect(k - 2.600, 25, 6.400, .700); } x.restore(); }
    // un skieur descend en godille
    { const p = (t % 26) / 15; if (p < 1) { const e = .32 + 1.05 * p * p, X = W * (.56 - .10 * p) + Math.sin(p * 34) * 9 * u * e, Y = hy + W * (.085 + .26 * p * p), d = Math.cos(p * 34); x.save(); x.translate(X, Y); x.scale(u * e, u * e); x.fillStyle = 'rgba(255,245,250,.55)'; for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(-d * (4 + i * 2.300), -1 - i * .600, 2.200 - i * .3, 0, 7); x.fill(); } x.rotate(d * .32); x.strokeStyle = x.fillStyle = fer; x.lineCap = 'round'; x.lineWidth = 1; x.beginPath(); x.moveTo(-6, .6); x.lineTo(7, .2); x.stroke(); x.lineWidth = 2.200; x.beginPath(); x.moveTo(0, 0); x.lineTo(2.200, -4); x.lineTo(-.800, -7); x.stroke(); x.lineWidth = 3; x.beginPath(); x.moveTo(-.800, -7); x.lineTo(1.400, -12); x.stroke(); x.beginPath(); x.arc(2.300, -14.500, 1.900, 0, 7); x.fill(); x.lineWidth = .8; x.beginPath(); x.moveTo(1, -10.500); x.lineTo(5, -8.500); x.lineTo(7, 0); x.stroke(); x.restore(); } }
    // le chalet, ses fenêtres et sa fumée
    { const X = W * .285, Y = hy + W * .150, e = u * .92; for (let i = 0; i < 9; i++) { const f = (i / 9 + t * .05) % 1; x.globalAlpha = .20 * Math.sin(Math.PI * f); x.fillStyle = css(mix(c[2], [255,235,240], .5)); x.beginPath(); x.arc(X + (12 + Math.sin(f * 5 + i) * 3 + f * 16) * e, Y - (38 + f * 58) * e, (2.500 + f * 9) * e, 0, 7); x.fill(); } x.globalAlpha = 1;
      const m = img.chalet ??= couche(80 * e, 60 * e, y => { y.scale(e, e); y.translate(40, 52); const bois = css(mix(c[0], [70,30,30], .45)), nei = css(mix(mix(c[1], c[2], .62), [255,225,240], .48)), neo = css(mix(c[1], [190,180,235], .45)); y.fillStyle = bois; coque(y, [[-22, 0], [-22, -15], [0, -29], [22, -15], [22, 0]]); y.strokeStyle = 'rgba(0,0,0,.28)'; y.lineWidth = .7; for (let i = 1; i < 6; i++) { y.beginPath(); y.moveTo(-22, -i * 3); y.lineTo(22, -i * 3); y.stroke(); } y.fillStyle = bois; y.fillRect(9, -36, 5, 13); y.fillStyle = nei; y.fillRect(8.300, -37.500, 6.500, 2.200);
        y.beginPath(); y.moveTo(-29, -11.500); y.lineTo(0, -31); y.lineTo(29, -11.500); y.quadraticCurveTo(29.500, -15, 27, -17.500); y.lineTo(2.500, -35); y.quadraticCurveTo(0, -36.500, -2.500, -35); y.lineTo(-27, -17.500); y.quadraticCurveTo(-29.500, -15, -29, -11.500); y.fill(); y.fillStyle = neo; y.beginPath(); y.moveTo(-29, -11.500); y.lineTo(0, -31); y.lineTo(0, -33); y.lineTo(-29, -14); y.fill();
        y.fillStyle = '#ffd08a'; for (const [a, b, l, h] of [[-15, -11.500, 7, 7], [8, -11.500, 7, 7], [-3, -22, 6, 5.500]]) { y.fillStyle = '#2a1016'; y.fillRect(a - 1, b - 1, l + 2, h + 2); y.fillStyle = '#ffc878'; y.fillRect(a, b, l, h); y.fillStyle = '#2a1016'; y.fillRect(a + l / 2 - .4, b, .8, h); y.fillRect(a, b + h / 2 - .4, l, .8); } y.fillStyle = '#2a1016'; y.fillRect(-4, -11, 7.500, 11); y.fillStyle = nei; const gn = y.createLinearGradient(0, -3, 0, 7); gn.addColorStop(0, css(mix(mix(c[1], c[2], .62), [255,225,240], .42))); gn.addColorStop(1, css(mix(mix(c[1], c[2], .62), [255,225,240], .42), 0)); y.fillStyle = gn; y.beginPath(); y.moveTo(-27, 7); y.quadraticCurveTo(-24, -3.500, -12, -.5); y.quadraticCurveTo(4, 2, 15, -1); y.quadraticCurveTo(25, -3.500, 28, 7); y.fill(); }); x.drawImage(m, X - 40 * e, Y - 52 * e, 80 * e, 60 * e); x.globalCompositeOperation = 'screen'; for (const a of [-11.500, 11.500]) halo(x, X + a * e, Y - 8 * e, 22 * e, '255,176,90', .55 + .2 * nu + .04 * Math.sin(t * 3 + a)); x.globalCompositeOperation = 'source-over'; }
    const nei = [mix(c[1], [150,140,215], .55), mix(mix(s[0], c[2], .5), [255,235,240], .5)], so2 = css(mix(c[0], [0,0,0], .35)), pres = img.pres ??= couche(W, H, y => { epicea(y, W * .875, hy + W * .30, W * .40, 4, so2, nei, 1); epicea(y, W * .155, hy + W * .285, W * .36, 7, so2, nei, 1); epicea(y, W * .015, hy + W * .42, W * .80, 1, so2, nei, 1); epicea(y, W * 1.0, hy + W * .44, W * .90, 2, so2, nei, -1); }); x.drawImage(pres, 0, 0, W, H);
    x.fillStyle = '#fff3f6'; for (let i = 0; i < 70; i++) { const z = hasard(i + 20), X = (hasard(i + 7) * W + Math.sin(t * .5 + i) * 14 * u + t * (3 + 6 * z)) % W, Y = (hasard(i + 70) * H + t * (9 + 22 * z)) % H; x.globalAlpha = .15 + .5 * hasard(i + 30); x.beginPath(); x.arc(X, Y, (.5 + 1.3 * z) * u, 0, 7); x.fill(); } x.globalAlpha = 1; },
  desert(x, { W, u, t, c, lis, ligne }) { // la caravane suit la ligne de crête
    const n = 6, tour = 150, d0 = ((t + 52) % tour) / tour, noir = css(mix(c[0], [0,0,0], .3)); for (let i = 0; i < n; i++) { const f = -.30 + 1.6 * d0 + (n - i) * -.066, a = i ? 1 : 0; if (f < -.05 || f > 1.05) continue; const y = surCrete(ligne, f), y2 = surCrete(ligne, f + .02), y1 = surCrete(ligne, f - .02), an = Math.atan2(y2 - y1, .04 * W) * .8, e = u * .56; for (const p of [0, 1]) { x.save(); x.translate(f * W + (p ? 0 : -.7 * u), y + 1.300 * u - (p ? 0 : .5 * u)); x.rotate(an); x.scale(e, e); x.fillStyle = x.strokeStyle = p ? noir : lis; i === n - 1 ? marcheur(x, t * 3.6) : dromadaire(x, t * 2.3 + i * 1.7, i % 3 === 1 ? 2 : i % 3 === 0 ? 1 : 1); x.restore(); } } },
  ville(x, { W, u, t, hy, c, s, nu, lis, img }) { const F = 1.1, pt = (X, y, z) => [W * (.5 + X / z * F), hy - W * (y - .62) / z * F];
    // enseignes au néon, accrochées aux façades
    for (const [cote, z, y, mot, coul] of [[1, 4.85, 1.62, 'HOTEL', '255,60,140'], [-1, 4.9, 1.50, 'BAR', '90,150,255'], [1, 8.3, 1.70, 'DINER', '255,140,60'], [-1, 9.7, 1.75, 'CLUB', '190,100,255']]) { const [X, Y] = pt(cote * 1.93, y, z), e = W * F / z * .01, h = mot.length * 11 + 8; x.save(); x.translate(X, Y); x.scale(e, e); x.fillStyle = css(mix(c[0], [0,0,0], .4), .92); x.beginPath(); x.roundRect(-8, -4, 16, h, 3); x.fill(); const cl = mot === 'BAR' && Math.sin(t * 2.1) > .93 ? .35 : 1; x.globalCompositeOperation = 'screen'; halo(x, 0, h / 2 - 4, h * .85, coul, .5 * cl); x.globalCompositeOperation = 'source-over'; x.strokeStyle = `rgba(${coul},${cl})`; x.lineWidth = 1; x.beginPath(); x.roundRect(-6.500, -2.500, 13, h - 3, 2); x.stroke(); x.fillStyle = `rgba(255,236,244,${cl})`; x.shadowColor = `rgba(${coul},1)`; x.shadowBlur = 6; x.font = '11px "AvenirNextCondensed-Bold","Avenir Next Condensed",sans-serif'; x.textAlign = 'center'; [...mot].forEach((l, i) => x.fillText(l, 0, 9 + i * 11)); x.restore(); }
    for (const z of [12.6, 9.2, 6.5, 4.6]) for (const g of [-1, 1]) { const [a, b] = pt(g * 1.66, 0, z), h = W * 1.75 / z * F, noir = css(mix(mix(c[0], [0,0,0], .45), c[1], Math.min(.5, z * .042))), im = img['p' + z + g] ??= (() => { const p = couche(h, h * 1.62, y => { y.fillStyle = y.strokeStyle = noir; palmier(y, h * .5, h * 1.62, h * 1.30, -g * h * (.03 + .05 * hasard(z)), h / 236, z + g); }), q = teinter(p, lis); return couche(h, h * 1.62, y => { y.globalAlpha = .8; y.drawImage(q, -g * .8, -.5, h, h * 1.62); y.globalAlpha = 1; y.drawImage(p, 0, 0, h, h * 1.62); }); })(); x.drawImage(im, a - h * .5, b - h * 1.62, h, h * 1.62); }
    const l = [], pe = [[196,52,96], [70,64,150], [226,120,70]]; for (let i = 0; i < 3; i++) { l.push([.70, 3.4 + (t * .62 + i * 3.9) % 11.4, 0, pe[i]]); l.push([-.70, 14.2 - (t * .9 + i * 3.7 + 1.5) % 11.4, 1, pe[(i + 1) % 3]]); }
    for (const [X, z, arr, coul] of l.sort((a, b) => b[1] - a[1])) { const [a, b] = pt(X, 0, z), e = W * F / z * .0098, op = Math.min(1, Math.max(0, (z - 3.5) / .3), Math.max(0, (14.2 - z) / .8)); if (op <= 0) continue; const co = arr ? '255,234,196' : '255,48,84'; x.save(); x.globalAlpha = op; x.translate(a, b); x.scale(e, e); x.globalCompositeOperation = 'screen'; for (const d of [-22, 22]) { const r = x.createLinearGradient(0, 0, 0, 74); r.addColorStop(0, `rgba(${co},.55)`); r.addColorStop(1, `rgba(${co},0)`); x.fillStyle = r; x.fillRect(d - 5 + Math.sin(t * 4 + d) * .6, 2, 10, 72); } x.globalCompositeOperation = 'source-over'; bolide(x, arr, mix(mix(coul, c[1], .35), [0,0,0], arr ? .45 : .3), mix(c[2], c[1], arr ? .75 : .35)); x.globalCompositeOperation = 'screen'; for (const d of [-22, 22]) halo(x, d, -15.500, arr ? 30 : 17, co, arr ? .8 : .6); x.restore(); } } };
return { occupe: () => !!attente, changer() { rate = ''; if (vue) dessiner(); } }; })();

// ---------- le choix, dans Réglages : la feuille s'ouvre sur l'accueil, pour voir le décor changer en vrai
const lieuActuel = () => LIEUX[(reel || db).lieu] ? (reel || db).lieu : 'plage';
const GL = {
  decor() { if (reel) return pasIci(); fermer(); menu(); document.body.classList.add('essaie'); feuille(`<h2>Décor</h2><p class="doux">La couleur suit ta séance.</p><div class="vignettes">${Object.entries(LIEUX).map(([v, t]) => `<button class="${v === lieuActuel() ? 'on' : ''}" data-a="lieu" data-v="${v}" aria-pressed="${v === lieuActuel()}"><img src="vignette-${v}.jpg" alt="" width="74" height="106">${t}</button>`).join('')}</div><button class="principal" data-a="fermer">C’est bon</button>`, () => setTimeout(() => { if (!$('body.ouvert .vignettes')) document.body.classList.remove('essaie'); }, 220)); const z = $('.vignettes'), b = $('.vignettes .on'); z.scrollLeft = b.offsetLeft - (z.clientWidth - b.offsetWidth) / 2; },
  lieu(v) { if (!LIEUX[v]) return; db.lieu = v; garder(); $$('.vignettes button').forEach(b => { const on = b.dataset.v === v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); Decors.changer(); },
};
