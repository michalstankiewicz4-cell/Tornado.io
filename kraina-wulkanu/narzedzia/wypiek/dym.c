// Kolumna erupcyjna: nieściśliwy przeplyw Boussinesqa w uwarstwionej atmosferze z wiatrem; siatka MAC, MacCormack, multigrid
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <stdint.h>
typedef float f;
#define MN(a,b) ((a)<(b)?(a):(b))
#define MX(a,b) ((a)>(b)?(a):(b))
static int X,Y,Z; static f D; static long N;
#define I(i,j,k) ((long)(k)*X*Y+(j)*X+(i))
static f*u,*v,*w,*b,*c,*p,*t1,*t2,*t3,*u2,*v2,*w2,*div_; static uint8_t*so;
static inline f cl(f x,f a,f e){return x<a?a:x>e?e:x;} static inline f ss(f a,f e,f x){x=cl((x-a)/(e-a),0,1);return x*x*(3-2*x);}
static inline f sm(const f*q,f x,f y,f z){x=cl(x,0,X-1.002f);y=cl(y,0,Y-1.002f);z=cl(z,0,Z-1.002f);int i=x,j=y,k=z;x-=i;y-=j;z-=k;const f*a=q+I(i,j,k);long r=X,s=(long)X*Y;f A=a[0]+(a[1]-a[0])*x,B=a[r]+(a[r+1]-a[r])*x,C=a[s]+(a[s+1]-a[s])*x,E=a[s+r]+(a[s+r+1]-a[s+r])*x;A+=(B-A)*y;C+=(E-C)*y;return A+(C-A)*z;}
static inline void smm(const f*q,f x,f y,f z,f*mn,f*mx){x=cl(x,0,X-1.002f);y=cl(y,0,Y-1.002f);z=cl(z,0,Z-1.002f);const f*a=q+I((int)x,(int)y,(int)z);long r=X,s=(long)X*Y;f m=1e9,M=-1e9;long o[8]={0,1,r,r+1,s,s+1,s+r,s+r+1};for(int i=0;i<8;i++){m=MN(m,a[o[i]]);M=MX(M,a[o[i]]);}*mn=m;*mx=M;}
static inline void vel(f x,f y,f z,f*q){q[0]=sm(u,x+.5f,y,z);q[1]=sm(v,x,y+.5f,z);q[2]=sm(w,x,y,z+.5f);} // u[i] na scianie i-1/2
static void adv(const f*a,f*o,f dt,f ox,f oy,f oz){ f h=dt/D;
  #pragma omp parallel for schedule(static)
  for(int k=0;k<Z;k++)for(int j=0;j<Y;j++)for(int i=0;i<X;i++){f x=i+ox,y=j+oy,z=k+oz,q[3],r[3];vel(x,y,z,q);vel(x-.5f*h*q[0],y-.5f*h*q[1],z-.5f*h*q[2],r);t1[I(i,j,k)]=sm(a,i-h*r[0],j-h*r[1],k-h*r[2]);}
  #pragma omp parallel for schedule(static)
  for(int k=0;k<Z;k++)for(int j=0;j<Y;j++)for(int i=0;i<X;i++){f x=i+ox,y=j+oy,z=k+oz,q[3],r[3];vel(x,y,z,q);vel(x+.5f*h*q[0],y+.5f*h*q[1],z+.5f*h*q[2],r);f e=sm(t1,i+h*r[0],j+h*r[1],k+h*r[2]);long I0=I(i,j,k);vel(x-.5f*h*q[0],y-.5f*h*q[1],z-.5f*h*q[2],r);f mn,mx;smm(a,i-h*r[0],j-h*r[1],k-h*r[2],&mn,&mx);o[I0]=cl(t1[I0]+.48f*(a[I0]-e),mn,mx);} }
// multigrid
typedef struct{int x,y,z;f*p,*r;uint8_t*s;}L; static L lv[6];static int nl;
static void gs(L*l,int it,f om){int x=l->x,y=l->y,z=l->z;long s=(long)x*y; for(int t=0;t<it*2;t++){
  #pragma omp parallel for schedule(static)
  for(int k=0;k<z;k++)for(int j=0;j<y;j++)for(int i=(j+k+t)&1;i<x;i+=2){long q=k*s+j*x+i;if(l->s[q]){if(l->s[q]==2)l->p[q]=0;continue;}f a=0;int n=0;
#define NB(e,o) if(e){int t_=l->s[q+(o)];if(t_!=1){n++;if(!t_)a+=l->p[q+(o)];}}
    NB(i>0,-1)NB(i<x-1,1)NB(j>0,-x)NB(j<y-1,x)NB(k>0,-s)NB(k<z-1,s)
    if(n)l->p[q]+=om*((a-l->r[q])/n-l->p[q]);}}}
static void vc(int q){L*l=lv+q;if(q==nl-1){gs(l,30,1.5f);return;}gs(l,2,1.1f);L*m=l+1;int x=l->x,y=l->y,z=l->z;long s=(long)x*y;
  #pragma omp parallel for schedule(static)
  for(int k=0;k<m->z;k++)for(int j=0;j<m->y;j++)for(int i=0;i<m->x;i++){f a=0;for(int e=0;e<8;e++){int ii=i*2+(e&1),jj=j*2+((e>>1)&1),kk=k*2+(e>>2);long c0=kk*s+jj*x+ii;if(l->s[c0])continue;f n=0,g=0;
#define NC(e,o) if(e){int t_=l->s[c0+(o)];if(t_!=1){n++;if(!t_)g+=l->p[c0+(o)];}}
    NC(ii>0,-1)NC(ii<x-1,1)NC(jj>0,-x)NC(jj<y-1,x)NC(kk>0,-s)NC(kk<z-1,s)
    a+=l->r[c0]-(g-n*l->p[c0]);}long o=(long)k*m->x*m->y+j*m->x+i;m->r[o]=a*.5f;m->p[o]=0;}
  vc(q+1);
  #pragma omp parallel for schedule(static)
  for(int k=0;k<z;k++)for(int j=0;j<y;j++)for(int i=0;i<x;i++){long o=k*s+j*x+i;if(!l->s[o])l->p[o]+=m->p[(long)(k/2)*m->x*m->y+(j/2)*m->x+i/2];}
  gs(l,2,1.1f);}
static void proj(int cyc){
  #pragma omp parallel for
  for(int k=0;k<Z;k++)for(int j=0;j<Y;j++)for(int i=0;i<X;i++){long q=I(i,j,k); if(so[q]){u[q]=v[q]=w[q]=0;}else{ if(i&&so[q-1])u[q]=0;if(j&&so[q-X])v[q]=0;if(!k||so[q-(long)X*Y])w[q]=0;} }
  #pragma omp parallel for
  for(int k=0;k<Z;k++)for(int j=0;j<Y;j++)for(int i=0;i<X;i++){long q=I(i,j,k); lv[0].r[q]=lv[0].s[q]?0:((i<X-1?u[q+1]:u[q])-u[q]+(j<Y-1?v[q+X]:v[q])-v[q]+(k<Z-1?w[q+(long)X*Y]:w[q])-w[q])-div_[q];}
  for(int i=0;i<cyc;i++)vc(0); f*P=lv[0].p;
  #pragma omp parallel for
  for(int k=0;k<Z;k++)for(int j=0;j<Y;j++)for(int i=0;i<X;i++){long q=I(i,j,k);if(so[q])continue; if(i&&!so[q-1])u[q]-=P[q]-P[q-1]; if(j&&!so[q-X])v[q]-=P[q]-P[q-X]; if(k&&!so[q-(long)X*Y])w[q]-=P[q]-P[q-(long)X*Y]; } }
static uint32_t rs=12345;static f rnd(void){rs^=rs<<13;rs^=rs>>17;rs^=rs<<5;return (rs&0xffffff)/16777216.f;}
int main(int ac,char**av){ int R=atoi(av[1]); f T=atof(av[2]),dt=atof(av[3]),OUT=atof(av[4]); X=192/R;Y=112/R;Z=160/R;D=100*R;N=(long)X*Y*Z; f**P[]={&u,&v,&w,&b,&c,&t1,&t2,&t3,&u2,&v2,&w2,&div_};for(int i=0;i<12;i++)*P[i]=calloc(N+16,4);
  so=calloc(N,1); { FILE*o=fopen("out/dymteren.f32","rb");f*h=malloc(192*112*4);if(fread(h,4,192*112,o)!=192*112)return 1;fclose(o); for(int k=0;k<Z;k++)for(int j=0;j<Y;j++)for(int i=0;i<X;i++){f z=0;for(int a=0;a<R*R;a++)z+=h[(j*R+a/R)*192+i*R+a%R];z/=R*R; so[I(i,j,k)]=900+(k+.5f)*D<z;} }
  nl=0;{int x=X,y=Y,z=Z;while(1){L*l=lv+nl;l->x=x;l->y=y;l->z=z;long n=(long)x*y*z;l->p=calloc(n,4);l->r=calloc(n,4);l->s=calloc(n,1);if(!nl){for(long i=0;i<n;i++){int a=i%x,b_=i/x%y,c_=i/(x*y);l->s[i]=so[i]?1:(a==x-1||b_==0||b_==y-1||c_==z-1)?2:0;}}else{L*g=l-1;for(int k=0;k<z;k++)for(int j=0;j<y;j++)for(int i=0;i<x;i++){int a=0;l->s[(long)k*x*y+j*x+i]=0;(void)a;int n1=0,n2=0;for(int e=0;e<8;e++){int t=g->s[(long)(k*2+(e>>2))*g->x*g->y+(j*2+((e>>1)&1))*g->x+i*2+(e&1)];n1+=t==1;n2+=t==2;}l->s[(long)k*x*y+j*x+i]=n1>=5?1:n2>=4?2:0;}}nl++;if(x%2||y%2||z%2||nl==5)break;x/=2;y/=2;z/=2;}} p=lv[0].p;
  f cx=6000/D-.5f,cy=5600/D-.5f; // krater
  #pragma omp parallel for
  for(int k=0;k<Z;k++)for(int j=0;j<Y;j++)for(int i=0;i<X;i++){f z=(k+.5f)*D;u[I(i,j,k)]=so[I(i,j,k)]?0:2.5f+9.5f*ss(1500,11000,z);}
  int steps=T/dt; FILE*o=fopen(av[5],"wb"); f nx=0; f ph[8];for(int i=0;i<8;i++)ph[i]=rnd()*6.28f;
  for(int s=0;s<=steps;s++){ f t=s*dt;
    if(t>=nx){nx+=OUT;uint8_t*q=malloc(N);f mxw=0;double m=0;for(long i=0;i<N;i++){q[i]=255*sqrtf(cl(c[i],0,1))+.5f;mxw=MX(mxw,fabsf(w[i]));m+=c[i];}fwrite(q,1,N,o);fflush(o);free(q);fprintf(stderr,"t=%.0f wmax=%.0f masa=%.0f\n",t,mxw,m);}
    f on=ss(0,6,t); f pul=.62f+.38f*sinf(t*.21f+ph[0]+1.4f*sinf(t*.043f+ph[1])); pul=pul*.75f+.45f*ss(.2f,.9f,sinf(t*.093f+ph[2])); f boost=1+.5f*ss(30,0,t);
    // zrodlo: strumien z krateru
    memset(div_,0,4*N); f r0=290; int K=(3190-900)/D; 
    for(int k=K;k<K+MX(3/R,1)+1;k++)for(int j=0;j<Y;j++)for(int i=0;i<X;i++){f x=(i-cx)*D,y=(j-cy)*D,r=hypotf(x,y);if(r>r0*1.5f+D*.3f)continue;long q=I(i,j,k);so[q]=0;if(lv[0].s[q]==1)lv[0].s[q]=0;f e=ss(r0*1.35f+D*.3f,r0*.55f,r)*on; f a=atan2f(y,x); f wb=1+.30f*sinf(3*a+t*.37f+ph[3])+.22f*sinf(5*a-t*.51f+ph[4])+.10f*(rnd()-.5f); f W=135*pul*boost*wb; w[q]+=(W-w[q])*e*.8f; b[q]+=(3.6f*pul*wb-b[q])*e*.8f; c[q]=MX(c[q],e*cl(.80f+.3f*wb*pul,0,1)); div_[q]=dt?e*.018f*pul*D/100.f:0; }
    // zalamanie czesci kolumny: ciezka mieszanina zsuwa sie po stokach
    f pc=ss(150,170,t)*ss(300,255,t); if(pc>0)for(int k=0;k<Z;k++)for(int j=0;j<Y;j++)for(int i=0;i<X;i++){f x=(i-cx)*D,y=(j-cy)*D,z=900+(k+.5f)*D,r=hypotf(x,y);if(r<430||r>820+D*.3f||z>3450||z<2700)continue;long q=I(i,j,k);if(so[q])continue;f a=atan2f(y,x);f g=MX(ss(.75f,.25f,fabsf(remainderf(a+1.25f,6.28319f))),ss(.6f,.2f,fabsf(remainderf(a-2.85f,6.28319f))));if(g<=0)continue;f e=g*pc*(.6f+.4f*sinf(t*.3f+a*4));b[q]+=(-4.2f-b[q])*e*.5f;c[q]=MX(c[q],e*.95f);f ir=1/r;u[q]+=(45*x*ir-u[q])*e*.3f;v[q]+=(45*y*ir-v[q])*e*.3f;}
    // wirowosc wzmacniana (confinement)
    f h=.5f/D;
    #pragma omp parallel for
    for(int k=1;k<Z-1;k++)for(int j=1;j<Y-1;j++)for(int i=1;i<X-1;i++){long q=I(i,j,k),S=(long)X*Y;f ox=(w[q+X]-w[q-X]-v[q+S]+v[q-S])*h,oy=(u[q+S]-u[q-S]-w[q+1]+w[q-1])*h,oz=(v[q+1]-v[q-1]-u[q+X]+u[q-X])*h;u2[q]=ox;v2[q]=oy;w2[q]=oz;t3[q]=sqrtf(ox*ox+oy*oy+oz*oz);}
    #pragma omp parallel for
    for(int k=2;k<Z-2;k++)for(int j=2;j<Y-2;j++)for(int i=2;i<X-2;i++){long q=I(i,j,k),S=(long)X*Y;if(so[q])continue;f gx=t3[q+1]-t3[q-1],gy=t3[q+X]-t3[q-X],gz=t3[q+S]-t3[q-S],g=1/(sqrtf(gx*gx+gy*gy+gz*gz)+1e-6f);gx*=g;gy*=g;gz*=g;f e=.05f*D*dt*ss(0.f,.05f,c[q]);u[q]+=e*(gy*w2[q]-gz*v2[q]);v[q]+=e*(gz*u2[q]-gx*w2[q]);w[q]+=e*(gx*v2[q]-gy*u2[q]);}
    // sily: wypor, uwarstwienie
    #pragma omp parallel for
    for(int k=1;k<Z;k++)for(int j=0;j<Y;j++)for(int i=0;i<X;i++){long q=I(i,j,k);w[q]+=dt*.5f*(b[q]+b[q-(long)X*Y]);}
    #pragma omp parallel for
    for(int k=0;k<Z;k++){f z=900+(k+.5f)*D;f n2=z<11500?1.25e-4f:4e-4f;f top=ss(Z-12/R,Z-1,k);for(int j=0;j<Y;j++)for(int i=0;i<X;i++){long q=I(i,j,k);f W=.5f*(w[q]+(k<Z-1?w[q+(long)X*Y]:0));b[q]-=dt*n2*W;b[q]*=1-.0004f*dt-top*.05f*dt; w[q]*=1-top*.1f*dt; f dn=c[q]; c[q]*=1-dt*(.0004f+.0012f*ss(.25f,0,dn)); if(b[q]<-.05f&&dn>0&&z<3600)b[q]+=dt*.0085f*(1-dn*.4f); if(z<4300&&t>300&&hypotf(i-cx,j-cy)*D>900)c[q]*=1-dt*.0045f*ss(300,420,t)*ss(4300,3300,z); if(!so[q]&&k&&so[q-(long)X*Y]){u[q]*=1-.004f*dt;v[q]*=1-.004f*dt;} f sd=ss(6,0,i)+ss(X-7,X-1,i)*.0f; u[q]+=(2.5f+9.5f*ss(1500,11000,z-900)-u[q])*sd*.1f*dt; }}
    proj(3);
    adv(b,t2,dt,0,0,0);{f*q=b;b=t2;t2=q;} adv(c,t2,dt,0,0,0);{f*q=c;c=t2;t2=q;}
    adv(u,u2,dt,-.5f,0,0);adv(v,v2,dt,0,-.5f,0);adv(w,w2,dt,0,0,-.5f);{f*q=u;u=u2;u2=q;q=v;v=v2;v2=q;q=w;w=w2;w2=q;}
    for(int k=0;k<Z;k++){f U=2.5f+9.5f*ss(1500,11000,(k+.5f)*D);for(int j=0;j<Y;j++){long q=I(0,j,k);u[q]=u[q+1]=so[q]?0:U;c[q]=b[q]=0;}for(int i=0;i<X;i++){c[I(i,0,k)]*=.9f;c[I(i,Y-1,k)]*=.9f;}}
  } return 0; }
