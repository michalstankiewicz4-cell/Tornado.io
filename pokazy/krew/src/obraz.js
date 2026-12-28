/* Obraz: samo WebGL 2. Krwinki czerwone to jedna siatka dysku wyginana wielomianem z ruch.js, światło gaśnie w krwi według jej gęstości,
   na końcu cienie przy styku, głębia ostrości i barwa. */
import { R } from './ruch.js';
const WSP = `#version 300 es
precision highp float; precision highp sampler3D;
uniform mat4 uVP; uniform vec3 uC,uCT,uL; uniform vec4 uF; uniform float uPu,uSx,uT,uBok; uniform vec4 uKl; uniform sampler3D uDen;
const float R=${R.toFixed(1)};
vec2 gie(float x){ return vec2(9.*sin(x/70.+uF.x)+5.*sin(x/41.+uF.y),7.*sin(x/83.+uF.z)+4.*sin(x/47.+uF.w)); }
vec2 gid(float x){ return vec2(9./70.*cos(x/70.+uF.x)+5./41.*cos(x/41.+uF.y),7./83.*cos(x/83.+uF.z)+4./47.*cos(x/47.+uF.w)); }
vec3 naS(vec3 p){ return vec3(p.x,p.yz*uPu+gie(p.x)); }
vec3 naN(vec3 n,float x){ return normalize(vec3(n.x-dot(gid(x),n.yz),n.yz)); }
`;
const SWI = `
float h31(vec3 p){ p=fract(p*vec3(.1031,.11369,.13787)); p+=dot(p,p.yzx+19.19); return fract((p.x+p.y)*p.z); }
float sz(vec3 p){ vec3 i=floor(p),f=p-i; f=f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float den(vec3 p){ if(dot(p.yz,p.yz)>R*R) return 0.; return texture(uDen,vec3((p.x+uSx)/240.,p.yz/(2.*R)+.5)).r*1.275; }
/* droga światła przez krew: hemoglobina przepuszcza czerwień, zatrzymuje zieleń i błękit */
vec3 swiatlo(vec3 p){ float t=den(p+uL*2.5)*2.4+den(p+uL*6.)*4.+den(p+uL*11.)*6.+den(p+uL*18.)*8.+den(p+uL*27.)*9.; return vec3(1.75,1.52,1.32)*exp(-t*vec3(.050,.30,.27)); }
vec3 otocz(vec3 p,vec3 n){ float a=den(p+n*3.2)*2.6+den(p+n*7.)*3.4; vec3 g=mix(vec3(.36,.15,.13),vec3(.86,.60,.52),.5+.5*dot(n,uL)); return g*exp(-a*vec3(.16,.42,.40)); }
const vec3 MG=vec3(.60,.155,.105);
vec3 mgla(vec3 c,float d){ float k=uBok>.5?1.-exp(-max(d-58.,0.)/170.):1.-exp(-max(d-9.,0.)/78.); vec3 m=uBok>.5?vec3(.50,.20,.16):MG*(1.+.5*smoothstep(40.,150.,d)); return mix(c,m,k); }
`;
const V_CZ = WSP + `
layout(location=0) in vec3 aD; layout(location=1) in vec4 i0; layout(location=2) in vec4 i1; layout(location=3) in vec4 i2; layout(location=4) in vec4 i3; layout(location=5) in vec4 i4;
out vec3 vP,vN,vT; out float vG; flat out float vS;
void main(){ float t=aD.x*1.5707963,th=aD.y*6.2831853,ro=sin(t),ct=cos(t); float K=3.91/2.75; vec2 q=vec2(cos(th),sin(th))*ro*K; vec3 a0=i1.xyz,a=vec3(i1.w,i2.xy),b=vec3(i2.zw,i3.x),d=i3.yzw,e=i4.xyz;
  float s2=dot(q,q); vec3 S=i0.xyz+a0*s2+a*q.x+b*q.y+d*(q.x*q.x-q.y*q.y)+e*2.*q.x*q.y; vec3 Su=2.*a0*q.x+a+2.*d*q.x+2.*e*q.y,Sv=2.*a0*q.y+b-2.*d*q.y+2.*e*q.x;
  vec3 cr=cross(Su,Sv); float pole=length(cr)/(2.75*2.75); vec3 N0=cr/max(length(cr),1e-4); float ro2=ro*ro,po=.81+7.83*ro2-4.39*ro2*ro2,gr=clamp(1./max(pole,.3),.6,1.5); float h=.5*ct*po*gr,dh=.5*(-ro*po+ct*(15.66*ro-17.56*ro*ro2)*ct)*gr;
  vec2 u=vec2(cos(th),sin(th)); vec3 er=normalize(Su*u.x+Sv*u.y); float lr=length(Su*u.x+Sv*u.y)*K; vec3 P=S+N0*aD.z*h; vec3 n=normalize(N0*aD.z*ct*lr-er*dh+N0*aD.z*1e-4);
  vT=P; vP=naS(P); vN=naN(n,P.x); vG=ct*po*gr; vS=i0.w; gl_Position=uVP*vec4(vP-uC,1.); }`;
const F_CZ = WSP + SWI + `
in vec3 vP,vN,vT; in float vG; flat in float vS; out vec4 o;
void main(){ vec3 V=normalize(uC-vP); vec3 N=normalize(vN); float d=length(uC-vP); if(dot(N,V)<0.) N=normalize(N-V*dot(N,V)*1.02);
  float dr=sz(vT*2.3+vS*40.)+.5*sz(vT*5.+vS*9.); N=normalize(N+.035*(vec3(sz(vT*3.1+vS),sz(vT*3.1+7.+vS),sz(vT*3.1+13.+vS))-.5));
  float nv=max(dot(N,V),0.),nl=dot(N,uL); vec3 L=swiatlo(vT+N*.6),A=otocz(vT+N*.3,N);
  float gr=clamp(vG,.35,2.7)/max(nv,.34); vec3 tr=exp(-gr*vec3(.035,.62,.60));                       /* co przechodzi przez samą krwinkę */
  vec3 alb=vec3(.70,.052,.038)*(.93+.14*vS)*(.93+.10*dr); float w=max((nl+.35)/1.35,0.); vec3 c=alb*(L*w*w*1.05+A*1.0);
  vec3 za=otocz(vT-V*3.2,-V)+swiatlo(vT-V*3.)*pow(max(dot(-V,uL)*.5+.5,0.),2.)*.8; c+=tr*za*vec3(.62,.50,.46)*(.35+.65*nv);        /* prześwit: środek krwinki jest cieńszy, więc jaśniejszy */
  float fr=pow(1.-nv,4.); vec3 H=normalize(uL+V); c+=L*.10*pow(max(dot(N,H),0.),26.)+(A+.25*L)*fr*vec3(.42,.20,.17);
  o=vec4(mgla(c,d),d); }`;
const V_PL = WSP + `
layout(location=0) in vec3 aD; layout(location=1) in vec4 i0; layout(location=2) in vec4 i1; out vec3 vP,vN,vT,vO; flat out float vS;
void main(){ float t=aD.x*1.5707963,th=aD.y*6.2831853,ro=sin(t),ct=cos(t); vec3 n=normalize(i1.xyz),e=normalize(cross(n,abs(n.x)<.8?vec3(1,0,0):vec3(0,1,0))),f=cross(n,e); float r=1.12+.34*i0.w,h=.46+.10*i0.w; vec3 u=e*cos(th)+f*sin(th);
  float br=1.+.05*sin(th*5.+i0.w*40.)+.03*sin(th*9.+i0.w*11.); vec3 P=i0.xyz+u*ro*r*br+n*aD.z*h*ct; vec3 N=normalize(u*ro/r+n*aD.z*ct/h); vT=P; vO=vec3(cos(th)*ro,sin(th)*ro,aD.z*ct); vP=naS(P); vN=naN(N,P.x); vS=i0.w; gl_Position=uVP*vec4(vP-uC,1.); }`;
const F_PL = WSP + SWI + `
in vec3 vP,vN,vT,vO; flat in float vS; out vec4 o;
void main(){ vec3 V=normalize(uC-vP),N=normalize(vN); float d=length(uC-vP); vec3 q=vO*4.5+vS*50.; float e=.12,k=sz(q); N=normalize(N+.42*(vec3(sz(q+vec3(e,0,0)),sz(q+vec3(0,e,0)),sz(q+vec3(0,0,e)))-k)/e*.32); float nv=max(dot(N,V),0.),w=max((dot(N,uL)+.45)/1.45,0.);
  vec3 L=swiatlo(vT+N*.5),A=otocz(vT+N*.3,N); float zi=smoothstep(.60,.74,sz(vO*6.+vS*31.)); vec3 alb=mix(vec3(.88,.74,.60),vec3(.62,.44,.52),zi*.55); vec3 c=alb*(L*w*.62+A*.95)+L*pow(1.-nv,3.)*vec3(.34,.28,.24)+L*.12*pow(max(dot(N,normalize(uL+V)),0.),30.); o=vec4(mgla(c,d),d); }`;
const OBR = `vec3 ob(vec4 q,vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }
`;
const SZ_B = `float fald(vec3 p){ float a=1.-abs(2.*sz(p*3.1)-1.),b=1.-abs(2.*sz(p*6.3+5.)-1.),c=sz(p*13.); return a*a*.55+b*b*.33+c*.12; }
`;
const V_BI = WSP + SWI + OBR + SZ_B + `
layout(location=0) in vec3 aP; uniform vec4 uB,uQ; uniform float uRo,uKa; out vec3 vP,vN,vT,vO; 
void main(){ vec3 n=ob(uQ,aP); float f=fald(aP*(uRo>.5?1.6:1.)); vec3 q=n*uB.w*(1.+(uRo>.5?.035:.075)*(f-.45)); vec3 N=n;
  if(uRo<.5){ vec3 r=vec3(0,cos(uKa),sin(uKa)); float h=dot(q,r),m=uB.w*.90; if(h>m){ float z=h-m; q-=r*(z-m*.02*(1.-exp(-z/(m*.02)))); q+=(q-r*dot(q,r)-vec3(0))*.05*smoothstep(0.,uB.w*.1,z); N=normalize(mix(N,r,smoothstep(0.,uB.w*.12,z))); } float g=clamp(.5-h/(2.*uB.w),0.,1.); q.x+=uB.w*.16*g*g; q.x*=1.06; }
  vec3 P=uB.xyz+q; vT=P; vO=aP; vP=naS(P); vN=naN(N,P.x); gl_Position=uVP*vec4(vP-uC,1.); }`;
const F_BI = WSP + SWI + OBR + SZ_B + `
in vec3 vP,vN,vT,vO; uniform vec4 uB,uQ; uniform float uRo; out vec4 o;
float sm(float a,float b,float k){ float h=clamp(.5+.5*(b-a)/k,0.,1.); return mix(b,a,h)-k*h*(1.-h); }
/* jądro: neutrofil ma kilka płatów połączonych cienkimi mostkami, limfocyt jedno duże i okrągłe */
float jad(vec3 p){ if(uRo>.5) return length(p*vec3(1.,1.06,.97)-vec3(.08,.02,0.))-.70+.05*sz(p*5.); float d=length((p-vec3(-.40,.16,.05))*vec3(1.,1.1,1.))-.285; d=sm(d,length((p-vec3(-.02,-.30,.18))*vec3(1.,1.,1.1))-.27,.13); d=sm(d,length((p-vec3(.38,.06,-.02))*vec3(1.1,1.,1.))-.28,.13); d=sm(d,length(p-vec3(.10,.42,-.20))-.235,.12); return d+.03*(sz(p*7.)-.5); }
void main(){ vec3 V=normalize(uC-vP),N0=normalize(vN); float d=length(uC-vP),f0=uRo>.5?1.6:1.,e=.018; vec3 O=normalize(vO); float k=fald(O*f0); vec3 g=vec3(fald((O+vec3(e,0,0))*f0),fald((O+vec3(0,e,0))*f0),fald((O+vec3(0,0,e))*f0))-k; g-=O*dot(g,O); vec3 N=normalize(N0-ob(uQ,g)/e*(uRo>.5?.05:.105)); float nv=max(dot(N,V),0.),nw=max(dot(N0,V),0.);
  vec3 L=swiatlo(vT+N0*.7),A=otocz(vT+N0*.5,N); float w=max((dot(N,uL)+.5)/1.5,0.); vec4 iq=vec4(-uQ.xyz,uQ.w); vec3 rd=ob(iq,-V),ro=O*.985,ld=ob(iq,uL);
  float t=0.,tm=2.*max(-dot(ro,rd),0.),hit=0.,zz=0.; vec3 pj=ro; for(int i=0;i<26;i++){ pj=ro+rd*t; float q=jad(pj); if(q<.008){ hit=1.; break; } t+=max(q*.85,.012); if(t>tm) break; }
  /* cytoplazma: ziarnistości rozpraszają światło, głębiej jest mleczniej */
  float zi=0.; for(int i=0;i<5;i++){ vec3 p=ro+rd*(float(i)+.5)*.09; zi+=smoothstep(.66,.80,sz(p*(uRo>.5?9.:15.)))*(1.-float(i)*.17); }
  vec3 cyt=vec3(.80,.70,.62)*(L*w*.60+A*.95); cyt*=1.-.10*zi; cyt+=vec3(.10,.07,.05)*zi*(L*.4+A); vec3 c=cyt;
  if(hit>.5){ vec2 h=vec2(.02,0); vec3 nj=normalize(vec3(jad(pj+h.xyy)-jad(pj-h.xyy),jad(pj+h.yxy)-jad(pj-h.yxy),jad(pj+h.yyx)-jad(pj-h.yyx))); float ch=sz(pj*8.)*.6+sz(pj*17.)*.4; vec3 cj=mix(vec3(.36,.24,.44),vec3(.60,.46,.62),ch)*(L*max((dot(nj,ld)+.5)/1.5,0.)*.75+A*.85); c=mix(cyt,cj,.88*exp(-t*1.15)*smoothstep(0.,.35,nw)); }
  c*=mix(.80,1.06,smoothstep(.15,.75,k)); c+=(L*.42+A*.55)*pow(1.-nv,2.6)*vec3(.50,.40,.36)+L*.09*pow(max(dot(N,normalize(uL+V)),0.),34.); o=vec4(mgla(c,d),d); }`;
const SCI = `
uniform float uSw;
float h21(vec2 p){ p.x=mod(p.x,256.); vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
/* śródbłonek: komórki ułożone wzdłuż prądu, 38 × 14 µm, z wypukłym jądrem; zwraca wysokość, granicę i jądro */
vec3 srod(vec2 u){ vec2 g=vec2(u.x/38.,u.y*9./6.2831853); g.x+=.5*mod(floor(g.y),2.); vec2 i=floor(g),f=g-i; float a=1e3,b=1e3; vec2 m=vec2(0); for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 c=i+vec2(x,y); vec2 id=vec2(c.x,mod(c.y+9.,9.)); float pr=.5*(mod(floor(g.y),2.)-mod(mod(floor(g.y)+float(y),2.)+2.,2.)); vec2 r=vec2(x,y)+vec2(pr,0.)+.5+.34*(vec2(h21(id+3.),h21(id+57.))-.5)*2.*vec2(.6,.7)-f; vec2 e=r*vec2(38.*.40,13.96); float d=length(e); if(d<a){ b=a; a=d; m=r*vec2(38.,13.96); } else b=min(b,d); }
  float gr=smoothstep(0.,1.6,b-a),ja=exp(-pow(dot(m*vec2(1./7.6,1./3.3),m*vec2(1./7.6,1./3.3)),1.4)); return vec3(.55*gr*(1.-.30*smoothstep(0.,14.,a))+1.35*ja,gr,ja); }
`;
const V_SC = WSP + SCI + `
layout(location=0) in vec2 aU; uniform float uTr,uDx; out vec3 vP,vT; out vec2 vU; out float vR;
void main(){ float x=(aU.x*216.-108.)*1.5-uDx,f=aU.y*6.2831853,r=R; if(uTr>.5){ f=uKl.z+(aU.y>.5?1.:-1.)*uKl.w; r=R; } vec2 u=vec2(x+uSw,f); float h=srod(vec2(u.x,mod(f,6.2831853))).x; vR=0.; if(uTr>.5){ float k=fract(aU.y*2.)*2.; vR=k>.5?1.:0.; r=mix(R-h,R+3.4,vR); } else r=R-h; vU=u; vT=vec3(x,cos(f)*r,sin(f)*r); vP=naS(vT); gl_Position=uVP*vec4(vP-uC,1.); }`;
const F_SC = WSP + SWI + SCI + `
in vec3 vP,vT; in vec2 vU; in float vR; uniform float uTr; out vec4 o;
void main(){ float d=length(uC-vP); vec3 V=normalize(uC-vP); vec2 ra=normalize(vT.yz); float f=atan(ra.y,ra.x); if(uTr>.5){ vec3 s=vec3(.80,.40,.34)*(.62+.22*sz(vec3(vU.x*.22,vR*9.,3.))+.16*sz(vec3(vU.x*.9,vR*14.,8.)))*mix(1.15,.62,vR); s=mix(s,vec3(.95,.62,.52),1.-smoothstep(0.,.16,abs(vR-.12))); o=vec4(mgla(s*.8,d),d); return; }
  if(uKl.w>0.&&dot(ra,uKl.xy)>cos(uKl.w)) discard;
  vec2 u=vec2(vU.x,mod(f,6.2831853)); float e=.35; vec3 h=srod(u); float hx=(srod(u+vec2(e,0.)).x-h.x)/e,hf=(srod(vec2(u.x,mod(u.y+e/R,6.2831853))).x-h.x)/e; vec3 w0=vec3(0.,-ra),tf=vec3(0.,-ra.y,ra.x); vec3 q=vec3(vU.x*.5,ra*R*.5); vec3 n=normalize(w0-vec3(1,0,0)*hx-tf*hf+.10*(vec3(sz(q*2.),sz(q*2.+9.),sz(q*2.+17.))-.5)); vec3 N=naN(n,vT.x);
  vec3 L=swiatlo(vT+w0*.8),A=otocz(vT+w0*.6,n); float nv=max(dot(N,V),0.),w=max((dot(n,uL)+.3)/1.3,0.); float drob=sz(q*3.)*.6+sz(q*7.)*.4;
  vec3 alb=mix(vec3(.86,.47,.38),vec3(.74,.36,.35),h.z*.75)*(.86+.22*drob); alb=mix(alb*vec3(.72,.46,.44),alb,h.y); vec3 c=alb*(L*w*.75+A*.95);
  float prz=max(dot(vec3(0.,ra),uL),0.); c+=vec3(1.05,.50,.36)*prz*prz*.55*(1.-.35*h.z)*(.75+.4*drob)*(.6+.4*h.y);                /* światło wchodzi przez ścianę z zewnątrz */
  c+=(A*.6+L*.25)*pow(1.-nv,3.)*vec3(.46,.30,.27); o=vec4(mgla(c,d),d); }`;
const V_P = `#version 300 es
out vec2 v; void main(){ v=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(v*2.-1.,0.,1.); }`;
const F_TL = WSP + SWI + `
in vec2 v; uniform mat3 uK; uniform vec2 uTan; out vec4 o; void main(){ vec3 d=normalize(uK*vec3((v*2.-1.)*uTan,-1.)); vec3 c=mgla(vec3(0),400.); if(uBok>.5){ float a=sz(d*5.+3.)*.6+sz(d*11.)*.3; c=mix(vec3(.23,.085,.075),vec3(.62,.29,.23),smoothstep(-.6,.8,dot(d,uL)+.35*a)); } o=vec4(c,400.); }`;
const F_AO = `#version 300 es
precision highp float; in vec2 v; uniform sampler2D uA; uniform vec2 uPx,uTan; uniform float uSk; out vec4 o;
vec3 po(vec2 u){ return vec3((u*2.-1.)*uTan,-1.)*textureLod(uA,u,0.).a; }
void main(){ vec3 p=po(v); float z=-p.z; if(z>150.){ o=vec4(1); return; } vec3 a=po(v+vec2(uPx.x,0))-p,b=p-po(v-vec2(uPx.x,0)),c=po(v+vec2(0,uPx.y))-p,d=p-po(v-vec2(0,uPx.y)); vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d)); float s=0.,f=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283; float r=clamp(uSk/z,3.,90.);
  for(int i=0;i<14;i++){ float k=(float(i)+.5)/14.,t=f+float(i)*2.39996; vec3 q=po(v+vec2(cos(t),sin(t))*sqrt(k)*r*uPx)-p; float l=dot(q,q); s+=max(dot(q,n)-.04*z*.02-.06,0.)/(l+.35)*(1.-smoothstep(1.2,3.6,sqrt(l))); } o=vec4(clamp(1.-s*.30,0.,1.)); }`;
const F_GL = `#version 300 es
precision highp float; in vec2 v; uniform sampler2D uA,uO; uniform vec2 uPx; uniform float uOs,uAp,uMx; out vec4 o;
float co(float d){ return min(abs(1./uOs-1./d)*uAp,uMx); }
vec4 cz(vec2 u){ vec4 c=textureLod(uA,u,0.); vec2 q=uPx*2.; float a=(textureLod(uO,u+q*vec2(-.75,-.25),0.).r+textureLod(uO,u+q*vec2(.25,-.75),0.).r+textureLod(uO,u+q*vec2(.75,.25),0.).r+textureLod(uO,u+q*vec2(-.25,.75),0.).r)*.25; c.rgb*=mix(vec3(.30,.10,.09),vec3(1),a); return c; }
void main(){ vec4 c=cz(v); float r0=co(c.a); vec3 s=c.rgb; float w=1.; float f=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283; float rm=0.; for(int i=0;i<8;i++){ float t=float(i)*.785; rm=max(rm,co(textureLod(uA,v+vec2(cos(t),sin(t))*uPx*uMx*.6,0.).a)); } rm=max(rm*.98,r0);
  if(rm>.7) for(int i=0;i<44;i++){ float k=sqrt((float(i)+.5)/44.),t=f+float(i)*2.39996; float r=k*rm; vec4 q=cz(v+vec2(cos(t),sin(t))*r*uPx); float cq=co(q.a); if(q.a>c.a) cq=min(cq,r0*1.6+.3); float g=smoothstep(r-1.2,r+.4,cq)/(1.+cq*cq*.10); s+=q.rgb*g*(1.+.10*r0); w+=g*(1.+.10*r0); if(i==0) { s-=c.rgb*(1.-1./(1.+r0*r0*.10)); w-=1.-1./(1.+r0*r0*.10); } }
  o=vec4(s/w,1.); }`;
const F_JA = `#version 300 es
precision highp float; in vec2 v; uniform sampler2D uA; uniform vec2 uPx; uniform float uPr; out vec4 o; void main(){ vec3 s=vec3(0); for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec3 c=textureLod(uA,v+vec2(x,y)*uPx,0.).rgb; if(uPr>0.) c*=smoothstep(uPr,uPr*2.2,max(c.r,max(c.g,c.b))); s+=c*(x==0?2.:1.)*(y==0?2.:1.); } o=vec4(s/16.,1.); }`;
const F_KO = `#version 300 es
precision highp float; in vec2 v; uniform sampler2D uA,uJ; uniform vec2 uR; uniform float uT,uBl; out vec4 o;
void main(){ vec3 c=textureLod(uA,v,0.).rgb+textureLod(uJ,v,0.).rgb*.16; vec2 q=v*2.-1.; c*=1.-.26*dot(q,q)*.6; c*=1.18*uBl; c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14); c=pow(clamp(c,0.,1.),vec3(1./2.2)); c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.06); c+=(fract(sin(dot(gl_FragCoord.xy+uT,vec2(12.9898,78.233)))*43758.5453)-.5)/190.; o=vec4(c,1.); }`;

export function obraz(plotno) {
  const gl = plotno.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }); if (!gl) throw new Error('webgl2'); if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('webgl2');
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; };
  const prog = (a, b) => { const p = gl.createProgram(), va = sh(gl.VERTEX_SHADER, a), fb = sh(gl.FRAGMENT_SHADER, b); gl.attachShader(p, va); gl.attachShader(p, fb); gl.linkProgram(p); return { p, va, fb, u: null }; };
  const gotowy = (q) => { if (!gl.getProgramParameter(q.p, gl.LINK_STATUS)) throw new Error((gl.getShaderInfoLog(q.va) || '') + (gl.getShaderInfoLog(q.fb) || '') + gl.getProgramInfoLog(q.p)); q.u = {}; const n = gl.getProgramParameter(q.p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(q.p, i); q.u[a.name] = [gl.getUniformLocation(q.p, a.name), a.type]; } };
  const PR = { cz: prog(V_CZ, F_CZ), pl: prog(V_PL, F_PL), bi: prog(V_BI, F_BI), sc: prog(V_SC, F_SC), tl: prog(V_P, F_TL), ao: prog(V_P, F_AO), gl: prog(V_P, F_GL), ja: prog(V_P, F_JA), ko: prog(V_P, F_KO) }; for (const k in PR) gotowy(PR[k]);
  let P = null; const uzyj = (q) => { P = q; gl.useProgram(q.p); };
  const ust = (o) => { let j = 0; for (const k in o) { const u = P.u[k]; if (!u) { if (o[k] && o[k].tex) j++; continue; } const v = o[k]; switch (u[1]) { case gl.FLOAT: gl.uniform1f(u[0], v); break; case gl.FLOAT_VEC2: gl.uniform2fv(u[0], v); break; case gl.FLOAT_VEC3: gl.uniform3fv(u[0], v); break; case gl.FLOAT_VEC4: gl.uniform4fv(u[0], v); break; case gl.FLOAT_MAT3: gl.uniformMatrix3fv(u[0], false, v); break; case gl.FLOAT_MAT4: gl.uniformMatrix4fv(u[0], false, v); break; default: gl.activeTexture(gl.TEXTURE0 + j); gl.bindTexture(v.t3 ? gl.TEXTURE_3D : gl.TEXTURE_2D, v.tex); gl.uniform1i(u[0], j++); } } };
  const buf = (d, t = gl.ARRAY_BUFFER, h = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, h); return b; };
  /* dysk: pierścienie gęstsze przy brzegu, dwie strony zszyte na obwodzie */
  const dysk = (nr, na) => { const v = [], I = []; for (const s of [1, -1]) { const b = v.length / 3; for (let i = 0; i <= nr; i++) for (let a = 0; a <= na; a++) v.push(i / nr, a / na, s); for (let i = 0; i < nr; i++) for (let a = 0; a < na; a++) { const p = b + i * (na + 1) + a, q = p + na + 1; if (s > 0) I.push(p, q, p + 1, p + 1, q, q + 1); else I.push(p, p + 1, q, p + 1, q + 1, q); } } return { v: buf(new Float32Array(v)), i: buf(new Uint16Array(I), gl.ELEMENT_ARRAY_BUFFER), n: I.length }; };
  const inst = (m, vec, maks) => { const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, m.v); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); const b = buf(maks * vec * 16, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW); for (let i = 0; i < vec; i++) { gl.enableVertexAttribArray(i + 1); gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, vec * 16, i * 16); gl.vertexAttribDivisor(i + 1, 1); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i); gl.bindVertexArray(null); return { vao, b, n: m.n, d: new Float32Array(maks * vec * 4), ile: 0, vec, maks }; };
  const LOD = [inst(dysk(10, 44), 5, 260), inst(dysk(6, 26), 5, 900), inst(dysk(4, 14), 5, 2600)], PLY = inst(dysk(7, 28), 2, 170);
  const kula = (() => { let v = [], f = []; const t = (1 + Math.sqrt(5)) / 2; for (const [a, b] of [[1, t], [-1, t], [1, -t], [-1, -t]]) v.push([0, a, b], [a, b, 0], [b, 0, a]); const D = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2; for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) for (let k = j + 1; k < 12; k++) if (D(v[i], v[j]) < 4.1 && D(v[j], v[k]) < 4.1 && D(v[i], v[k]) < 4.1) { const a = v[i], b = v[j], c = v[k], n = (b[0] - a[0]) * ((c[1] - a[1]) * a[2] - (c[2] - a[2]) * a[1]) + (b[1] - a[1]) * ((c[2] - a[2]) * a[0] - (c[0] - a[0]) * a[2]) + (b[2] - a[2]) * ((c[0] - a[0]) * a[1] - (c[1] - a[1]) * a[0]); f.push(n > 0 ? [i, j, k] : [i, k, j]); }
    v = v.map((p) => { const l = Math.hypot(...p); return p.map((x) => x / l); }); for (let s = 0; s < 5; s++) { const m = new Map(), g = [], sr = (a, b) => { const k = a < b ? a * 1e6 + b : b * 1e6 + a; if (!m.has(k)) { const p = [0, 1, 2].map((i) => v[a][i] + v[b][i]), l = Math.hypot(...p); m.set(k, v.push(p.map((x) => x / l)) - 1); } return m.get(k); }; for (const [a, b, c] of f) { const x = sr(a, b), y = sr(b, c), z = sr(c, a); g.push([a, x, z], [x, b, y], [z, y, c], [x, y, z]); } f = g; }
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); buf(new Float32Array(v.flat())); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); buf(new Uint16Array(f.flat()), gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null); return { vao, n: f.length * 3 }; })();
  const siatka = (nx, U, tr) => { const v = [], I = []; for (let i = 0; i <= nx; i++) for (const u of U) v.push(i / nx, u); const m = U.length; for (let i = 0; i < nx; i++) for (let a = 0; a < m - 1; a++) { if (tr && a === 1) continue; const p = i * m + a, q = p + m; I.push(p, q, p + 1, p + 1, q, q + 1); } const vao = gl.createVertexArray(); gl.bindVertexArray(vao); buf(new Float32Array(v)); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); buf(new Uint32Array(I), gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null); return { vao, n: I.length }; };
  const WAL = siatka(216, Array.from({ length: 109 }, (_, i) => i / 108)), CIE = siatka(216, [0, .3, .5001, .8], true), PUS = gl.createVertexArray();
  const den = { t3: 1, tex: gl.createTexture() }; gl.bindTexture(gl.TEXTURE_3D, den.tex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage3D(gl.TEXTURE_3D, 0, gl.R8, 96, 20, 20, 0, gl.RED, gl.UNSIGNED_BYTE, null); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_3D, a, b);
  let W = 0, H = 0, C = {}; const cel = (w, h, f = gl.RGBA16F, fo = gl.RGBA, ty = gl.HALF_FLOAT) => { const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, f, w, h, 0, fo, ty, null); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); return { tex, fb, w, h }; };
  const MS = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
  function rozmiar(w, h) { if (w === W && h === H) return; W = w; H = h; for (const k in C) { const c = C[k]; if (c.tex) gl.deleteTexture(c.tex); if (c.rb) c.rb.forEach((r) => gl.deleteRenderbuffer(r)); gl.deleteFramebuffer(c.fb); } plotno.width = w; plotno.height = h; const fb = gl.createFramebuffer(), a = gl.createRenderbuffer(), d = gl.createRenderbuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.bindRenderbuffer(gl.RENDERBUFFER, a); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, MS, gl.RGBA16F, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, a); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, MS, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
    const h2 = [Math.ceil(w / 2), Math.ceil(h / 2)], h8 = [Math.ceil(w / 8), Math.ceil(h / 8)]; C = { ms: { fb, rb: [a, d], w, h }, sc: cel(w, h), ao: cel(...h2, gl.R8, gl.RED, gl.UNSIGNED_BYTE), os: cel(w, h), j1: cel(Math.ceil(w / 4), Math.ceil(h / 4)), j2: cel(...h8), j3: cel(...h8) }; }
  const pelny = (c) => { gl.bindFramebuffer(gl.FRAMEBUFFER, c ? c.fb : null); gl.viewport(0, 0, c ? c.w : W, c ? c.h : H); gl.bindVertexArray(PUS); gl.drawArrays(gl.TRIANGLES, 0, 3); };

  /* K: opis klatki z kadr.js, S: stan krwinek */
  function rysuj(K, S) {
    gl.bindTexture(gl.TEXTURE_3D, den.tex); if (S.nowe) { gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, 0, 96, 20, 20, gl.RED, gl.UNSIGNED_BYTE, S.g); S.nowe = false; }
    for (const l of LOD) l.ile = 0; const { L, sx, vp, c } = K, q = S.q, wid = (x, y, z, r) => { const g = K.gie(x), X = x - c[0], Y = y * K.pu + g[0] - c[1], Z = z * K.pu + g[1] - c[2], w = vp[3] * X + vp[7] * Y + vp[11] * Z; if (w < -r) return -1; const a = Math.abs(vp[0] * X + vp[4] * Y + vp[8] * Z), b = Math.abs(vp[1] * X + vp[5] * Y + vp[9] * Z); return a > w + r * K.sx2 || b > w + r * K.sy2 ? -1 : Math.max(w, 0); };
    for (let i = 0; i < q.length; i += 18) { let x = q[i] - sx; x -= L * Math.round(x / L); for (let k = -1; k < 2; k++) { const xx = x + k * L; if (xx > 160 || xx < -160) continue; const w = wid(xx, q[i + 1], q[i + 2], 4.6); if (w < 0) continue; let sk = 1; if (K.ciecie) { sk = Math.min(1, (K.ciecie + .4 - q[i + 1] * K.kl[0] - q[i + 2] * K.kl[1]) / .4); if (sk <= .25) continue; }   /* przekrój: bez krwinek przed płaszczyzną cięcia */
      let l = w < 36 * K.bl ? 0 : w < 84 * K.bl ? 1 : 2; while (l < 2 && LOD[l].ile >= LOD[l].maks) l++; const o = LOD[l]; if (o.ile >= o.maks) continue; const d = o.d, p = o.ile++ * 20; d[p] = xx; d[p + 1] = q[i + 1]; d[p + 2] = q[i + 2]; d[p + 3] = (i / 18 * .61803) % 1; for (let m = 3; m < 18; m++) d[p + m + 1] = q[i + m] * sk; } }
    PLY.ile = 0; for (let i = 0; i < S.p.length; i += 6) { let x = S.p[i] - sx; x -= L * Math.round(x / L); for (let k = -1; k < 2; k++) { const xx = x + k * L; if (Math.abs(xx) > 150 || PLY.ile >= 170 || wid(xx, S.p[i + 1], S.p[i + 2], 2) < 0) continue; PLY.d.set([xx, S.p[i + 1], S.p[i + 2], (i / 6 * .7548) % 1, S.p[i + 3], S.p[i + 4], S.p[i + 5], 0], PLY.ile++ * 8); } }
    const U = { uVP: vp, uC: c, uL: K.sw, uF: K.f, uPu: K.pu, uSx: sx, uT: K.t, uBok: K.bok, uKl: K.kl, uDen: den, uSw: K.sw_, uDx: K.dx, uK: K.k3, uTan: K.tan };
    gl.bindFramebuffer(gl.FRAMEBUFFER, C.ms.fb); gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthMask(true); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); uzyj(PR.tl); ust(U); gl.bindVertexArray(PUS); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
    uzyj(PR.cz); ust(U); for (const o of LOD) if (o.ile) { gl.bindBuffer(gl.ARRAY_BUFFER, o.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, o.d, 0, o.ile * 20); gl.bindVertexArray(o.vao); gl.drawElementsInstanced(gl.TRIANGLES, o.n, gl.UNSIGNED_SHORT, 0, o.ile); }
    if (PLY.ile) { uzyj(PR.pl); ust(U); gl.bindBuffer(gl.ARRAY_BUFFER, PLY.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, PLY.d, 0, PLY.ile * 8); gl.bindVertexArray(PLY.vao); gl.drawElementsInstanced(gl.TRIANGLES, PLY.n, gl.UNSIGNED_SHORT, 0, PLY.ile); }
    uzyj(PR.bi); ust(U); gl.bindVertexArray(kula.vao); for (let i = 0; i < S.b.length; i += 9) { let x = S.b[i] - sx; x -= L * Math.round(x / L); for (let k = -1; k < 2; k++) { const xx = x + k * L; if (Math.abs(xx) > 160 || wid(xx, S.b[i + 1], S.b[i + 2], 9) < 0) continue; ust({ uB: [xx, S.b[i + 1], S.b[i + 2], S.b[i + 3]], uRo: S.b[i + 4], uKa: Math.atan2(S.b[i + 2], S.b[i + 1]), uQ: S.b.subarray(i + 5, i + 9) }); gl.drawElements(gl.TRIANGLES, kula.n, gl.UNSIGNED_SHORT, 0); } }
    uzyj(PR.sc); ust({ ...U, uTr: 0 }); gl.bindVertexArray(WAL.vao); gl.drawElements(gl.TRIANGLES, WAL.n, gl.UNSIGNED_INT, 0); if (K.kl[3] > 0) { ust({ uTr: 1 }); gl.bindVertexArray(CIE.vao); gl.drawElements(gl.TRIANGLES, CIE.n, gl.UNSIGNED_INT, 0); }
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, C.ms.fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, C.sc.fb); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.disable(gl.DEPTH_TEST); const px = [1 / W, 1 / H];
    uzyj(PR.ao); ust({ uA: C.sc, uPx: px, uTan: K.tan, uSk: H / 2 / K.tan[1] * 2.6 }); pelny(C.ao);
    uzyj(PR.gl); ust({ uA: C.sc, uO: C.ao, uPx: px, uOs: K.ostro, uAp: K.ap * H, uMx: H * .032 }); pelny(C.os);
    uzyj(PR.ja); ust({ uA: C.os, uPx: [2 / W, 2 / H], uPr: .85 }); pelny(C.j1); ust({ uA: C.j1, uPx: [4 / W, 4 / H], uPr: 0 }); pelny(C.j2); ust({ uA: C.j2, uPx: [14 / W, 14 / H], uPr: 0 }); pelny(C.j3); ust({ uA: C.j3, uPx: [20 / W, 20 / H], uPr: 0 }); pelny(C.j2);
    uzyj(PR.ko); ust({ uA: C.os, uJ: C.j2, uT: K.t % 7, uBl: K.jas }); pelny(null);
  }
  return { rozmiar, rysuj, gl, licz: () => [...LOD.map((l) => l.ile), PLY.ile] };
}
