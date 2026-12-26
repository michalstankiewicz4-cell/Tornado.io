/* Płynne przejścia: krainy z mapy szczegółowej mają dalszy ciąg na mapie świata (warstwy 3 i 4 mapy krain, liczy je wypiek/przejscia.py) */
import './zbocza.mjs'; import { PARTS as P } from './pogoda.mjs'; import { R } from './port.mjs'; const r = (k, a, b, n = 1) => { P[k] = R(P[k], a, b, n); };
/* Góry poza mapą: grube formy z mapy świata, a drobna rzeźba (poniżej ok. 300 m) z mapy szczegółowej, z miejsca przesuniętego o 11 km na wschód i 30 km na północ; na pasie 1,4 km przy krawędzi jedna przechodzi w drugą */
r('wysokosc', 'float hgt(vec2 p,float l){', `bool zwP(vec2 p){ return p.x>22600.&&p.x<36500.&&p.y>25000.&&p.y<63500.; }
/* miejsce na mapie szczegółowej, z którego bierze się drobna rzeźba: białe wydmy (przesunięcie), kanion (odbicie w x = 24000, z zakrętem), góry; te same wzory w wypiek/przejscia.py */
vec4 zwi(vec2 o){ if(zwP(o)){ if(o.y>44500.){ float n=o.x>26900.?2.:1.; return vec4(o.x-4100.*n,o.y+900.*n,1.,1.); } float d=max(o.x-24000.,0.),t=min(d/10500.,1.); return vec4(o.x-2.*d,o.y+5600.*t*t*(3.-2.*t)+520.*sin(d/1100.),d>0.?-1.:1.,1.); }
  vec2 p=o+vec2(420.*sin(o.y/1900.)+230.*sin(o.y/770.+1.),420.*sin(o.x/1700.+2.)+230.*sin(o.x/810.)); float x=mod(p.x+35576.,28000.),y=mod(p.y+54576.,195904.); return vec4(min(x,28000.-x)-24400.,min(y,195904.-y)-24400.,x<14000.?1.:-1.,y<97952.?1.:-1.); }
float gorA(vec2 p,float w,float k){ if(zwP(p)){ if(p.y>44500.) return (1.-k)*smoothstep(27600.,24800.,p.x)*smoothstep(44500.,45800.,p.y)*smoothstep(63500.,62200.,p.y); return (1.-k)*uCa_l(p); } float g=smoothstep(-8000.,-10000.,p.x); return .9*sqrt(1.-k*k)*smoothstep(mix(1300.,930.,g),mix(1750.,1330.,g),w); }
float gorH(vec2 p,float w,float l,float k){ float A=gorA(p,w,k); if(A<=0.||l>3.6) return 0.; vec2 uv=iu(zwi(p).xy); return A*(tl(uH,uv,max(l,1.))-tl(uH,uv,3.6)); }
float hgt(vec2 p,float l){`);
r('wysokosc', 'if(k<1.) w=tl(uHw,p/WD+.5,max(l-3.32,0.)); if(k<=0.) return w;', 'float dw=0.; if(k<1.){ w=tl(uHw,p/WD+.5,max(l-3.32,0.)); dw=gorH(p,w,l,k); } if(k<=0.) return w+dw;'); r('wysokosc', 'return mix(w,h,k); }', 'return mix(w,h,k)+dw; }');
r('powierzchnia', 'vec4 nmap(vec2 p){', 'float rzO(vec2 p){ float d=600.*(1.-textureLod(uBi,vec3(p/WD+.5,4.),0.).b); float w=78.+24.*sin(p.x/510.+p.y/390.); return smoothstep(w+9.,w-9.,d); } vec2 nG(vec4 c){ vec2 g=c.rg*2.-1.; g*=abs(g); return g/sqrt(max(1.-dot(g,g),.02)); } vec4 nmap(vec2 p){');
r('powierzchnia', 'vec4 c=mix(w,a,k); return c; }', 'vec4 c=a; if(k<1.){ vec2 g=mix(nG(w),nG(a),k); float b=mix(w.b,a.b,k),A=gorA(p,tl(uHw,p/WD+.5,1.),k); if(A>0.){ vec4 q=zwi(p); vec2 u=iu(q.xy); vec4 b1=texture(uN,u),b2=textureLod(uN,u,3.8); vec2 dg=(nG(b1)-nG(b2))*q.zw; if(q.z<0.&&zwP(p)){ float t=min((p.x-24000.)/10500.,1.); dg.x+=dg.y*(3.2*t*(1.-t)+.4727*cos((p.x-24000.)/1100.)); } g+=A*dg; b+=A*(b1.b-b2.b); } g/=sqrt(1.+dot(g,g)); c=vec4(sign(g)*sqrt(abs(g))*.5+.5,clamp(b,0.,1.),1.); } return c; }');
r('powierzchnia', 'float dune(vec2 p){ float k=inn(p); return texture(uK,iu(p)).b*k; }', 'float dune(vec2 p){ return mix(texture(uBi,vec3(p/WD+.5,3.)).b,texture(uK,iu(p)).b,inn(p)); }');
/* maski krain */
r('materialy', 'float ej; vec4 fl; };', 'float ej; vec4 fl; float rz; };');
r('materialy', 'float k=smoothstep(24600.,25200.,p.y)*inn(p);', 'float i_=inn(p),o_=1.-i_,k=smoothstep(24600.,25200.,p.y)*i_; vec4 w0=texture(uBi,vec3(p/WD+.5,3.)),w1=texture(uBi,vec3(p/WD+.5,4.));');
r('materialy', 'b.ice=a.r;', 'b.ice=a.r+w0.r*o_;'); r('materialy', 'b.ca=c.r;', 'b.ca=c.r+w0.g*o_; b.rz=rzO(p)*o_;'); r('materialy', 'b.fl=texture(uBi,vec3(u,2.));', 'b.fl=mix(vec4(w1.rg,.3,0.),texture(uBi,vec3(u,2.)),i_);');
/* gleby północy: granica z szumu, nie z krawędzi mapy; śnieg i mróz tak samo po obu stronach grzbietu */
r('materialy', 'vec4 os=texture(uK,iu(p)); float sed=mix(.5,os.a,in_),fl=os.g*in_;', 'vec4 os=mix(vec4(1.,0.,0.,.5),texture(uK,iu(zwi(p).xy)),min(1.,1.1*gorA(p,z,0.))); os=mix(os,texture(uK,iu(p)),in_); float sed=os.a,fl=os.g;');
r('materialy', 'if(p.y>24600.&&in_>0.){ Bm B=biom(p);', 'if(p.y>13000.||in_<1.){ Bm B=biom(p);');
r('materialy', 'cold=smoothstep(25000.,37000.,p.y)*in_*smoothstep(-3000.,-7500.,p.x);', 'cold=smoothstep(25000.,37000.,p.y)*smoothstep(104000.,82000.,p.y)*smoothstep(-3000.,-7500.,p.x);');
r('materialy', 'float e=(1.-smoothstep(.05,.16,sl))*smoothstep(-6500.,-3500.,p.x)*in_*(1.-smoothstep(.02,.2,du));', 'float e=(1.-smoothstep(.05,.16,sl))*(1.-smoothstep(.02,.2,du))*(1.-vol)*(1.-.8*pg)*smoothstep(-6800.,-3800.,p.x+4200.*(n1-.47))*smoothstep(-2400.,2400.,p.y-24600.+15000.*(n3-.47)+5000.*(n1-.47))*smoothstep(9000.,-9000.,p.y-88000.+30000.*(n3-.47))*smoothstep(8000.,-8000.,p.x-47000.+34000.*(n3-.47));');
r('materialy', 'float gy=textureLod(uK,iu(p),4.5).b;', 'float gy=mix(textureLod(uBi,vec3(p/WD+.5,3.),2.2).b,textureLod(uK,iu(p),4.5).b,in_);');
r('materialy', 'if(B.ice>.01){', 'if(B.rz>.01){ a=mix(a,vec3(.070,.135,.150),B.rz); wetI=max(wetI,B.rz); d*=1.-B.rz; g3*=1.-B.rz; } if(B.ice>.01){');
/* obrzeża: rozmyty less i ił wokół swoich krain, zerodowana gleba na płaskowyżu lessowym */
r('materialy', 'a=mix(a,so,e*.85*(1.-ch*.5));', '{ vec2 ub=(p-vec2(0.,49152.))/SZ+.5; float sa_=smoothstep(24600.,27000.,p.y)*in_; float al=textureLod(uBi,vec3(ub,1.),6.).g*sa_,ac=textureLod(uBi,vec3(ub,0.),6.).a*sa_; float n_=n2*.55+n1*.65-.60; al=smoothstep(.02,.42,al+n_*.55)*step(.004,al); ac=smoothstep(.02,.42,ac+n_*.55)*step(.004,ac); so=mix(so,vec3(.330,.250,.150)*(.80+.40*g1.a),al*.85); so=mix(so,vec3(.430,.355,.290)*(.80+.40*g1.a),ac*.85); } a=mix(a,so,e*.85*(1.-ch*.5));');
r('materialy', 'vec3 cz=vec3(.085,.062,.045)*(.75+.6*g1.a);', 'vec3 cz=mix(vec3(.085,.062,.045),vec3(.250,.188,.115),.85*smoothstep(.44,.66,n1*.5+n2*.55))*(.75+.6*g1.a);');
r('terenf', 'float ao=mix(1.,texture(uK,iu(P.xy)).r,inn(P.xy));', 'float ao=mix(mix(1.,texture(uK,iu(zwi(P.xy).xy)).r,min(1.,1.1*gorA(P.xy,P.z,0.))),texture(uK,iu(P.xy)).r,inn(P.xy));');
/* plaża poza mapą tylko przy morzu, nie w dolinie rzeki */
r('terenf', 'dune(P.xy)+(1.-inn(P.xy)))', 'dune(P.xy)+(1.-inn(P.xy))*min(1.,2.5*textureLod(uBi,vec3(P.xy/WD+.5,3.),2.5).b))');
/* rzeka poza mapą: odbicie nieba i słońca na barwie terenu */
r('terenf', 'return vec4(c+em,1.); }', 'float ro_=1.-inn(P.xy); if(ro_>0.) ro_*=rzO(P.xy); if(ro_>.01){ float Fr=.02+.98*pow(1.-clamp(v.z,0.,1.),5.); vec3 hr=normalize(v+uKs); c=mix(c,irr(P.z)*vec3(.40,.46,.54),Fr*ro_)+E*sh*pow(max(hr.z,0.),420.)*.5*ro_*max(uKs.z,0.); } return vec4(c+em,1.); }');
