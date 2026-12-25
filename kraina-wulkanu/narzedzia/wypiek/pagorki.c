// Pagorki: rozwoj rzezby z trzech procesow naraz: podnoszenie, wcinanie potokow (K A^0,8 S, wersja niejawna; wykladnik jak dla dolin z osadem, dna plaskie) i pelzanie gleby (dyfuzja).
// Dyfuzja zaokragla grzbiety, potoki trzymaja doliny; odstep dolin wynika z D/K (Perron i in. 2009, "Formation of evenly spaced ridges and valleys").
// pagorki <we.f32> <wy.f32> NX NY ; we: wysokosc, podnoszenie (0..1, 0 = teren nieruszany), szum startowy; dx = 12 m. wy: wysokosc, zlewnia
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
typedef float f;
#define MN(a,b) ((a)<(b)?(a):(b))
#define MX(a,b) ((a)>(b)?(a):(b))
typedef struct{f z;int i;}H; static H*hp;static int hn;
static void push(f z,int i){int k=hn++;while(k){int p=(k-1)>>2;if(hp[p].z<=z)break;hp[k]=hp[p];k=p;}hp[k].z=z;hp[k].i=i;}
static H pop(void){H r=hp[0],e=hp[--hn];int k=0;for(;;){int c=4*k+1;if(c>=hn)break;int m=c;for(int j=c+1;j<c+4&&j<hn;j++)if(hp[j].z<hp[m].z)m=j;if(hp[m].z>=e.z)break;hp[k]=hp[m];k=m;}hp[k]=e;return r;}
static int*ord,*rcv;static unsigned char*vis;
static unsigned los(int i,int k,int s){unsigned h=i*374761393u+k*668265263u+s*2246822519u;h=(h^(h>>13))*1274126177u;return (h^(h>>16))>>8;}
static void route(f*z,f*fl,f*U,f*A,int nx,int ny,f dx,int zi){ int N=nx*ny,on=0;hn=0;memset(vis,0,N);const int D[8]={1,-1,nx,-nx,nx+1,nx-1,-nx+1,-nx-1};const f W[8]={1,1,1,1,.7071f,.7071f,.7071f,.7071f};
  for(int i=0;i<N;i++){int x=i%nx,y=i/nx;if(U[i]<=0||x==0||y==0||x==nx-1||y==ny-1){vis[i]=1;rcv[i]=i;fl[i]=z[i];push(z[i],i);}}
  while(hn){H h=pop();int i=h.i;ord[on++]=i;int x=i%nx,y=i/nx;if(x==0||y==0||x==nx-1||y==ny-1)continue;for(int k=0;k<8;k++){int j=i+D[k];if(vis[j])continue;vis[j]=1;fl[j]=MX(z[j],h.z+1e-3f);rcv[j]=i;push(fl[j],j);}}
  for(int i=0;i<N;i++){if(rcv[i]==i)continue;f b=0;int r=rcv[i];for(int k=0;k<8;k++){f s=(fl[i]-fl[i+D[k]])*W[k]*(zi?.4f+1.2f*los(i,k,zi)/16777216.f:1.f);if(s>b){b=s;r=i+D[k];}}rcv[i]=r;}
  for(int i=0;i<N;i++)A[i]=dx*dx;for(int q=N-1;q>=0;q--){int i=ord[q];if(rcv[i]!=i)A[rcv[i]]+=A[i];} }
static f*down(f*a,int nx,int ny,int k){int X=nx/k,Y=ny/k;f*r=malloc(4L*X*Y);for(int y=0;y<Y;y++)for(int x=0;x<X;x++){f s=0;for(int j=0;j<k;j++)for(int i=0;i<k;i++)s+=a[(y*k+j)*nx+x*k+i];r[y*X+x]=s/(k*k);}return r;}
int main(int c,char**v){ int NX=atoi(v[3]),NY=atoi(v[4]);long M=(long)NX*NY;f*z0=malloc(4*M),*U0=malloc(4*M),*s0=malloc(4*M);FILE*o=fopen(v[1],"rb");if(!o||fread(z0,4,M,o)!=M||fread(U0,4,M,o)!=M||fread(s0,4,M,o)!=M)return 1;fclose(o);
  hp=malloc(sizeof(H)*(M+4));ord=malloc(4*M);rcv=malloc(4*M);vis=malloc(M);f*fl=malloc(4*M),*A=malloc(4*M),*t=malloc(4*M);
  const f Dd=.010f,K=1.9e-7f,Um=5.4e-5f; f*zp=0;int pk=0; const int kk[4]={8,4,2,1},it[4]={900,420,260,190};const f dts[4]={9000,6500,3400,1500};
  for(int l=0;l<4;l++){int k=kk[l],nx=NX/k,ny=NY/k,N=nx*ny;f dx=12.f*k;f*b=down(z0,NX,NY,k),*U=down(U0,NX,NY,k),*s=down(s0,NX,NY,k);f*z=malloc(4L*N);
    for(int y=0;y<ny;y++)for(int x=0;x<nx;x++){int i=y*nx+x;if(!zp||U[i]<=0){z[i]=b[i]+(U[i]>0?s[i]:0);continue;}int X=nx/2,Y=ny/2;f u=MN(MX((x+.5f)*.5f-.5f,0),X-1.001f),w=MN(MX((y+.5f)*.5f-.5f,0),Y-1.001f);int a=u,e=w;u-=a;w-=e;f*p=zp+e*X+a;z[i]=(p[0]*(1-u)+p[1]*u)*(1-w)+(p[X]*(1-u)+p[X+1]*u)*w;}
    f*w=malloc(4L*N);for(int i=0;i<N;i++){f q=MN(U[i]*3,1);w[i]=q*q*(3-2*q);}
    int sub=(int)ceilf(dts[l]*Dd/(dx*dx*.2f));f dt=dts[l];
    for(int n=0;n<it[l];n++){ route(z,fl,U,A,nx,ny,dx,n+1+l*1000); for(int q=0;q<N;q++){int i=ord[q],r=rcv[i];if(r==i)continue;f d=(abs(i-r)==1||abs(i-r)==nx)?dx:dx*1.41421f;f a=z[i]+Um*U[i]*dt,F=K*w[i]*dt*powf(A[i],.8f)/d;f zn=(a+F*z[r])/(1+F);z[i]=a<z[r]?a:zn;}
      f h=dt/sub*Dd/(dx*dx);for(int m=0;m<sub;m++){for(int y=1;y<ny-1;y++)for(int x=1;x<nx-1;x++){int i=y*nx+x;t[i]=U[i]>0?z[i]+h*w[i]*(z[i-1]+z[i+1]+z[i-nx]+z[i+nx]-4*z[i]):z[i];}for(int y=1;y<ny-1;y++)memcpy(z+y*nx+1,t+y*nx+1,4*(nx-2));} }
    f mx=0;for(int i=0;i<N;i++)mx=MX(mx,U[i]>0?z[i]-b[i]:0);fprintf(stderr,"dx %.0f podkroki %d najwyzej +%.0f m\n",dx,sub,mx);free(zp);zp=z;free(b);free(U);free(s);free(w);}
  route(zp,fl,U0,A,NX,NY,12,0);o=fopen(v[2],"wb");fwrite(zp,4,M,o);fwrite(A,4,M,o);fclose(o);return 0;}
