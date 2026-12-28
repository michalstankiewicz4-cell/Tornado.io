/* ===== 1. Kształt z sił: optymalizacja topologii (SIMP) =====
   Klocek z małych sześcianów. W każdym kroku program liczy ugięcie pod obciążeniem (metoda elementów skończonych, gradienty
   sprzężone) i przenosi materiał tam, gdzie najwięcej pracuje. */
function silyWorker(self){
  let job=0;self.onmessage=(e)=>run(e.data);const tick=()=>new Promise((r)=>{const c=new MessageChannel();c.port1.onmessage=()=>{if(!self.dead)r()};c.port2.postMessage(0)});
  /* macierz sztywności sześcianu 1×1×1, E = 1, współczynnik Poissona 0,3 */
  const KE=(()=>{const n=.3,c=1/((1+n)*(1-2*n)),D=[];for(let i=0;i<6;i++){D.push([0,0,0,0,0,0]);if(i<3)for(let j=0;j<3;j++)D[i][j]=c*(i===j?1-n:n);else D[i][i]=c*(1-2*n)/2}const K=new Float64Array(576),g=1/Math.sqrt(3);for(const a of[-g,g])for(const b of[-g,g])for(const d of[-g,g]){const B=[0,1,2,3,4,5].map(()=>new Array(24).fill(0));for(let k=0;k<8;k++){const sx=k&1?1:-1,sy=k>>1&1?1:-1,sz=k>>2?1:-1,nx=sx*(1+sy*b)*(1+sz*d)/4,ny=sy*(1+sx*a)*(1+sz*d)/4,nz=sz*(1+sx*a)*(1+sy*b)/4;B[0][k*3]=nx;B[1][k*3+1]=ny;B[2][k*3+2]=nz;B[3][k*3]=ny;B[3][k*3+1]=nx;B[4][k*3+1]=nz;B[4][k*3+2]=ny;B[5][k*3]=nz;B[5][k*3+2]=nx}
    for(let i=0;i<24;i++)for(let j=0;j<24;j++){let s=0;for(let p=0;p<6;p++)for(let q=0;q<6;q++)s+=B[p][i]*D[p][q]*B[q][j];K[i*24+j]+=s/8}}return K})();
  async function run(o){const me=++job,{nx,ny,nz,vol,kind,at,steps}=o,NE=nx*ny*nz,mx=nx+1,my=ny+1,mz=nz+1,ND=mx*my*mz*3,nid=(x,y,z)=>x+mx*(y+my*z),el=(x,y,z)=>x+nx*(y+ny*z);
    const fix=new Uint8Array(ND),F=new Float64Array(ND),pas=new Int8Array(NE);   // pas: 1 — zawsze pełne, −1 — zawsze puste
    for(let y=0;y<my;y++)for(let x=0;x<mx;x++)fix[nid(x,y,nz)*3+2]=1;            // liczona połowa, druga jest lustrem
    if(o.symX)for(let z=0;z<mz;z++)for(let y=0;y<my;y++)fix[nid(nx,y,z)*3]=1;
    if(kind==='most'){for(let z=0;z<mz;z++)for(let k=0;k<4;k++){for(const x of[k,nx-k]){const n=nid(x,0,z)*3;fix[n]=fix[n+1]=fix[n+2]=1}}const c=at*nx;let s=0;for(let z=0;z<mz;z++)for(let x=0;x<mx;x++){const w=.25+2.6*Math.exp(-(((x-c)/(nx*.07))**2));F[nid(x,ny,z)*3+1]=-w;s+=w}for(let z=0;z<mz;z++)for(let x=0;x<mx;x++)F[nid(x,ny,z)*3+1]/=s;for(let z=0;z<nz;z++)for(let x=0;x<nx;x++)pas[el(x,ny-1,z)]=1}
    if(kind==='wspornik'){for(let z=0;z<mz;z++)for(let y=0;y<my;y++){const n=nid(0,y,z)*3;fix[n]=fix[n+1]=fix[n+2]=1}const cy=Math.round(at*ny);let s=0;for(let z=0;z<mz;z++)for(let y=Math.max(0,cy-1);y<=Math.min(ny,cy+1);y++){F[nid(nx,y,z)*3+1]=-1;s++}for(let i=0;i<ND;i++)F[i]/=s;for(let z=0;z<nz;z++)for(let y=Math.max(0,cy-2);y<Math.min(ny,cy+2);y++)for(let x=nx-3;x<nx;x++)pas[el(x,y,z)]=1}
    if(kind==='stol'){const w=Math.round(1+at*nx*.55);for(let z=0;z<3;z++)for(let x=0;x<3;x++){const n=nid(x+w-1,0,z+w-1)*3;fix[n]=fix[n+1]=fix[n+2]=1}let s=0;for(let z=0;z<mz;z++)for(let x=0;x<mx;x++){F[nid(x,ny,z)*3+1]=-1;s++}for(let i=0;i<ND;i++)F[i]/=s;for(let z=0;z<nz;z++)for(let x=0;x<nx;x++)pas[el(x,ny-1,z)]=1}
    const en=new Int32Array(NE*8);for(let z=0,e=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++,e++)for(let k=0;k<8;k++)en[e*8+k]=nid(x+(k&1),y+(k>>1&1),z+(k>>2))*3;
    const Ex=new Float64Array(NE),q=new Float64Array(24);
    const A=(p,r)=>{r.fill(0);for(let e=0;e<NE;e++){const E=Ex[e],b=e*8;for(let k=0;k<8;k++){const n=en[b+k];q[k*3]=p[n];q[k*3+1]=p[n+1];q[k*3+2]=p[n+2]}for(let k=0;k<8;k++){const n=en[b+k];for(let d=0;d<3;d++){const i=(k*3+d)*24;let s=0;for(let j=0;j<24;j+=3)s+=KE[i+j]*q[j]+KE[i+j+1]*q[j+1]+KE[i+j+2]*q[j+2];r[n+d]+=E*s}}}for(let i=0;i<ND;i++)if(fix[i])r[i]=0};
    const U=new Float64Array(ND),R=new Float64Array(ND),Z=new Float64Array(ND),Pp=new Float64Array(ND),W=new Float64Array(ND),M=new Float64Array(ND);
    const solve=async(max,tol,U)=>{M.fill(0);for(let e=0;e<NE;e++)for(let k=0;k<8;k++)for(let d=0;d<3;d++)M[en[e*8+k]+d]+=Ex[e]*KE[(k*3+d)*25];A(U,W);let rz=0,ff=0;for(let i=0;i<ND;i++){R[i]=fix[i]?0:F[i]-W[i];Z[i]=R[i]/(M[i]||1);Pp[i]=Z[i];rz+=R[i]*Z[i];ff+=F[i]*F[i]}for(let k=0;k<max;k++){A(Pp,W);let pw=0;for(let i=0;i<ND;i++)pw+=Pp[i]*W[i];const a=rz/pw;let rr=0,n=0;for(let i=0;i<ND;i++){U[i]+=a*Pp[i];R[i]-=a*W[i];rr+=R[i]*R[i];Z[i]=R[i]/(M[i]||1);n+=R[i]*Z[i]}if(rr<tol*tol*ff)break;const b=n/rz;rz=n;for(let i=0;i<ND;i++)Pp[i]=Z[i]+b*Pp[i];if(self.main?performance.now()-self.t>11:k%25===24){await tick();self.t=performance.now();if(me!==job)return NaN}}let c=0;for(let i=0;i<ND;i++)c+=F[i]*U[i];return c};
    /* rozmycie gęstości: usuwa szachownicę i pręty cieńsze niż filtr */
    const rad=1.7,off=[];for(let z=-1;z<=1;z++)for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){const w=rad-Math.hypot(x,y,z);if(w>0)off.push([x,y,z,w])}
    const filt=(a,b)=>{for(let z=0,e=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++,e++){let s=0,t=0;for(const[i,j,k,w]of off){let X=x+i,Y=y+j,Zz=z+k;if(Zz===nz)Zz=nz-1;if(o.symX&&X===nx)X=nx-1;if(X<0||Y<0||Zz<0||X>=nx||Y>=ny||Zz>=nz)continue;s+=w*a[el(X,Y,Zz)];t+=w}b[e]=s/t}};
    let x=new Float64Array(NE).fill(vol),xp=new Float64Array(NE),xn=new Float64Array(NE),dc=new Float64Array(NE),d2=new Float64Array(NE),ce=new Float64Array(NE);const full=vol*NE;
    const setP=()=>{for(let e=0;e<NE;e++)if(pas[e])x[e]=pas[e]>0?1:0};setP();
    /* wzorzec: zwykły kształt z tej samej ilości materiału */
    const ref=new Float64Array(NE);{if(kind==='most'){const h=(vol*nx*ny-4*ny)/(nx-4);for(let z=0,e=0;z<nz;z++)for(let y=0;y<ny;y++)for(let i=0;i<nx;i++,e++)ref[e]=i<2||i>=nx-2?1:Math.max(0,Math.min(1,h-(ny-1-y)))}else if(kind==='wspornik'){const h=vol*ny,c=Math.min(ny-h/2,Math.max(h/2,at*ny));for(let z=0,e=0;z<nz;z++)for(let y=0;y<ny;y++)for(let i=0;i<nx;i++,e++)ref[e]=Math.max(0,Math.min(1,Math.min(y+1,c+h/2)-Math.max(y,c-h/2)))}else{const leg=Math.sqrt(Math.max(1,(full-nx*nz)/(ny-1))),w=Math.round(1+at*nx*.55),a=Math.max(0,w-1);for(let z=0,e=0;z<nz;z++)for(let y=0;y<ny;y++)for(let i=0;i<nx;i++,e++){const c=(v)=>Math.max(0,Math.min(1,a+leg-v))*(v>=a?1:0);ref[e]=y===ny-1?1:c(i)*c(z)}}}
    for(let e=0;e<NE;e++)Ex[e]=1e-6+Math.min(1,ref[e])**1.0;const Ur=new Float64Array(ND),cRef=await solve(600,1e-3,Ur);if(me!==job)return;
    for(let it=0;it<steps;it++){const pen=Math.min(3,1.4+it*.16);filt(x,xp);for(let e=0;e<NE;e++)if(pas[e])xp[e]=pas[e]>0?1:0;for(let e=0;e<NE;e++)Ex[e]=1e-6+xp[e]**pen*(1-1e-6);
      const c=await solve(it<2?200:48,4e-3,U);if(me!==job)return;
      for(let e=0;e<NE;e++){const b=e*8;for(let k=0;k<8;k++){const n=en[b+k];q[k*3]=U[n];q[k*3+1]=U[n+1];q[k*3+2]=U[n+2]}let s=0;for(let i=0;i<24;i++){let r=0;for(let j=0;j<24;j++)r+=KE[i*24+j]*q[j];s+=r*q[i]}ce[e]=s*Ex[e];dc[e]=pen*Math.max(xp[e],1e-3)**(pen-1)*s}filt(dc,d2);
      let a=0,b=1e9;const mv=.18;while((b-a)/(a+b)>1e-4){const l=(a+b)/2;let s=0;for(let e=0;e<NE;e++){let v=x[e]*Math.sqrt(d2[e]/l);v=Math.max(0,x[e]-mv,Math.min(1,x[e]+mv,v));if(pas[e])v=pas[e]>0?1:0;xn[e]=v;s+=v}if(s>full)a=l;else b=l}
      let ch=0;for(let e=0;e<NE;e++)ch=Math.max(ch,Math.abs(xn[e]-x[e]));[x,xn]=[xn,x];const last=it===steps-1||(it>28&&ch<.03);
      if(last){for(let e=0;e<NE;e++)Ex[e]=1e-6+(xp[e]>.5?1:0);const g=await solve(700,1e-3,new Float64Array(ND));if(me!==job)return;let m=0;for(let e=0;e<NE;e++)m+=xp[e]>.5?1:0;send(it+1,last,cRef/g*1,m/full)}else send(it+1,false,cRef/c,1);if(last)return;await tick();if(me!==job)return}
    function send(step,last,gain,mass){ /* całość z lustrami, dwa razy gęściej i wygładzona */
      const fx=o.symX?nx*2:nx,fz=nz*2,X=fx*2+6,Y=ny*2+6,Zz=fz*2+6,f=new Float32Array(X*Y*Zz),h=new Float32Array(X*Y*Zz),g=(a,i,j,k)=>{if(i<0||j<0||k<0||i>=fx||j>=ny||k>=fz)return 0;if(i>=nx)i=fx-1-i;if(k>=nz)k=fz-1-k;return a[el(i,j,k)]};let cm=0;const s=[...ce].sort((a,b)=>a-b);cm=s[Math.floor(NE*.985)]||1;
      const tri=(a,x,y,z)=>{const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),u=x-i,v=y-j,w=z-k;let r=0;for(let q=0;q<8;q++)r+=g(a,i+(q&1),j+(q>>1&1),k+(q>>2))*((q&1)?u:1-u)*((q>>1&1)?v:1-v)*((q>>2)?w:1-w);return r};
      for(let k=0,e=0;k<Zz;k++)for(let j=0;j<Y;j++)for(let i=0;i<X;i++,e++)f[e]=tri(xp,(i-3)/2-.25,(j-3)/2-.25,(k-3)/2-.25);
      const bl=(a,b,st)=>{for(let e=st;e<a.length-st;e++)b[e]=a[e]*.5+(a[e-st]+a[e+st])*.25};bl(f,h,1);bl(h,f,X);bl(f,h,X*Y);bl(h,f,1);bl(f,h,X);bl(h,f,X*Y);h.set(f);
      const m=surfaceNets(h,X,Y,Zz,.42),n=m.pos.length/3,col=new Float32Array(n);for(let i=0;i<n;i++)col[i]=Math.min(1,tri(ce,(m.pos[i*3]-3)/2-.25,(m.pos[i*3+1]-3)/2-.25,(m.pos[i*3+2]-3)/2-.25)/cm);
      const S=10/Math.max(fx,ny,fz);for(let i=0;i<n;i++){m.pos[i*3]=((m.pos[i*3]-2.5)/2-fx/2)*S;m.pos[i*3+1]=(m.pos[i*3+1]-2.5)/2*S;m.pos[i*3+2]=((m.pos[i*3+2]-2.5)/2-fz/2)*S}self.postMessage({id:o.id,step,last,gain,mass,pos:m.pos,nor:m.nor,idx:m.idx,e:col,S,fx,ny,fz},[m.pos.buffer,m.nor.buffer,m.idx.buffer,col.buffer])}
  }
}
METHODS.push({name:'1. Kształt z sił',on:'#23407a',bgA:[.66,.74,.86],bgB:[.33,.42,.58],floor:[.40,.47,.60],
  text:'Podajesz, na czym coś stoi i co dźwiga. Program liczy naprężenia i zabiera materiał stamtąd, gdzie nic nie robi. Tak samo oszczędza kość.',
  hint:'Strzałki to ciężar, granatowe klocki to podpory.',
  init(E,ui){const S=this,st=S.st={kind:'most',vol:.22,at:{most:.5,wspornik:.5,stol:.1},show:'kosc'};S.E=E;
    ui.seg([['most','Most'],['wspornik','Wspornik'],['stol','Stół']],st.kind,(v)=>{st.kind=v;lab();S.go()});
    ui.slider('Ile materiału zostaje',.12,.45,.01,st.vol,(v)=>Math.round(v*100)+'%',(v)=>{st.vol=v;S.go(250)});
    const at=ui.slider('Miejsce ciężaru',0,1,.01,.5,(v)=>Math.round(v*100)+'%',(v)=>{st.at[st.kind]=v;S.go(250)}),lab=()=>{put(at.name,st.kind==='stol'?'Odsunięcie nóg od krawędzi':'Miejsce ciężaru');at.set(st.at[st.kind])};
    ui.seg([['kosc','Materiał'],['sily','Gdzie pracuje']],st.show,(v)=>{st.show=v;S.paint()});ui.btn('Policz od nowa',()=>S.go());S.stat=ui.stat()},
  start(){const S=this,E=S.E;S.m=E.mesh({mat:[0,.0,.16,5]});S.sup=E.mesh({mat:[0,0,0,1]});S.load=E.mesh({mat:[0,0,0,1]});E.cam.yaw=.62;E.cam.pitch=.30;S.w=worker(surfaceNets,silyWorker);S.w.onmessage=(e)=>S.got(e.data);S.go()},
  stop(){this.w.terminate();clearTimeout(this.t)},ready(){return this.d&&this.d.last&&this.d.id===this.id},
  go(wait=0){const S=this,st=S.st;clearTimeout(S.t);S.t=setTimeout(()=>{S.id=(S.id||0)+1;const d={most:{nx:72,ny:22,nz:8},wspornik:{nx:56,ny:30,nz:8},stol:{nx:20,ny:26,nz:20,symX:true}}[st.kind];S.big=st.kind;S.w.postMessage({...d,id:S.id,kind:st.kind,vol:st.vol,at:st.at[st.kind],steps:40});S.first=true;say(S.stat,'Liczę pierwsze ugięcie…','Working out the first deflection…')},wait)},
  got(d){if(d.id!==this.id)return;const S=this,E=S.E;S.d=d;if(S.first){S.first=false;const w=d.fx*d.S,h=d.ny*d.S,z=d.fz*d.S;E.radius=Math.hypot(w,h,z)/2*1.02;E.center=[0,h/2,0];if(!E.touched||S.last!==S.big)E.home();S.last=S.big;S.marks(d)}S.m.set({pos:d.pos,nor:d.nor,idx:d.idx});S.paint();
    const what={most:['zwykła płyta na dwóch słupkach','a plain slab on two pillars'],wspornik:['zwykła belka','a plain beam'],stol:['stół z prostymi nogami','a table with straight legs']}[S.big],g1=d.gain.toFixed(1);d.last?say(S.stat,`Gotowe po ${d.step} krokach. <b>${g1.replace('.',',')}×</b> sztywniejszy niż ${what[0]} z tej samej ilości materiału.`,`Done in ${d.step} steps. <b>${g1}×</b> stiffer than ${what[1]} made of the same amount of material.`):say(S.stat,`Krok ${d.step}. Szukam, co można zabrać…`,`Step ${d.step}. Looking for what can be removed…`)},
  marks(d){const S=this,w=d.fx*d.S/2,h=d.ny*d.S,z=d.fz*d.S/2,s=d.S,b=builder(),a=builder(),K=[.05,.075,.16,.5],R=[.80,.13,.05,.45],at=S.st.at[S.big];const arrow=(x,y,zz,k)=>{a.tube([[x,y+1.5*k,zz,.045*k+.02],[x,y+.55*k,zz,.045*k+.02]],14,R);a.tube([[x,y+.56*k,zz,.001],[x,y+.55*k,zz,.17*k],[x,y+.04,zz,.004]],18,R)};
    if(S.big==='most'){const y=.55;for(const q of[-1,1])b.box(q<0?-w-.15:w-4*s,-y,-z-.12,q<0?-w+4*s:w+.15,0,z+.12,K);for(let i=-3;i<=3;i++)arrow((at-.5)*2*w+i*.42,h,0,1.15*Math.exp(-i*i/7))}
    if(S.big==='wspornik'){b.box(-w-.5,-.0,-z-1,-w,h+.6,z+1,K);arrow(w-.12,h*Math.min(1,at+2/d.ny)-.02,0,1.2)}
    if(S.big==='stol'){for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)arrow(i*w*.6,h,j*z*.6,.75)}
    S.sup.set(b.done());S.load.set(a.done());const dy=S.big==='most'?.55:S.big==='wspornik'?.35:0;for(const m of[S.m,S.sup,S.load])m.place(0,dy,0);E_lift(S.E,dy)},
  paint(){const S=this,d=S.d;if(!d)return;const n=d.pos.length/3,c=new Float32Array(n*4),hot=S.st.show==='sily';for(let i=0;i<n;i++){const e=d.e[i];if(hot){const t=Math.pow(e,.55),q=t*4,k=Math.min(3,Math.floor(q)),f=q-k,A=[[.02,.05,.30],[.02,.35,.55],[.25,.60,.18],[.95,.62,.04],[.85,.06,.02]];for(let j=0;j<3;j++)c[i*4+j]=lerp(A[k][j],A[k+1][j],f);c[i*4+3]=.45}else{const y=d.nor[i*3+1]*.5+.5;c[i*4]=lerp(.60,.78,y);c[i*4+1]=lerp(.52,.70,y);c[i*4+2]=lerp(.40,.57,y);c[i*4+3]=.42}}S.m.set({col:c})}
});
function E_lift(E,dy){const t=E.center[1];E.center=[0,E.baseY?E.baseY+dy:t+dy,0];if(!E.touched)E.cam.t=[...E.center]}
