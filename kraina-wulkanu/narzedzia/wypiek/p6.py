import numpy as np,cv2,sys; sys.path.insert(0,'bake'); from pod import hill
R=lambda f:np.fromfile('out/'+f,np.float32).reshape(4608,4608)
z=R('nz.f32');W=R('nW.f32');dm=R('ndm.f32');B=[R(f'nB{i}.f32') for i in range(7)]; print(z.min(),z.max())
c=np.ones(z.shape+(3,),np.float32)*np.array([.5,.56,.62],np.float32)
def m(a,col):
    global c; a=np.clip(a,0,1)[...,None]; c=c*(1-a)+a*np.array(col,np.float32)
m(B[4],[.35,.45,.75]);m(B[3],[.55,.5,.8]);m(B[5],[.45,.72,.85]);m(np.clip(B[6]*2-1,0,1),[.6,.6,.6]);m(B[2],[.95,.95,.95]);m(dm,[.85,.9,.93]);m(B[0],[1,.93,.85]);m(B[1]*.6,[.35,.38,.4]);m((W>z),[.75,.5,.1])
def im(sl,s,dx=12): 
    a=cv2.resize(z[sl],(s,int(s*z[sl].shape[0]/z[sl].shape[1])),interpolation=cv2.INTER_AREA);h=hill(a,dx*z[sl].shape[1]/s,315,30);q=cv2.resize(c[sl],(a.shape[1],a.shape[0]),interpolation=cv2.INTER_AREA);return np.flipud((np.clip(q*(h*1.25+.05)[...,None],0,1)*255).astype(np.uint8))
def cr(x0,y0,s): i=int((x0+27.648)/.012);j=int((y0-18.432)/.012);k=int(s/.012);return im((slice(j,j+k),slice(i,i+k)),700)
cv2.imwrite('out/p.jpg',np.hstack([im((slice(0,4608),)*2,1400),np.vstack([cr(-20,38,11),cr(-5,40,6.5)]),np.vstack([cr(5,31,9),cr(12.5,64,6.5)]),np.vstack([cr(-6,28,7),cr(12,49,12)])]))
