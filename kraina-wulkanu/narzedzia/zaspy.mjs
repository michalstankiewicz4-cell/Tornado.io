/* Zaspy: śnieg, który zamieć odkłada za przeszkodami, na stokach zawietrznych, w zagłębieniach i w falach na otwartej równinie.
   uZs: jak daleko zaszło odkładanie (0–1), ile metrów już stopniało. Kształt jest stały, rośnie jego wysokość; wiatr zawsze wieje wzdłuż uFr.xy */
import './bagno.mjs'; import { PARTS as P } from './pogoda.mjs'; import { R } from './port.mjs'; const r = (k, a, b, n = 1) => { P[k] = R(P[k], a, b, n); };
P.zaspy = `
/* fale śniegu: łagodny stok od strony wiatru, stromy po zawietrznej; do ok. 0,8 m wysokości co kilkanaście metrów, płatami */
float zaR(vec2 p,float e){ vec2 W=uFr.xy; float s=dot(p,W),c=p.y*W.x-p.x*W.y; vec4 A=textureLod(uD,vec3(c/230.,s/900.,6.),max(log2(e*2.2),2.)),B=textureLod(uD,vec3(s/520.+.3,c/260.,6.),max(log2(e*2.),2.5)),C=textureLod(uD,vec3(s/33.,c/6.7,6.),max(log2(e*76.),0.)); float t=fract(s/17.+3.4*A.g); float f=t<.74?smoothstep(0.,.74,t):1.-smoothstep(.74,1.,t); return .85*f*smoothstep(.40,.60,B.g*.8+A.g*.2)+.05*C.g; }
/* gdzie śnieg się odkłada: x: ile zostaje z fal (mniej na stoku nawietrznym i stromym), y: odkład za przełamaniem terenu i w zagłębieniu [m] */
vec2 zaL(vec2 p){ if(inn(p)<.5) return vec2(0.); vec3 n=nrmOf(textureLod(uN,iu(p),1.)); vec2 g=-n.xy/max(n.z,.05); float sl=length(g),gw=dot(g,uFr.xy); float st=1.-smoothstep(.62,.95,sl); float zh=tl(uH,iu(p),2.); float k=(tl(uH,iu(p+vec2(38.,0.)),2.)+tl(uH,iu(p-vec2(38.,0.)),2.)+tl(uH,iu(p+vec2(0.,38.)),2.)+tl(uH,iu(p-vec2(0.,38.)),2.))*.25-zh; float wn=1.-.85*smoothstep(.04,.28,gw); vec4 rb=rvB(p); float w=st*(1.-osM(p))*smoothstep(1.2,2.6,rb.x)*smoothstep(uMz.y+2.,uMz.y+6.,zh); return vec2(w*wn,w*(1.0*smoothstep(.03,.34,-gw)+.9*smoothstep(.15,2.2,k))); }
/* grubość zaspy [m] */
float zaG(vec2 q,float f){ return max(uZs.x*(q.x*f+q.y*smoothstep(.0,.8,uZs.x+.2))-uZs.y,0.); }
float zaH(vec2 p){ return zaG(zaL(p),zaR(p,.5)); }
/* wysokość gruntu tak dokładna jak najdrobniejsza siatka terenu; pyta o nią kamera (src/grunt.js) */
float grZ(vec2 p){ float z=hgt(p,-3.); z+=skR(p,-3.); if(osM(p)>0.) z=osH(p,z); vec4 uq=usQ(p); if(usI(uq)) z=usH(p,uq,usB(p,uq)); z+=rzH(p); z=rvH(p,z); z=zbH(p,z); if(uZs.x>0.) z+=zaH(p); return z; }
`;
/* miejsca odkładania liczy wierzchołek i podaje dalej (pole Z), bo w pikselu ten sam rachunek byłby za ciężki */
r('terenv', 'struct Tv{ vec3 P; float L; vec3 rel; };', 'struct Tv{ vec3 P; float L; vec3 rel; vec3 Z; };');
r('terenv', 'z=zbH(p,z); z-=fa', 'z=zbH(p,z); vec3 zl=vec3(0.); if(uZs.x>0.){ float zd=1.-smoothstep(1100.,1700.,d); if(zd>0.){ vec2 zm=zaL(p)*zd; float f0=zaR(p,.5),ze=max(cell*.5,.6); zl=vec3(zaG(zm,f0),vec2(zaR(p+vec2(ze,0.),.5)-f0,zaR(p+vec2(0.,ze),.5)-f0)/ze*uZs.x*zm.x); z+=zl.x; } } z-=fa');
r('terenv', 'Tv r_; r_.P=vec3(p,z); r_.L=length(vec3(e,z-uO.z)); r_.rel=vec3(e,z-dot(e,e)/12742000.-uO.z); return r_; }\nTv wodaV', 'Tv r_; r_.P=vec3(p,z); r_.L=length(vec3(e,z-uO.z)); r_.rel=vec3(e,z-dot(e,e)/12742000.-uO.z); r_.Z=zl; return r_; }\nTv wodaV');
r('terenf', 'vec4 terenF(vec3 vP,float vL){', 'vec4 terenF(vec3 vP,float vL,vec3 vZ){');
/* na zaspie śnieg leży także tam, gdzie wokół już stopniał */
r('terenf', 'if(uSg>.03&&m.snow>.01){', `if(vZ.x>0.){ float k=smoothstep(.012,.07,vZ.x); vec3 n0=nrmOf(nm); m.n=normalize(mix(m.n,normalize(n0+vec3(-vZ.yz*n0.z,0.)),k)); m.a=mix(m.a,vec3(.86,.885,.93),k); m.snow=max(m.snow,k); m.wet*=1.-k; }
 if(uSg>.03&&m.snow>.01){`);
/* ogon zaspy za głazem: ta sama lista głazów (uSh = 2), siatka aV: x wzdłuż wiatru 0–1, y w poprzek */
r('glazy', 'float a=k.x*6.283,t=k.y*1.2-.6;', `if(uSh>1.5){ float zs0=uSg*(1.+.6*smoothstep(900.,2400.,z)); float hr=s*(.30+.34*k.w)-zs0; if(hr<.10||sl>.65) return r_; float Hh=min(hr*.66,1.3)*smoothstep(0.,.75,uZs.x)-uZs.y; if(Hh<.03) return r_; float Ld=s*(1.8+5.2*uZs.x),u=aV.x,w=aV.y; vec2 W=uFr.xy,Wp=vec2(-uFr.y,uFr.x); float ww=s*(.98-.62*u*u); vec2 q=p+W*(u*Ld-s*.25)+Wp*w*ww; float cw=(1.-w*w)*(1.-w*w); float pu=(1.-smoothstep(.0,1.,u))*smoothstep(-.10,.14,u),pd_=(1.-smoothstep(.0,1.,u+.03))*smoothstep(-.10,.14,u+.03); r_.P=vec3(q,hgt(q,0.)+skR(q,-3.)+zaH(q)+Hh*pu*cw-.05*step(.99,max(abs(w),u))); vec2 gd=W*((pd_-pu)/.03*Hh*cw/Ld)+Wp*(-4.*w*(1.-w*w)*Hh*pu/ww); r_.N=normalize(n+vec3(-gd,0.)); r_.C=vec3(.86,.885,.93); r_.S=s; r_.W=1.; vec2 e=r_.P.xy-uO.xy; r_.rel=vec3(e,r_.P.z-dot(e,e)/12742000.-uO.z); return r_; }
  float a=k.x*6.283,t=k.y*1.2-.6;`);
P.glazy += `
vec4 zasF(vec3 vP,vec3 vN){ vec3 v=normalize(uO-vP),n=normalize(vN); vec4 t=texture(uD,vec3(vP.xy/2.3,3.)),t2=texture(uD,vec3(vP.xy/9.,0.)); n=normalize(n+vec3((t.rg*2.-1.)*.05+(t2.rg*2.-1.)*.05,0.)); float nl=max(dot(n,uKs),0.),sh=sunSh(vP+vec3(0.,0.,2.5)); vec3 a=vec3(.86,.885,.93)*(.96+.08*t.b); vec3 E=sunT(vP.z)*nl*sh; vec3 Ek=irr(vP.z)*(.62+.38*n.z)+vec3(.017,.024,.036)*(.5+.5*n.z); vec3 h=normalize(v+uKs); return vec4(a/PI*(E+Ek)+E*pow(max(dot(n,h),0.),24.)*.02,1.); }
`;
/* ---------- kręgi od kropel na kałużach: każda kropla robi jeden rozchodzący się pierścień fal ----------
   Kafel 2,4 x 2,4 m liczony co klatkę do ósmej warstwy uD, gdy pada (src/mapy.js, kregi); teren tylko go czyta */
P.kafelki += `
vec4 kgT(vec2 u){ vec2 p=u*2.4; vec2 g=vec2(0.); for(int i=0;i<4;i++){ float fi=float(i),n=i==0?12.:i==1?9.:i==2?7.:5.; float c=2.4/n; vec2 q=p/c,ic=floor(q); float w=hs(ic,301.+fi),T=.62+.25*fi; float t=uTm/T+w,k=floor(t),f=t-k; vec2 j=h22(ic,310.+fi*7.+mod(k,97.)); if(fract(j.x*7.7+j.y*3.3)>uOp.x*1.15) continue; vec2 e=(fract(q)-.5-(j-.5)*.35)*c; float d=length(e)+1e-4; float x=(d-f*c*.34)/(.008+.006*f); g+=e/d*cos(x*1.9)*exp(-x*x*.55)*(1.-f)*(1.-f); } return vec4(g*.5+.5,0.,1.); }
`;
r('terenf', 'if(uMk>.01||uKl>.01){ float Fw=.02+.98*pow(1.-clamp(dot(v,m.n),0.,1.),5.); c=mix(c,(irr(P.z)*.33+vec3(.003,.004,.006)),Fw*max(pd,.10*wm*(1.-m.snow))); }',
	'if(uMk>.01||uKl>.01){ vec3 nk=m.n; float kj=1.; if(pd>.05&&uOp.x>.02&&uZi.x>0.){ vec2 g=(textureLod(uD,vec3(P.xy/2.4,7.),0.).rg*2.-1.)*.95*pd*(1.-smoothstep(.007,.022,fp)); nk=normalize(vec3(m.n.xy-g,m.n.z)); kj=clamp(1.+3.2*(reflect(-v,m.n).z-reflect(-v,nk).z),.35,1.9); } float Fw=.02+.98*pow(1.-clamp(dot(v,nk),0.,1.),5.); c=mix(c,(irr(P.z)*.33+vec3(.003,.004,.006))*kj,Fw*max(pd,.10*wm*(1.-m.snow))); }');
