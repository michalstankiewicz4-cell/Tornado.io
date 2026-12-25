// Etap 1: wyciaga GLSL z wersji WebGL 2, zamienia na podzbior dla transpilera i zapisuje moduly TSL
import fs from 'fs'; import Transpiler from 'three/examples/jsm/transpiler/Transpiler.js'; import GLSLDecoder from 'three/examples/jsm/transpiler/GLSLDecoder.js'; import TSLEncoder from 'three/examples/jsm/transpiler/TSLEncoder.js';
const rd=(f)=>fs.readFileSync(new URL('./glsl/'+f,import.meta.url),'utf8');
const src=`const RE=6371000,SIZE=49152,WORLD=245760,FAR=260000,VOL=[10000,9000],VENT=3150,WIND=.35;`+['2_shaders.js','3_volume.js','3b_glazy.js','4_post.js'].map(rd).join('\n').replace(/function icos[\s\S]*?return \{ v: va, n: I.length \}; \}/,'');
const names=[...src.matchAll(/^const ([A-Z][A-Z0-9_]*) = /gm)].map(m=>m[1]); const G=new Function(src+`\nreturn {${names.join(',')}};`)();
if(process.argv[2]==='dump'){ console.log(names.join(' ')); if(process.argv[3]) console.log(G[process.argv[3]]); process.exit(); }
export const miss=[]; const R=(s,a,b,n=1)=>{ const c=s.split(a).length-1; if(c!==n) miss.push([c,n,a.slice(0,90)]); return s.split(a).join(b); };
// --- wspolne przeksztalcenia ---
const args=(s,i)=>{ let d=0,o=[],b=i; for(let k=i;;k++){ const c=s[k]; if(c==='('||c==='[') d++; else if((c===')'&&d===0)){ o.push(s.slice(b,k)); return [o,k]; } else if(c===')'||c===']') d--; else if(c===','&&d===0){ o.push(s.slice(b,k)); b=k+1; } } };
const ARR=new Set(['uD','uBi','uFd','uFs']);
export function calls(s){ const re=/\b(textureLod|textureGrad|texelFetch|texture|tl)\(/g; let m; while((m=re.exec(s))){ const [a,e]=args(s,m.index+m[0].length); const t=a[0].trim(); let r; const uv=a[1]; if(m[1]==='tl') r=`${{uH:'hH',uHw:'hW',uWl:'hL',uS:'hS',uSw:'hSw'}[t]}(${uv}${t==='uH'||t==='uHw'?','+a[2]:''})`; else { let u=[uv]; if(ARR.has(t)){ const q=uv.trim(); if(!q.startsWith('vec3(')) throw new Error('warstwa '+q); const [z]=args(q,5); u=z.length===2?[z[0],z[1]]:[`vec2(${z[0]},${z[1]})`,z[2]]; } const k={texture:'s',textureLod:'l',textureGrad:'g',texelFetch:'f'}[m[1]]; r=`${t}_${k}(${[...u,...a.slice(2)].join(',')})`; } s=s.slice(0,m.index)+r+s.slice(e+1); re.lastIndex=m.index+r.indexOf('(')+1; } return s; }
const strip=(s)=>s.replace(/\/\/[^\n]*/g,'').replace(/\/\*[\s\S]*?\*\//g,'').replace(/\b(uniform|in|out|flat|layout\([^)]*\) (in|out|uniform))\s+[^;(){}]*;/g,'').replace(/precision[^;]*;/g,'');
let atm=strip(G.ATM+G.TR+G.MSS+G.AIR.slice(G.AIR.indexOf('vec3 irr(')));
atm=R(atm,'void med(float h,out vec3 sr,out float sm,out vec3 ex){','struct Med{ vec3 sr; float sm; vec3 ex; }; Med med(float h){ Med o_; vec3 sr; float sm; vec3 ex; '); atm=R(atm,'ex=sr+BME*m+OZ*o; }','ex=sr+BME*m+OZ*o; o_.sr=sr; o_.sm=sm; o_.ex=ex; return o_; }');
const medc=(s)=>s.replace(/med\(((?:[^()]|\([^()]*\))*),sr,sm,ex\);/g,(m,h)=>`Med q_=med(${h}); sr=q_.sr; sm=q_.sm; ex=q_.ex;`);
atm=medc(atm); atm=R(atm,'vec3 air(vec3 d,float dist,int n,out vec3 T,float jt){','struct Air{ vec3 L; vec3 T; }; Air air(vec3 d,float dist,int n,float jt){ vec3 T;'); atm=R(atm,'return L*PI; }','Air o_; o_.L=L*PI; o_.T=T; return o_; }');
const mainf=(s,sig)=>{ const i=s.indexOf('void main(){'); if(i<0) throw new Error('main '+sig); return sig+s.slice(i+11); };
const only=(full,...pre)=>{ let s=full; for(const p of pre) s=s.split(p).join(''); return s; };
const ret=(s,out='o')=>s.replace(new RegExp(`\\b${out}=([^;]*);\\s*\\}\\s*$`),'return $1; }');
const lut=['TR','MS','IR'].map((k)=>ret(mainf(medc(strip(only(G['FS_'+k],G.ATM,G.TR,G.MSS))),`vec4 lut${k}(vec2 vUv)`)));
const A=atm+'\n'+lut.join('\n');
const noise=strip(G.NOISE);
// --- teren i materialy ---
let hgt=G.HGT.replace(/float tl\([\s\S]*?\n#endif\n\}/,''); hgt=strip(hgt); hgt=hgt.replace(/const float SZ=[^;]*;/,''); 
hgt=hgt.replace(/float bs\(vec2 uv\)\{[\s\S]*?return a; \}/,`float bs(vec2 uv){ vec2 q=uv*vec2(4096.,8192.); ivec2 c=ivec2(floor(q)); vec2 f=q-vec2(c)-.5; vec3 X=vec3(.5*(.5-f.x)*(.5-f.x),.75-f.x*f.x,.5*(.5+f.x)*(.5+f.x)),Y=vec3(.5*(.5-f.y)*(.5-f.y),.75-f.y*f.y,.5*(.5+f.y)*(.5+f.y)); return Y.x*bs3(c,-1,X)+Y.y*bs3(c,0,X)+Y.z*bs3(c,1,X); }`).replace('float bs(vec2 uv)','float bs3(ivec2 c,int j,vec3 X){ return X.x*uH_f(cl8(c+ivec2(-1,j)),0)+X.y*uH_f(cl8(c+ivec2(0,j)),0)+X.z*uH_f(cl8(c+ivec2(1,j)),0); } float bs(vec2 uv)').replace('float bs3','ivec2 cl8(ivec2 c){ return clamp(c,ivec2(0,0),ivec2(4095,8191)); } float bs3');
const con='const float SZ=49152.; const float WD=245760.; ';
let surf=strip(G.SURF), shad=strip(G.SHAD), lava=strip(G.LAVA);
let mat=strip(G.MAT);
{ // warstwy kanionu bez przypisan w warunkach
  const i=mat.indexOf('vec3 strata('), j=mat.indexOf('vec3 clay('); mat=mat.slice(0,i)+`vec4 strata(vec3 P,float n1,float n2,float tone){ float top=1238.+(P.x-18000.)*.0022-(P.y-35000.)*.0016+9.*(n1-.5)+2.5*(n2-.5); float t=mod(max(top-P.z,0.),426.); float soft=0.; vec3 c=vec3(.275,.250,.190); if(t<62.){ c=vec3(.60,.475,.335); } else if(t<120.){ c=vec3(.43,.235,.150); soft=1.; } else if(t<146.){ c=vec3(.56,.37,.225); } else if(t<190.){ c=vec3(.34,.130,.072); soft=1.; } else if(t<210.){ c=vec3(.52,.265,.135); } else if(t<282.){ c=vec3(.315,.140,.088); soft=1.; } else if(t<336.){ c=vec3(.45,.190,.105); } else { soft=1.; } float lam=vn(vec2(P.z*.23+n2*2.,n1*3.)),l2=vn(vec2(P.z*.9+3.,n2*4.)); c*=.70+.42*lam+.24*l2*(1.-soft*.4); c*=mix(1.,.60+.75*tone,.8); return vec4(c,soft); }
vec3 clc(float k){ if(k<1.) return vec3(.42,.150,.085); if(k<2.) return vec3(.60,.49,.36); if(k<3.) return vec3(.335,.235,.245); if(k<4.) return vec3(.53,.335,.135); if(k<5.) return vec3(.37,.375,.305); if(k<6.) return vec3(.64,.60,.53); return vec3(.46,.205,.105); }
vec3 clay(vec3 P,float n1,float n2){ float t=P.z/17.+2.6*n1+.9*n2+dot(P.xy,vec2(.00031,-.00022)); float i=floor(t),f=t-i; vec3 qa=clc(h2(vec2(i,7.))*6.99),qb=clc(h2(vec2(i+1.,7.))*6.99); return mix(qa,qb,smoothstep(.72,1.,f))*(.86+.24*vn(vec2(t*5.,1.))); }
`+mat.slice(mat.indexOf('vec4 cry('));
  mat=R(mat,'float so; vec3 c=strata(P,n1,n2,tn,so);','vec4 st4=strata(P,n1,n2,tn); vec3 c=st4.rgb; float so=st4.w;');
  mat=R(mat,'t.rg=n.x*e+n.y*vec2(-e.y,e.x); r+=t*(k==0?1.-f:f);','vec2 nr=n.x*e+n.y*vec2(-e.y,e.x); r+=vec4(nr,t.b,t.a)*(k==0?1.-f:f);');
  mat=mat.replace(/vec3 dt\(vec2 p,float s,float l\)\{[^}]*\}/,'').replace(/const vec4 MID=vec4\(\.5\);/,'').replace(/\bMID\b/g,'vec4(.5)');
}
const ps=(s)=>s.replace(/dFdx\(/g,'dFdx(');
let ter=mainf(strip(only(G.FS_TER,G.AIR,G.HGT,G.SURF,G.NOISE,G.SHAD,G.LAVA,G.MAT)),'vec4 terenF(vec3 vP,float vL)'); ter=R(ter,'o=vec4(c+em,1.); }','return vec4(c+em,1.); }');
let ort=ret(mainf(strip(only(G.FS_ORT,G.HGT,G.SURF,G.NOISE,G.MAT)),'vec4 ortoF(vec2 vUv)'));
let tv=mainf(strip(only(G.VS_TER,G.HGT,G.SURF)),'struct Tv{ vec3 P; float L; vec3 rel; }; Tv terenV(vec2 aG,vec4 aI)');
tv=tv.replace(/if\(uWat==1\)\{[^}]*\} else \{ (z=hgt\(p,l\);[\s\S]*?)\} \}\s*vec2 e=p-uO\.xy;[\s\S]*$/,(m,b)=>b+'} vec2 e=p-uO.xy; Tv r_; r_.P=vec3(p,z); r_.L=length(vec3(e,z-uO.z)); r_.rel=vec3(e,z-dot(e,e)/12742000.-uO.z); return r_; }');
const wv='Tv wodaV(vec2 aG,vec4 aI){ vec2 p=aI.xy+aG*aI.z; float z=hL(iu(p)); vec2 e=p-uO.xy; Tv r_; r_.P=vec3(p,z); r_.L=length(vec3(e,z-uO.z)); r_.rel=vec3(e,z-dot(e,e)/12742000.-uO.z); return r_; }';
// --- woda ---
let wat=mainf(strip(only(G.FS_WAT,G.AIR,G.HGT,G.NOISE,G.SHAD)),'vec4 wodaF(vec3 vP,float vL,ivec2 px,vec2 sc,float w)');
wat=wat.replace(/vec2 sc=gl_FragCoord\.xy\/uRes; float ds=[^;]*; float w=1\.\/gl_FragCoord\.w; if\(w>ds\+\.02\*w\*\.05\) discard;/,'float ds=lind(uDe_f(px,0).r); if(w>ds*1.001+.01) return vec4(0.,0.,0.,-1.);');
wat=wat.replace(/if\(vP\.z<=402\.[\s\S]*?\) discard;/,(m)=>m.replace(' discard;',' return vec4(0.,0.,0.,-1.);'));
wat=wat.replace(/exp2\(texture\(uDe,so\)\.r\*LF\)-1\./,'lind(uDe_f(ivec2(clamp(so,vec2(0.),vec2(.9999))*uRes),0).r)');
wat=R(wat,'vec2 so=sc+g*','vec2 so=sc+vec2(g.x,-g.y)*');
wat=wat.replace('vec3 T,rc;','vec3 rc;'); wat=R(wat,'vec3 L=air(r,hit,5,T,0.); rc=rc*T+L;','Air a5=air(r,hit,5,0.); rc=rc*a5.T+a5.L;'); wat=R(wat,'rc=air(r,3e5,12,T,0.);','rc=air(r,3e5,12,0.).L;');
wat=R(wat,'texture(uVo,u)','texture(uVo,vec2(u.x,1.-u.y))'); wat=wat.replace('uniform mat4 uVP;',''); wat=ret(wat); wat=wat.replace(/vec2 wv\([^}]*\}/,'');
const wvf='vec2 wv(vec2 p,float s,vec2 v){ return uD_s((p-v*uTm)/s,3.).rg*2.-1.; }';
// --- dym ---
let den=strip(G.DEN), vol=mainf(strip(only(G.FS_VOL,G.AIR,G.NOISE,G.HGT,G.SHAD,G.DEN)),'struct Vo{ vec4 c; vec4 d; }; Vo dymF(vec2 vUv,vec2 suv,vec2 fc)');
vol=vol.replace(/float dv=exp2\(texture\(uDe,vUv\)\.r\*LF\)-1\.;/,'float dv=lind(uDe_f(ivec2(suv*uRes),0).r);').replace(/uBs\*vec3\(/g,'uBs*vec3(').replace(/gl_FragCoord\.xy/g,'fc');
vol=vol.replace('o=vec4(0.); o1=vec4(ds,0.,0.,1.); if(uPl<=0.) return;','Vo r_; r_.c=vec4(0.); r_.d=vec4(ds,0.,0.,1.); if(uPl<=0.) return r_;').replace('if(f<=n) return;','if(f<=n) return r_;').replace('o=vec4(L,A);','vec4 o=vec4(L,A);').replace('o1=vec4(ds,D,0.,1.);','vec4 o1=vec4(ds,D,0.,1.);').replace(/if\(any\(isnan\(o\)\)\) o=vec4\(0\.\); \}/,'r_.c=max(o,vec4(0.)); r_.d=o1; return r_; }');
vol=vol.replace('texture(uPr,u)','texture(uPr,vec2(u.x,1.-u.y))').replace('texture(uPd,u)','texture(uPd,vec2(u.x,1.-u.y))').replace('for(int k=0;k<260;k++){ if(t>=f||T<.015) break;','for(int k=0;k<260;k++){ if(t>=f||T<.015) break;');
const low=(s)=>s.replace(/textureLod\(uA,b,2\.2\)\.r/g,'uQ_l(b,0.).r').replace(/textureLod\(uB,b,2\.2\)\.r/g,'uQ_l(b,0.).g').replace(/textureLod\(uA,b,3\.\)\.r/g,'uQ_l(b,0.).b').replace(/textureLod\(uB,b,3\.\)\.r/g,'uQ_l(b,0.).a');
den=den.replace('float s=mix(textureLod(uA,a,l).r,textureLod(uB,b,l).r,uLf);','float s=mix(uV_l(a,0.).r,uV_l(b,0.).g,uLf);'); vol=low(vol);
// --- glazy ---
let roc=strip(only(G.VS_ROC,G.HGT,G.SURF,G.NOISE)); const h4=roc.slice(roc.indexOf('vec4 h4('),roc.indexOf('void main'));
roc=mainf(roc,'struct Rv{ vec3 P; vec3 N; vec3 C; vec3 rel; float S; }; Rv glazV(vec3 aV,int iid,float uCe,int uNn,float uSh)'); roc=roc.replace(/gl_Position=vec4\(2\.,2\.,2\.,1\.\); vP=vN=vC=vec3\(0\.\); vS=0\.;/,'Rv r_; r_.P=vec3(0.); r_.N=vec3(0.,0.,1.); r_.C=vec3(0.); r_.S=0.; r_.rel=vec3(0.,0.,-1e7);').replace(/gl_InstanceID/g,'iid').replace(/uSh==1/,'uSh>.5').replace(/if\(([^;]*?)\) return;/g,(m,c)=>`if(${c}) return r_;`).replace(/uSuD/g,'uSun').replace('vN=normalize(aV);','r_.N=normalize(aV);').replace('vP=P;','r_.P=P;').replace('vS=s;','r_.S=s;').replace('vC=mix(al','r_.C=mix(al').replace(/ vC=vec3\(\.19/,' r_.C=vec3(.19');
roc=roc.replace(/vec2 e=P\.xy-uO\.xy;[\s\S]*$/,'vec2 e=P.xy-uO.xy; r_.rel=vec3(e,P.z-dot(e,e)/12742000.-uO.z); return r_; }');
let rof=mainf(strip(only(G.FS_ROC,G.AIR,G.HGT,G.NOISE,G.SHAD)),'vec4 glazF(vec3 vP,vec3 vN,vec3 vC,float vS)'); rof=rof.replace(/if\(uShF==1\)\{[^}]*\}/,''); rof=ret(rof); const cien='vec4 cienF(vec3 vP){ float k=sunSh(vP+vec3(0.,0.,3.))*smoothstep(.01,.12,uSun.z); return vec4(mix(vec3(1.),vec3(.30,.36,.46),k),1.); }';
// --- bryly lawy ---
let bom=strip(only(G.VS_BOM,G.NOISE,G.HGT)); const bpre=bom.slice(0,bom.indexOf('void main')); bom=mainf(bom,'struct Bv{ vec4 pos; vec2 Q; vec3 C; }; Bv bombaV(int iid,vec2 q)'); 
bom=bom.replace(/float i=float\(gl_InstanceID\); vec2 q=[^;]*;/,'float i=float(iid); Bv r_; r_.pos=vec4(2.,2.,2.,1.); r_.Q=q; r_.C=vec3(0.);').replace('vec4 g=uVP*vec4(p-uO,1.),g2=uVP*vec4(p-vv*.045-uO,1.);','vec4 g=uVP*vec4(p-uO,1.),g2=uVP*vec4(p-vv*.045-uO,1.);').replace('vQ=q;','').replace('vC=vec3(1.','r_.C=vec3(1.').replace(/\{ gl_Position=vec4\(2\.,2\.,2\.,1\.\); return; \}/,'return r_;').replace(/gl_Position=g; gl_Position\.xy\+=sc\/uRes\*2\.\*g\.w; [\s\S]*$/,'r_.pos=vec4(g.xy+sc/uRes*2.*g.w,g.z,g.w); return r_; }');
// --- skladanie ---
let cmp=strip(only(G.FS_CMP,G.AIR,G.NOISE)); const star=cmp.slice(cmp.indexOf('float star('),cmp.indexOf('void main')); cmp=mainf(cmp,'vec4 zlozF(vec2 vUv,ivec2 px,vec2 fc)');
cmp=cmp.replace('ivec2 px=ivec2(gl_FragCoord.xy); float dv=exp2(texelFetch(uDe,px,0).r*LF)-1.;','float dv=lind(texelFetch(uDe,px,0).r);').replace(/gl_FragCoord\.xy/g,'fc'); cmp=R(cmp,'vec3 T; vec3 L=air(d,sky?3e5:ds,sky?18:10,T,jt);','Air a1=air(d,sky?3e5:ds,sky?18:10,jt); vec3 T=a1.T; vec3 L=a1.L;'); cmp=R(cmp,'vec3 aL=air(d,min(far,2.4e5),8,cT,jt);','Air a2=air(d,min(far,2.4e5),8,jt); vec3 aL=a2.L; cT=a2.T;'); cmp=R(cmp,'vec3 T2; vec3 L2=air(d,D,8,T2,jt);','Air a3=air(d,D,8,jt); vec3 T2=a3.T; vec3 L2=a3.L;');
cmp=cmp.replace('vec2 vs=vec2(textureSize(uVo,0)); vec2 q=vUv*vs-.5','vec2 vs=uVs; vec2 q=vec2(vUv.x,1.-vUv.y)*vs-.5').replace(/ivec2 e=clamp\(b\+ivec2\(i&1,i>>1\),ivec2\(0\),ivec2\(vs\)-1\);/,'int ix=i-(i/2)*2,iy=i/2; ivec2 e=clamp(b+ivec2(ix,iy),ivec2(0,0),ivec2(vs)-ivec2(1,1));').replace('((i&1)==1?f.x:1.-f.x)*((i>>1)==1?f.y:1.-f.y)','(ix==1?f.x:1.-f.x)*(iy==1?f.y:1.-f.y)').replace(/if\(any\(isnan\(col\)\)[^;]*;\s*o=vec4\(min\(col,vec3\(4000\.\)\),1\.\); \}/,'return vec4(clamp(col,vec3(0.),vec3(4000.)),1.); }');
let fin=ret(mainf(strip(only(G.FS_FIN,G.NOISE)),'vec4 koniecF(vec2 vUv,vec2 fc)')).replace(/gl_FragCoord\.xy/g,'fc'); const aces=strip(only(G.FS_FIN,G.NOISE)); const ac=aces.slice(aces.indexOf('vec3 aces('),aces.indexOf('void main'));
let fxa=mainf(strip(G.FS_FXA),'vec4 fxaF(vec2 vUv)').replace('1./vec2(textureSize(uX,0))','1./uRes').replace(/uX/g,'uFx').replace('{ o=vec4(m.rgb,1.); return; }','return vec4(m.rgb,1.);'); fxa=ret(fxa);
// --- kafelki i szum 3D (osobny modul, wlasne nazwy) ---
let tile=strip(G.FS_TILE); tile=tile.replace(/float gn\(vec2 p,float P,float s\)\{[\s\S]*?\*1\.45; \}/,'float gd(vec2 i,vec2 f,vec2 e,float P,float s){ float a=hs(mod(i+e,vec2(P)),s)*6.2831853; return dot(vec2(cos(a),sin(a)),f-e); } float gn(vec2 p,float P,float s){ vec2 i=floor(p),f=p-i; vec2 u=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(gd(i,f,vec2(0.,0.),P,s),gd(i,f,vec2(1.,0.),P,s),u.x),mix(gd(i,f,vec2(0.,1.),P,s),gd(i,f,vec2(1.,1.),P,s),u.x),u.y)*1.45; }').replace(/mod\(i\+e,P\)/g,'mod(i+e,vec2(P))'); tile=tile.replace('float H(vec2 u){','float H(vec2 u,float uK){'); { const i=tile.indexOf('void main'); let m=ret(mainf(tile,'vec4 kafel(vec2 vUv,float uK)')); m=m.replace(/H\(fract\(((?:[^()]|\((?:[^()]|\([^()]*\))*\))*)\)\)/g,'H(fract($1),uK)').replace('float h=H(vUv)','float h=H(vUv,uK)'); tile=tile.slice(0,i)+m; }
tile=tile.replace(/\buK\b/g,'kn').replace('if(d<a){ b=a; a=d; } else if(d<b) b=d;','if(d<a){ b=a; a=d; } else if(d<b){ b=d; }');
let n3=strip(G.FS_N3); n3=n3.slice(0,n3.indexOf('void main'))+ret(mainf(n3,'vec4 klab(vec2 vUv,float uZ)')); n3=n3.replace(/\buZ\b/g,'zn').replace(/\bwo\(/g,'wo3(').replace('mod(i+e,P)+P*3.1','mod(i+e,vec3(P))+P*3.1');
mat=mat.replace('struct Bm{ float ice,mo,salt,ba,ca,lo,sa,ej; vec4 fl; };','struct Bm{ float ice; float mo; float salt; float ba; float ca; float lo; float sa; float ej; vec4 fl; };');
hgt=R(hgt,'float w=k<1.?tl(uHw,p/WD+.5,max(l-3.32,0.)):0.; if(k<=0.) return w; vec2 uv=iu(p); float h=l<=0.?bs(uv):l<1.?mix(bs(uv),tl(uH,uv,l),l):tl(uH,uv,l); return mix(w,h,k); }','float w=0.; if(k<1.) w=tl(uHw,p/WD+.5,max(l-3.32,0.)); if(k<=0.) return w; vec2 uv=iu(p); float h=0.; if(l<1.) h=bs(uv); if(l>0.) h=mix(h,tl(uH,uv,l),min(l,1.)); return mix(w,h,k); }');
shad=R(shad,'float a=k>0.?smoothstep(-5.,7.,p.z-tl(uS,iu(p.xy),0.)):1.,b=k<1.?smoothstep(-20.,30.,p.z-tl(uSw,p.xy/WD+.5,0.)):1.;','float a=1.,b=1.; if(k>0.) a=smoothstep(-5.,7.,p.z-tl(uS,iu(p.xy),0.)); if(k<1.) b=smoothstep(-20.,30.,p.z-tl(uSw,p.xy/WD+.5,0.));');
export const PARTS={ atmosfera:A, szum:noise, wysokosc:con+hgt, powierzchnia:surf, cienie:shad, lawa:lava, materialy:mat, terenf:ter, orto:ort, terenv:tv+'\n'+wv, woda:wvf+'\n'+wat, gestosc:den, dym:vol, glazy:h4+'\n'+roc+'\n'+rof+'\n'+cien, bomby:bpre+'\n'+bom, zlozenie:star+'\n'+cmp, koniec:ac+'\n'+fin+'\n'+fxa, kafelki:tile+'\n'+n3 };
export { G, strip, R, TSLEncoder, GLSLDecoder, Transpiler };
