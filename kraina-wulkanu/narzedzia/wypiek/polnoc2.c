// Etap 2 polnocy: turnie, jezioro lodowcowe, sandr, solnisko, wydmy gipsowe, krater, lodowiec z rownania plytkiego lodu, moreny, gory lodowe

#include "polnoc_lib.c"
#undef main
#define XY(i,j) f x=OX+((i)+.5f)*DX,y=OY+((j)+.5f)*DX
static f*DU; static f du(f x,f y,f c){f u=x/c,v=y/c;int i=floorf(u),j=floorf(v);u-=i;v-=j;f r[4];for(int a=0;a<4;a++){f q[4];for(int b=0;b<4;b++)q[b]=DU[((j+a-1)&1023)*1024+((i+b-1)&1023)];r[a]=q[1]+.5f*u*(q[2]-q[0]+u*(2*q[0]-5*q[1]+4*q[2]-q[3]+u*(3*(q[1]-q[2])+q[3]-q[0])));}return r[1]+.5f*v*(r[2]-r[0]+v*(2*r[0]-5*r[1]+4*r[2]-r[3]+v*(3*(r[1]-r[2])+r[3]-r[0])));}
static f samn(const f*a,int n,int m,f u,f v){u=MN(MX(u,0),n-1.002f);v=MN(MX(v,0),m-1.002f);int i=u,j=v;u-=i;v-=j;const f*p=a+(long)j*n+i;return mix(mix(p[0],p[1],u),mix(p[n],p[n+1],u),v);}
static f cubn(const f*z,int n,int m,f u,f v){int i=floorf(u),j=floorf(v);u-=i;v-=j;f r[4];for(int a=0;a<4;a++){f q[4];int y=MN(MX(j+a-1,0),m-1);for(int b=0;b<4;b++)q[b]=z[(long)y*n+MN(MX(i+b-1,0),n-1)];r[a]=q[1]+.5f*u*(q[2]-q[0]+u*(2*q[0]-5*q[1]+4*q[2]-q[3]+u*(3*(q[1]-q[2])+q[3]-q[0])));}return r[1]+.5f*v*(r[2]-r[0]+v*(2*r[0]-5*r[1]+4*r[2]-r[3]+v*(3*(r[1]-r[2])+r[3]-r[0])));}
int main(){ river2(); long M=(long)N*N; f*z=rd("out/n0.f32",M),*A=rd("out/nA.f32",M),*c0=rd("out/z.f32",4096L*4096); DU=rd("out/du.f32",1024L*1024); core=c0;
  f*R=malloc(M*4),*W=malloc(M*4),*rvd=malloc(M*4),*rz=malloc(M*4),*rw=malloc(M*4),*dm=calloc(M,4),*sed=calloc(M,4); f*B[7];for(int i=0;i<7;i++)B[i]=calloc(M,4); // lod, morena, sol, ily, kanion, less, sandr/krater
  #pragma omp parallel for schedule(dynamic,16)
  for(int j=0;j<N;j++)for(int i=0;i<N;i++){long k=(long)j*N+i;XY(i,j);R[k]=rangeN(x,y);rvd[k]=1e9;W[k]=-1e3;}
  // turnie i progi w gorach
  { f*t=malloc(M*4); for(int p=0;p<5;p++){
    #pragma omp parallel for
    for(int j=1;j<N-1;j++)for(int i=1;i<N-1;i++){long k=(long)j*N+i;f y=OY+(j+.5f)*DX;f c=.6f*ss(.1f,1.f,R[k])*ss(21.6f,23.f,y);t[k]=c<=0?z[k]:mix(z[k],(z[k-1]+z[k+1]+z[k-N]+z[k+N])*.15f+(z[k-N-1]+z[k-N+1]+z[k+N-1]+z[k+N+1])*.1f,c);}
    for(int j=1;j<N-1;j++)memcpy(z+(long)j*N+1,t+(long)j*N+1,4*(N-2)); }
    #pragma omp parallel for schedule(dynamic,16)
    for(int j=1;j<N-1;j++)for(int i=1;i<N-1;i++){long k=(long)j*N+i;XY(i,j);f r=R[k];if(r<=0||y<21.6f)continue;f we=1-ss(-6,-2,x),gx=t[k+1]-t[k-1],gy=t[k+N]-t[k-N],sl=sqrtf(gx*gx+gy*gy)/24.f,s=ss(.35f,.9f,sl)*ss(.05f,.9f,r)*ss(21.6f,23.f,y);f wx=x+.12f*fb(x*2.1f,y*2.1f,3,601),wy=y+.12f*fb(x*2.1f+7,y*2.1f,3,605);f a=(rg(wx*1.9f,wy*1.9f,3,611)-.42f)*105+(rg(wx*6.3f+3,wy*6.3f,4,621)-.42f)*46;f T=mix(34.f,62.f,we),lev=(z[k]+30*fb(x*.7f,y*.7f,3,631)+(x*-18+y*9))/T,fr=lev-floorf(lev),led=(ss(.12f,.88f,fr)-fr)*T*.55f;z[k]+=s*(a*mix(.35f,1,we)+led*mix(1.f,.55f+.45f*ss(-.2f,.3f,gn(x*.9f,y*.9f,641)),we));} free(t); }
  for(int i=0;i<QN;i++){ if(fabsf(QX[i])>27.6f)continue; int ci=(QX[i]-OX)/DX,cj=(QY[i]-OY)/DX,Q=90; for(int j=MX(cj-Q,0);j<=MN(cj+Q,N-1);j++)for(int q=MX(ci-Q,0);q<=MN(ci+Q,N-1);q++){f a=OX+(q+.5f)*DX-QX[i],b=OY+(j+.5f)*DX-QY[i],d=sqrtf(a*a+b*b);long k=(long)j*N+q;if(d<rvd[k]){rvd[k]=d;rz[k]=QZ[i];rw[k]=QW[i];}}}
  // gory lodowe
  #define NI 150
  static f ib[NI][7]; for(int i=0,t=0;i<NI&&t<90000;t++){f x=-4.4f+6.2f*rf(),y=41.2f+4.8f*rf(),l=lak2(x,y);if(l<.18f)continue;f pr=.15f+.85f*ss(1.0f,-3.0f,x);if(rf()>pr)continue;f s=.013f+.115f*powf(rf(),3.0f);int ok=1;for(int j=0;j<i;j++)if(hypotf(ib[j][0]-x,ib[j][1]-y)<ib[j][2]+s+.012f)ok=0;if(!ok)continue;ib[i][0]=x;ib[i][1]=y;ib[i][2]=s;ib[i][3]=rf()*6.28f;ib[i][4]=.45f+.5f*rf();ib[i][5]=(5+20*sqrtf(s/.09f)*(.6f+.6f*rf()));ib[i][6]=rf()*50;i++;}
  #pragma omp parallel for schedule(dynamic,16)
  for(int j=0;j<N;j++)for(int i=0;i<N;i++){long k=(long)j*N+i;XY(i,j); f r=R[k],h=z[k]; f t=ss(22,25,y); if(t<=0)continue; f pl=plat(x,y),ld=lak2(x,y),sa=salt(x,y),bd=badl(x,y),lo=loes(x,y),wd=wdun(x,y); f flat=(1-ss(-.4f,.1f,r))*(1-ss(-.5f,-.1f,pl))*(1-ss(-.3f,.1f,bd))*(1-ss(-.3f,.1f,lo));
    if(x<-1.f&&r>-3.f){ f u=MN(trough(x,y,GP,8),trough(x,y,GT,4)),bz=bedz(x,y); f c=ss(360.f,170.f,u-bz)*ss(-3.f,-.3f,r); h=mix(h,u+26*fb(x*1.7f,y*1.7f,4,887),c); }
    h+=t*flat*(1-ss(-.6f,0,sa))*(7*fb(x*.8f,y*.8f,5,85)+2.6f*fb(x*6,y*6,4,86)); 
    f d=rvd[k],sd=0; if(d<1e8){ f lz=rz[k],hw=rw[k]*(1+.35f*gn(x*5,y*5,91)); f inp=ss(-.55f,-.15f,pl); f wv=mix(1.02f,.17f,inp); f val=ss(wv,wv*.25f,d+.10f*gn(x*3,y*3,92)*(1-inp)); 
        // sandr: plaska zwirowa rownina z odnogami
        f braid=0;for(int a=0;a<3;a++){f q=fabsf(gn(x*1.6f+a*7,y*3.4f+.6f*gn(x*2,y*2,883+a),884+a));braid=MX(braid,ss(.09f,.02f,q));} sd=val*(1-inp); h=mix(h,lz+1.5f+1.6f*fb(x*4,y*4,4,93)*(1-inp)-braid*2.2f*(1-inp)+(1-inp)*20*powf(cl((d-.45f)/.6f),1.7f),val); f bar=ss(.05f,.5f,gn(x*7,y*7,94)); f bed=lz-3.6f*(1-(d/hw)*(d/hw))+bar*1.4f; f tz=d<hw?bed:lz+(d-hw)*28; if(d<hw*1.9f)h=mix(h,MN(h,tz),ss(hw*1.9f,hw*.9f,d)); if(d<hw)h=MN(h,lz-.2f+bar*.8f); if(ld<0.05f&&d<wv)W[k]=lz; if(d<wv*.9f&&h<lz+.35f&&d>hw&&inp<.5f&&braid<.5f)h=lz+.35f; }
    if(ld>-.5f){ if(ld>0){f dp=ld*1000;h=L2-1-105*(1-expf(-powf(dp/330.f,1.2f)))+5*fb(x*2,y*2,4,95)*ss(0,300,dp);} else if(d>rw[k]*2.f||d>1e8) h=mix(L2+.4f-ld*30+2*fb(x*3,y*3,4,96)*ss(0,-.2f,ld),h,ss(0,-.5f,ld)); W[k]=ld>-.35f&&!(d<rw[k]*1.5f&&ld<-.05f)?L2:W[k]; }
    if(sa>-1.5f){ f s=ss(-.10f,.05f,sa); h=mix(h,742.f+.35f*ss(.3f,-.05f,sa)*(1+fb(x*3,y*3,3,97)),ss(-.9f,.02f,sa)); f mir=el(x,y,14.2f,53.4f,3.0f,1.9f)+.35f*nz1(x,y,823); if(sa>.25f){h=742.f; } W[k]=mir>0&&sa>.2f?742.16f:741.2f; if(sa<-.2f)W[k]=-1e3; B[2][k]=s; }
    if(wd>-.6f){ f m=ss(-.55f,.9f,wd)*(1-ss(-.05f,.12f,sa)); if(m>0){ f c=cosf(-.35f),s=sinf(-.35f),X=x*c+y*s,Y=-x*s+y*c; X+=.2f*gn(x*.5f,y*.5f,35);Y+=.25f*gn(x*.4f,y*.4f,36); f D=MX(du(X*1.f,Y,.0075f),0)*.0075f*1000/3.f*.62f; h+=MX(D-(1-m)*30-1.5f,0)*ss(0,.08f,m); dm[k]=m; } }
    { f a=hypotf(x-KX,y-KY),th=atan2f(y-KY,x-KX),w=1+.055f*gn(cosf(th)*2+3,sinf(th)*2,891)+.03f*gn(cosf(th)*7+3,sinf(th)*7,892); a/=w; if(a<4.5f){ f R0=.92f; f g=a/R0; f e=g<1?-205+(245)*powf(MX(g-.22f,0)/.78f,1.55f):40*powf(g,-3.1f); e+=(g>1?1:0)*(14*rg(cosf(th)*6+a*.6f,sinf(th)*6+a*.6f,3,893)-6)*ss(4.2f,1.05f,g); if(g<1){ f tx=cosf(th),ty=sinf(th); f u=(e+205)/245*3.3f+.9f*gn(tx*2.1f+4,ty*2.1f,894)+.35f*gn(tx*6,ty*6+3,898); f q=u-floorf(u); e+=(ss(.25f,.75f,q)-q)*26*ss(.35f,.6f,g)*cl(.35f+1.3f*gn(tx*3.1f+9,ty*3.1f,899)); e+=(rg(tx*5+g*.4f,ty*5,3,900)-.45f)*46*ss(.38f,.7f,g)*ss(1.02f,.9f,g); } e+=7*fb(x*6,y*6,4,895)*ss(3.f,1.f,g); f bs=812; f k1=ss(3.f,1.25f,g); h=mix(h,bs+4*fb(x*.8f,y*.8f,3,896),k1)+e*ss(4.5f,3.f,a); if(g<.24f)h=bs-205+1.2f*fb(x*9,y*9,3,897); B[6][k]=ss(3.4f,1.f,g)+ (g<.24f?0:0); } }
    B[3][k]=ss(-.12f,.12f,bd)*(1-ss(-.1f,.3f,r)); B[4][k]=ss(-.55f,-.15f,pl)*(1-ss(-.6f,-.4f,ld)); B[5][k]=ss(-.15f,.1f,lo); B[6][k]=MX(B[6][k]*.49f,sd>0?.5f+.5f*sd:0); z[k]=h; }
  fprintf(stderr,"kompozycja\n");
  // erozja kroplowa
  { int P=2600000; for(int p=0;p<P;p++){ f x=rf()*(N-8)+3,y=rf()*(N-8)+3; long k0=(long)(int)y*N+(int)x; if(y<300||W[k0]>0||B[2][k0]>0||dm[k0]>0)continue; if(R[k0]<-.1f&&B[3][k0]<.3f&&B[4][k0]<.3f&&B[5][k0]<.3f)continue; f lim=B[4][k0]>.3f?.35f:1; f vx=0,vy=0,sp=1,wa=1,s=0; for(int t=0;t<70;t++){int i=x,j=y;f u=x-i,v=y-j;long k=(long)j*N+i;f a=z[k],b=z[k+1],c=z[k+N],d=z[k+N+1];f gx=(b-a)*(1-v)+(d-c)*v,gy=(c-a)*(1-u)+(d-b)*u;f h=mix(mix(a,b,u),mix(c,d,u),v);vx=vx*.5f-gx*.5f;vy=vy*.5f-gy*.5f;f L=sqrtf(vx*vx+vy*vy);if(L<1e-4f)break;vx/=L;vy/=L;f nx=x+vx,ny=y+vy;if(nx<2||ny<290||nx>N-4||ny>N-4)break;int I=nx,J=ny;f U=nx-I,V=ny-J;long K=(long)J*N+I;if(W[K]>0||B[2][K]>0||rvd[K]<.06f)break;f h2=mix(mix(z[K],z[K+1],U),mix(z[K+N],z[K+N+1],U),V),dh=h2-h;f slope=-dh/12.f,cap=MX(slope,.02f)*sp*wa*2.2f,am;if(dh>0||s>cap){am=dh>0?MN(dh,s):(s-cap)*.06f;s-=am;}else{am=-MN((cap-s)*.10f,-dh*.35f)*lim;s-=am;}f q[4]={(1-u)*(1-v),u*(1-v),(1-u)*v,u*v};if(am>0){z[k]+=am*q[0];z[k+1]+=am*q[1];z[k+N]+=am*q[2];z[k+N+1]+=am*q[3];}else{int ci=x+.5f,cj=y+.5f;f sw=0,ww[9];for(int e=0;e<9;e++){f ex=ci+e%3-1-x,ey=cj+e/3-1-y;ww[e]=MX(1.6f-sqrtf(ex*ex+ey*ey),0);sw+=ww[e];}for(int e=0;e<9;e++)z[(long)(cj+e/3-1)*N+ci+e%3-1]+=am*ww[e]/sw;}sed[k]+=am;sp=sqrtf(MX(sp*sp+slope*2.2f,.05f));sp=MN(sp,3.2f);wa*=.975f;x=nx;y=ny;}} fprintf(stderr,"krople\n"); }
  { f*t=malloc(M*4);for(int p=0;p<3;p++){
    #pragma omp parallel for
    for(int j=1;j<N-1;j++)for(int i=1;i<N-1;i++){long k=(long)j*N+i;f a=(z[k-1]+z[k+1]+z[k-N]+z[k+N])*.15f+(z[k-N-1]+z[k-N+1]+z[k+N-1]+z[k+N+1])*.1f;f c=j<300?0:MX(.6f*B[5][k],.4f*B[3][k]);t[k]=mix(z[k],a,c);f d=t[k]-a;if(j>=300&&fabsf(d)>7&&B[4][k]<.3f)t[k]=a+(d>0?7:-7)+(d-(d>0?7:-7))*.45f;}
    for(int j=1;j<N-1;j++)memcpy(z+(long)j*N+1,t+(long)j*N+1,4*(N-2));}free(t);}
  // ---------- lodowiec ----------
  // x -27,65..5 , y 25..73,7 ; siatki 96 i 48 m
  { f x0=-27.648f,y0=24.96f; int nx=0,ny=0; f*S=0,*H=0,*b=0,*IVX=0,*IVY=0; f dx=0; for(int lev=0;lev<2;lev++){ int q=lev?4:8; f D0=q*DX; int NX2=32.64f/D0,NY2=48.7f/D0; f*b2=malloc(4L*NX2*NY2),*H2=calloc(NX2*NY2,4);
      for(int j=0;j<NY2;j++)for(int i=0;i<NX2;i++){double s=0;int I=(x0-OX)/DX+i*q+.5f,J=(y0-OY)/DX+j*q+.5f;for(int a=0;a<q*q;a++)s+=z[(long)(J+a/q)*N+I+a%q];b2[j*NX2+i]=s/(q*q); if(H){f u=(i+.5f)*D0/dx-.5f,v=(j+.5f)*D0/dx-.5f;f s0=samn(S,nx,ny,u,v),h0=samn(H,nx,ny,u,v);H2[j*NX2+i]=h0>3?MX(s0-b2[j*NX2+i],0):0;}}
      nx=NX2;ny=NY2;dx=D0;b=b2;H=H2;long n=(long)nx*ny;S=malloc(4*n);f*dh=calloc(n,4),*Df=calloc(n,4),*fx=calloc(n,4),*fy=calloc(n,4);IVX=calloc(n,4);IVY=calloc(n,4); uint8_t*lk=malloc(n);f*el_=malloc(4*n); for(int j=0;j<ny;j++)for(int i=0;i<nx;i++){f x=x0+(i+.5f)*dx,y=y0+(j+.5f)*dx;lk[j*nx+i]=lak2(x,y)>.05f&&x>-3.7f+.35f*gn(y*1.4f,3,898);el_[j*nx+i]=2300-520*expf(-powf((y-44.2f)/5.2f,2))+900*ss(38,27,y)+350*ss(56,72,y)+120*gn(x*.3f,y*.3f,899);}
      f T=lev?8:420,t=0,dm_=dx*1000; long st=0; const f C=2*2.4e-24f/5*powf(917*9.81f,3)*3.156e7f; f ls=0;
      while(t<T){ f mxD=0;
        #pragma omp parallel for reduction(max:mxD)
        for(int j=0;j<ny-1;j++)for(int i=0;i<nx-1;i++){long k=j*(long)nx+i; for(int a=0;a<2;a++){long K=a?k+nx:k+1;f s1=b[k]+H[k],s2=b[K]+H[K];f g=(s2-s1)/dm_;f hu=s1>s2?H[k]:H[K];f hm=.5f*(H[k]+H[K]);hm=MN(hm,hu*1.3f); if(hm<=.01f){(a?fy:fx)[k]=0;continue;} f o; if(a){long kl=i?k-1:k,kr=k+1;o=((b[kr]+H[kr]+b[kr+nx]+H[kr+nx])-(b[kl]+H[kl]+b[kl+nx]+H[kl+nx]))/(4*dm_);}else{long kd=j?k-nx:k,ku=k+nx;o=((b[ku]+H[ku]+b[ku+1]+H[ku+1])-(b[kd]+H[kd]+b[kd+1]+H[kd+1]))/(4*dm_);} f s=MN(g*g+o*o,.12f);f D=C*powf(hm,5)*s+ .9f*hm*hm*hm*sqrtf(s)*.012f; D=MN(D,1.0e6f); mxD=MX(mxD,D); (a?fy:fx)[k]=-D*g; } }
        f dt=MN(.24f*dm_*dm_/MX(mxD,1.f),.25f); 
        #pragma omp parallel for
        for(int j=1;j<ny-1;j++)for(int i=1;i<nx-1;i++){long k=j*(long)nx+i;f o=(MX(fx[k],0)-MN(fx[k-1],0)+MX(fy[k],0)-MN(fy[k-nx],0))*dt/dm_;Df[k]=o>H[k]?H[k]/MX(o,1e-6f):1;}
        #pragma omp parallel for
        for(int j=1;j<ny-1;j++)for(int i=1;i<nx-1;i++){long k=j*(long)nx+i;
          #define LM(F,a,c) ((F)>0?(F)*Df[a]:(F)*Df[c])
          f o=LM(fx[k],k,k+1)-LM(fx[k-1],k-1,k)+LM(fy[k],k,k+nx)-LM(fy[k-nx],k-nx,k);f s=b[k]+H[k];f e=s-el_[k];f m=e>0?MN(e*.0085f,2.6f):MX(e*.0036f,-5.f); f gx=(b[k+1]-b[k-1])/(2*dm_),gy=(b[k+nx]-b[k-nx])/(2*dm_);if(m>0)m*=ss(1.25f,.7f,sqrtf(gx*gx+gy*gy))*1.f-.0f; dh[k]=-o*dt/dm_+m*dt;}
        #pragma omp parallel for
        for(int j=1;j<ny-1;j++)for(int i=1;i<nx-1;i++){long k=j*(long)nx+i;H[k]=lk[k]?0:MX(H[k]+dh[k],0);} for(int j=0;j<ny;j++){H[(long)j*nx]=H[(long)j*nx+1];} for(int i=0;i<nx;i++){H[i]=0;H[(long)(ny-1)*nx+i]=H[(long)(ny-2)*nx+i];} t+=dt;st++; if(t-ls>T/6){ls=t;double v=0;long c=0;f mh=0,fr=-99;for(long k=0;k<n;k++){v+=H[k];if(H[k]>5){c++;f x=x0+(k%nx)*dx;f y=y0+(k/nx)*dx;if(fabsf(y-43.7f)<2)fr=MX(fr,x);}mh=MX(mh,H[k]);}fprintf(stderr,"lod %.0f lat (%ld krokow, dt %.4f): %.1f km3, %.0f km2, max %.0f m, czolo x=%.1f\n",t,st,dt,v*dx*dx/1000,c*dx*dx,mh,fr);} }
      for(long k=0;k<n;k++)S[k]=b[k]+H[k]; for(int j=1;j<ny-1;j++)for(int i=1;i<nx-1;i++){long k=j*(long)nx+i;if(H[k]>4){IVX[k]=.5f*(fx[k]+fx[k-1])/H[k];IVY[k]=.5f*(fy[k]+fy[k-nx])/H[k];}} }
    // wygladzona powierzchnia, pasma moren wzdluz linii pradu
    f*S2=malloc(4L*nx*ny);for(int p=0;p<3;p++){for(int j=1;j<ny-1;j++)for(int i=1;i<nx-1;i++){long k=j*(long)nx+i;f s=S[k]*4,w=4;const int D[4]={1,-1,nx,-nx};for(int a=0;a<4;a++)if(H[k+D[a]]>4){s+=S[k+D[a]];w++;}S2[k]=H[k]>4?s/w:S[k];}for(int j=1;j<ny-1;j++)for(int i=1;i<nx-1;i++)S[j*(long)nx+i]=S2[j*(long)nx+i];} 
    f*mo=calloc((long)nx*ny,4); 
    #pragma omp parallel for schedule(dynamic,8)
    for(int j=2;j<ny-2;j++)for(int i=2;i<nx-2;i++){long k=j*(long)nx+i;if(H[k]<4)continue;f u=i,v=j,mg=0;int n=0;f wmin=1e9;for(;n<900;n++){f a=samn(IVX,nx,ny,u,v),c=samn(IVY,nx,ny,u,v),l=hypotf(a,c);if(l<.4f)break;u-=a/l*.7f;v-=c/l*.7f;if(u<2||v<2||u>nx-3||v>ny-3)break;f h=samn(H,nx,ny,u,v);wmin=MN(wmin,h);if(h<14)mg+=1;if(samn(S,nx,ny,u,v)>2600)break;} f X=x0+u*dx,Y=y0+v*dx; f band=ss(.10f,.42f,gn(X*2.3f,Y*2.3f,871)+.5f*gn(X*6,Y*6,872))*ss(20,160,n); mo[k]=cl(.55f*band+ss(5,60,mg)*.8f);}
    #pragma omp parallel for schedule(dynamic,16)
    for(int j=0;j<N;j++)for(int i=0;i<N;i++){XY(i,j);f u=(x-x0)/dx-.5f,v=(y-y0)/dx-.5f;if(u<1||v<1||u>nx-3||v>ny-3)continue;long k=(long)j*N+i;f h=samn(H,nx,ny,u,v);if(h<=.5f)continue;f s=cubn(S,nx,ny,u,v);f g=s-z[k]; f ed=ss(1.5f,14.f,h); if(lak2(x,y)>.03f&&h<22)continue; f vx=samn(IVX,nx,ny,u,v),vy=samn(IVY,nx,ny,u,v); 
      f gx=(samn(S,nx,ny,u+1,v)-samn(S,nx,ny,u-1,v))/(2*dx*1000),gy=(samn(S,nx,ny,u,v+1)-samn(S,nx,ny,u,v-1))/(2*dx*1000),sl=hypotf(gx,gy); f ic=ss(.12f,.34f,sl)*ss(15,60,h)*ss(2900,2300,s); s+=ic*(rg(x*9,y*9,3,861)-.45f)*26+ss(10,60,h)*3.2f*fb(x*5,y*5,4,862)*ss(2700,2200,s); s+=ss(20,60,h)*7*samn(mo,nx,ny,u,v)*ss(2500,2000,s); if(g>1.2f){ z[k]=mix(z[k],s,ss(1.2f,7.f,g)); f a=ss(1.f,5.f,g)*ed; B[0][k]=a; B[1][k]=samn(mo,nx,ny,u,v)*ss(2650,2150,s); } }
    // kierunek i predkosc
    { f*o=malloc(4L*nx*ny*4);for(long k=0;k<(long)nx*ny;k++){o[k*4]=IVX[k];o[k*4+1]=IVY[k];o[k*4+2]=H[k];o[k*4+3]=S[k];}wr("out/lod.f32",o,16L*nx*ny);FILE*q=fopen("out/lod.txt","w");fprintf(q,"%d %d %f %f %f\n",nx,ny,x0,y0,dx);fclose(q);} }
  // waly morenowe na zewnatrz lodu
  { int n=N/2;f*d=malloc(4L*n*n);for(int j=0;j<n;j++)for(int i=0;i<n;i++)d[(long)j*n+i]=B[0][(long)j*2*N+i*2]>.3f?0:1e6;for(int p=0;p<2;p++){for(int j=1;j<n-1;j++)for(int i=1;i<n-1;i++){long k=(long)j*n+i;d[k]=MN(d[k],MN(MN(d[k-1],d[k-n])+1,MN(d[k-n-1],d[k-n+1])+1.414f));}for(int j=n-2;j>0;j--)for(int i=n-2;i>0;i--){long k=(long)j*n+i;d[k]=MN(d[k],MN(MN(d[k+1],d[k+n])+1,MN(d[k+n+1],d[k+n-1])+1.414f));}}
    #pragma omp parallel for schedule(dynamic,16)
    for(int j=2;j<N-2;j++)for(int i=2;i<N-2;i++){long k=(long)j*N+i;XY(i,j);if(B[0][k]>.3f||z[k]>1750||lak2(x,y)>-.02f)continue;f q=samn(d,n,n,i*.5f-.25f,j*.5f-.25f)*.024f;q+=.05f*gn(x*3,y*3,863);if(q>1.9f)continue;f a=0,c[4]={.09f,.42f,.86f,1.4f},hh[4]={30,15,20,10};for(int e=0;e<4;e++){f w=.045f+.02f*e;f u=(q-c[e])/w;a+=hh[e]*expf(-u*u)*(.35f+.9f*cl(.5f+1.2f*gn(x*2.2f+e*5,y*2.2f,864)));} f low=ss(1750,1350,z[k]); f riv=ss(.10f,.35f,rvd[k]);z[k]+=a*low*riv;B[1][k]=MX(B[1][k],ss(1.8f,.2f,q)*low);} free(d); }
  // gory lodowe
  for(int e=0;e<NI;e++){f*b=ib[e];if(b[2]<=0)continue;int ci=(b[0]-OX)/DX,cj=(b[1]-OY)/DX,w=b[2]/DX+3;for(int j=cj-w;j<=cj+w;j++)for(int i=ci-w;i<=ci+w;i++){long k=(long)j*N+i;XY(i,j);if(B[0][k]>.2f||W[k]!=L2||z[k]>L2-6)continue;f a=x-b[0],c=y-b[1],u=(a*cosf(b[3])+c*sinf(b[3]))/b[2],v=(-a*sinf(b[3])+c*cosf(b[3]))/(b[2]*b[4]);f r=powf(powf(fabsf(u),2.6f)+powf(fabsf(v),2.6f),1/2.6f);r+=.22f*gn(x*22+b[6],y*22,865);if(r>1.12f)continue;f h=b[5]*(1+.45f*u+.25f*v+.35f*gn(x*30+b[6],y*30,866));z[k]=mix(L2-6,L2+MX(h,2),ss(1.10f,.86f,r));B[0][k]=1;}}
  wr("out/nz.f32",z,M*4);wr("out/nW.f32",W,M*4);wr("out/ndm.f32",dm,M*4);wr("out/nsed.f32",sed,M*4); for(int i=0;i<7;i++){char p[32];sprintf(p,"out/nB%d.f32",i);wr(p,B[i],M*4);}
  int n=N/2;f*z2=malloc(4L*n*n),*ao=malloc(4L*n*n);
  #pragma omp parallel for
  for(int j=0;j<n;j++)for(int i=0;i<n;i++){long k=(long)j*2*N+i*2;z2[(long)j*n+i]=(z[k]+z[k+1]+z[k+N]+z[k+N+1])*.25f;}
  #pragma omp parallel for schedule(dynamic,8)
  for(int j=0;j<n;j++)for(int i=0;i<n;i++){f s=0,h=z2[(long)j*n+i];for(int a=0;a<12;a++){f t=(a+.5f*((i+j)&1))*.5235988f,c=cosf(t),e=sinf(t),m=0;for(f R_=1.2f;R_<130;R_*=1.42f){int X=i+c*R_,Y=j+e*R_;if(X<0||Y<0||X>=n||Y>=n)break;m=MX(m,(z2[(long)Y*n+X]-h)/(R_*24));}s+=1/(1+m*m);}ao[(long)j*n+i]=s/12;}
  wr("out/nao.f32",ao,4L*n*n); return 0; }
