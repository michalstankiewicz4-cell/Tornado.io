// Polnoc krainy: gory z lodowcem (przyblizenie plytkiego lodu), jezioro lodowcowe, kanion w warstwach, ily, lessy, solnisko, biale wydmy, krater
#define main teren_main
#include "teren.c"
#undef main
#define N 4608
#define CY 46.08f            // srodek siatki: y 18,432..73,728
#define OX (-27.648f)
#define OY 18.432f
#define DX .012f
#define L2 812.f
static uint64_t rs=88172645463325252ull; static inline uint32_t rn(void){rs^=rs<<13;rs^=rs>>7;rs^=rs<<17;return rs>>16;} static inline f rf(void){return (rn()&0xffffff)/16777216.f;}
static f*rd(const char*p,long n){f*a=malloc(n*4);FILE*o=fopen(p,"rb");if(!o||fread(a,4,n,o)!=(size_t)n){fprintf(stderr,"brak %s\n",p);exit(1);}fclose(o);return a;} static void wr(const char*p,void*a,long n){FILE*o=fopen(p,"wb");fwrite(a,1,n,o);fclose(o);}
static f el(f x,f y,f cx,f cy,f a,f b){f u=(x-cx)/a,v=(y-cy)/b;f r=sqrtf(u*u+v*v);return (1-r)*MN(a,b);}
static f nz1(f x,f y,int s){return fb(x*.33f,y*.33f,3,s)*2.4f+fb(x*1.3f,y*1.3f,3,s+9)*.55f;}
static f plat(f x,f y){return el(x,y,19.f,35.4f,13.6f,8.0f)+1.5f*nz1(x,y,801)-.2f;}
static f lak2(f x,f y){return el(x,y,-1.9f,43.5f,3.1f,2.1f)+.45f*nz1(x,y,811);}
static f salt(f x,f y){return el(x,y,12.6f,54.f,6.2f,4.3f)+.55f*nz1(x,y,821);}
static f badl(f x,f y){return el(x,y,-1.6f,61.5f,7.6f,6.6f)+.9f*nz1(x,y,831);}
static f loes(f x,f y){return el(x,y,-1.6f,31.8f,5.6f,4.6f)+.9f*nz1(x,y,841);}
static f wdun(f x,f y){return el(x,y,22.6f,55.f,4.0f,5.6f)+.7f*nz1(x,y,851);}
#define KX 15.6f
#define KY 67.2f
static __thread f n_front;
static f rangeN(f x,f y){ f a=rangeS(x,y); f t=ss(23.f,27.f,y+2.4f*gn(x*.23f,y*.23f,863)+.9f*gn(x*.8f,y*.8f,864)); if(x<-4)t=ss(20.5f,26.f,y); if(t<=0)return a; f fr=-9.4f+1.1f*sinf(y*.31f)+1.6f*gn(y*.21f,4.5f,861)+.9f*gn(y*.6f,2.5f,862); f back=-37+5*gn(y*.05f,3.5f,44); f d=MN(fr-x,x-back); f R=hypotf(x,y); f m=(gn(x*.021f+3,y*.021f,51)+.35f*gn(x*.07f,y*.07f,52)-.30f)*26; m=MN(m,(MX(fabsf(x)-30,y-76))*.8f); f e=x-(60+12*gn(y*.02f,5.f,45)+5*gn(y*.09f,5.f,46)),e2=(92+9*gn(y*.02f,8.f,47))-x; n_front=d; d=MX(d,MX(m,MN(e,e2))); (void)R; return mix(a,d,t); }
static f frontN(f x,f y){ rangeS(x,y); f a=g_front; f t=ss(19.5f,25.f,y); if(t<=0)return a; n_front=a; rangeN(x,y); return mix(a,n_front,t); }
static f dipT(f x,f y){return 1238+14*fb(x*.12f,y*.12f,2,871)+(x-18)*2.2f-(y-35)*1.6f;}
// warstwy: twarde piaskowce i miekkie lupki (grubosci w m, od gory)
static const f LT[8]={62,58,26,44,20,72,54,90};
static inline int hard_(f z,f top,f*fr){f t=top-z;if(t<0)t=0;t=fmodf(t,426.f);for(int i=0;i<8;i++){if(t<LT[i]){if(fr)*fr=t/LT[i];return !(i&1);}t-=LT[i];}return 0;}
static f base(f x,f y,f fr){ f b=plain(x,y,fr); if(y<20)return b; f t=ss(20,25,y); f ba=expf(-(powf((x-12.8f)/8.8f,2)+powf((y-54.f)/6.6f,2))); f p=mix(b,b-ss(0,1,ba)*95,t); f s=salt(x,y); p=mix(p,742.f,ss(-1.6f,0,s)); f k=lak2(x,y); p=mix(p,L2+4,ss(-2.4f,-.2f,k)*t*.9f); return p; }
// rzeka z jeziora lodowcowego
static f QX[9000],QY[9000],QZ[9000],QW[9000]; static int QN;
static void river2(void){ static f P[][2]={{.3,43.2},{3.2,42.5},{6.4,40.6},{9.2,38.2},{12.4,36.2},{15.8,36.8},{19.0,34.6},{22.4,33.4},{26.5,34.6},{33,33},{45,30}}; int n=11,g=1; f x=P[0][0],y=P[0][1],s=0,ph=.4f; const f st=.010f; QN=0;
  while(QN<8990&&g<n){ f a=P[g-1][0],b=P[g-1][1],c=P[g][0]-a,d=P[g][1]-b,L=hypotf(c,d),t=((x-a)*c+(y-b)*d)/(L*L); if(t>=1){g++;continue;} f la=1.5f/L+t,tx,ty; if(la<=1||g==n-1){tx=a+c*la;ty=b+d*la;}else{f M=hypotf(P[g+1][0]-P[g][0],P[g+1][1]-P[g][1]),u=(la-1)*L/M;tx=mix(P[g][0],P[g+1][0],u);ty=mix(P[g][1],P[g+1][1],u);}
    f om=ss(.8f,4.f,s)*(.95f+.55f*gn(s*.21f,3.3f,877)); ph+=st*6.2831853f/(2.7f+1.f*gn(s*.29f,7.7f,878)); f h=atan2f(ty-y,tx-x)+om*sinf(ph)+.2f*gn(s*1.1f,1.7f,876); x+=cosf(h)*st;y+=sinf(h)*st;s+=st; QX[QN]=x;QY[QN]=y;QZ[QN]=L2-.5f-2.1f*MX(s-.8f,0);QW[QN]=(30+12*cl(s/10)+7*gn(s*1.3f,1.f,879))/1000.f;QN++; } fprintf(stderr,"rzeka2 %.1f km\n",s); }
// lodowiec: os doliny
static f GP[][4]={{-24.6,51.5,2500,.9},{-21.5,48.6,2120,1.0},{-17.8,45.9,1680,1.1},{-14,44.7,1300,1.2},{-10.4,44.4,1000,1.3},{-6.8,44.0,770,1.45},{-3.2,43.7,690,1.6},{-.2,43.4,672,1.6}}; static f GT[][4]={{-23.5,38.2,2560,.6},{-20.4,39.8,2080,.7},{-17.6,42.4,1700,.75},{-15,44.4,1400,.7}};
static f trough(f x,f y,f(*P)[4],int n){ f wx=x+.35f*gn(x*.35f,y*.35f,881),wy=y+.35f*gn(x*.35f+5,y*.35f,882); f best=1e9; for(int i=0;i<n-1;i++){f c=P[i+1][0]-P[i][0],d=P[i+1][1]-P[i][1];f t=cl(((wx-P[i][0])*c+(wy-P[i][1])*d)/(c*c+d*d));f q=hypotf(wx-P[i][0]-c*t,wy-P[i][1]-d*t);f w=mix(P[i][3],P[i+1][3],t),z=mix(P[i][2],P[i+1][2],t);f h=z+430*powf(q/w,2.3f);best=MN(best,h);}return best;}
static f bedz(f x,f y){ f b=1e9,q0=1e9; f(*L[2])[4]={GP,GT};int c[2]={8,4}; for(int a=0;a<2;a++)for(int i=0;i<c[a]-1;i++){f(*P)[4]=L[a];f u=P[i+1][0]-P[i][0],v=P[i+1][1]-P[i][1];f t=cl(((x-P[i][0])*u+(y-P[i][1])*v)/(u*u+v*v));f q=hypotf(x-P[i][0]-u*t,y-P[i][1]-v*t)/mix(P[i][3],P[i+1][3],t);if(q<q0){q0=q;b=mix(P[i][2],P[i+1][2],t);}} return b;}
static f*A0m,*LY,*TOP,*Rd; 
static void erodeN(G*g,int it,f dt,int seed){ int n=g->n,M=n*n; for(int t=0;t<it;t++){ route(g,seed+t); f dxm=g->dx*1000;
    for(int q=0;q<M;q++){int i=ord[q],r=rcv[i];if(r==i)continue; f d=((i-r)%n==0||abs(i-r)==1)?dxm:dxm*1.41421f; f K=g->K[i],Sc=g->Sc[i]; if(LY[i]>.5f){ if(hard_(g->z[i],TOP[i],0)){Sc=2.5f;K*=.35f;}else Sc=.60f; } f a=g->z[i]+g->U[i]*dt; f Ae=g->A[i]-A0m[i]; f F=K*dt*(Ae>0?sqrtf(Ae):0)/d; f zr=g->z[r]; f z=(a+F*zr)/(1+F); if(a<zr)z=a; f mx=zr+Sc*d; if(z>mx)z=mix(z,mx,.7f); g->z[i]=z; } } fprintf(stderr,"erozja n=%d\n",n); }
static f*core; 
static f coreZ(f x,f y){f u=(x+24.576f)/.012f-.5f,v=(y+24.576f)/.012f-.5f;return cub(core,4096,u,v);}
static void setupN(G*g,G*src,f rough){ int n=g->n; int fin=g->dx<.013f;
  #pragma omp parallel for schedule(dynamic,16)
  for(int j=0;j<n;j++)for(int i=0;i<n;i++){long k=(long)j*n+i; f x=g->ox+(i+.5f)*g->dx,y=g->oy+(j+.5f)*g->dx; f fr=frontN(x,y),r=rangeN(x,y),p=base(x,y,fr); f q; if(y<22){f c=cone(x,y,&q);p+=c;} f t=ss(22,27,y);
    f wf=g->dx<.013f?2.6f:g->dx<.03f?1.05f:.42f,wq=ss(0,1.5f,r); f wx=wq*.17f/wf*fb(x*wf,y*wf,3,501),wy=wq*.17f/wf*fb(x*wf+31,y*wf,3,505); f z=cub(src->z,src->n,(x+wx-src->ox)/src->dx-.5f,(y+wy-src->oy)/src->dx-.5f);
    f we=1-ss(-6,-2,x),lo=lowU(x,y)*(1-t),hard=.5f+.9f*fb(x*.22f,y*.22f,4,61); f crest=mix(ss(0,14,r)*.55f*ss(0,2.2f,r)+.25f*ss(0,3,r),ss(0,9,r),we)*(1-.75f*lo);
    g->U[k]=r>0?(.35f*mix(1,.55f*ss(0,2.f,r),lo)+3.3f*crest)*(.75f+.8f*rg(x*.075f,y*.075f,3,65)):0; g->K[k]=mix(.0165f,.0105f*(1.25f-.5f*hard),we); g->Sc[k]=.62f+.42f*cl(hard)+mix(-.1f,.34f,we); A0m[k]=2.4e4f; LY[k]=0; TOP[k]=0;
    z+=rough*ss(-.2f,1.5f,r)*fb(x/g->dx*.13f,y/g->dx*.13f,3,71); int fx=r<=0;
    if(t>0&&r<.4f){ f pl=plat(x,y),ld=lak2(x,y),lo_=loes(x,y),bd=badl(x,y); int first=g->dx>.04f;
      if(pl>-.4f&&ld<-.8f){ f top=dipT(x,y); LY[k]=pl>-.15f; TOP[k]=top; fx=0; f h0=mix(p,top+9*fb(x*1.1f,y*1.1f,4,873),ss(-.35f,.12f,pl)); if(first)z=h0; g->U[k]=0; g->K[k]=.0021f; g->Sc[k]=.75f; A0m[k]=1.6e4f; if(!first)z+=2*fb(x*14,y*14,3,874); if(pl<-.3f)fx=1; }
      else if(lo_>0){ fx=0; f h0=p+ss(0,.45f,lo_)*(104+34*fb(x*.5f,y*.5f,3,843)); if(first)z=h0; else z+=1.5f*fb(x*12,y*12,3,844); g->U[k]=0;g->K[k]=.0032f;g->Sc[k]=1.55f;A0m[k]=1.5e4f; }
      else if(bd>0){ fx=0; f am=ss(0,1.4f,bd)*(.55f+.9f*cl(.5f+1.3f*gn(x*.42f,y*.42f,833))); if(first)z=p+am*60; g->U[k]=am*1.15f;g->K[k]=.0215f;g->Sc[k]=.82f;A0m[k]=1.2e3f; z+=am*rough*.5f*fb(x/g->dx*.17f,y/g->dx*.17f,3,834); }
      if(ld>0){fx=1;z=L2;} }
    if(t>0){ f u=MN(trough(x,y,GP,8),trough(x,y,GT,4)); if(r>-.2f){ if(z>u)z=mix(z,u,t); f in_=ss(260.f,20.f,u-bedz(x,y))*t; g->U[k]*=1-in_; g->K[k]*=1-.85f*in_; } else if(u<p&&x<-.3f){z=MN(z,u);} }
    if(fx&&!(t>0&&(lak2(x,y)>0)))z=MN(p,(t>0&&x<0)?MN(trough(x,y,GP,8),p):p);
    if(Rd&&fin==0){} 
    if(y<23.6f&&fabsf(x)<24.5f){ f c=ss(23.4f,22.f,y); f cz=coreZ(x,y); if(y<21.6f){z=cz;fx=1;} else {z=mix(z,cz,c);} }
    g->z[k]=z;g->fx[k]=fx; }
  // koryto rzeki jako podstawa erozji
  for(int i=0;i<QN;i++){int a=(QX[i]-g->ox)/g->dx,b=(QY[i]-g->oy)/g->dx;int w=MX(1,(int)(QW[i]*1.5f/g->dx)); for(int j=b-w;j<=b+w;j++)for(int q=a-w;q<=a+w;q++)if(q>0&&j>0&&q<n-1&&j<n-1){long k=(long)j*n+q; f d=hypotf(q-a,j-b); if(d>w+.3f)continue; g->z[k]=MN(g->z[k],QZ[i]-2);g->fx[k]=1;}} }
int polnoc_main(){ river();river2(); long M=(long)N*N; ord=malloc(M*4);rcv=malloc(M*4);fl=malloc(M*4);hp=malloc(sizeof(H)*(M+4)); A0m=malloc(M*4);LY=malloc(M*4);TOP=malloc(M*4); core=rd("out/z.f32",4096L*4096);
  // swiat z nowym ukladem polnocy
  G w=mk(2048,.12f,0,0); { f*w0=rd("out/w2.f32",2048L*2048); G s=mk(1024,.24f,0,0); 
    #pragma omp parallel for schedule(dynamic,16)
    for(int j=0;j<1024;j++)for(int i=0;i<1024;i++){long k=(long)j*1024+i;f x=s.ox+(i+.5f)*.24f,y=s.oy+(j+.5f)*.24f;f fr=frontN(x,y),r=rangeN(x,y);f we=1-ss(-6,-2,x);f crest=mix(ss(0,14,r)*.55f*ss(0,2.2f,r)+.25f*ss(0,3,r),ss(0,9,r),we);s.z[k]=base(x,y,fr)+MX(r,0)*60+ss(0,3,r)*700*fb(x*.09f,y*.09f,5,72);s.U[k]=r>0?(.35f+3.3f*crest)*(.75f+.8f*rg(x*.075f,y*.075f,3,65)):0;f hard=.5f+.9f*fb(x*.22f,y*.22f,4,61);s.K[k]=mix(.0165f,.0105f*(1.25f-.5f*hard),we);s.Sc[k]=.62f+.42f*cl(hard)+mix(-.1f,.34f,we);A0m[k]=0;LY[k]=0;s.fx[k]=r<=0;}
    erodeN(&s,70,50,1); 
    #pragma omp parallel for schedule(dynamic,16)
    for(int j=0;j<2048;j++)for(int i=0;i<2048;i++){long k=(long)j*2048+i;f x=w.ox+(i+.5f)*.12f,y=w.oy+(j+.5f)*.12f;f z=cub(s.z,1024,(x-s.ox)/.24f-.5f,(y-s.oy)/.24f-.5f);f pl=plat(x,y); if(y>20&&pl>-.4f)z=mix(z,dipT(x,y),ss(-.35f,.12f,pl)); w.z[k]=mix(w0[k],z,ss(21,29,y)); } }
  G d=mk(N/4,.048f,0,CY);setupN(&d,&w,30);erodeN(&d,44,26,700); G e=mk(N/2,.024f,0,CY);setupN(&e,&d,12);erodeN(&e,22,18,900); G h=mk(N,.012f,0,CY);setupN(&h,&e,4);erodeN(&h,8,12,1100); route(&h,5);
  f*z=h.z; wr("out/n0.f32",z,M*4); wr("out/nA.f32",h.A,M*4); wr("out/nw.f32",w.z,2048L*2048*4); { f*o=malloc(16L*QN);for(int i=0;i<QN;i++){o[i*4]=QX[i];o[i*4+1]=QY[i];o[i*4+2]=QZ[i];o[i*4+3]=QW[i];}wr("out/riv2.f32",o,16L*QN); } return 0; }
