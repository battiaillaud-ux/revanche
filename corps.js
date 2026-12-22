// Le corps en 3D, sculpté par la puce graphique. m[] = travail de chaque muscle, de 0 à 1.
const MUSCLES = ['pecs', 'epaules', 'biceps', 'triceps', 'avant-bras', 'dos', 'quadriceps', 'ischios', 'fessiers', 'adducteurs', 'mollets'];
const NOM_MUSCLE = { pecs: 'Pecs', epaules: 'Épaules', biceps: 'Biceps', triceps: 'Triceps', 'avant-bras': 'Avant-bras', dos: 'Dos', quadriceps: 'Cuisses avant', ischios: 'Cuisses arrière', fessiers: 'Fessiers', adducteurs: 'Adducteurs', mollets: 'Mollets' };
// Chaque muscle est un faisceau de fuseaux tendus entre ses vraies attaches, avec le sens de ses fibres.
let pinceauCorps; const peintCorps = (...a) => (pinceauCorps ??= pinceau(BRUIT + `
uniform vec2 dim;uniform float a,vise,T;uniform float m[11];
float id,hd,D;vec3 fq;float fh;
float sm(float x,float y,float k){float h=max(k-abs(x-y),0.)/k;return min(x,y)-h*h*k*.25;}
float cap(vec3 p,vec3 a,vec3 b,float r1,float r2){vec3 q=p-a,d=b-a;float h=clamp(dot(q,d)/dot(d,d),0.,1.);return length(q-d*h)-mix(r1,r2,h);}
vec3 rz(vec3 p,float t){float c=cos(t),s=sin(t);return vec3(c*p.x+s*p.y,-s*p.x+c*p.y,p.z);}
vec3 rx(vec3 p,float t){float c=cos(t),s=sin(t);return vec3(p.x,c*p.y+s*p.z,-s*p.y+c*p.z);}
float el(vec3 p,vec3 r){float k=length(p/r);return k<.001?-min(r.x,min(r.y,r.z)):k*(k-1.)/length(p/(r*r));}
void os(float n,float k){D=sm(D,n,k);}
// fuseau : attaches a et b, épaisseur r, galbe g (<1 : ventre du muscle vers a)
void fu(float i,vec3 p,vec3 a,vec3 b,float r,float g,float k){vec3 d=b-a,q=p-a;float h=clamp(dot(q,d)/dot(d,d),0.,1.),u=pow(h,g);q-=d*h;
  float n=(length(q)-r*(.16+.84*pow(4.*u*(1.-u),.72)))*.86;if(n<hd){hd=n;id=i;fq=q;fh=h;}D=sm(D,n,k);}
// nappe : muscle large et plat, fibres le long de x tourné
void na(float i,vec3 q,vec3 r,float k){float n=el(q,r);if(n<hd){hd=n;id=i;fq=q.zyx*.6;fh=.5+q.x/r.x*.35;}D=sm(D,n,k);}
void tronc(vec3 p){
  // crâne et visage
  os(el(p-vec3(0,.79,-.008),vec3(.071,.088,.089)),.01);os(el(p-vec3(0,.735,.026),vec3(.055,.07,.058)),.04);os(el(p-vec3(0,.687,.05),vec3(.029,.02,.026)),.03);os(cap(p,vec3(.05,.738,.0),vec3(.026,.694,.042),.017,.015),.03);
  os(cap(p,vec3(.012,.797,.077),vec3(.046,.794,.062),.009,.008),.022);os(cap(p,vec3(0,.786,.082),vec3(0,.752,.097),.0065,.0105),.014);os(el(p-vec3(.043,.752,.058),vec3(.018,.012,.016)),.026);
  os(cap(p,vec3(0,.7235,.0835),vec3(.017,.722,.075),.0058,.004),.01);D=-sm(-D,el(p-vec3(.028,.777,.088),vec3(.017,.0095,.014)),.014);
  os(el(rz(p-vec3(.071,.762,-.012),-.12),vec3(.008,.025,.016)),.008);
  // cheveux courts
  os(el(p-vec3(0,.808,-.016),vec3(.0745,.083,.088))+.0016*n2(p.xz*260.)+max(0.,.6*(p.z*.75+.812-p.y)),.006);
  // cou
  os(cap(p,vec3(0,.56,-.022),vec3(0,.7,-.004),.052,.05),.03);os(cap(p,vec3(.012,.542,.052),vec3(.056,.715,-.012),.0115,.017),.016);os(el(p-vec3(0,.655,.044),vec3(.013,.017,.014)),.022);
  // cage, taille, bassin
  os(el(p-vec3(0,.385,-.008),vec3(.142,.19,.098)),.04);os(el(p-vec3(0,.14,.0),vec3(.112,.2,.074)),.07);os(el(p-vec3(0,-.02,-.006),vec3(.132,.098,.084)),.06);
  os(cap(p,vec3(.02,.532,.056),vec3(.165,.546,.018),.0115,.0095),.016);
  // abdominaux : quatre étages, resserrés vers le bas
  for(int i=0;i<4;i++){float f=float(i);os(el(p-vec3(.031-f*.0015,.292-f*.066-step(2.5,f)*.02,.0835-f*.0035),vec3(.0335-f*.002,.0365+step(2.5,f)*.022,.0145)),.016);}
  // obliques et dentelé
  for(int i=0;i<4;i++){float f=float(i);vec3 A=vec3(.142-f*.004,.35-f*.043,.034-f*.004),B=vec3(.098-f*.002,.312-f*.045,.078-f*.003);os(cap(p,A-vec3(.006,0,.002),B-vec3(.003,0,.003),.0105,.005),.022);}
  os(el(rz(p-vec3(.104,.1,.03),.22),vec3(.026,.1,.05)),.022);os(cap(p,vec3(.128,.03,.045),vec3(.03,-.085,.07),.012,.007),.016);
  // dos : nappes larges, fibres vers l'épaule
  os(cap(p,vec3(0,.6,-.022),vec3(.165,.538,-.014),.05,.032),.03);
  na(5.,rz(p-vec3(.062,.455,-.058),-.42),vec3(.078,.14,.036),.03);na(5.,rz(p-vec3(.093,.29,-.043),-.3),vec3(.062,.175,.044),.03);
  fu(5.,p,vec3(.012,.69,-.044),vec3(.17,.548,-.022),.029,1.15,.03);fu(5.,p,vec3(.008,.6,-.07),vec3(.178,.535,-.042),.031,1.1,.028);fu(5.,p,vec3(.006,.53,-.088),vec3(.17,.52,-.058),.027,.9,.024);fu(5.,p,vec3(.005,.45,-.09),vec3(.14,.505,-.07),.024,.9,.022);fu(5.,p,vec3(.004,.35,-.085),vec3(.1,.485,-.08),.023,1.1,.02);
  fu(5.,p,vec3(.06,.43,-.084),vec3(.198,.476,-.044),.027,.9,.016);fu(5.,p,vec3(.09,.375,-.08),vec3(.198,.44,-.034),.024,.9,.016);
  fu(5.,p,vec3(.02,.31,-.078),vec3(.186,.42,-.03),.036,1.1,.026);fu(5.,p,vec3(.02,.235,-.072),vec3(.182,.415,-.026),.038,1.25,.026);fu(5.,p,vec3(.03,.16,-.064),vec3(.176,.41,-.02),.04,1.35,.026);fu(5.,p,vec3(.06,.09,-.05),vec3(.17,.4,-.012),.04,1.5,.026);fu(5.,p,vec3(.1,.13,-.03),vec3(.164,.39,.0),.03,1.4,.022);
  fu(5.,p,vec3(.026,-.01,-.068),vec3(.024,.27,-.078),.023,.6,.02);
  // pectoral : quatre faisceaux en éventail vers l'humérus
  vec3 I=vec3(.204,.432,.026);na(0.,rz(p-vec3(.094,.452,.053),.1),vec3(.092,.071,.041),.022);
  fu(0.,p,vec3(.05,.522,.056),I,.027,.95,.02);fu(0.,p,vec3(.014,.488,.076),I,.03,.85,.018);fu(0.,p,vec3(.012,.445,.083),I+vec3(0,-.006,0),.032,.8,.018);fu(0.,p,vec3(.02,.408,.083),I+vec3(-.002,-.014,0),.029,.75,.018);
  // deltoïde : avant, côté, arrière
  os(el(p-vec3(.192,.492,-.004),vec3(.038,.045,.042)),.03);vec3 J=vec3(.246,.345,.002);fu(1.,p,vec3(.128,.55,.034),J+vec3(-.006,0,.01),.041,.85,.012);fu(1.,p,vec3(.182,.56,-.006),J+vec3(.004,0,0),.045,.8,.01);fu(1.,p,vec3(.14,.545,-.052),J+vec3(-.002,0,-.012),.039,.85,.012);
  // bras
  os(cap(p,vec3(.206,.47,-.002),vec3(.272,.19,-.006),.028,.025),.02);
  fu(2.,p,vec3(.206,.455,.026),vec3(.276,.185,.016),.037,1.15,.011);fu(2.,p,vec3(.196,.44,.02),vec3(.266,.185,.014),.03,1.15,.009);
  fu(3.,p,vec3(.196,.45,-.034),vec3(.262,.2,-.032),.036,.95,.011);fu(3.,p,vec3(.226,.44,-.03),vec3(.282,.205,-.03),.033,.8,.009);fu(3.,p,vec3(.232,.36,-.012),vec3(.286,.2,-.01),.022,1.,.011);
  // avant-bras et main
  os(cap(p,vec3(.274,.19,-.008),vec3(.319,-.06,.048),.024,.0165),.02);os(el(p-vec3(.274,.196,-.03),vec3(.013,.017,.012)),.016);
  fu(4.,p,vec3(.279,.252,.006),vec3(.327,-.04,.052),.029,.62,.011);fu(4.,p,vec3(.261,.198,.008),vec3(.309,-.045,.054),.031,.62,.011);fu(4.,p,vec3(.284,.196,-.02),vec3(.325,-.045,.036),.028,.62,.01);
  os(el(rx(p-vec3(.323,-.1,.058),-.14),vec3(.0135,.042,.031)),.018);
  for(int i=0;i<4;i++){float f=float(i),z=.035+f*.0155,l=.05+.012*sin(f*1.1+.6);vec3 K=vec3(.325,-.128,z),M=K+vec3(-.005,-l*.62,.004),N=M+vec3(-.013,-l*.5,.006);os(min(cap(p,K,M,.0082,.0076),cap(p,M,N,.0076,.0062)),.007);}
  {vec3 K=vec3(.314,-.082,.084),M=vec3(.304,-.118,.106),N=vec3(.3,-.148,.111);os(min(cap(p,K,M,.0125,.0095),cap(p,M,N,.009,.007)),.014);}
}
void jambes(vec3 p){
  os(cap(p,vec3(.085,-.06,-.004),vec3(.098,-.47,.0),.058,.034),.03);
  // fessiers
  fu(8.,p,vec3(.03,.055,-.066),vec3(.142,-.1,-.026),.058,1.,.026);fu(8.,p,vec3(.02,.0,-.074),vec3(.128,-.15,-.03),.064,.9,.026);fu(8.,p,vec3(.075,.085,-.036),vec3(.15,-.045,.0),.042,.85,.018);
  // quadriceps, couturier
  fu(6.,p,vec3(.098,.02,.046),vec3(.1,-.45,.042),.047,.85,.012);fu(6.,p,vec3(.135,-.03,.01),vec3(.122,-.455,.03),.05,.95,.012);fu(6.,p,vec3(.066,-.17,.034),vec3(.078,-.475,.026),.041,1.75,.011);
  os(cap(p,vec3(.124,.03,.045),vec3(.056,-.3,.026),.008,.009),.012);os(cap(p,vec3(.056,-.3,.026),vec3(.066,-.52,.0),.009,.007),.012);
  fu(9.,p,vec3(.022,-.07,.016),vec3(.062,-.33,.008),.043,.75,.016);fu(9.,p,vec3(.03,-.075,-.022),vec3(.066,-.4,-.006),.044,.75,.016);
  fu(7.,p,vec3(.07,-.1,-.046),vec3(.134,-.51,-.024),.044,1.,.011);fu(7.,p,vec3(.05,-.1,-.046),vec3(.066,-.515,-.026),.042,1.,.011);
  // genou
  os(el(p-vec3(.099,-.487,.036),vec3(.025,.031,.017)),.016);os(cap(p,vec3(.099,-.51,.034),vec3(.101,-.55,.026),.011,.009),.014);
  // jambe et pied
  os(cap(p,vec3(.099,-.48,.0),vec3(.107,-.875,-.016),.035,.021),.02);
  fu(10.,p,vec3(.073,-.485,-.022),vec3(.101,-.79,-.03),.043,.68,.011);fu(10.,p,vec3(.127,-.485,-.022),vec3(.112,-.755,-.03),.039,.66,.011);fu(10.,p,vec3(.107,-.6,-.012),vec3(.107,-.88,-.034),.036,.7,.014);
  os(cap(p,vec3(.118,-.53,.018),vec3(.108,-.84,.006),.021,.011),.014);os(cap(p,vec3(.107,-.8,-.036),vec3(.107,-.9,-.042),.0085,.012),.014);os(el(p-vec3(.127,-.878,-.014),vec3(.009,.012,.012)),.012);os(el(p-vec3(.088,-.872,-.01),vec3(.009,.013,.013)),.012);
  os(cap(p,vec3(.107,-.912,-.036),vec3(.118,-.914,.062),.022,.019),.03);os(cap(p,vec3(.107,-.87,-.004),vec3(.116,-.91,.07),.019,.013),.02);
  for(int i=0;i<5;i++){float f=float(i);vec3 K=vec3(.1+f*.0118,-.924,.078-f*f*.0016);os(cap(p,K,K+vec3(.002,-.002,.03-f*.003),.0095-f*.0007,.0078-f*.0007),.007);}
}
float corps(vec3 p){p.x=abs(p.x);D=1.;hd=.06;id=-1.;fq=vec3(0);fh=0.;if(p.y>-.26)tronc(p);if(p.y<.12)jambes(p);return D;}
vec3 L(vec3 c){return pow(c,vec3(2.2));}
void main(){vec2 u=(gl_FragCoord.xy-.5*dim)/dim.y*2.;float c=cos(a),s=sin(a);gl_FragColor=vec4(0.);
  if(abs(u.x)>.4)return;
  mat3 R=mat3(c,0.,-s,0.,1.,0.,s,0.,c);vec3 o=vec3(u.x,u.y-.03,1.);float t=.62,d=1.,pres=9.;
  for(int i=0;i<84;i++){d=corps(R*(o-vec3(0,0,t)));pres=min(pres,d);if(d<.0006||t>1.42)break;t+=max(d*.82,.0008);}
  float bord=1.-smoothstep(0.,.004,pres);if(t>1.42&&bord<=0.)return;
  vec3 p=R*(o-vec3(0,0,t));corps(p);float mid=id,prox=1.-smoothstep(-.0005,abs(id-5.)<.5?.03:id<.5?.021:abs(id-8.)<.5?.016:.0095,hd),h=fh;vec3 q=fq;
  vec3 n=vec3(0.);for(int i=0;i<4;i++){vec3 e=.5773*(2.*vec3(mod(float((i+3)/2),2.),mod(float(i/2),2.),mod(float(i),2.))-1.);n+=e*corps(p+e*.0014);}n=normalize(n);
  // fibres : on creuse très légèrement la surface dans le sens du muscle
  float tr=dot(q,normalize(cross(n,vec3(.31,.2,.93)*vec3(sign(p.x),1.,1.))+1e-4)),fi=n2(vec2((q.x+q.z*.7)*430.,h*5.))*.6+n2(vec2((q.y-q.x*.6)*380.,h*4.+9.))*.4,ex=prox*smoothstep(.02,.2,h)*(1.-smoothstep(.8,.98,h));
  vec3 w=vec3(c*n.x-s*n.z,n.y,s*n.x+c*n.z);w=normalize(w+vec3(fi-.5,(fi-.5)*.3,0.)*.2*ex);
  float ao=clamp(corps(p+n*.012)/.012,0.,1.)*.42+clamp(corps(p+n*.04)/.04,0.,1.)*.33+clamp(corps(p+n*.09)/.09,0.,1.)*.25;ao=ao*ao*.75+ao*.25;
  vec3 K=normalize(vec3(-.58,.62,.55)),Kl=R*K;float om=1.,st=.012;for(int i=0;i<16;i++){float r=corps(p+n*.004+Kl*st);om=min(om,.5+.5*r/(.055*st+.002));st+=clamp(r,.008,.05);if(st>.4)break;}om=smoothstep(0.,1.,clamp(om,0.,1.));
  float cle=max(dot(w,K),0.)*om,fr=pow(1.-max(w.z,0.),3.),dr=max(dot(w,normalize(vec3(.92,.22,-.2))),0.),ga=max(dot(w,normalize(vec3(-.95,.05,-.28))),0.),av=max(w.z,0.);
  vec3 hv=normalize(K+vec3(0,0,1));float sp=pow(max(dot(w,hv),0.),46.)*om,sp2=pow(max(dot(w,hv),0.),9.)*om;
  float v=0.,se=0.;for(int i=0;i<11;i++)if(abs(float(i)-mid)<.5){v=m[i];se=1.-step(.5,abs(float(i)-vise));}v*=prox;
  float gr=n2(p.xy*520.+p.z*300.)*.5+n2(p.xy*170.+p.z*90.)*.5;
  float chv=smoothstep(-.004,.006,p.y-(.812+p.z*.62)+.006*n2(p.xy*90.))*step(.7,p.y)*step(abs(p.x),.0765);
  vec3 peau=mix(vec3(.040,.033,.040),vec3(.058,.046,.052),gr);peau=mix(peau,vec3(.008,.007,.010)*(.6+.8*n2(vec2(p.x*600.,p.y*160.+p.z*160.))),chv);vec3 k=peau*(.22+3.1*cle+.32*av)*ao+vec3(.30,.23,.24)*(sp*.5+sp2*.10)*ao*(1.-.75*chv);
  vec3 ch=mix(L(vec3(.44,.07,.2)),mix(L(vec3(.86,.2,.17)),L(vec3(1.,.5,.2)),smoothstep(.45,1.,v)),smoothstep(.08,.6,v))*(.78+.36*fi*ex);
  k=mix(k,ch*(.05+1.9*cle+.17*av)*ao+ch*.12*v*ao+vec3(1.,.68,.5)*(sp*.5+sp2*.1)*ao,smoothstep(0.,.25,v)*.93);
  if(vise>-.5)k*=mix(.34,1.12,se*prox);k+=se*prox*vec3(.9,.45,.25)*(.10+.08*sin(T*5.));
  k+=L(vec3(1.,.5,.3))*(fr*.12+1.9*fr*dr+.34*dr*dr)*ao+L(vec3(.46,.4,.95))*(1.5*fr*ga+.12*ga)*ao;
  k*=.82;k=k*(1.+k*.12)/(1.+k*.62)*1.12;gl_FragColor=vec4(pow(max(k,0.),vec3(1./2.2)),t>1.42?bord:1.);}`))(...a);
