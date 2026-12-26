/* Płaskowyż na wzór Wyżyny Kolorado: teren liczy wypiek/plaskowyz.py, tu jego dalszy ciąg poza mapą szczegółową i barwy warstw */
import './chmury.mjs'; import { PARTS as P } from './pogoda.mjs'; import { R } from './port.mjs'; const r = (k, a, b, n = 1) => { P[k] = R(P[k], a, b, n); };
/* poza mapą: odbicie na północ (y = 73400) i na wschód (x = 24000) z zakrętem; to samo co zwP w wypiek/plaskowyz.py i zwQ w src/kraina.js */
r('wysokosc', 'bool zwP(vec2 p){', `bool zwQ(vec2 p){ return p.x>4500.&&p.x<45500.&&p.y>63500.&&p.y<88000.; }
vec2 zwB(vec2 p){ float a=max(p.y-73400.,0.),t=min(a/11000.,1.); float x=p.x+2300.*t*t*(3.-2.*t)+300.*sin(a/1300.); float b=max(x-24000.,0.),u=min(b/12000.,1.),w=min(b/900.,1.); return vec2(x-2.*b,p.y-2.*a-1500.*u*u*(3.-2.*u)-260.*sin(b/1500.)*w*w*(3.-2.*w)); }
bool zwP(vec2 p){`);
r('wysokosc', 'vec4 zwi(vec2 o){', 'vec4 zwi(vec2 o){ if(zwQ(o)) return vec4(zwB(o),1.,1.);');
r('wysokosc', 'float gorA(vec2 p,float w,float k){', 'float gorA(vec2 p,float w,float k){ if(zwQ(p)) return (1.-k)*smoothstep(4500.,7500.,p.x)*smoothstep(45500.,42000.,p.x)*smoothstep(88000.,84500.,p.y)*smoothstep(63500.,65200.,p.y)*smoothstep(1150.,1500.,length(zwB(p)-vec2(15600.,67200.)));');
r('powierzchnia', 'g+=A*dg;', 'if(zwQ(p)){ vec2 q0=zwB(p),qx=(zwB(p+vec2(20.,0.))-q0)/20.,qy=(zwB(p+vec2(0.,20.))-q0)/20.; dg=vec2(dot(dg,qx),dot(dg,qy)); } g+=A*dg;');
/* maska: warstwa 1 (mapa szczegółowa) i 4 (świat), kanał a */
r('materialy', 'vec4 fl; float rz; };', 'vec4 fl; float rz; float pl; };'); r('materialy', 'b.rz=rzO(p)*o_;', 'b.rz=rzO(p)*o_; b.pl=c.a+w1.a*o_;');
r('materialy', 'struct Mt{', `/* wierzch: naga skała z łukami dawnych wydm, płaty czerwonego piasku */
vec3 plT(vec2 p,float fp,float n1,float n2,vec4 g1){ vec3 c=mix(vec3(.475,.275,.165),vec3(.560,.390,.265),smoothstep(.30,.68,n2)); float w=dot(p,vec2(.86,.51))/27.+4.2*fb(p/140.)+.9*fb(p/21.); float l=vn(vec2(w*2.1,3.)); float nr=1.-smoothstep(.6,5.,fp); c*=1.-.17*smoothstep(.52,.80,l)*nr; c=mix(c,vec3(.60,.475,.36),.45*smoothstep(.56,.70,fb(p/310.+4.))); float sa=smoothstep(.47,.60,fb(p/480.+17.)*.75+.25*n1+.10*(g1.b-.5)); c=mix(c,mix(vec3(.500,.265,.140),vec3(.560,.330,.190),g1.a),sa*.85); return c*(.84+.32*g1.a); }
/* ściany: głębokość pod dawną powierzchnią wybiera warstwę — pokrywa, pionowy klif z czarnymi zaciekami, ceglasty łupek z ławicami; nad nią jasny piaskowiec */
vec3 plS(vec3 P,vec3 n,float sl,float n1,float n2,float tn,float T){ float d=T-P.z+3.*(n2-.5); vec2 tg=normalize(vec2(-n.y,n.x)+1e-4); float u=dot(P.xy,vec2(.71,.70)),v=dot(P.xy,vec2(-.70,.71)); float vr=vn(vec2(u*.060+P.z*.003,v*.060)),v2=vn(vec2(u*.19,v*.19+P.z*.006)); float la=vn(vec2(P.z*.85+2.*n2,n1*4.)),lb=vn(vec2(P.z*.24+n2*2.,n1*3.)); vec3 c;
  if(d<-10.){ c=mix(vec3(.560,.350,.225),vec3(.640,.520,.390),smoothstep(-25.,-120.,d+30.*(n1-.5))); c*=.86+.20*lb+.10*la; c=mix(c,c*vec3(.62,.52,.48),.55*smoothstep(.56,.80,vr)*smoothstep(.5,1.1,sl)); }
  else if(d<17.){ c=vec3(.385,.285,.200)*(.80+.40*la); }
  else if(d<143.){ c=mix(vec3(.440,.170,.080),vec3(.535,.255,.130),smoothstep(.25,.75,lb*.6+.4*n1)); c*=.88+.20*la; float st=smoothstep(.55,.78,vr*.65+.35*v2)*smoothstep(.7,1.4,sl); c=mix(c,vec3(.125,.062,.046),st*.68*smoothstep(150.,40.,d)); c=mix(c,vec3(.60,.34,.20),.35*smoothstep(.70,.90,v2)*smoothstep(.7,1.4,sl)); }
  else { float t=(d-143.)/23.; float f=fract(t+.35*(n1-.5)),b=h2(vec2(floor(t+.35*(n1-.5)),11.)); c=mix(vec3(.300,.098,.060),vec3(.405,.160,.092),b); c=mix(c,vec3(.470,.255,.155),smoothstep(.80,.88,f)*smoothstep(1.,.95,f)*.8); c*=.84+.30*la; c=mix(c,vec3(.450,.215,.120),.55*smoothstep(.40,.15,sl)); }
  return c*mix(1.,.62+.72*tn,.75); }
struct Mt{`);
r('materialy', 'if(B.salt>.01){', '{ float mk=smoothstep(.12,.62,B.pl+.30*(n2-.5)); if(mk>.01){ vec2 qp=p; if(in_<1.&&zwQ(p)) qp=zwB(p); float T=1096.+(qp.x-14000.)*.0011+(qp.y-64000.)*.0042; float fl_=1.-smoothstep(.10,.34,sl); vec3 c=plS(P,n,sl,n1,n2,tn,T); vec3 to=plT(p,fp,n1,n2,g1); float nis=smoothstep(60.,170.,T-z); vec3 pi=mix(vec3(.470,.235,.125),vec3(.545,.315,.185),n2)*(.84+.32*g1.a); c=mix(c,mix(to,pi,nis),fl_*.92); c=mix(c,vec3(.560,.420,.300)*(.8+.4*g1.a),ch*nis*fl_*.7); a=mix(a,c,mk*(1.-.75*B.ej)); g3+=vec3(0.,0.,1.)*mk*smoothstep(.5,1.1,sl)*(vn(vec2(z*.5,n2*5.))-.5)*1.4*f1; } } if(B.salt>.01){');
r('materialy', 'c=mix(c,mix(vec3(.43,.245,.140),vec3(.50,.335,.215),n2)*(.8+.4*g1.a),fl_*.85);', 'c=mix(c,mix(mix(vec3(.43,.245,.140),vec3(.50,.335,.215),n2)*(.8+.4*g1.a),plT(p,fp,n1,n2,g1),.75*smoothstep(1190.,1225.,z)),fl_*.85);');
/* głazy: na płaskich miejscach rzadko, na stokach pod klifami gęsto, w barwie skały */
r('glazy', 'den*=1.-.93*max(A.a,B.g);', 'den=mix(den,.07+.62*smoothstep(.14,.42,sl)*(1.-smoothstep(.95,1.25,sl)),smoothstep(.3,.7,B.a)); den*=1.-.93*max(A.a,B.g);');
r('glazy', '+.02,.45)*(.72+.6*k.x);', '+.02,.45*(1.-.8*smoothstep(.3,.7,textureLod(uBi,vec3((p-vec2(0.,49152.))/SZ+.5,1.),0.).a)*step(24600.,p.y)))*(.72+.6*k.x);');
