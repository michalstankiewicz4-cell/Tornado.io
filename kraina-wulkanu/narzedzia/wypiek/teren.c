// Rzezba terenu: erozja rzeczna (stream power, wersja niejawna), stok graniczny, stozek wulkanu, jezioro, rzeka, wydmy
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <stdint.h>
typedef float f; 
#define MN(a,b) ((a)<(b)?(a):(b))
#define MX(a,b) ((a)>(b)?(a):(b))
static inline f cl(f x){return x<0?0:x>1?1:x;} static inline f ss(f a,f b,f x){x=cl((x-a)/(b-a));return x*x*(3-2*x);} static inline f mix(f a,f b,f t){return a+(b-a)*t;}
static inline uint32_t hs(int x,int y,int s){uint32_t h=x*374761393u+y*668265263u+s*2246822519u;h=(h^(h>>13))*1274126177u;h^=h>>16;h*=2654435769u;return h^(h>>15);}
static f gn(f x,f y,int s){int i=floorf(x),j=floorf(y);f u=x-i,v=y-j;f r[4];for(int k=0;k<4;k++){int a=k&1,b=k>>1;f t=hs(i+a,j+b,s)*(6.2831853f/4294967296.f);r[k]=cosf(t)*(u-a)+sinf(t)*(v-b);}f U=u*u*u*(u*(u*6-15)+10),V=v*v*v*(v*(v*6-15)+10);return 1.5f*mix(mix(r[0],r[1],U),mix(r[2],r[3],U),V);}
static f fb(f x,f y,int o,int s){f a=0,w=.5;for(int i=0;i<o;i++){a+=w*gn(x,y,s+i);f t=x*1.62f-y*1.18f+3.1f;y=x*1.18f+y*1.62f-1.7f;x=t;w*=.5f;}return a;}
static f rg(f x,f y,int o,int s){f a=0,w=.5,p=1;for(int i=0;i<o;i++){f n=1-fabsf(gn(x,y,s+i))*1.6f;n*=n;a+=w*n*p;p=cl(n*1.4f);f t=x*1.62f-y*1.18f+3.1f;y=x*1.18f+y*1.62f-1.7f;x=t;w*=.5f;}return a;}
// ---------- uklad krainy (km) ----------
#define VX 10.f
#define VY 9.f
#define LV 780.f
// os rzeki: probkowana krzywa z meandrami
static f RX[20000],RY[20000],RZ[20000],RW[20000]; static int RN;
static void river(void){ static f P[][2]={{-4.85,1.2},{-3.9,-2.2},{-1.6,-4.8},{2.0,-6.6},{6.5,-7.4},{11,-9.2},{16,-11.6},{21,-14.6},{27,-16.6},{36,-20},{50,-24},{70,-32},{100,-44},{135,-54}}; int n=sizeof(P)/sizeof(P[0]),g=1; f x=P[0][0],y=P[0][1],s=0,hd=-1.2f,ph=.6f; const f st=.010f; RN=0;
  while(RN<19990&&g<n){ f a=P[g-1][0],b=P[g-1][1],c=P[g][0]-a,d=P[g][1]-b,L=hypotf(c,d); f t=((x-a)*c+(y-b)*d)/(L*L); if(t>=1){g++;continue;} f la=1.7f/L+t; f tx,ty; if(la<=1||g==n-1){tx=a+c*la;ty=b+d*la;}else{f L2=hypotf(P[g+1][0]-P[g][0],P[g+1][1]-P[g][1]);f u=(la-1)*L/L2;tx=mix(P[g][0],P[g+1][0],u);ty=mix(P[g][1],P[g+1][1],u);}
    f base=atan2f(ty-y,tx-x); f om=ss(.7f,3.2f,s)*(1.0f+.75f*gn(s*.19f,3.3f,77)); ph+=st*6.2831853f/(2.15f+1.25f*gn(s*.31f,7.7f,78)); hd=base+om*sinf(ph)+.22f*gn(s*1.1f,1.7f,76); x+=cosf(hd)*st;y+=sinf(hd)*st;s+=st; RX[RN]=x;RY[RN]=y;RZ[RN]=LV-.5f-1.5f*MX(s-1.2f,0);RW[RN]=(36+20*cl(s/14)+9*gn(s*1.3f,1.f,79))/1000.f;RN++; } fprintf(stderr,"rzeka %d km %.1f\n",RN,s); }
static f lakeS(f x,f y){ // <0 wewnatrz jeziora, km
  f wx=x+.55f*fb(x*.45f,y*.45f,4,301),wy=y+.55f*fb(x*.45f+9,y*.45f,4,305); f ax=-5.6f,ay=5.4f; f dx=wx-ax,dy=wy-ay; f c=cosf(.24f),s=sinf(.24f); f u=dx*c+dy*s,v=-dx*s+dy*c; f w=1.62f+.3f*sinf(v*.9f+.6f); f e=v/5.6f; f R=sqrtf(u*u/(w*w)+e*e); return (R-1)*R*w/sqrtf(u*u/(w*w)+e*e*w*w/(5.6f*5.6f)+1e-6f)*.9f; }
static __thread f g_front;
static f rangeS(f x,f y){ // >0 w gorach, km od podnoza
  f front=-8.3f+1.5f*sinf(y*.16f+.4f)+2.1f*gn(y*.11f,.5f,41)+1.0f*gn(y*.35f,2.5f,42)+9.f*ss(22,60,fabsf(y+5))*gn(y*.03f,9.5f,43); f back=-37+5*gn(y*.05f,3.5f,44); f a=front-x,b=x-back; f d=MN(a,b);
  f R=hypotf(x,y); f e=x-(60+12*gn(y*.02f,5.f,45)+5*gn(y*.09f,5.f,46)),e2=(92+9*gn(y*.02f,8.f,47))-x; f D2=MN(e,e2); // odlegle pasmo na wschodzie
  f m=(gn(x*.021f+3,y*.021f,51)+.35f*gn(x*.07f,y*.07f,52)-.30f)*26; m=MN(m,(R-40)*.8f); D2=MX(D2,m); d=MX(d,D2); // masywy wyspowe
  g_front=d; f e3=(gn(x*.085f+7,y*.085f+1,53)+.3f*gn(x*.26f,y*.26f,54)-.16f)*9; e3=MN(e3,MX(y-16.5f+.12f*x, (x-20.5f+2.f*gn(y*.12f,3.f,57))*.8f)); e3=MN(e3,(y+x*.45f-2)*.9f); e3=MN(e3,hypotf(x-VX,y-VY)-12.2f+2.6f*gn(x*.2f,y*.2f,58)+1.2f*gn(x*.55f,y*.55f,59)); e3=MN(e3,x-1.f); return MX(d,e3); }
static f lowU(f x,f y){return ss(-2.2f,-.5f,x)*(1-ss(38,48,hypotf(x,y)));}
static f plain(f x,f y,f r){ f b=LV+6-1.9f*(x+4)*ss(-6,10,x)*.55f+1.1f*(y+2)*.8f*(y<0?.5f:.7f); b=MX(b,430); b+=240*expf(MN(r,0)/2.6f)*1.f; b+=16*fb(x*.35f,y*.35f,4,11)+45*fb(x*.05f,y*.05f,3,15); return b; }
static f cone(f x,f y,f*rr){ f dx=x-VX,dy=y-VY; f r=hypotf(dx,dy),a=atan2f(dy,dx); f q=r*(1+.07f*gn(cosf(a)*1.4f+4,sinf(a)*1.4f+r*.12f,21)+.03f*gn(cosf(a)*4+4,sinf(a)*4+r*.3f,22)); *rr=q; f h=2720*(.80f*expf(-powf(q/2.95f,1.06f))+.20f*expf(-q*q/38.f)); h*=1-ss(9,14,q); 
  // stozek pasozytniczy
  f d2=hypotf(x-VX+4.6f,y-VY+3.1f); h+=170*expf(-powf(d2/.42f,1.5f)); f d3=hypotf(x-VX-3.2f,y-VY+4.9f); h+=130*expf(-powf(d3/.36f,1.5f)); return h; }
// ---------- erozja ----------
typedef struct{int n;f dx,ox,oy;f*z,*U,*K,*A,*Sc;uint8_t*fx;}G;
static int *ord,*rcv; static f*fl; 
typedef struct{f z;int i;}H; static H*hp; static int hn;
static inline void push(f z,int i){int k=hn++;while(k){int p=(k-1)>>2;if(hp[p].z<=z)break;hp[k]=hp[p];k=p;}hp[k].z=z;hp[k].i=i;}
static inline H pop(void){H r=hp[0],e=hp[--hn];int k=0;for(;;){int c=4*k+1;if(c>=hn)break;int m=c;for(int j=c+1;j<c+4&&j<hn;j++)if(hp[j].z<hp[m].z)m=j;if(hp[m].z>=e.z)break;hp[k]=hp[m];k=m;}hp[k]=e;return r;}
static void route(G*g,int seed){ int n=g->n,N=n*n; static uint8_t*vis=0;static int vn=0; if(vn<N){vis=realloc(vis,N);vn=N;} memset(vis,0,N); hn=0;int on=0; const int D[8]={1,-1,n,-n,n+1,n-1,-n+1,-n-1}; const f W[8]={1,1,1,1,.70710678f,.70710678f,.70710678f,.70710678f};
  for(int i=0;i<N;i++){int x=i%n,y=i/n; if(g->fx[i]||x==0||y==0||x==n-1||y==n-1){vis[i]=1;fl[i]=g->z[i];push(fl[i],i);rcv[i]=i;}}
  while(hn){H h=pop();int i=h.i;ord[on++]=i;int x=i%n,y=i/n; if(x==0||y==0||x==n-1||y==n-1)continue; for(int k=0;k<8;k++){int j=i+D[k];if(vis[j])continue;vis[j]=1;fl[j]=MX(g->z[j],h.z+1e-3f);rcv[j]=i;push(fl[j],j);}}
  #pragma omp parallel for schedule(static)
  for(int i=0;i<N;i++){int x=i%n,y=i/n;if(rcv[i]==i||x==0||y==0||x==n-1||y==n-1)continue; f b=0;int bi=rcv[i];for(int k=0;k<8;k++){f s=(fl[i]-fl[i+D[k]])*W[k];if(s<=0)continue;f r=(hs(i,k,seed)>>8)*(1.f/16777216.f);s*=.55f+.45f*r*2;if(s>b){b=s;bi=i+D[k];}}rcv[i]=bi;}
  f c=g->dx*g->dx*1e6f; for(int i=0;i<N;i++)g->A[i]=c; for(int q=N-1;q>=0;q--){int i=ord[q];if(rcv[i]!=i)g->A[rcv[i]]+=g->A[i];} }
static f A0=0;
static void erode(G*g,int it,f dt,int seed){ int n=g->n,N=n*n; for(int t=0;t<it;t++){ route(g,seed+t); f dxm=g->dx*1000;
    for(int q=0;q<N;q++){int i=ord[q],r=rcv[i];if(r==i)continue; f d=((i-r)%n==0||abs(i-r)==1)?dxm:dxm*1.41421f; f a=g->z[i]+g->U[i]*dt; f Ae=g->A[i]-A0; f F=g->K[i]*dt*(Ae>0?sqrtf(Ae):0)/d; f zr=g->z[r]; f z=(a+F*zr)/(1+F); if(a<zr) z=a; f mx=zr+g->Sc[i]*d; if(z>mx)z=mix(z,mx,.7f); g->z[i]=z; }
    if(t%4==3){fprintf(stderr,"%d ",t);} } fprintf(stderr,"| n=%d\n",n); }
static f samp(G*g,f*z,f x,f y){f u=(x-g->ox)/g->dx-.5f,v=(y-g->oy)/g->dx-.5f;u=MN(MX(u,0),g->n-1.001f);v=MN(MX(v,0),g->n-1.001f);int i=u,j=v;u-=i;v-=j;f*p=z+j*g->n+i;return mix(mix(p[0],p[1],u),mix(p[g->n],p[g->n+1],u),v);}
static f cub(f*z,int n,f u,f v){int i=floorf(u),j=floorf(v);u-=i;v-=j;f r[4];for(int a=0;a<4;a++){f q[4];int y=MN(MX(j+a-1,0),n-1);for(int b=0;b<4;b++)q[b]=z[y*n+MN(MX(i+b-1,0),n-1)];r[a]=q[1]+.5f*u*(q[2]-q[0]+u*(2*q[0]-5*q[1]+4*q[2]-q[3]+u*(3*(q[1]-q[2])+q[3]-q[0])));}return r[1]+.5f*v*(r[2]-r[0]+v*(2*r[0]-5*r[1]+4*r[2]-r[3]+v*(3*(r[1]-r[2])+r[3]-r[0])));}
static G mk(int n,f dx,f cx,f cy){G g;g.n=n;g.dx=dx;g.ox=cx-n*dx/2;g.oy=cy-n*dx/2;size_t N=(size_t)n*n;g.z=calloc(N,4);g.U=calloc(N,4);g.K=calloc(N,4);g.A=calloc(N,4);g.Sc=calloc(N,4);g.fx=calloc(N,1);return g;}
static void setup(G*g,G*src,int vol,f rough){int n=g->n;
  #pragma omp parallel for schedule(dynamic,16)
  for(int j=0;j<n;j++)for(int i=0;i<n;i++){int k=j*n+i;f x=g->ox+(i+.5f)*g->dx,y=g->oy+(j+.5f)*g->dx; f r=rangeS(x,y); f l=lakeS(x,y),p=plain(x,y,g_front); f q;f c=cone(x,y,&q); if(vol)p+=c;
    f wf=g->dx<.013f?2.6f:g->dx<.03f?1.05f:g->dx<.05f?.42f:.10f,wq=ss(0,1.5f,r)*(vol==2?1:1); if(vol==2)wq=MX(wq,.6f*ss(.7f,2.2f,q)*ss(9,7,q)); f wx=wq*.17f/wf*fb(x*wf,y*wf,3,501),wy=wq*.17f/wf*fb(x*wf+31,y*wf,3,505); f z=src?cub(src->z,src->n,(x+wx-src->ox)/src->dx-.5f,(y+wy-src->oy)/src->dx-.5f):p+MX(r,0)*60+ss(0,3,r)*700*fb(x*.09f,y*.09f,5,72); f we=1-ss(-6,-2,x), lo=lowU(x,y); f hard=.5f+.9f*fb(x*.22f,y*.22f,4,61);
    f crest=mix(ss(0,14,r)*.55f*ss(0,2.2f,r)+.25f*ss(0,3,r),ss(0,9,r),we)*(1-.75f*lo); g->U[k]=r>0?(.35f*mix(1,.55f*ss(0,2.f,r),lo)+3.3f*crest)*(.75f+.8f*rg(x*.075f,y*.075f,3,65)):0; g->K[k]=mix(.0165f,.0105f*(1.25f-.5f*hard),we); g->Sc[k]=.62f+.42f*cl(hard)+mix(-.1f,.34f,we);
    if(src) z+=rough*MX(ss(-.2,1.5,r),vol?.25f*ss(9,3,q):0)*fb(x/g->dx*.13f,y/g->dx*.13f,3,71);
    if(vol==1&&q<11&&r<.3f){ z=MX(z,p); }
    int f0=r<=0&&!(vol&&q<10.5f); if(l<0){f0=1;z=LV;} if(f0&&l>=0)z=p; if(vol&&q<11){g->K[k]=.00085f*ss(.5,2.2,q);g->U[k]=0;g->Sc[k]=.80f;} if(vol&&q>8.6f&&q<11&&r<=0)z=mix(z,p,ss(8.6,10.6,q)); g->z[k]=z;g->fx[k]=f0; } }
int main(int c,char**v){ river(); int NM=4096*4096; ord=malloc(NM*4L);rcv=malloc(NM*4L);fl=malloc(NM*4L);hp=malloc(sizeof(H)*(NM+4L));
  // swiat 245,76 km
  G a=mk(512,.48f,0,0);setup(&a,0,0,0);erode(&a,110,1.f*60,1); G b=mk(1024,.24f,0,0);setup(&b,&a,0,60);erode(&b,36,40,300); G w=mk(2048,.12f,0,0);setup(&w,&b,0,30);erode(&w,14,30,500);
  // kraina 49,152 km
  G d=mk(1024,.048f,0,0);A0=2.0e4f;setup(&d,&w,1,30);erode(&d,44,26,700); G e=mk(2048,.024f,0,0);A0=2.4e4f;setup(&e,&d,2,12);erode(&e,22,18,900); G h=mk(4096,.012f,0,0);A0=2.6e4f;setup(&h,&e,2,4);erode(&h,8,12,1100); route(&h,5);
  FILE*o=fopen("out/w.f32","wb");fwrite(w.z,4,2048*2048,o);fclose(o); o=fopen("out/h0.f32","wb");fwrite(h.z,4,NM,o);fclose(o); o=fopen("out/A.f32","wb");fwrite(h.A,4,NM,o);fclose(o);
  // pola pomocnicze: gory, jezioro, rzeka (odleglosc, poziom, polszerokosc)
  o=fopen("out/riv.f32","wb");for(int i=0;i<RN;i++){f q[4]={RX[i],RY[i],RZ[i],RW[i]};fwrite(q,4,4,o);}fclose(o);
  for(int s=0;s<2;s++){G*g=s?&w:&h;int n=g->n;f*F=malloc(4L*n*n*3);
    #pragma omp parallel for schedule(dynamic,16)
    for(int j=0;j<n;j++)for(int i=0;i<n;i++){f x=g->ox+(i+.5f)*g->dx,y=g->oy+(j+.5f)*g->dx,q;long k=(long)j*n+i;F[k*3]=rangeS(x,y);F[k*3+1]=lakeS(x,y);cone(x,y,&q);F[k*3+2]=q;}
    o=fopen(s?"out/pw.f32":"out/ph.f32","wb");fwrite(F,12,(long)n*n,o);fclose(o);free(F);} return 0; }
