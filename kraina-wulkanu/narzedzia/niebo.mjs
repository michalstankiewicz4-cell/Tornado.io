// Etap 4: gwiazdy z katalogu, Droga Mleczna na swoim miejscu, zorza, meteory, zacmienia
import { PARTS as P } from './wiry.mjs'; import { R } from './port.mjs';
const r=(k,a,b,n=1)=>{ P[k]=R(P[k],a,b,n); };
/* ---------- zacmienie Slonca: gasnie takze swiatlo nieba ---------- */
r('atmosfera','vec3 irr0(float z){ vec3 q=irt(uSun.z,z);','vec3 irr0(float z){ vec3 q=irt(uSun.z,z)*uEc;');
r('atmosfera','if(uMo.y>0.){ float m2=dot(p,uKs)/r','S*=uEc; if(uMo.y>0.){ float m2=dot(p,uKs)/r');
r('atmosfera','q=mix(q,g,uOv); } return q; }','q=mix(q,g,uOv); } if(uZo.x>.002) q+=vec3(.12,.80,.34)*uZo.x*.0030*(1.-.9*uOv); return q; }');
/* ---------- zorza: zaslony wzdluz linii pola, od 95 do 280 km; p w km ---------- */
P.zorza=`
float zoB(vec2 p){ vec2 w=textureLod(uD,vec3(p/1250.+uTm*.00006,6.),0.).gb-.5; float s=p.y/118.+w.x*3.1+.40*sin(p.x/170.+uTm*.013+w.y*7.)+uTm*.0007; float c=abs(fract(s)-.5); float id=floor(s); float rv=textureLod(uD,vec3(p.x/52.+w.y*1.7+uTm*.0016,id*.37+uTm*.0009,6.),0.).r; float rw=textureLod(uD,vec3(p.x/310.-uTm*.0007,id*.19+.4,6.),0.).g; float ak=smoothstep(.40,.66,rw+.10*(h2(vec2(id,3.))-.5)); return (exp(-c*c*1500.)+.20*exp(-c*c*90.))*(.38+1.35*smoothstep(.34,.78,rv))*ak; }
vec3 zorza(vec3 d,float jt,int n){ vec3 a=vec3(0.); float N=float(n); vec3 o=vec3(0.,0.,1.+max(uO.z,0.)*1e-3/RE); float hp=94.; for(int i=0;i<n;i++){ float x=(float(i)+jt)/N; float h=94.+190.*x*x; float dh=(h-hp)+380.*x/N*.5; hp=h; float t=sph(o,d,1.+h/RE).y*RE; if(t<=0.||t>2600.) continue; vec2 p=uO.xy*1e-3+d.xy*t; float env=smoothstep(-260.,40.,p.y)*smoothstep(1900.,900.,p.y); if(env<=0.) continue; float b=zoB(p)*env; float g=smoothstep(97.,107.,h)*exp(-max(h-107.,0.)/24.); float rd=smoothstep(125.,200.,h)*exp(-max(h-215.,0.)/45.); float vi=smoothstep(93.,96.,h)*smoothstep(104.,98.,h); a+=(vec3(.13,1.,.36)*g+vec3(1.,.10,.13)*rd*.19*uZo.y+vec3(.75,.22,.95)*vi*.55*uZo.y)*b*dh; } float cm=max(d.z,.10); return a*uZo.x*.00105/sqrt(cm)*smoothstep(.01,.10,d.z); }`;
{ const a='float A=1.-T;'; r('pogoda',a,'if(uZo.x>.002&&ds>9e5&&T>.02) L+=T*zorza(d,jt,30); float A=1.-T;'); }
r('pogoda','&&uGr.w<=0.&&uWn.x<=0.) return r_;','&&uGr.w<=0.&&uWn.x<=0.&&uZo.x<=.002) return r_;'); r('pogoda','if(v.a<=.001) return col;','if(v.a<=.001&&v.g<=1e-6) return col;');
r('zlozenie','||uGr.w>0.||uWn.x>0.)','||uGr.w>0.||uWn.x>0.||uZo.x>.002)');
r('woda','rc=air(r,3e5,12,0.).L;','rc=air(r,3e5,12,0.).L; if(uZo.x>.002) rc+=zorza(r,.5,9);');
/* ---------- gwiazdy: z siatki sceny (tam, gdzie nic ich nie zaslania); tlo to tylko Droga Mleczna ---------- */
{ const z=P.zlozenie, i=z.indexOf('float n=star(dg)*'), j=z.indexOf('float sd=',i); if(i<0||j<0) R('','brak gwiazd','');
P.zlozenie=z.slice(0,i)+`{ float b=dot(dg,vec3(-.8677,-.1981,.4560)),l=dot(dg,vec3(-.0549,-.8734,-.4838)); float c1=fb(dg.xy*6.+dg.z*3.+4.),c2=fb(dg.yz*15.+dg.x*5.); float w=.135+.10*max(l,0.); float mw=exp(-b*b/(w*w))*(.42+.75*smoothstep(-.4,1.,l))*(.35+1.1*c1); float ry=smoothstep(.055,.0,abs(b+.020*(c2-.5)*3.))*smoothstep(.36,.62,c2*.6+c1*.4)*smoothstep(-.3,.5,l); mw*=1.-.78*ry; S+=vec3(.0058,.0054,.0058)*mw*uNb; S+=vec3(.0030,.0023,.0015)*exp(-b*b*260.)*smoothstep(.90,1.,l)*uNb*(1.-.6*ry); }
 if(uMe0.w>0.){ vec3 ab=uMe0.xyz-uMe1.xyz; float h=clamp(dot(d-uMe1.xyz,ab)/max(dot(ab,ab),1e-7),0.,1.); float x=length(d-uMe1.xyz-ab*h)/(uPix*(.42+.38*h)); S+=mix(vec3(.45,.85,.55),vec3(1.,.95,.85),h)*uMe0.w*.55*h*h*exp(-x*x)*uNb; }
 `+z.slice(j); }
r('zlozenie','/.00452;','/uMr;');
r('zlozenie','S=vec3(1.,.96,.88)*(','float su_=length(d+uSun); vec3 cie_=mix(vec3(.34,.075,.030)*.20*(.35+.65*smoothstep(.0,.0122,su_)),vec3(mix(.25,1.,smoothstep(.0124,.0215,su_))),smoothstep(.0114,.0128,su_)); S=cie_*vec3(1.,.96,.88)*(');
r('zlozenie','smoothstep(.00490,.00440,length(d-uSun));',`smoothstep(.00490,.00440,length(d-uSun))*smoothstep(.985,1.006,length(d-uMd)/uMr); if(uEc<.30){ vec3 e1=normalize(cross(uSun,vec3(0.,0.,1.))),e2=cross(e1,uSun); vec2 q=vec2(dot(d,e1),dot(d,e2))/.00465; float rs=length(q); if(rs<16.){ float an=atan(q.y,q.x); float sm_=.55+.9*fb(vec2(an*1.9+3.,rs*.10+1.))+.35*fb(vec2(an*7.,rs*.22)); float eq=.75+.45*pow(abs(cos(an-.4)),2.); float k=smoothstep(.985,1.01,length(d-uMd)/uMr)*smoothstep(.030,.004,uEc); float co=1.1*exp(-max(rs-1.,0.)*3.2)+.20*exp(-max(rs-1.,0.)*.95)*sm_*eq+.030/(1.+rs*rs)*sm_*eq*smoothstep(16.,8.,rs); S+=vec3(.92,.95,1.)*co*.16*k+vec3(1.,.22,.30)*.55*smoothstep(1.035,1.0,rs)*k*smoothstep(.45,.75,fb(vec2(an*5.,2.))); } }`);
r('zlozenie','S*=step(-.02,d.z+.05);','S*=step(-.02,d.z+.05); { vec4 q=texelFetch(uSc,px,0); S=S*(1.-q.a)+q.rgb; L*=1.-.92*q.a; } if(uEc<.20) L+=vec3(1.,.52,.24)*.0050*exp(-max(d.z,0.)*7.)*smoothstep(.10,.004,uEc);');
P.zlozenie=P.zlozenie.replace('col+=tc*sunT(1500.)*.028*uTe','col+=tc*sunT(1500.)*.044*uTe');
/* gwiazda: a = kierunek w ukladzie rownikowym i jasnosc, b = barwa i faza migotania */
P.gwiazdy=`struct Sg{ vec4 kl; vec2 Q; vec3 C; };
Sg gwV(vec2 q,vec4 a,vec4 b){ Sg r_; r_.kl=vec4(2.,2.,2.,1.); r_.Q=q; r_.C=vec3(0.); if(uNb<=.01) return r_; vec3 d=a.xyz*uGw; if(d.z<-.12||dot(d,uMd)>.99997) return r_; vec4 g=uVP*vec4(d*1000.,1.); if(g.w<=0.) return r_; float f=a.w; float px=1.15+1.25*pow(f,.32); float mg=1.+.38*sin(uTm*(5.+9.*b.w)+b.w*90.)*sin(uTm*3.3+b.w*41.)*smoothstep(.75,.05,d.z); r_.kl=vec4(g.xy+q*px/uRes*2.*g.w,g.w*1e-9,g.w); r_.C=b.rgb*pow(f,.86)*uNb*mg*.62/(px*px)*min(uRes.y/700.+.45,2.2); return r_; }
vec4 gwF(vec2 Q,vec3 C){ float x=dot(Q,Q); if(x>1.) return vec4(0.); return vec4(C*exp(-x*3.4)*2.2,0.); }`;
export { P as PARTS };
