// Etap 2: wydmy (automat Wernera), rzeka, jezioro, krater, drobna erozja kroplowa, zacienienie, lawa
#define main teren_main
#include "teren.c"
#undef main
#define N 4096
static uint64_t rs=88172645463325252ull; static inline uint32_t rn(void){rs^=rs<<13;rs^=rs>>7;rs^=rs<<17;return rs>>16;} static inline f rf(void){return (rn()&0xffffff)/16777216.f;}
static f*rd(const char*p,long n){f*a=malloc(n*4);FILE*o=fopen(p,"rb");if(!o||fread(a,4,n,o)!=n){fprintf(stderr,"brak %s\n",p);exit(1);}fclose(o);return a;} static void wr(const char*p,void*a,long n){FILE*o=fopen(p,"wb");fwrite(a,1,n,o);fclose(o);}
#define DN 1024
static f DU[DN*DN];
static void dunes(void){ // plytki piasku wedruja z wiatrem (+x), osypuja sie pod katem 33 stopni
  int n=DN,m=n-1; int*h=malloc(4L*n*n); for(int i=0;i<n*n;i++)h[i]=7+rn()%5+(int)(5*gn((i%n)*8/1024.f,(i/n)*8/1024.f,5)); 
  int T=520; for(int t=0;t<T;t++){ for(long q=0;q<(long)n*n;q++){ uint32_t r=rn();int x=r&m,y=(r>>10)&m; int k=y*n+x; if(h[k]<=0)continue; 
      int sh=0;for(int a=1;a<26;a++){if(h[y*n+((x-a)&m)]-h[k]>=a*.8f){sh=1;break;}} if(sh)continue; 
      // odrywanie: osuwanie w gore spadku
      int px=x,py=y; for(int g=0;g<12;g++){int b=0,bx=0,by=0;const int D[4][2]={{1,0},{-1,0},{0,1},{0,-1}};for(int d=0;d<4;d++){int X=(px+D[d][0])&m,Y=(py+D[d][1])&m;int e=h[Y*n+X]-h[py*n+px];if(e>2&&e>b){b=e;bx=X;by=Y;}}if(!b)break;px=bx;py=by;} h[py*n+px]--;
      int cx=x,cy=y; for(int g=0;g<200;g++){cx=(cx+5)&m; if((rn()&3)==0)cy=(cy+((rn()&1)?1:m))&m; int H0=h[cy*n+cx];int s=0;for(int a=1;a<26;a++){if(h[cy*n+((cx-a)&m)]-H0>=a*.8f){s=1;break;}} if(s||rf()<(H0>0?.62f:.36f))break;}
      for(int g=0;g<12;g++){int b=0,bx=0,by=0;const int D[4][2]={{1,0},{0,1},{0,-1},{-1,0}};for(int d=0;d<4;d++){int X=(cx+D[d][0])&m,Y=(cy+D[d][1])&m;int e=h[cy*n+cx]-h[Y*n+X];if(e>=2&&e>b){b=e;bx=X;by=Y;}}if(!b)break;cx=bx;cy=by;} h[cy*n+cx]++; } }
  f*a=malloc(4L*n*n);for(int i=0;i<n*n;i++)a[i]=h[i]; for(int p=0;p<9;p++){for(int y=0;y<n;y++)for(int x=0;x<n;x++){f s=0;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++)s+=a[((y+j)&m)*n+((x+i)&m)]*(i&&j?1:i||j?2:4);DU[y*n+x]=s/16;}memcpy(a,DU,4L*n*n);} f mn=1e9,mx=-1e9;double av=0;for(int i=0;i<n*n;i++){mn=MN(mn,DU[i]);mx=MX(mx,DU[i]);av+=DU[i];}fprintf(stderr,"wydmy %.1f..%.1f sr %.1f\n",mn,mx,av/n/n); wr("out/du.f32",DU,4L*n*n);free(a);free(h);}
static f du(f x,f y,f c){ // km -> warstwy
  f u=x/c,v=y/c; int i=floorf(u),j=floorf(v);u-=i;v-=j;f r[4];for(int a=0;a<4;a++){f q[4];for(int b=0;b<4;b++)q[b]=DU[((j+a-1)&(DN-1))*DN+((i+b-1)&(DN-1))];r[a]=q[1]+.5f*u*(q[2]-q[0]+u*(2*q[0]-5*q[1]+4*q[2]-q[3]+u*(3*(q[1]-q[2])+q[3]-q[0])));}return r[1]+.5f*v*(r[2]-r[0]+v*(2*r[0]-5*r[1]+4*r[2]-r[3]+v*(3*(r[1]-r[2])+r[3]-r[0])));}
#define DC .0140f
static f dunemask(f x,f y,f r){ // pustynia na poludniu
  f a=-9.2f-.52f*(x+2)+1.6f*gn(x*.12f,y*.12f,31)+.7f*gn(x*.4f,y*.4f,32); f m=ss(0,2.6,a-y); m*=ss(-7.6,-4.6,x+.9f*gn(y*.2f,4,33)); m*=1-ss(-1.2,0.,r); return m; }
static f dune(f x,f y){ f c=cosf(.32f),s=sinf(.32f); f X=x*c+y*s,Y=-x*s+y*c; X+=.25f*gn(x*.3f,y*.3f,35);Y+=.35f*gn(x*.22f,y*.22f,36); f big=.62f+.5f*ss(-.4,.5,gn(x*.13f,y*.13f,37)); return MX(du(X,Y,DC),0)*DC*1000/3.f*big; }
int main(){ river(); dunes(); f*z=rd("out/h0.f32",(long)N*N),*A=rd("out/A.f32",(long)N*N),*w=rd("out/w.f32",2048L*2048),*F=rd("out/ph.f32",3L*N*N),*Fw=rd("out/pw.f32",3L*2048*2048);
  long M=(long)N*N; f dx=.012f,o=-N*dx/2; f*dm=calloc(M,4),*W=malloc(M*4),*rvd=malloc(M*4); uint8_t*fl2=calloc(M,1);
  // odleglosc od rzeki, poziom wody
  for(long k=0;k<M;k++){rvd[k]=1e9;W[k]=-1e3;} f*rz=malloc(M*4),*rw=malloc(M*4);
  for(int i=0;i<RN;i+=1){ if(fabsf(RX[i])>26||fabsf(RY[i])>26)continue; int ci=(RX[i]-o)/dx,cj=(RY[i]-o)/dx,R=90; for(int j=MX(cj-R,0);j<=MN(cj+R,N-1);j++)for(int q=MX(ci-R,0);q<=MN(ci+R,N-1);q++){f x=o+(q+.5f)*dx-RX[i],y=o+(j+.5f)*dx-RY[i];f d=sqrtf(x*x+y*y);long k=(long)j*N+q;if(d<rvd[k]){rvd[k]=d;rz[k]=RZ[i];rw[k]=RW[i];}}}
  for(int pass=0;pass<2;pass++){ f*Z=pass?w:z;f*Q=pass?Fw:F;int n=pass?2048:N;f D=pass?.12f:.012f,O=-n*D/2;
  #pragma omp parallel for schedule(dynamic,16)
  for(int j=0;j<n;j++)for(int i=0;i<n;i++){long k=(long)j*n+i;f x=O+(i+.5f)*D,y=O+(j+.5f)*D;f r=Q[k*3],l=Q[k*3+1],q=Q[k*3+2]; f h=Z[k];
    // wachlarze naplywowe i stare koryta na rowninie
    f pl=1-ss(-.4f,.1f,r); pl*=ss(9.3,11,q)*ss(0,.5,l); h+=pl*(7*fb(x*.8f,y*.8f,5,85)+2.6f*fb(x*6,y*6,4,86));
    f d=pass?1e9:rvd[k]; f m=dunemask(x,y,r)*ss(0,.8,l); if(!pass){ if(l<.5f){ // jezioro
        if(l<0){f dp=l*-1000; h=LV-1.f-150*(1-expf(-powf(dp/520.f,1.25f)))-2.5f*MN(dp/20.f,1)+5*fb(x*2,y*2,4,95)*ss(0,300,dp);} else { f west=ss(-.9f,.2f,r); h=mix(LV+.25f+l*26+3*fb(x*3,y*3,4,96)*ss(0,.2,l),h,mix(ss(0,.5,l),1.f,west)); if(h<LV+.3f)h=LV+.3f; } W[k]=LV; }
      if(d<1e8&&l>-.05f){ f lz=rz[k],hw=rw[k]*(1+.35f*gn(x*5,y*5,91)); f val=ss(1.02,.25,d+.12f*gn(x*3,y*3,92)); h=mix(h,lz+2.6f+2.2f*fb(x*4,y*4,4,93)+26*powf(cl((d-.25f)/.8f),1.6f),val); f bar=ss(.05,.5,gn(x*7,y*7,94)); f bed=lz-4.2f*(1-(d/hw)*(d/hw))+bar*1.7f; f e=ss(hw*1.9f,hw*.9f,d); f tz=d<hw?bed:lz+(d-hw)*28; h=mix(h,MN(h,tz),e); if(d<hw*1.0f)h=MN(h,lz-.2f+bar*.9f); m*=ss(.30,.95,d); if(l>0)W[k]=d<1.02f?lz:-1e3; }
      dm[k]=m; }
    else { if(l<0)h=LV-30; }
    if(m>0){f D3=dune(x,y);h+=MX(D3-(1-m)*78,0)*ss(0,.08,m);} 
    // krater z wylomem od poludniowego zachodu
    if(q<2){ f X=x-VX,Y=y-VY,R=hypotf(X,Y),a=atan2f(Y,X); f wob=1+.10f*gn(cosf(a)*2+5,sinf(a)*2,97)+.05f*gn(cosf(a)*7+5,sinf(a)*7,98); f R0=.36f*wob; f rim=3330+46*gn(cosf(a)*2.2f+9,sinf(a)*2.2f,99); f br=ss(.42f,.05f,fabsf(remainderf(a+2.35f,6.2831853f))); 
      f in=3150+ (rim-3150)*powf(cl((R-.12f)/(R0-.12f)),1.25f); f nb=3150-60*0+ (R-.12f)*-160; 
      f out=rim-(R-R0)*640; f sh=mix(out,h,ss(R0*1.0f,R0*2.6f,R)); h=R<R0?in:MN(sh,rim+8); if(R<.9f)h=mix(h,MN(h,3158-MX(R-.1f,0)*420),br*ss(.95,.5,R)); if(R<.12f)h=3150-9*ss(.12,.09,R); h+=8*fb(x*7,y*7,4,100)*ss(.1,.3,R); }
    Z[k]=h; } }
  // skalne turnie, polki i progi: przelamuja rowne zebra po erozji
  { f*t=malloc(M*4); for(int p=0;p<5;p++){
    #pragma omp parallel for
    for(int j=1;j<N-1;j++)for(int i=1;i<N-1;i++){long k=(long)j*N+i;f c=.6f*ss(.1f,1.f,F[k*3]);t[k]=c<=0?z[k]:mix(z[k],(z[k-1]+z[k+1]+z[k-N]+z[k+N])*.15f+(z[k-N-1]+z[k-N+1]+z[k+N-1]+z[k+N+1])*.1f,c);}
    for(int j=1;j<N-1;j++)memcpy(z+(long)j*N+1,t+(long)j*N+1,4*(N-2)); }
    #pragma omp parallel for schedule(dynamic,16)
    for(int j=1;j<N-1;j++)for(int i=1;i<N-1;i++){long k=(long)j*N+i;f r=F[k*3];if(r<=0||F[k*3+1]<.05f)continue;f x=o+(i+.5f)*dx,y=o+(j+.5f)*dx;f we=1-ss(-6,-2,x);f gx=t[k+1]-t[k-1],gy=t[k+N]-t[k-N];f sl=sqrtf(gx*gx+gy*gy)/24.f;f s=ss(.35f,.9f,sl)*ss(.05f,.9f,r); f wx=x+.12f*fb(x*2.1f,y*2.1f,3,601),wy=y+.12f*fb(x*2.1f+7,y*2.1f,3,605);
      f a=(rg(wx*1.9f,wy*1.9f,3,611)-.42f)*105+(rg(wx*6.3f+3,wy*6.3f,4,621)-.42f)*46; f lev=(z[k]+30*fb(x*.7f,y*.7f,3,631)+(x*-18+y*9))/mix(34.f,62.f,we); f fr=lev-floorf(lev); f led=(ss(.12f,.88f,fr)-fr)*mix(34.f,62.f,we)*.55f; z[k]+=s*(a*mix(.35f,1,we)+led*mix(1.f,.55f+.45f*ss(-.2f,.3f,gn(x*.9f,y*.9f,641)),we)); }
    free(t); }
  fprintf(stderr,"kompozycja\n");
  // erozja kroplowa: zleby i osady 12 m
  f*sed=calloc(M,4); { int P=2600000; for(int p=0;p<P;p++){ f x=rf()*(N-8)+3,y=rf()*(N-8)+3; {long k=(long)(int)y*N+(int)x; if(F[k*3]<-.3f&&F[k*3+2]>9.5f)continue; if(F[k*3+1]<0)continue;} f vx=0,vy=0,sp=1,wa=1,s=0; for(int t=0;t<70;t++){ int i=x,j=y;f u=x-i,v=y-j;long k=(long)j*N+i;f a=z[k],b=z[k+1],c=z[k+N],d=z[k+N+1];f gx=(b-a)*(1-v)+(d-c)*v,gy=(c-a)*(1-u)+(d-b)*u;f h=mix(mix(a,b,u),mix(c,d,u),v); vx=vx*.5f-gx*.5f;vy=vy*.5f-gy*.5f;f L=sqrtf(vx*vx+vy*vy);if(L<1e-4f)break;vx/=L;vy/=L;f nx=x+vx,ny=y+vy;if(nx<2||ny<2||nx>N-4||ny>N-4)break; int I=nx,J=ny;f U=nx-I,V=ny-J;long K=(long)J*N+I; if(F[K*3+1]<0||rvd[K]<.06f)break; f h2=mix(mix(z[K],z[K+1],U),mix(z[K+N],z[K+N+1],U),V),dh=h2-h; f slope=-dh/12.f; f cap=MX(slope,.02f)*sp*wa*2.2f; f am; if(dh>0||s>cap){am=dh>0?MN(dh,s):(s-cap)*.06f; s-=am;} else {am=-MN((cap-s)*.10f,-dh*.35f); s-=am;} f q[4]={(1-u)*(1-v),u*(1-v),(1-u)*v,u*v}; if(am>0){z[k]+=am*q[0];z[k+1]+=am*q[1];z[k+N]+=am*q[2];z[k+N+1]+=am*q[3];}else{int ci=x+.5f,cj=y+.5f;f sw=0,ww[9];for(int e=0;e<9;e++){f ex=ci+e%3-1-x,ey=cj+e/3-1-y;ww[e]=MX(1.6f-sqrtf(ex*ex+ey*ey),0);sw+=ww[e];}for(int e=0;e<9;e++)z[(long)(cj+e/3-1)*N+ci+e%3-1]+=am*ww[e]/sw;} sed[k]+=am; sp=sqrtf(MX(sp*sp+slope*2.2f,.05f));sp=MN(sp,3.2f);wa*=.975f;x=nx;y=ny; } } }
  // wygladzenie miedzyrzeczy na stozku i grani gorskich
  { f*t=malloc(M*4); for(int p=0;p<9;p++){
    #pragma omp parallel for
    for(int j=1;j<N-1;j++)for(int i=1;i<N-1;i++){long k=(long)j*N+i;f q=F[k*3+2];f vw=ss(10.5f,8.5f,q)*ss(.45f,.8f,q); f c=vw*.55f*(1-ss(3e4f,2.5e5f,A[k])); if(p<2)c=MX(c,.22f*ss(0,.5f,F[k*3])); f a=(z[k-1]+z[k+1]+z[k-N]+z[k+N])*.15f+(z[k-N-1]+z[k-N+1]+z[k+N-1]+z[k+N+1])*.1f; t[k]=mix(z[k],a,c);}
    for(int j=1;j<N-1;j++)memcpy(z+(long)j*N+1,t+(long)j*N+1,4*(N-2)); } free(t); }
  // osypisko: ogranicz pojedyncze kolce
  for(int t=0;t<2;t++){
    #pragma omp parallel for
    for(int j=1;j<N-1;j++)for(int i=1;i<N-1;i++){long k=(long)j*N+i;f a=(z[k-1]+z[k+1]+z[k-N]+z[k+N])*.25f,d=z[k]-a;if(fabsf(d)>7)z[k]=a+(d>0?7:-7)+(d-(d>0?7:-7))*.45f;}}
  fprintf(stderr,"krople\n"); wr("out/z.f32",z,M*4);wr("out/W.f32",W,M*4);wr("out/dm.f32",dm,M*4);wr("out/sed.f32",sed,M*4);wr("out/rvd.f32",rvd,M*4);wr("out/w2.f32",w,2048L*2048*4);
  // widocznosc nieba 2048
  int n=2048; f*z2=malloc(4L*n*n);
  #pragma omp parallel for
  for(int j=0;j<n;j++)for(int i=0;i<n;i++){long k=(long)j*2*N+i*2;z2[(long)j*n+i]=(z[k]+z[k+1]+z[k+N]+z[k+N+1])*.25f;}
  f*ao=malloc(4L*n*n);
  #pragma omp parallel for schedule(dynamic,8)
  for(int j=0;j<n;j++)for(int i=0;i<n;i++){f s=0;f h=z2[(long)j*n+i];for(int a=0;a<12;a++){f t=(a+.5f*((i+j)&1))*.5235988f,c=cosf(t),e=sinf(t),m=0;for(f R=1.2f;R<130;R*=1.42f){int X=i+c*R,Y=j+e*R;if(X<0||Y<0||X>=n||Y>=n)break;f q=(z2[(long)Y*n+X]-h)/(R*24);m=MX(m,q);}s+=1/(1+m*m);}ao[(long)j*n+i]=s/12;}
  wr("out/ao.f32",ao,4L*n*n); fprintf(stderr,"niebo\n");
  // lawa: siatka 8 m, 1536^2 (12,3 km), lepkosprezysta plyta: strumien ~ (h-hk)^3 * spadek
  { int L=1536;f c=8,ox=(VX-1.6f)*1000-L*4,oy=(VY-2.6f)*1000-L*4; f*b=malloc(4L*L*L),*h=calloc(L*L,4),*T=malloc(4L*L*L),*dh=calloc(L*L,4),*vx=calloc(L*L,4),*vy=calloc(L*L,4),*he=calloc(L*L,4); for(int j=0;j<L;j++)for(int i=0;i<L;i++){f X=(ox+(i+.5f)*c)/1000,Y=(oy+(j+.5f)*c)/1000; b[j*L+i]=cub(z,N,(X-o)/dx-.5f,(Y-o)/dx-.5f)+1.5f*fb(X*9,Y*9,3,111);T[j*L+i]=1e9;}
    int x0=((VX-.34f)*1000-ox)/c,y0=((VY-.30f)*1000-oy)/c; int bx0=x0-8,bx1=x0+8,by0=y0-8,by1=y0+8; int S=52000; 
    // drugi wylot: boczna szczelina na poludniowym zboczu
    int x1=((VX+.55f)*1000-ox)/c,y1=((VY-2.05f)*1000-oy)/c; bx1=MX(bx1,x1+8);by0=MN(by0,y1-8);bx0=MN(bx0,x1-8);
    for(int s=0;s<S;s++){ f tt=(f)s/S; for(int j=-3;j<=3;j++)for(int i=-3;i<=3;i++){ h[(y0+j)*L+x0+i]+=.040f*(1+.6f*sinf(s*.0007f)); if(tt>.12f)h[(y1+j)*L+x1+i]+=.022f; he[(y0+j)*L+x0+i]=he[(y1+j)*L+x1+i]=1; }
      int nx0=bx0,nx1=bx1,ny0=by0,ny1=by1;
      for(int j=by0;j<=by1;j++)for(int i=bx0;i<=bx1;i++){int k=j*L+i;if(h[k]<.05f)continue; f q[4];const int D[4]={1,-1,L,-L};f sum=0; f hk=mix(3.2f,.35f,he[k]); for(int d=0;d<4;d++){int K=k+D[d];f sl=(b[k]+h[k]-b[K]-h[K])/c;f e=h[k]-hk*.25f/MX(sl,.08f);q[d]=sl>0&&e>0?.05f*e*e*sl*mix(.25f,1,he[k]):0;q[d]=MN(q[d],h[k]*.2f);sum+=q[d];} if(sum<=0)continue; for(int d=0;d<4;d++)if(q[d]>0){int K=k+D[d];dh[K]+=q[d];dh[k]-=q[d];f a=q[d]/(h[K]+q[d]+.05f);he[K]=MX(he[K],mix(he[K],he[k]*.9997f,MN(a*3,1)));if(h[K]<=.05f&&T[K]>1e8)T[K]=tt; if(D[d]==1)vx[k]+=q[d];if(D[d]==-1)vx[k]-=q[d];if(D[d]==L)vy[k]+=q[d];if(D[d]==-L)vy[k]-=q[d]; if(i<=nx0+3)nx0=MX(i-4,1);if(i>=nx1-3)nx1=MN(i+4,L-2);if(j<=ny0+3)ny0=MX(j-4,1);if(j>=ny1-3)ny1=MN(j+4,L-2);} }
      for(int j=by0;j<=by1;j++)for(int i=bx0;i<=bx1;i++){int k=j*L+i;h[k]+=dh[k];dh[k]=0;he[k]*=.99996f;vx[k]*=.9995f;vy[k]*=.9995f;} bx0=nx0;bx1=nx1;by0=ny0;by1=ny1; if(s%10000==0)fprintf(stderr,"lawa %d: %d..%d %d..%d\n",s,bx0,bx1,by0,by1); }
    f*O=malloc(20L*L*L);for(int k=0;k<L*L;k++){O[k*5]=T[k];O[k*5+1]=h[k];O[k*5+2]=he[k];O[k*5+3]=vx[k];O[k*5+4]=vy[k];}wr("out/lawa.f32",O,20L*L*L); }
  return 0; }
