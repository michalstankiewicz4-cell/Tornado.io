import { $, ADI, AST, BLA, CHO, EPI, MAXC, NEU, PI, T, along, aspect, cam, cells, clamp, lerp, mid, sc, setAspect, ss, st } from './sim.js';

/* ============================================================
   3. MIKROSKOP (WebGL 2): najbliższa komórka, druga najbliższa, organella, obrazowanie
   ============================================================ */
const canvas = $('c'), gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
const NOISE = `float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.3; a*=.5; } return s; }`;
const HD = `#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D;\n`;
const SEG_VS = HD + `layout(location=0) in vec4 iA; layout(location=1) in vec4 iB; layout(location=2) in vec4 iC; uniform vec4 uCam; uniform float uMar; out vec2 vP; flat out vec4 A,B,D;
void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; vec2 d=iA.zw-iA.xy; float L=length(d); vec2 ax=L>.01?d/L:vec2(cos(iC.y),sin(iC.y)); float r=max(iB.x,iB.y)+uMar*iC.w+1.2; vec2 p=(iA.xy+iA.zw)*.5+ax*q.x*(L*.5+r)+vec2(-ax.y,ax.x)*q.y*r; vP=p; A=iA; B=iB; D=vec4(iC.xyz,L); gl_Position=vec4((p-uCam.xy)*uCam.zw,0.,1.); }`;
const SEG_FS = (second) => HD + `in vec2 vP; flat in vec4 A,B,D; uniform float uT; ${second ? 'uniform sampler2D uG1;' : ''} out vec4 o; ${NOISE}
void main(){ ${second ? 'if(abs(texelFetch(uG1,ivec2(gl_FragCoord.xy),0).y-B.w)<.5) discard;' : ''} float L=D.w; vec2 ax=L>.01?(A.zw-A.xy)/L:vec2(cos(D.y),sin(D.y)); vec2 q=vP-A.xy; float x=dot(q,ax),y=dot(q,vec2(-ax.y,ax.x)); float h=L>.01?clamp(x/L,0.,1.):0.; float r=mix(B.x,B.y,h); if(B.z>0.){ float w=(h-.5)*L/(.42*r+.6); r*=1.-B.z*exp(-w*w); }
  float d=length(vec2(x-h*L,y))-r; d+=D.z*(vn(vP*.42+vec2(uT*.22,B.w*3.7))+.5*vn(vP*1.1-vec2(uT*.3,B.w*1.7))-.75);
  gl_FragDepth=clamp(d/400.+.5,0.,1.); o=vec4(d,B.w,D.x+x,y); }`;
/* organella: jądro 1, chromosom 2, mitochondrium 3, kropla 4, wrzeciono 5, pierścień 6 */
const SPR_VS = HD + `layout(location=0) in vec4 iA; layout(location=1) in vec4 iB; layout(location=2) in vec4 iC; uniform vec4 uCam; uniform float uPx; out vec2 vL; flat out vec4 A,B,C;
void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; float c=cos(iA.z),s=sin(iA.z); vec2 e=vec2(iA.w,iB.x)+uPx*1.5+(iB.z<1.5?.8:.25); if(iB.z>1.5&&iB.z<3.5) e.y+=abs(iB.y)*iA.w*iA.w; vec2 l=q*e; vL=l; A=iA; B=iB; C=iC; vec2 p=iA.xy+vec2(c*l.x-s*l.y,s*l.x+c*l.y); gl_Position=vec4((p-uCam.xy)*uCam.zw,0.,1.); }`;
const SPR_FS = HD + `in vec2 vL; flat in vec4 A,B,C; uniform sampler2D uG1; uniform float uPx,uT; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; ${NOISE}
void main(){ if(abs(texelFetch(uG1,ivec2(gl_FragCoord.xy),0).y-C.y)>.5) discard; float a=A.w,b=B.x,I=C.x,sd=C.z,p=C.w; int t=int(B.z+.5); vec2 l=vL; o0=vec4(0.); o1=vec4(0.);
  if(t==1){ float w=.05*sin(atan(l.y,l.x)*3.+sd*40.)+.03*sin(atan(l.y,l.x)*5.-sd*60.); float e=length(l/vec2(a,b))-1.-w; float d=e*min(a,b), k=smoothstep(uPx*.8,-uPx*.8,d), rim=exp(-d*d/(.16+uPx*uPx));
    float ch=fbm(l*1.25+sd*57.), no=0.; for(int i=0;i<3;i++){ vec2 c=(vec2(h21(vec2(sd*91.,float(i))),h21(vec2(float(i)+5.,sd*37.)))-.5)*vec2(a,b)*1.0; float r=min(a,b)*(.13+.11*h21(vec2(sd*11.,float(i)+9.))); no=max(no,smoothstep(r+.25,r-.25,length(l-c))*step(float(i),.5+sd*2.4)); }
    float th=1.-abs(2.*vn(l*1.15+sd*31.+vec2(uT*.05))-1.); th=pow(th,5.)+.8*pow(1.-abs(2.*vn(l*1.5-sd*17.)-1.),6.); float dna=mix(.34+.72*ch*ch*1.7+.30*rim-.40*no,.10+1.55*th,p); o0.r=I*k*max(dna,0.); o1.r=I*k; o1.g=I*k*no*(1.-p); }
  else if(t<=3){ l.y-=B.y*l.x*l.x; float x=clamp(l.x,-a+b,a-b); float d=length(vec2(l.x-x,l.y))-b; float k=smoothstep(uPx*.7+(t==3?.16:.05),-uPx*.7-(t==3?.16:.05),d); if(t==2) o0.r=I*k*(.85+.5*smoothstep(0.,-b,d)); else o0.b=I*k; }
  else if(t==4){ float q=dot(l,l)/(a*a), k=smoothstep(uPx,-uPx,(sqrt(q)-1.)*a); o1.b=I*k*sqrt(max(1.-q,0.))*a; o1.a=I*k; }
  else if(t==5){ float x=l.x/a, ax=abs(x), pr=pow(max(1.-ax*ax,0.),.62)*b, y=l.y/max(pr,.3); float f=.5+.5*cos(y*15.+sin(x*2.+sd*9.)*.8+3.*vn(vec2(y*5.,sd*20.))); float k=pow(f,1.6)*smoothstep(1.05,.75,abs(y))*(.45+.75*ax)*step(ax,1.); vec2 q=vec2(a-abs(l.x),l.y); float r=length(q), an=atan(q.y,q.x); k+=exp(-r*r*1.1)*1.7+p*exp(-r*.42)*pow(.5+.5*cos(an*17.+sd*30.+3.*vn(vec2(an*4.,sd*7.))),2.)*.8; o0.g=I*k; }
  else { float d=abs(l.x); o0.a=I*exp(-d*d/(b*b*.05+.1))*smoothstep(a+1.,a-1.,abs(l.y)); } }`;
const FULL_VS = HD + `out vec2 vUv; void main(){ vec2 q=vec2((gl_VertexID<<1)&2,gl_VertexID&2); vUv=q; gl_Position=vec4(q*2.-1.,0.,1.); }`;
/* skład optyczny: grubość optyczna + barwniki (o0), emisja fluorescencyjna (o1) */
const MAT_FS = HD + `in vec2 vUv; uniform sampler2D uG1,uG2,uC1,uC2,uD; uniform vec4 uCam,uZona; uniform float uPx,uT,uMat,uFib; uniform vec3 uActin,uTub,uDna,uMito,uLip,uEcm; uniform int uKey; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; ${NOISE}
void main(){ ivec2 px=ivec2(gl_FragCoord.xy); vec4 g=texelFetch(uG1,px,0),g2=texelFetch(uG2,px,0),c1=texelFetch(uC1,px,0),c2=texelFetch(uC2,px,0); vec2 P=uCam.xy+(vUv*2.-1.)/uCam.zw; float opl=.10*fbm(P*.12)+.03*vn(P*2.), eos=0.,hem=0.,clr=0.; vec3 F=vec3(0.);
  float m=g.y<-.5?-30.:min(-g.x,(g2.x-g.x)*.5), aw=max(.30,uPx*.95); float ins=smoothstep(-uPx*.6,uPx*.6,m);
  float out_=max(g.x,0.); { float k=smoothstep(.45,1.25,m)*(1.-.9*c2.r); c2.a=min(c2.a,1.)*k; c2.b*=k; }
  if(g.y>-.5){ int id=int(g.y+.5); vec4 d0=texelFetch(uD,ivec2(0,id),0), d1=texelFetch(uD,ivec2(1,id),0); int ty=int(d0.x+.5); float sd=d0.y, mit=d0.z, df=d0.w, act=d1.x, R=d1.y, tens=d1.z, pale=d1.w; vec2 tc=g.zw; bool neur=tc.x>400., axn=tc.x>2000.; if(axn) tc.x-=2500.; else if(neur) tc.x-=500.;
    float mem=exp(-m*m/(aw*aw)), gr=fbm(tc*.95+sd*83.+uT*.02), fine=vn(tc*3.1+sd*31.);
    float ew=ty==0?mix(2.6,6.,mit):ty==1?mix(3.,6.,mit):ty==6?R*.9:ty==7||ty==8?4.5:ty==4?5.:ty==5?mix(3.,7.,max(mit,df)):neur?.7:4.2, hg=ty==0?mix(1.,2.6,mit):ty==1?mix(1.4,2.7,mit):ty==6?1.6+R*.045:ty==4?1.9:ty==5?mix(1.2,2.0,max(mit,df)):neur?.75:1.7;
    float e=1.-clamp(m/ew,0.,1.); float dome=sqrt(max(1.-e*e,0.))*hg;
    float org=1.-c2.r; opl+=ins*(dome+(ty==6?.62:.34)*gr*(1.-.7*c2.r)+.10*fine+.42*c2.r*(ty==6?.8:1.)+.46*c2.g+.16*c1.b+.55*min(c1.r,1.6)*step(.05,mit)+.12*c1.r+.07*c1.g+.20*min(c2.b,7.)+.42*c2.a);
    float bright=.78+.44*sd;
    // sygnały barwników
    float cort=.20*exp(-max(m,0.)/1.5), nuc0=length(tc)/max(R,1.);
    float an=atan(tc.y,tc.x); float mt=pow(vn(vec2(an*8.+sd*20.+2.5*vn(tc*.35+sd*9.),nuc0*2.2)),2.2)*1.5*smoothstep(1.15,.35,nuc0); if(ty==1||ty==5&&df<.02||neur) mt=pow(vn(vec2(tc.x*.10+sd*30.,tc.y*2.0+1.2*vn(tc*.18+sd*7.))),2.2)*1.35;
    float ac=(mem*1.0+cort)*(1.-.55*pale), tb=mt*(1.-c2.r)*.62*(1.-mit*.92)+c1.g*1.25, cy=.035+.05*gr;
    if(ty==1){ float sf=pow(vn(vec2(tc.x*.07+sd*12.,tc.y*1.5+sd*40.)),3.)*(1.-mit); ac=mem*.55+cort+sf*1.1*(1.-df); float per=2.45*(1.-.13*tens); float ph=tc.x/per+.10*sin(tc.y*1.1+sd*20.)+.12*vn(vec2(tc.y*2.,sd*9.)); float z=.5+.5*cos(6.2832*ph); float fib=.55+.45*smoothstep(.25,.75,vn(vec2(tc.x*.05+sd*3.,tc.y*2.4))); float vis=smoothstep(1.4,.6,uPx); float str=mix(.35,pow(z,3.),vis)*fib; float am=smoothstep(.12,.85,df)*(1.-mit)*(1.-.85*c2.r); ac+=am*(str*1.05+.07); tb*=1.-.65*am; opl+=ins*am*(.20*z*fib*vis); eos+=ins*am*(.30+.34*mix(.4,z,vis)*fib); cy+=.05*am; }
    if(ty==2||ty==9){ ac=mem*.32+cort*.5; tb=axn?.10:neur?.80+.4*fine:tb*1.1+.15*df; if(axn) F+=ins*vec3(.78,.22,.95)*(.75+.4*fine); }
    if(ty==3){ ac=.0; tb=0.; float gf=neur?.95:(.35+.6*mt); F+=ins*uMito*gf*1.15*df+ins*uActin*mem*.25; }
    if(ty==2){ float pu=neur?exp(-pow((tc.x-act*150.)/8.,2.)):exp(-pow((act-.06)/.10,2.))*1.0+exp(-act*2.2)*.35*step(act,6.); F+=ins*vec3(.85,1.,.55)*pu*(neur?3.2:1.5); opl+=ins*pu*.12; }
    if(ty==6){ ac=mem*.95+cort*1.3; cy=.05+.07*gr; tb*=.7; }
    if(ty==7){ F+=ins*c1.r*vec3(1.,.25,.55)*.8; }
    if(ty==5){ ac=mem*.7+cort*(1.-df)+pow(vn(vec2(tc.x*.08+sd*12.,tc.y*1.4+sd*40.)),3.)*.7*(1.-mit)*step(df,.02); }
    float mito=c1.b*(1.-c2.r)*(1.-c2.a);
    F+=ins*bright*(uActin*(ac+c1.a*2.2)+uTub*(tb*(1.-min(c2.a,1.))+cy)+uMito*mito*(ty==3?.2:.75))+uDna*c1.r*1.35+uLip*c2.a*(.13+.24*pow(clamp(c2.b/max(R*.87,1.),0.,1.),1.5)*(R>12.?.55:1.)+.85*exp(-pow(m-1.1,2.)*.35)*step(12.,R)+(R>12.?0.:.42)+.10*gr);
    float fat=min(c2.a,1.); clr=fat*ins; float cyt=ty==4?.10+.10*gr:ty==5?.44:ty==1?.40+.12*df:.40; eos+=ins*(cyt*(.70+.6*gr)+.30*mem)*(1.-.97*fat); hem+=ins*(1.0*c1.r+.22*c2.r+(ty==0?.10:.05)*gr+(ty==4?.06:0.));
  }
  float ex=1.-ins;
  if(uMat>0.){ float d=out_, terr=exp(-pow((d-1.0)/2.6,2.)), hal=exp(-d*d/.7); float fbr=fbm(P*vec2(.55,.55)+3.*fbm(P*.08)); hem+=ex*uMat*(.26+.42*terr+.10*fbr); eos+=ex*uMat*(.24+.10*fbr); hem*=mix(1.,.35,ex*hal*uMat); opl+=ex*uMat*(1.15*smoothstep(0.,2.5,d)+.35*fbr); F+=ex*uMat*uEcm*(.13+.75*terr+.16*pow(fbr,2.)*2.)*(1.-.6*hal); }
  if(uKey==2||uKey==5){ float fb=pow(1.-abs(2.*vn(vec2(dot(P,vec2(.16,-.98))*.9+2.*fbm(P*.05),dot(P,vec2(.98,.16))*.06))-1.),3.)*uFib; eos+=ex*uFib*.0+ex*(.10*uFib+.26*fb); F+=ex*uEcm*.10*fb; opl+=ex*.12*fb; }
  if(uZona.z>1.){ vec2 q=P-uZona.xy; float d=length(q)-uZona.z, w=uZona.w; float z=smoothstep(-w*.5-.6,-w*.5+.6,d)*smoothstep(w*.5+.8,w*.5-.8,d); float lay=.5+.5*cos(d*3.2); opl+=z*(2.3+.10*lay+.35*fbm(P*.5))+smoothstep(0.,-3.,d)*.35; F+=z*vec3(.10,.42,.50)*(.22+.10*lay); eos+=z*.42; }
  o0=vec4(opl,eos,hem,clr); o1=vec4(F,1.); }`;
/* obraz: DIC z gradientu grubości optycznej, H&E z pochłaniania, fluorescencja z emisji */
const SHADE_FS = HD + `in vec2 vUv; uniform sampler2D uM,uF; uniform vec3 uW; uniform float uPx; uniform vec4 uCam; out vec4 o; ${NOISE}
void main(){ ivec2 p=ivec2(gl_FragCoord.xy), sz=textureSize(uM,0)-1; vec4 a=texelFetch(uM,p,0); vec3 L=vec3(0.);
  int s=max(1,int(.36/uPx+.5)); vec2 g=vec2(texelFetch(uM,clamp(p+ivec2(s,0),ivec2(0),sz),0).x-texelFetch(uM,clamp(p-ivec2(s,0),ivec2(0),sz),0).x,texelFetch(uM,clamp(p+ivec2(0,s),ivec2(0),sz),0).x-texelFetch(uM,clamp(p-ivec2(0,s),ivec2(0),sz),0).x)/(2.*float(s)*uPx);
  if(uW.x>.001){ float k=dot(g,normalize(vec2(-.72,.69))); float v=.50+.32*k/(1.+.42*abs(k))-.018*a.x; vec3 c=v*mix(vec3(.90,.98,1.04),vec3(1.05,1.01,.92),smoothstep(.25,.8,v)); L+=uW.x*-log(1.-clamp(c,.004,.985)); }
  if(uW.y>.001) L+=uW.y*texelFetch(uF,p,0).rgb*1.25;
  if(uW.z>.001){ float k=dot(g,normalize(vec2(-.7,.7))); vec3 c=vec3(.965,.945,.955)*exp(-a.y*vec3(.10,1.02,.52)-a.z*vec3(1.22,1.42,.52))*(1.+.035*clamp(k,-2.,2.)); c+=a.w*(1.-a.z)*vec3(.0,.0,.0); L+=uW.z*-log(1.-clamp(c,.004,.985)); }
  o=vec4(L,1.); }`;
const FINAL_FS = HD + `in vec2 vUv; uniform sampler2D uI; uniform vec3 uW; uniform float uDef,uT,uAsp,uPan; uniform vec2 uRes; out vec4 o; ${NOISE}
vec3 bi(vec2 uv,float l){ vec2 s=vec2(textureSize(uI,int(l))); vec2 p=uv*s-.5,f=fract(p); p-=f; vec2 w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=(4.-6.*f*f+3.*f*f*f)/6.,w3=f*f*f/6.,w2=1.-w0-w1-w3; vec2 a=w0+w1,b=w2+w3,x=p+vec2(-.5)+w1/a, y=p+vec2(1.5)+w3/b; x=(x)/s; y=(y)/s; return (textureLod(uI,vec2(x.x,x.y),l).rgb*a.x*a.y+textureLod(uI,vec2(y.x,x.y),l).rgb*b.x*a.y+textureLod(uI,vec2(x.x,y.y),l).rgb*a.x*b.y+textureLod(uI,vec2(y.x,y.y),l).rgb*b.x*b.y); }
vec3 bl(vec2 uv,float l){ l=max(l,0.); float i=floor(l); return mix(bi(uv,i),bi(uv,i+1.),l-i); }
void main(){ vec2 uv=vUv, c=(uv-.5)*vec2(uAsp,1.); float r2=dot(c,c); float edge=smoothstep(.45,1.25,length(c)); vec3 x; float base=log2(uRes.y/1080.+.0001);
  float df=max(uDef,edge*.55); if(df<.02) x=textureLod(uI,uv,0.).rgb; else { x=bl(uv,df); if(df<1.) x=mix(textureLod(uI,uv,0.).rgb,x,df); }
  vec2 ca=c*r2*.0011; x.r=mix(x.r,textureLod(uI,uv+ca,df).r,.7); x.b=mix(x.b,textureLod(uI,uv-ca,df).b,.7);
  float fl=uW.y; if(fl>.001){ vec3 b=bl(uv,3.+base)*.30+bl(uv,4.6+base)*.24+bl(uv,6.+base)*.20; x+=fl*b*.42; x+=fl*vec3(.004,.006,.012); }
  vec3 v=1.-exp(-x); v=mix(v,smoothstep(0.,1.,v),.25*fl);
  // zabrudzenia i drobiny poza ostrością (jasne pole)
  float wl=uW.x+uW.z; vec2 q=c*3.2+vec2(uT*.01,0.); float dust=0.; for(int i=0;i<5;i++){ vec2 d=vec2(h21(vec2(float(i),2.)),h21(vec2(float(i),7.)))*vec2(6.4,3.6)-vec2(3.2,1.8); d+=vec2(sin(uT*.05+float(i)*2.),cos(uT*.043+float(i)))*.35; float e=length(q-d)/(.10+.16*h21(vec2(float(i),11.))); dust+=(smoothstep(1.,.8,e)-.7*smoothstep(.85,.6,e))*.03; } v*=1.-wl*dust;
  v*=mix(vec3(1.),vec3(1.03,1.,.965)-r2*vec3(.13,.14,.13),wl); v*=1.-fl*r2*.22;
  float n=h21(gl_FragCoord.xy+fract(uT*7.13)*vec2(311.,177.))+h21(gl_FragCoord.xy*1.7+fract(uT*3.7)*vec2(97.,231.))-1.; v+=n*(.010+.026*sqrt(max(v,0.))*(fl*.8+.45*wl));
  o=vec4(pow(clamp(v,0.,1.),vec3(mix(1.,.90,fl))),1.); }`;
function prog(vs, fs) { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(o) + s.split('\n').slice(0, 3).join('').slice(0, 60)); gl.attachShader(p, o); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const a = gl.getActiveUniform(p, i); u[a.name] = [gl.getUniformLocation(p, a.name), a.type]; }
  return { use(v) { gl.useProgram(p); let k = 0; for (const n in u) { const [l, t] = u[n], x = v[n]; if (x === undefined) continue; if (t === gl.SAMPLER_2D) { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, x); gl.uniform1i(l, k++); } else if (t === gl.INT) gl.uniform1i(l, x); else if (t === gl.FLOAT) gl.uniform1f(l, x); else if (t === gl.FLOAT_VEC2) gl.uniform2fv(l, x); else if (t === gl.FLOAT_VEC3) gl.uniform3fv(l, x); else gl.uniform4fv(l, x); } } }; }
let P_ = {}, RT = {}, W = 2, H = 2, segN = 0, sprN = 0; const SEGF = 12, SEGMAX = 9000, SPRMAX = 26000, segD = new Float32Array(SEGMAX * SEGF), sprD = new Float32Array(SPRMAX * SEGF), cellD = new Float32Array(2 * MAXC * 4); let segV, sprV, segB, sprB, cellT, quadV;
function tex(w, h, fmt, filter, mip) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, mip ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1, fmt, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mip ? gl.LINEAR : filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; }
function fbo(texs, depth) { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); texs.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0)); if (depth) gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth); gl.drawBuffers(texs.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('bufor obrazu niekompletny'); return f; }
function initGL() {
  if (!gl) throw new Error('ta przeglądarka nie obsługuje WebGL 2'); if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('karta graficzna nie obsługuje buforów zmiennoprzecinkowych'); gl.getExtension('EXT_float_blend');
  P_ = { g1: prog(SEG_VS, SEG_FS(false)), g2: prog(SEG_VS, SEG_FS(true)), spr: prog(SPR_VS, SPR_FS), mat: prog(FULL_VS, MAT_FS), shade: prog(FULL_VS, SHADE_FS), fin: prog(FULL_VS, FINAL_FS) };
  const vao = (max) => { const v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, max * SEGF * 4, gl.DYNAMIC_DRAW); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, SEGF * 4, i * 16); gl.vertexAttribDivisor(i, 1); } return [v, b]; }; [segV, segB] = vao(SEGMAX); [sprV, sprB] = vao(SPRMAX); quadV = gl.createVertexArray(); cellT = tex(2, MAXC, gl.RGBA32F, gl.NEAREST);
}
const Q = { s: 1, mode: 'auto' };
function resize() {
  const dpr = Math.min(devicePixelRatio || 1, 2), cw = canvas.clientWidth || innerWidth, ch = canvas.clientHeight || innerHeight; let k = dpr * (Q.mode === 'ultra' ? Math.max(1, 1.5 / dpr) : Q.mode === 'high' ? 1 : Q.s); k *= Math.min(1, Math.sqrt(7e6 / (cw * ch * k * k))); W = Math.max(8, Math.round(cw * k)); H = Math.max(8, Math.round(ch * k)); setAspect(cw / ch); canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
  for (const t of RT.del || []) t(); const T_ = (f, l, m) => { const t = tex(W, H, f, l, m); RT.del.push(() => gl.deleteTexture(t)); return t; }, FB = (a, d) => { const f = fbo(a, d); RT.del.push(() => gl.deleteFramebuffer(f)); return f; }, dep = () => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, W, H); RT.del.push(() => gl.deleteRenderbuffer(r)); return r; };
  RT = { del: [] }; RT.g1 = T_(gl.RGBA32F, gl.NEAREST); RT.g2 = T_(gl.RGBA32F, gl.NEAREST); RT.c1 = T_(gl.RGBA16F, gl.NEAREST); RT.c2 = T_(gl.RGBA16F, gl.NEAREST); RT.m = T_(gl.RGBA16F, gl.NEAREST); RT.f = T_(gl.RGBA16F, gl.NEAREST); RT.i = T_(gl.RGBA16F, gl.LINEAR, true); RT.fg1 = FB([RT.g1], dep()); RT.fg2 = FB([RT.g2], dep()); RT.fc = FB([RT.c1, RT.c2]); RT.fm = FB([RT.m, RT.f]); RT.fi = FB([RT.i]);
}
/* ---------- zapis komórek i organelli do buforów ---------- */
let vx0, vx1, vy0, vy1;
const seg = (ax, ay, bx, by, ra, rb, pin, id, s0, ang, wob, mar) => { if (segN >= SEGMAX) return; const m = Math.max(ra, rb) + 24 * mar + 4; if (Math.max(ax, bx) + m < vx0 || Math.min(ax, bx) - m > vx1 || Math.max(ay, by) + m < vy0 || Math.min(ay, by) - m > vy1) return; const i = segN++ * SEGF, d = segD; d[i] = ax; d[i + 1] = ay; d[i + 2] = bx; d[i + 3] = by; d[i + 4] = ra; d[i + 5] = rb; d[i + 6] = pin; d[i + 7] = id; d[i + 8] = s0; d[i + 9] = ang; d[i + 10] = wob; d[i + 11] = mar; };
const spr = (t, x, y, ang, a, b, bend, I, id, sd = 0, p = 0) => { if (sprN >= SPRMAX || I < .004 || x < vx0 - 20 || x > vx1 + 20 || y < vy0 - 20 || y > vy1 + 20) return; const i = sprN++ * SEGF, d = sprD; d[i] = x; d[i + 1] = y; d[i + 2] = ang; d[i + 3] = a; d[i + 4] = b; d[i + 5] = bend; d[i + 6] = t; d[i + 7] = 0; d[i + 8] = I; d[i + 9] = id; d[i + 10] = sd; d[i + 11] = p; };
function emit() {
  segN = sprN = 0; const hw = cam.h * aspect / 2, hh = cam.h / 2; vx0 = cam.x - hw; vx1 = cam.x + hw; vy0 = cam.y - hh; vy1 = cam.y + hh;
  for (const c of cells) {
    const id = c.slot, n = c.n, m = c.mit, rm = m >= 0 ? ss(0, .2, m) * (1 - ss(.9, 1, m)) : 0, R = n[0].r, o = id * 8; cellD[o] = c.ty; cellD[o + 1] = c.seed; cellD[o + 2] = m >= 0 ? Math.max(rm, c.an ? 1 : 0) : Math.max(0, 1 - c.age * .8) * (c.gen ? 1 : 0); cellD[o + 3] = c.diff; cellD[o + 4] = Math.min(c.act, 50); cellD[o + 5] = R; cellD[o + 6] = c.tense || 0; cellD[o + 7] = c.dead ? 1 : 0;
    const wob = c.dead ? 2.2 : c.ty === EPI ? lerp(1.5, .5, clamp(c.nb / 4)) : c.ty === BLA ? .7 : c.ty === NEU || c.ty === AST ? .7 : c.ty === CHO ? 1.3 : c.ty === ADI ? lerp(1.0, .6, c.diff) : .8, mar = sc.mat ? 1 : 0;
    if (n.length === 1) seg(n[0].x, n[0].y, n[0].x, n[0].y, R, R, 0, id, 0, c.ang, wob, mar); else if (c.an) { const [a, b] = n; seg(a.x, a.y, b.x, b.y, a.r, b.r, c.pin, id, -c.D / 2, c.ax, wob, mar); } else { let s = 0; for (let i = 0; i < n.length - 1; i++) { const a = n[i], b = n[i + 1]; seg(a.x, a.y, b.x, b.y, a.r, b.r, 0, id, s, c.ang, wob, mar); s += Math.hypot(b.x - a.x, b.y - a.y); } }
    if (c.tr) for (const b of c.tr) { const q = b.p, L = b.max; const s0 = (b.ax ? 2500 : 500) + b.s0; let s = s0; for (let i = 0; i < q.length - 1; i++) { const a = q[i], e = q[i + 1], l = Math.hypot(e[0] - a[0], e[1] - a[1]), t = (s - s0) / L, r0 = b.r * lerp(1, b.ax ? .62 : .38, clamp(t)), r1 = b.r * lerp(1, b.ax ? .62 : .38, clamp(t + l / L)), tip = i === q.length - 2; seg(a[0], a[1], e[0], e[1], r0 + (i === 0 && !b.par ? 1.1 * (c.ty === NEU ? 1 : .5) : 0), tip && b.grow ? r1 + .7 : tip && b.syn ? r1 + .9 : r1, 0, id, s, 0, tip && b.grow ? 1.1 : .12, 0); s += l; } }
    const [cx, cy] = mid(c), ca = Math.cos(c.ang), sa = Math.sin(c.ang);
    if (cx < vx0 - 150 || cx > vx1 + 150 || cy < vy0 - 60 || cy > vy1 + 60) continue;
    if (m < 0) { // interfaza
      const wake = c.gen ? ss(0, 1.6, c.age) : 1, g = lerp(.86, 1, wake); for (const k of c.nuc) { let [x, y, a, r] = along(c, n.length > 1 && c.nuc.length === 1 ? (n.length - 1) / 2 : k.u, k.v * (c.tube ? 1 : 1)); if (c.nv) { const [x2, y2] = along(c, Math.cos(k.a) * .80, Math.sin(k.a) * .80); x = lerp(x, x2, c.nv); y = lerp(y, y2, c.nv); a = c.nv > .5 ? c.ang + k.a + PI / 2 : a; } if (n.length === 1 && !c.nv) { x += Math.cos(k.a) * r * .08; y += Math.sin(k.a) * r * .08; a += k.a; }
        const B = c.cn > 1 || c.tube ? c.r * c.nk : R * c.nk, el = c.tube ? 1.45 : c.cn > 1 ? lerp(1, 1.42, c.spread) : 1.08; let a1 = B * el * k.k * g, b1 = B * k.k * g * (c.tube ? .62 : c.cn > 1 ? lerp(.95, .72, c.spread) : k.e); if (c.nv) { a1 = lerp(a1, 4.6, c.nv); b1 = lerp(b1, 2.0, c.nv); } spr(1, x, y, a, a1, b1, 0, c.dead ? 1.6 : 1, id, k.s, c.dead ? .8 : 1 - wake); }
      const mk_ = c.lp ? 1 - ss(.15, .5, c.diff) * .6 : 1, big = R > 14 ? 1.25 : 1; for (const q of c.mt) { let x, y, a; const jx = Math.sin(T * .5 + q.p) * .05, jy = Math.cos(T * .43 + q.p * 2) * .05; if (n.length > 1) { [x, y, a] = along(c, (q.u + jx * .3) * (n.length - 1), q.v); a += q.b * 3; } else { [x, y] = along(c, Math.cos(q.a + jx) * (q.d + jy) * .92, Math.sin(q.a + jx) * (q.d + jy) * .92); a = q.w + jx * 6; } spr(3, x, y, a, q.l * big, .27 * big, q.b, .9 * mk_, id); }
      if (c.lp) for (const l of c.lp) if (l.r > .15) spr(4, cx + Math.cos(l.a + c.ang) * l.d * R, cy + Math.sin(l.a + c.ang) * l.d * R, 0, l.r, l.r, 0, 1, id);
    } else { // mitoza
      const rM = c.r, ux = Math.cos(c.ax), uy = Math.sin(c.ax), nr = R * 0 + c.r0 * c.nk, fade = 1 - ss(.13, .21, m); if (fade > 0) { const [x, y] = c.n.length > 1 && !c.an ? along(c, (c.n.length - 1) / 2, 0) : [cx, cy]; spr(1, x, y, c.ax, nr * lerp(1.1, 1, m / .2), nr, 0, fade, id, c.nuc[0].s, ss(0, .12, m)); }
      const on = ss(.10, .19, m), pl = ss(.17, .33, m), sep = ss(.50, .72, m), pole = c.an ? Math.max(c.D / 2 + rM * .10, rM * .55) : rM * .60, w = ss(.70, .88, m), sc_ = clamp(c.r0 / 9, .75, 1.55), pw = Math.min(c.r0 * .52, 11);
      if (w < 1) for (const k of c.ch) { const jx = Math.sin(T * 2.1 + k.p) * .35 * sc_, px = Math.cos(k.a) * k.d * nr, py = Math.sin(k.a) * k.d * nr, x0 = lerp(px, k.j * .45 * sc_ + jx, pl), y0 = lerp(py, k.o * pw, pl); for (const s of [-1, 1]) { const x = x0 * (1 - sep) + s * (.32 * sc_ * pl * (1 - sep) + sep * pole * lerp(.96, 1, Math.abs(k.o))), y = y0 * lerp(1, .62, sep), a = c.ax + lerp(k.w, PI / 2 + k.j * .25, pl); if (sep < .02 && s > 0 && pl < .5) continue; const bend = s * sep * (1 - w) * .30 / sc_; spr(2, cx + ux * x - uy * y, cy + uy * x + ux * y, a, lerp(1.35, 1.15, sep) * k.l * sc_, .40 * sc_, bend, on * (1 - w) * .95, id); } }
      if (w > 0) for (const s of [-1, 1]) { const x = s * lerp(pole, c.D / 2, ss(.8, 1, m)), nr2 = c.r0 * (sc.halve ?? .8) * c.nk * .86; spr(1, cx + ux * x, cy + uy * x, c.ax, nr2 * lerp(.72, 1.05, w), nr2 * lerp(.9, .95, w), 0, w, id, c.nuc[0].s * .5 + (s + 1) * .25, 1 - ss(.86, 1, m) * .15); }
      const sp = ss(.10, .24, m) * (1 - ss(.72, .86, m)); if (sp > 0) spr(5, cx, cy, c.ax, lerp(rM * .28, pole * 1.02, ss(.1, .3, m)), pw * 1.12, 0, sp, id, c.seed, 1); const mb = ss(.72, .84, m); if (mb > 0) spr(5, cx, cy, c.ax, Math.min(rM * .55, c.D * .3) + .5, lerp(rM * .5, .9, c.pin), 0, mb * .8 * (1 - ss(.97, 1, m) * .5), id, c.seed, 0);
      const rg = ss(.60, .70, m) * (1 - ss(.94, 1, m)); if (rg > 0) spr(6, cx, cy, c.ax, rM, 1.6, 0, rg * .9, id); for (const q of c.mt) { const s = q.u < .5 ? -1 : 1, f = c.an ? c.D / 2 : 0, x = Math.cos(q.a) * q.d * R * .9 + s * f, y = Math.sin(q.a) * q.d * R * .9; spr(3, cx + ux * x - uy * y, cy + uy * x + ux * y, q.w, q.l, .27, q.b, .7, id); }
    }
  }
}
const COL = [ // aktyna, mikrotubule, DNA, mitochondria, tłuszcz, macierz
  [[.95, .28, .62], [.10, .75, .55], [.16, .42, 1.5], [.95, .42, .10], [1, .8, .3], [0, 0, 0]],
  [[1.25, .34, .10], [.05, .72, .28], [.14, .36, 1.55], [.75, .12, .42], [1, .8, .3], [0, 0, 0]],
  [[1.15, .16, .20], [.12, .70, .30], [.18, .38, 1.55], [.55, .30, .08], [1, .8, .3], [.10, .35, .30]],
  [[.40, .25, .60], [.10, .78, .30], [.20, .36, 1.45], [1.15, .30, .16], [1, .8, .3], [0, 0, 0]],
  [[1.05, .28, .75], [.45, .20, .60], [.20, .42, 1.5], [.95, .55, .15], [1, .8, .3], [.05, .62, .42]],
  [[.10, .62, .72], [.08, .42, .50], [.25, .40, 1.5], [.80, .22, .30], [1.25, .74, .10], [.05, .30, .30]]];
function render(w3, def) {
  emit(); const C = [cam.x, cam.y, 2 / (cam.h * aspect), 2 / cam.h], px = cam.h / H; gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.bindBuffer(gl.ARRAY_BUFFER, segB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, segD, 0, segN * SEGF); gl.bindBuffer(gl.ARRAY_BUFFER, sprB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, sprD, 0, sprN * SEGF); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, cellT); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 2, MAXC, gl.RGBA, gl.FLOAT, cellD);
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.bindVertexArray(segV); const V = { uCam: C, uT: T, uPx: px, uMar: 24, uG1: RT.g1, uG2: RT.g2, uC1: RT.c1, uC2: RT.c2, uD: cellT };
  for (const [f, p] of [[RT.fg1, P_.g1], [RT.fg2, P_.g2]]) { gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.clearBufferfv(gl.COLOR, 0, [1000, -1, 0, 0]); gl.clearBufferfv(gl.DEPTH, 0, [1]); p.use(V); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, segN); }
  gl.disable(gl.DEPTH_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, RT.fc); gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 0]); gl.clearBufferfv(gl.COLOR, 1, [0, 0, 0, 0]); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.bindVertexArray(sprV); P_.spr.use(V); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, sprN); gl.disable(gl.BLEND);
  gl.bindVertexArray(quadV); const k = COL[sc.colors]; gl.bindFramebuffer(gl.FRAMEBUFFER, RT.fm); P_.mat.use({ ...V, uZona: sc.zona ? [0, 0, st.R + 6 * lerp(1, .6, clamp((st.R - 55) / 21)), 12 * lerp(1, .55, clamp((st.R - 55) / 21))] : [0, 0, 0, 0], uMat: sc.mat ? sc.mat() : 0, uFib: sc.fib ? sc.fib() : 0, uKey: sc.colors, uActin: k[0], uTub: k[1], uDna: k[2], uMito: k[3], uLip: k[4], uEcm: k[5] }); gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.bindFramebuffer(gl.FRAMEBUFFER, RT.fi); P_.shade.use({ uM: RT.m, uF: RT.f, uW: w3, uPx: px, uCam: C }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, RT.i); gl.generateMipmap(gl.TEXTURE_2D);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); P_.fin.use({ uI: RT.i, uW: w3, uDef: def, uT: T % 100, uAsp: aspect, uRes: [W, H] }); gl.drawArrays(gl.TRIANGLES, 0, 3);
}

export { Q, canvas, initGL, render, resize, segN, sprN };
