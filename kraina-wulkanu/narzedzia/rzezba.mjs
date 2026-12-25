// Uskoki i pagorki. Mapa 12 m ma juz caly teren; tu dochodzi ostra krawedz uskoku z bliska: powierzchnie obu stron z mapy, przekroj ze wzoru
import './niebo.mjs'; import { PARTS as P } from './pogoda.mjs'; import { R } from './port.mjs'; import { USK, PAG } from '../src/rzezba-dane.js';
const r=(k,a,b,n=1)=>{ P[k]=R(P[k],a,b,n); }, F=(x)=>{ const s=String(+(+x).toFixed(6)); return /[.e]/.test(s)?s:s+'.'; }, v2=(a,b)=>`vec2(${F(a)},${F(b)})`, q=USK.map(([x,y,a,L,T,l,s,w])=>({ x,y,L,T,s,w,c:Math.cos(a*Math.PI/180),n:Math.sin(a*Math.PI/180) }));
P.rzezba=`
float usL(float x,float s){ float i=floor(x),f=x-i; return mix(h2(vec2(i,s)),h2(vec2(i+1.,s)),f)-.5; }
float usF(float u,float s){ return 165.*usL(u/430.,s)+52.*usL(u/118.,s+1.)+9.*usL(u/27.,s+2.)+1.6*usL(u/6.5,s+3.); }
/* najblizszy uskok: odleglosc od linii (+ strona podniesiona), zrzut, ziarno, polozenie wzdluz linii */
vec4 usQ(vec2 p){ vec4 o=vec4(1e3,0.,0.,0.); vec2 d=vec2(0.); float a=0.,b=0.,f=0.; ${q.map(e=>`d=p-${v2(e.x,e.y)}; a=dot(d,${v2(e.c,e.n)}); b=dot(d,${v2(-e.n,e.c)}); if(abs(a)<${F(e.L)}&&abs(b)<230.){ f=b-usF(a,${F(e.s)}); if(abs(f)<abs(o.x)) o=vec4(f,${F(e.T)}*pow(max(1.-a*a/${F(e.L**2)},0.),${F(e.w)}),${F(e.s)},a); }`).join(' ')} return o; }
vec2 usV(float s){ vec2 o=${v2(-q[0].n,q[0].c)}; ${q.slice(1).map(e=>`if(abs(s-${F(e.s)})<.5) o=${v2(-e.n,e.c)};`).join(' ')} return o; }
/* udzial usypiska w zrzucie, szerokosc sciany, szerokosc usypiska */
vec3 usT(vec4 u){ float k=.30+.32*vn(vec2(u.w*.021+3.,u.z)); return vec3(k,.10*u.y+.4,k*u.y/.66); }
/* powierzchnia strony gornej i dolnej, przedluzona pod krawedz */
vec2 usB(vec2 p,vec4 u){ vec3 t=usT(u); vec2 n=usV(u.z); return vec2(hgt(p+n*max(45.-u.x,0.),0.),hgt(p-n*max(u.x+t.y+t.z+30.,0.),0.)); }
float usS(vec2 p,vec4 u){ float e=min(u.y/12.,1.); float x=u.x+e*(4.2*(vn(p/9.)-.5)+1.6*(vn(p/2.6)-.5)+.5*(vn(p/.7)-.5)); vec3 t=usT(u); float c=clamp(-x/t.y,0.,1.); float n=floor(2.5+u.y/14.); c+=.13/n*sin(6.28318*c*n); return x>-t.y?1.-(1.-t.x)*c:t.x*pow(clamp(1.-(-x-t.y)/max(t.z,.1),0.,1.),1.25); }
/* skaly w przyboju pod klifem: komorki 24 m, wysokosc nad dnem */
float skl(vec2 p,vec4 u){ if(abs(u.z-41.)>.5||u.x>-9.||u.x<-98.) return 0.; vec2 g=p/24.; vec2 c=floor(g); float o=0.; for(int j=0;j<3;j++){ for(int i=0;i<3;i++){ vec2 e=c+vec2(float(i)-1.,float(j)-1.); float a=h2(e+3.),b=h2(e*1.7+11.),k=h2(e*2.3+29.); if(k<.52){ vec2 d=p-(e+.25+.5*vec2(a,b))*24.; float r=(3.2+8.*k)*(1.+.55*(vn(p/3.7+a*9.)-.5)+.25*(vn(p/1.3)-.5)); float x=length(d*vec2(1.,1.25))/r; if(x<1.) o=max(o,(2.4+5.4*b)*smoothstep(1.,.62,x)*(.38+.62*(1.-abs(2.*vn(p/4.3+b*7.)-1.))+.30*vn(p/1.4)-.10*x)); } } } return o*smoothstep(-9.,-17.,u.x)*smoothstep(-98.,-84.,u.x)*smoothstep(4.,16.,u.y); }
float usH(vec2 p,vec4 u,vec2 b0){ vec2 b=b0; b.y+=skl(p,u); float s=usS(p,u); float k=smoothstep(.02,.10,s)*smoothstep(.62,.40,s)*min(u.y/12.,1.); return mix(b.y,b.x,s)+k*((vn(p/3.1)-.5)*1.1+(vn(p/1.1)-.5)*.45); }
bool usI(vec4 u){ return u.y>.3&&u.x<47.&&u.x>-100.; }
/* pagorki o miekkich grzbietach: bez skalnej rzezby i z rzadkimi glazami; omija skalna wyspe */
float pgM(vec2 p){ return smoothstep(1.02,.86,length((p-${v2(PAG[0],PAG[1])})/${v2(PAG[2],PAG[3])}))*smoothstep(.95,1.15,length((p-vec2(3950.,23500.))/vec2(3300.,1650.))); }`;
/* teren */
r('terenv','if(osM(p)>0.) z=osH(p,z);','if(osM(p)>0.) z=osH(p,z); float ud=1.-smoothstep(500.,1100.,length(vec3(p-uO.xy,uO.z-800.))); if(ud>0.){ vec4 uq=usQ(p); if(usI(uq)) z=mix(z,usH(p,uq,usB(p,uq)),ud); }');
r('terenv','f*=1.-osM(p);','f*=(1.-osM(p))*(1.-.94*pgM(p));');
r('terenf','Mt m=mat_(P,nm,fp);',`float ud=1.-smoothstep(500.,1100.,vL); vec4 uq=vec4(1e3,0.,0.,0.); vec2 ub=vec2(0.); float us=0.,sU=0.,gU=0.; if(ud>0.){ uq=usQ(P.xy); if(usI(uq)){ ub=usB(P.xy,uq); sU=usS(P.xy,uq); vec3 ut=usT(uq); float dl_=-ut.y-ut.z-28.; if(abs(uq.z-41.)<.5) dl_=-100.; us=ud*smoothstep(47.,38.,uq.x)*smoothstep(dl_,dl_+8.,uq.x); float e=.25+fp*.7; vec2 a1=P.xy+vec2(e,0.),a2=P.xy-vec2(e,0.),a3=P.xy+vec2(0.,e),a4=P.xy-vec2(0.,e); vec2 gn=vec2(usH(a1,usQ(a1),ub)-usH(a2,usQ(a2),ub),usH(a3,usQ(a3),ub)-usH(a4,usQ(a4),ub))/(2.*e);
  vec2 pb=sU>.5?P.xy+usV(uq.z)*max(45.-uq.x,0.):P.xy-usV(uq.z)*max(uq.x+ut.y+ut.z+30.,0.); gn+=vec2(hgt(pb+vec2(9.,0.),0.)-hgt(pb-vec2(9.,0.),0.),hgt(pb+vec2(0.,9.),0.)-hgt(pb-vec2(0.,9.),0.))/18.; gU=length(gn); vec3 nn=normalize(vec3(-gn,1.)); nn=normalize(mix(nrmOf(nm),nn,us)); nm=vec4(sign(nn.xy)*sqrt(abs(nn.xy))*.5+.5,nm.b,nm.a); } } Mt m=mat_(P,nm,fp);`);
r('terenf','vec4 lv=lavaAt(P.xy);',`if(us>0.){ vec2 fu=vec2(uq.w,P.z); vec4 t0=mix(vec4(.5),texture(uD,vec3(fu/3.3,0.)),1.-smoothstep(.04,.2,fp)),t1=mix(vec4(.5),texture(uD,vec3(fu/14.,0.)),1.-smoothstep(.2,.9,fp)),g0=mix(vec4(.5),texture(uD,vec3(P.xy/2.9,1.)),1.-smoothstep(.04,.2,fp)),g1=mix(vec4(.5),texture(uD,vec3(P.xy/11.,1.)),1.-smoothstep(.15,.7,fp));
  float fa=us*smoothstep(.85,1.5,gU)*smoothstep(.0,.6,uq.y-2.); float dp=ub.x-P.z+.9*(vn(vec2(uq.w*.03,uq.z))-.5)+.5*(t1.b-.5); float x=dp/2.4+.8*vn(vec2(dp*.21,uq.z)),i=floor(x),f=x-i; float c0=h2(vec2(i,uq.z+5.)),c1=h2(vec2(i+1.,uq.z+5.)); float w=smoothstep(.80,.98,f); float cc=mix(c0,c1,w); vec3 b=mix(vec3(.335,.240,.165),vec3(.485,.375,.255),smoothstep(.15,.45,cc)); b=mix(b,vec3(.40,.235,.145),smoothstep(.50,.60,cc)*smoothstep(.78,.70,cc)); b=mix(b,vec3(.565,.485,.370),smoothstep(.82,.92,cc)); float zw=h2(vec2(i+floor(w+.5),uq.z+9.)); b*=mix(1.,.55+.9*g0.a,step(.62,zw)); b=mix(b,vec3(.215,.160,.112),smoothstep(1.3,.5,dp)); b*=(.62+.76*(.55*t0.b+.45*t1.b))*(.86+.28*vn(vec2(uq.w*.35,P.z*.05)));
  float ta=us*(1.-smoothstep(.85,1.5,gU))*smoothstep(.015,.09,sU)*smoothstep(.75,.55,sU)*smoothstep(1.,4.,uq.y); vec3 tc=mix(vec3(.36,.275,.190),vec3(.455,.365,.260),g1.b)*(.62+.76*g0.a); float mo=1.-.44*uMk*(1.-m.snow); m.a=mix(m.a,tc*mo,ta*.85); m.a=mix(m.a,b*mo,fa); m.snow*=1.-fa*.9; m.wet=mix(m.wet,.30*uMk,fa); vec3 al=vec3(usV(uq.z).y,-usV(uq.z).x,0.); vec2 g=(t0.rg*2.-1.)*.55+(t1.rg*2.-1.)*.45; m.n=normalize(m.n+fa*(al*g.x+vec3(0.,0.,g.y))*.8+ta*vec3((g0.rg*2.-1.)*.55+(g1.rg*2.-1.)*.3,0.)); }
 vec4 lv=lavaAt(P.xy);`);
r('terenf','if(uSw>.02&&om<=0.){','if(uSw>.02&&om<=0.&&us<.5){');
r('materialy','float rk=smoothstep(.22,.58,sl+.18*(n2-.5));','float pg=pgM(p); float rk=smoothstep(.22,.58,sl+.18*(n2-.5))*(1.-.96*pg);');
r('materialy','pl*=.80+.40*mix(g1.a,.5,.6*far);','if(pg>0.){ float gz=smoothstep(.06,-.05,cv+.06*(n2-.5)); vec3 hc=mix(vec3(.190,.145,.100),vec3(.345,.270,.180),gz); hc=mix(hc,vec3(.330,.205,.125),.75*smoothstep(.50,.66,n1+.25*(r1.a-.5))); hc=mix(hc,vec3(.430,.380,.300),.7*smoothstep(.56,.74,n2*.5+r1.b*.5)*gz); hc*=.72+.56*mix(.5,r1.a,f1); pl=mix(pl,hc,pg*.9); } pl*=.80+.40*mix(g1.a,.5,.6*far);');
/* glazy: nie na scianie, gesto u stop usypiska */
r('glazy','if(h.z>den) return r_;','den*=1.-.8*pgM(p); vec4 uq=usQ(p); bool ui=usI(uq); if(ui&&uq.y>2.){ vec3 ut=usT(uq); float x=(-uq.x-ut.y)/ut.z; if(uq.x<1.5&&x<.12) return r_; float to=smoothstep(.35,.95,x)*smoothstep(1.9,1.1,x); den=mix(den,.88,to); sz*=1.+.7*to; } if(h.z>den) return r_;');
r('glazy','float z=hgt(p,0.);','float z=hgt(p,0.); if(ui) z=usH(p,uq,usB(p,uq));');
r('materialy','vec2 dg=(g0.rg*2.-1.)*.22+(g1.rg*2.-1.)*.05;','vec2 dg=(g0.rg*2.-1.)*.22+(g1.rg*2.-1.)*(.05+.22*pg)+(r1.rg*2.-1.)*.16*pg;');
/* warstwy skalne nie wychodza na zboczach z gleba */
r('materialy','vec3 a=mix(pl,scr,smoothstep(.07,.24,sl));','vec3 a=mix(pl,scr,smoothstep(.07,.24,sl)*(1.-.95*pg));');
r('materialy','smoothstep(.55,.85,sed)*(1.-rk*.6)*.7);','smoothstep(.55,.85,sed)*(1.-rk*.6)*(1.-.95*pg)*.7);');
