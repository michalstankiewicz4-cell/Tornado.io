'use strict';
/* ===== silnik obrazu: WebGL 2, jedno słońce z cieniem, zakamarki (AO z głębi), tło jak w studiu ===== */
const V={sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add:(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],nor:(a)=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]}};
const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)o[c*4+r]+=a[k*4+r]*b[c*4+k];return o};
const lookAt=(e,t,u)=>{const z=V.nor(V.sub(e,t)),x=V.nor(V.cross(u,z)),y=V.cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-V.dot(x,e),-V.dot(y,e),-V.dot(z,e),1])};
const persp=(f,a,n,r)=>{const t=1/Math.tan(f/2);return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(r+n)/(n-r),-1,0,0,2*r*n/(n-r),0])},ortho=(r,n,f)=>new Float32Array([1/r,0,0,0,0,1/r,0,0,0,0,-2/(f-n),0,0,0,-(f+n)/(f-n),1]);
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t,sstep=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const mulberry=(a)=>()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
function createEngine(cv){
  const gl=cv.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});if(!gl)throw new Error('Ta przeglądarka nie obsługuje WebGL 2.');
  const VS=`#version 300 es
precision highp float; layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aC; uniform mat4 uVP,uM; out vec3 vP,vN,vL; out vec4 vC;
void main(){ vec4 p=uM*vec4(aP,1.); vP=p.xyz; vL=aP; vN=mat3(uM)*aN; vC=aC; gl_Position=uVP*p; }`;
  const COMMON=`precision highp float; precision highp int; precision highp sampler2D; uniform sampler2D uSh,uDe; uniform mat4 uSV; uniform vec3 uEye,uBgA,uBgB,uFl; uniform vec4 uScr; uniform vec3 uFw;
const vec3 L=vec3(-.471,.779,.414);
float h1(vec2 p){ vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
float shadow(vec3 p,vec3 n){ vec3 q=(uSV*vec4(p+n*uScr.w*.009,1.)).xyz*.5+.5; if(q.x<.003||q.y<.003||q.x>.997||q.y>.997) return 1.; float r=ign(gl_FragCoord.xy)*6.283,s=0.; for(int i=0;i<16;i++){ float a=r+float(i)*2.39996,d=sqrt((float(i)+.5)/16.)*.0032; s+=step(q.z-.0016,textureLod(uSh,q.xy+vec2(cos(a),sin(a))*d,0.).r); } return s/16.; }
float lin(float d){ float n=uScr.z*.02,f=uScr.z*12.; return n*f/(f-d*(f-n)); }
/* zakamarki: ile otoczenia zasłaniają sąsiednie punkty obrazu */
float occ(vec3 p,vec3 n){ vec2 uv=gl_FragCoord.xy/uScr.xy; float z=dot(p-uEye,uFw),R=uScr.w*.075,pr=R/z*uScr.y*1.9,o=0.,r=ign(gl_FragCoord.xy)*6.283; pr=min(pr,uScr.y*.16); for(int i=0;i<14;i++){ float a=r+float(i)*2.39996,k=(float(i)+.6)/14.; vec2 u=uv+vec2(cos(a),sin(a))*pr*k/uScr.xy; float zz=lin(textureLod(uDe,u,0.).r),dz=z-zz; o+=smoothstep(R*.04,R*.22,dz)*(1.-smoothstep(R*1.0,R*2.6,dz)); } return 1.-.92*o/14.; }
vec3 env(vec3 d){ float y=d.y; vec3 c=mix(uFl*.55,mix(uBgA,vec3(1.),.35),smoothstep(-.15,.25,y)); c+=vec3(1.05,1.,.92)*smoothstep(.55,.72,dot(d,normalize(vec3(-.5,.75,.55))))*1.5; c+=vec3(.75,.85,1.)*smoothstep(.72,.86,dot(d,normalize(vec3(.85,.35,-.2))))*.9; return c; }
vec3 lit(vec3 al,float ro,float me,vec3 N,vec3 V,float sh,float ao,float thin){ vec3 H=normalize(L+V); float nl=max(dot(N,L),0.),nv=max(dot(N,V),.04),nh=max(dot(N,H),0.),vh=max(dot(V,H),0.),a=ro*ro,a2=a*a,d=nh*nh*(a2-1.)+1.,D=a2/(3.1416*d*d),k=(ro+1.)*(ro+1.)*.125,G=1./((nl*(1.-k)+k)*(nv*(1.-k)+k)); vec3 f0=mix(vec3(.04),al,me),F=f0+(1.-f0)*pow(1.-vh,5.);
  vec3 sun=vec3(1.,.93,.82)*2.7,c=(al*(1.-me)*(1.-F)+D*G*F*.785)*nl*sh*sun; vec3 sky=mix(uFl*.40,mix(uBgA,vec3(.85,.9,1.),.4)*.60,N.y*.5+.5); c+=al*(1.-me)*sky*ao; vec3 R=reflect(-V,N); vec3 fr=f0+(max(vec3(1.-ro),f0)-f0)*pow(1.-nv,5.); vec3 e=mix(env(R),sky*1.1,smoothstep(.2,.9,ro)); c+=e*fr*ao*mix(.55,1.,sh); c+=al*thin*max(dot(-N,L),0.)*sh*sun*.6; return c; }
vec3 tone(vec3 x){ x*=.82; x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14); return pow(clamp(x,0.,1.),vec3(1./2.2)); }`;
  const FS=`#version 300 es
${COMMON}
in vec3 vP,vN,vL; in vec4 vC; out vec4 o; uniform vec4 uMat; uniform float uPick;
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); float r=0.; for(int k=0;k<8;k++){ vec3 g=vec3(k&1,(k>>1)&1,k>>2); vec3 w=mix(1.-f,f,g); vec3 q=fract((i+g)*.1031); q+=dot(q,q.zyx+31.32); r+=fract((q.x+q.y)*q.z)*w.x*w.y*w.z; } return r; }
void main(){ vec3 V=normalize(uEye-vP),N=normalize(vN); if(!gl_FrontFacing) N=-N; if(dot(N,V)<-.2) N=-N; vec3 al=vC.rgb; float ro=clamp(vC.a,.05,1.); 
  if(uMat.z>0.){ float s=uMat.w,e=.35/s; float a=n3(vL*s),b=n3(vL*s*2.7+9.); float g=a*.65+b*.35; vec3 d=vec3(n3(vL*s+vec3(e*s,0,0))-a,n3(vL*s+vec3(0,e*s,0))-a,n3(vL*s+vec3(0,0,e*s))-a); N=normalize(N-d*uMat.z); al*=1.+(g-.5)*uMat.z*.9; ro=clamp(ro+(g-.5)*.25*uMat.z,.05,1.); }
  vec3 c=lit(al,ro,uMat.x,N,V,shadow(vP,normalize(vN)*(gl_FrontFacing?1.:-1.)),occ(vP,N),uMat.y); c=mix(c,c*1.25+.06,uPick); o=vec4(tone(c),1.); }`;
  const FD=`#version 300 es
precision highp float; void main(){}`;
  const VG=`#version 300 es
precision highp float; uniform mat4 uVP; uniform vec4 uScr; out vec3 vP; void main(){ vec2 q=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.; vP=vec3(q.x,0.,q.y)*uScr.w*9.; gl_Position=uVP*vec4(vP,1.); }`;
  const FG=`#version 300 es
${COMMON}
in vec3 vP; out vec4 o; uniform float uGr; void main(){ vec3 V=normalize(uEye-vP),N=vec3(0.,1.,0.); vec3 al=uFl*(.97+.05*h1(gl_FragCoord.xy)); vec3 c=tone(lit(al,.75,0.,N,V,shadow(vP,N),occ(vP,N),0.)); if(uGr>0.){ vec2 g=abs(fract(vP.xz/uGr-.5)-.5)/fwidth(vP.xz/uGr); c*=1.-.10*(1.-smoothstep(.6,1.5,min(g.x,g.y))); } vec2 u=gl_FragCoord.xy/uScr.xy; vec3 bg=mix(uBgB,uBgA,smoothstep(.0,1.,u.y)); o=vec4(mix(c,bg,smoothstep(uScr.w*1.6,uScr.w*5.,length(vP))),1.); }`;
  const FB=`#version 300 es
${COMMON}
out vec4 o; void main(){ vec2 u=gl_FragCoord.xy/uScr.xy; o=vec4(mix(uBgB,uBgA,smoothstep(0.,1.,u.y))+(h1(gl_FragCoord.xy)-.5)/255.,1.); }`;
  const VB=`#version 300 es
precision highp float; void main(){ vec2 q=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.; gl_Position=vec4(q,.99999,1.); }`;
  const prog=(v,f)=>{const p=gl.createProgram();const sh=[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]].map(([t,s])=>{const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h);return h});gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error('Shader: '+gl.getProgramInfoLog(p)+sh.map((h)=>gl.getShaderInfoLog(h)).join(' '));const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i);u[a.name]=gl.getUniformLocation(p,a.name)}return{p,u}};
  const P={main:prog(VS,FS),depth:prog(VS,FD),ground:prog(VG,FG),back:prog(VB,FB)},none=gl.createVertexArray(),SM=2048;
  const dtex=(w,h)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,w,h,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);return t};
  const fbo=(t)=>{const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,t,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);return f};
  const tS=dtex(SM,SM),fS=fbo(tS);let tD=dtex(4,4),fD=fbo(tD),dw=4,dh=4;
  const meshes=new Set(),E={gl,cam:{yaw:.6,pitch:.35,zoom:1,t:[0,1,0]},radius:6,center:[0,1,0],bgA:[.62,.72,.86],bgB:[.30,.38,.52],floor:[.42,.48,.60],grid:0,ground:true,spin:0,onTap:null,eye:[0,0,0]};
  E.mesh=(o={})=>{const va=gl.createVertexArray(),b=[0,1,2,3].map(()=>gl.createBuffer());gl.bindVertexArray(va);[3,3,4].forEach((n,i)=>{gl.bindBuffer(gl.ARRAY_BUFFER,b[i]);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,0,0)});gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b[3]);gl.bindVertexArray(null);
    const m={n:0,visible:true,M:new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),mat:[0,0,0,1],pick:0,...o,set(g){[g.pos,g.nor,g.col].forEach((d,i)=>{if(!d)return;gl.bindBuffer(gl.ARRAY_BUFFER,b[i]);gl.bufferData(gl.ARRAY_BUFFER,d,gl.DYNAMIC_DRAW)});if(g.idx){gl.bindVertexArray(va);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b[3]);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,g.idx,gl.DYNAMIC_DRAW);gl.bindVertexArray(null);m.n=g.idx.length}return m},place(x,y,z,s=1,ry=0){const c=Math.cos(ry)*s,q=Math.sin(ry)*s;m.M=new Float32Array([c,0,-q,0,0,s,0,0,q,0,c,0,x,y,z,1]);return m},free(){meshes.delete(m);b.forEach((x)=>gl.deleteBuffer(x));gl.deleteVertexArray(va)}};m.va=va;meshes.add(m);return m};
  E.clear=()=>{for(const m of[...meshes])m.free()};
  const uni=(q,vp)=>{gl.useProgram(q.p);const u=q.u;gl.uniformMatrix4fv(u.uVP,false,vp);if(u.uSh){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tS);gl.uniform1i(u.uSh,0)}if(u.uDe){gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,tD);gl.uniform1i(u.uDe,1);gl.activeTexture(gl.TEXTURE0)}if(u.uSV)gl.uniformMatrix4fv(u.uSV,false,E.sv);if(u.uEye)gl.uniform3fv(u.uEye,E.eye);if(u.uFw)gl.uniform3fv(u.uFw,E.fw);if(u.uBgA)gl.uniform3fv(u.uBgA,E.bgA);if(u.uBgB)gl.uniform3fv(u.uBgB,E.bgB);if(u.uFl)gl.uniform3fv(u.uFl,E.floor);if(u.uScr)gl.uniform4f(u.uScr,cv.width,cv.height,E.dist,E.radius);if(u.uGr)gl.uniform1f(u.uGr,E.grid)};
  const draw=(q)=>{for(const m of meshes){if(!m.visible||!m.n)continue;gl.uniformMatrix4fv(q.u.uM,false,m.M);if(q.u.uMat)gl.uniform4fv(q.u.uMat,m.mat);if(q.u.uPick)gl.uniform1f(q.u.uPick,m.pick);gl.bindVertexArray(m.va);gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_INT,0)}};
  const FOV=.62;
  E.view=()=>{const w=cv.clientWidth||1,h=cv.clientHeight||1,as=w/h,c=E.cam,d=E.radius*1.12/Math.sin(FOV/2)/Math.min(1,as*.92)*c.zoom,cp=Math.cos(c.pitch);const eye=[c.t[0]+Math.sin(c.yaw)*cp*d,Math.max(.03*E.radius,c.t[1]+Math.sin(c.pitch)*d),c.t[2]+Math.cos(c.yaw)*cp*d];return{as,d,eye,vp:mul(persp(FOV,as,d*.02,d*12),lookAt(eye,c.t,[0,1,0]))}};
  E.ray=(x,y)=>{const r=cv.getBoundingClientRect(),v=E.view(),T=Math.tan(FOV/2),a=((x-r.left)/r.width*2-1)*T*v.as,b=(1-(y-r.top)/r.height*2)*T,f=V.nor(V.sub(E.cam.t,v.eye)),rt=V.nor(V.cross(f,[0,1,0])),u=V.cross(rt,f);return{o:v.eye,d:V.nor(V.add(V.add(f,rt,a),u,b))}};
  E.project=(p)=>{const m=E.view().vp,w=m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15];return[(m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12])/w*.5+.5,.5-(m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13])/w*.5]};
  E.home=()=>{E.cam.t=[...E.center];E.cam.zoom=1};
  E.render=()=>{const k=Math.min(devicePixelRatio||1,2),w=Math.max(1,Math.round(cv.clientWidth*k)),h=Math.max(1,Math.round(cv.clientHeight*k));if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
    if(dw!==w||dh!==h){gl.deleteTexture(tD);gl.deleteFramebuffer(fD);tD=dtex(w,h);fD=fbo(tD);dw=w;dh=h}
    const v=E.view(),R=E.radius*1.5,L=[-.471,.779,.414];E.eye=v.eye;E.dist=v.d;E.fw=V.nor(V.sub(E.cam.t,v.eye));E.sv=mul(ortho(R,1,R*7),lookAt(V.add(E.center,L,R*3.5),E.center,[0,1,0]));
    gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.bindFramebuffer(gl.FRAMEBUFFER,fS);gl.viewport(0,0,SM,SM);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.5,2);uni(P.depth,E.sv);draw(P.depth);gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.FRAMEBUFFER,fD);gl.viewport(0,0,w,h);gl.clear(gl.DEPTH_BUFFER_BIT);uni(P.depth,v.vp);draw(P.depth);if(E.ground){uni(P.ground,v.vp);gl.colorMask(false,false,false,false);gl.bindVertexArray(none);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,null);gl.drawArrays(gl.TRIANGLES,0,3);gl.colorMask(true,true,true,true)}
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);uni(P.main,v.vp);draw(P.main);gl.bindVertexArray(none);if(E.ground){uni(P.ground,v.vp);gl.drawArrays(gl.TRIANGLES,0,3)}uni(P.back,v.vp);gl.drawArrays(gl.TRIANGLES,0,3)};
  /* kamera: przeciąganie obraca, prawy przycisk albo dwa palce przesuwają, kółko przybliża w miejsce pod kursorem */
  const pts=new Map();let pinch=0,moved=0,btn=0;
  const zoom=(k,x,y)=>{const c=E.cam,z=clamp(c.zoom*k,.06,1.7),q=1-z/c.zoom,r=E.ray(x,y),n=V.nor(V.sub(r.o,c.t)),u=V.dot(V.sub(c.t,r.o),n)/(V.dot(r.d,n)||-1),p=V.add(r.o,r.d,u);c.t=V.add(c.t,V.sub(p,c.t),q);c.zoom=z;const o=V.sub(c.t,E.center),l=Math.hypot(...o),m=E.radius*1.3*Math.max(0,1-z*.8);if(l>m)c.t=V.add(E.center,o,m/l)};
  const pan=(dx,dy)=>{const v=E.view(),s=v.d*Math.tan(FOV/2)*2/cv.clientHeight,f=V.nor(V.sub(E.cam.t,v.eye)),r=V.nor(V.cross(f,[0,1,0])),u=V.cross(r,f);E.cam.t=V.add(V.add(E.cam.t,r,-dx*s),u,dy*s)};
  cv.addEventListener('contextmenu',(e)=>e.preventDefault());cv.addEventListener('pointerdown',(e)=>{cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);if(pts.size===1){moved=0;btn=e.button}});
  cv.addEventListener('pointermove',(e)=>{const o=pts.get(e.pointerId);if(!o){E.onHover&&E.onHover(e.clientX,e.clientY);return}const n=[e.clientX,e.clientY],dx=n[0]-o[0],dy=n[1]-o[1];pts.set(e.pointerId,n);moved+=Math.abs(dx)+Math.abs(dy);if(pts.size===2){const[a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)zoom(pinch/d,(a[0]+b[0])/2,(a[1]+b[1])/2);pinch=d;pan(dx/2,dy/2);return}if(btn===2){pan(dx,dy);return}E.touched=true;E.cam.yaw-=dx*.006;E.cam.pitch=clamp(E.cam.pitch+dy*.005,E.minPitch??-.1,1.5)});
  const up=(e)=>{const had=pts.delete(e.pointerId);pinch=0;if(had&&e.type==='pointerup'&&moved<6&&btn===0&&!pts.size&&E.onTap)E.onTap(e.clientX,e.clientY)};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  cv.addEventListener('wheel',(e)=>{e.preventDefault();E.touched=true;zoom(Math.exp(e.deltaY*.0011),e.clientX,e.clientY)},{passive:false});
  return E;
}
/* zbiera proste bryły w jedną siatkę */
function builder(){const pos=[],nor=[],col=[],idx=[];const B={pos,nor,col,idx,
  quad(a,b,c,d,k,n){n=n||V.nor(V.cross(V.sub(b,a),V.sub(c,a)));const o=pos.length/3;for(const p of[a,b,c,d]){pos.push(...p);nor.push(...n);col.push(...k)}idx.push(o,o+1,o+2,o,o+2,o+3);return B},
  tri(a,b,c,k){const n=V.nor(V.cross(V.sub(b,a),V.sub(c,a))),o=pos.length/3;for(const p of[a,b,c]){pos.push(...p);nor.push(...n);col.push(...k)}idx.push(o,o+1,o+2);return B},
  box(x0,y0,z0,x1,y1,z1,k,f=(p)=>p){const p=(x,y,z)=>f([x,y,z]),q=[[p(x0,y0,z1),p(x1,y0,z1),p(x1,y1,z1),p(x0,y1,z1)],[p(x1,y0,z0),p(x0,y0,z0),p(x0,y1,z0),p(x1,y1,z0)],[p(x0,y1,z1),p(x1,y1,z1),p(x1,y1,z0),p(x0,y1,z0)],[p(x0,y0,z0),p(x1,y0,z0),p(x1,y0,z1),p(x0,y0,z1)],[p(x1,y0,z1),p(x1,y0,z0),p(x1,y1,z0),p(x1,y1,z1)],[p(x0,y0,z0),p(x0,y0,z1),p(x0,y1,z1),p(x0,y1,z0)]];for(const s of q)B.quad(...s,k);return B},
  /* rurka wzdłuż punktów [x,y,z,r]; end — zaokrąglone końce */
  tube(P,seg,k){const o=pos.length/3,n=P.length;let N=null;for(let i=0;i<n;i++){const T=V.nor(V.sub(P[Math.min(n-1,i+1)],P[Math.max(0,i-1)]));if(!N)N=V.nor(V.cross(T,Math.abs(T[1])>.9?[1,0,0]:[0,1,0]));N=V.nor(V.add(N,T,-V.dot(N,T)));const b=V.cross(T,N),c=typeof k==='function'?k(i/(n-1)):k,sl=n>1?(P[Math.max(0,i-1)][3]-P[Math.min(n-1,i+1)][3])/(Math.hypot(...V.sub(P[Math.min(n-1,i+1)],P[Math.max(0,i-1)]))||1):0;for(let j=0;j<=seg;j++){const a=j/seg*6.2831853,d=V.add(N.map((v)=>v*Math.cos(a)),b,Math.sin(a));pos.push(P[i][0]+d[0]*P[i][3],P[i][1]+d[1]*P[i][3],P[i][2]+d[2]*P[i][3]);nor.push(...V.nor(V.add(d,T,sl)));col.push(...c);if(i<n-1&&j<seg){const q=o+i*(seg+1)+j;idx.push(q,q+1,q+seg+1,q+1,q+seg+2,q+seg+1)}}}return B},
  done(){return{pos:new Float32Array(pos),nor:new Float32Array(nor),col:new Float32Array(col),idx:new Uint32Array(idx)}}};return B}
/* wątek z funkcji (działa też z dysku) */
/* Liczenie w tle. Niektóre podglądy (np. w czacie) nie pozwalają uruchomić wątku z pliku w pamięci, więc są trzy drogi:
   wątek z adresu blob:, wątek z adresu data:, a na końcu liczenie na stronie, małymi porcjami. */
let workerWay=0;
function worker(...fns){const fn=fns[fns.length-1],q=[],h={onmessage:null,dead:false,send:null,postMessage(d){h.send?h.send(d):q.push(d)},terminate(){h.dead=true;h.w&&h.w.terminate()}},open=(send)=>{h.send=send;for(const d of q.splice(0))send(d)};
  const code=()=>fns.map((f)=>f.toString()).join('\n')+`\nself.postMessage({ok:1});(${fn.name})(self);`,url=[()=>URL.createObjectURL(new Blob([code()],{type:'text/javascript'})),()=>'data:text/javascript;charset=utf-8,'+encodeURIComponent(code())];
  const go=(i)=>{if(h.dead)return;workerWay=i;if(i>1){const s={main:true,t:0,get dead(){return h.dead},postMessage(d){setTimeout(()=>{if(!h.dead&&h.onmessage)h.onmessage({data:d})},0)}};fn(s);open((d)=>setTimeout(()=>{if(!h.dead)s.onmessage({data:d})},0));return}
    let w,ok=false,bad=false;const fail=()=>{if(ok||bad)return;bad=true;clearTimeout(t);if(w)w.terminate();go(i+1)},t=setTimeout(fail,4000);
    try{w=h.w=new Worker(url[i]());w.onerror=(e)=>{if(!ok){e.preventDefault&&e.preventDefault();fail()}};w.onmessage=(e)=>{if(bad)return;if(!ok){ok=true;clearTimeout(t);open((d)=>w.postMessage(d));return}h.onmessage&&h.onmessage(e)}}catch{fail()}};
  go(workerWay);return h}
/* siatka powierzchni pola f = iso (surface nets): po jednym wierzchołku na komórkę, normalna z gradientu pola */
function surfaceNets(f,nx,ny,nz,iso){
  const at=(x,y,z)=>f[x+nx*(y+ny*z)],id=new Int32Array(nx*ny*nz).fill(-1),P=[],N=[],I=[];
  for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){let m=0;const v=[];for(let k=0;k<8;k++){const q=at(x+(k&1),y+(k>>1&1),z+(k>>2));v.push(q);if(q>iso)m|=1<<k}if(m===0||m===255)continue;let c=0,sx=0,sy=0,sz=0;
    for(let k=0;k<8;k++)for(let b=0;b<3;b++){const j=k|1<<b;if(j===k)continue;if((m>>k&1)===(m>>j&1))continue;const t=(iso-v[k])/(v[j]-v[k]);sx+=(k&1)+(b===0?t:0);sy+=(k>>1&1)+(b===1?t:0);sz+=(k>>2)+(b===2?t:0);c++}
    id[x+nx*(y+ny*z)]=P.length/3;const px=sx/c,py=sy/c,pz=sz/c;P.push(x+px,y+py,z+pz);
    const w=(a,b)=>a*(1-b),g=(d)=>{let r=0;for(let k=0;k<8;k++){const s=(k>>d&1)?1:-1,a=d===0?1:(k&1)?px:1-px,b=d===1?1:(k>>1&1)?py:1-py,e=d===2?1:(k>>2)?pz:1-pz;r+=s*v[k]*a*b*e}return r};const gx=-g(0),gy=-g(1),gz=-g(2),l=Math.hypot(gx,gy,gz)||1;N.push(gx/l,gy/l,gz/l)}
  for(let z=1;z<nz-1;z++)for(let y=1;y<ny-1;y++)for(let x=1;x<nx-1;x++){const a=at(x,y,z)>iso,q=(dx,dy,dz)=>id[(x-dx)+nx*((y-dy)+ny*(z-dz))];
    const F=(b,p0,p1,p2,p3)=>{if(b)I.push(p0,p1,p2,p0,p2,p3);else I.push(p0,p2,p1,p0,p3,p2)};
    if(a!==at(x+1,y,z)>iso)F(a,q(0,1,1),q(0,0,1),q(0,0,0),q(0,1,0));if(a!==at(x,y+1,z)>iso)F(a,q(1,0,1),q(1,0,0),q(0,0,0),q(0,0,1));if(a!==at(x,y,z+1)>iso)F(a,q(1,1,0),q(0,1,0),q(0,0,0),q(1,0,0))}
  return{pos:new Float32Array(P),nor:new Float32Array(N),idx:new Uint32Array(I)};
}
