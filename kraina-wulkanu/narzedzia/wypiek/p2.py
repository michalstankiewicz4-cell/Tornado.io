import numpy as np,cv2; from pod import hill
z=np.fromfile('out/z.f32',np.float32).reshape(4096,4096); W=np.fromfile('out/W.f32',np.float32).reshape(4096,4096); dm=np.fromfile('out/dm.f32',np.float32).reshape(4096,4096)
print(z.min(),z.max()); h=hill(z,12,315,32); c=np.dstack([.55*np.ones_like(z),.6*np.ones_like(z),.66*np.ones_like(z)]); c=c*(1-dm[...,None])+dm[...,None]*np.array([.45,.7,.9]); wa=(W>z); c[wa]=[.7,.4,.15]; im=(np.clip(c*(h*1.2+.1)[...,None],0,1)*255).astype(np.uint8)
L=np.fromfile('out/lawa.f32',np.float32).reshape(1536,1536,5); print(L[...,1].max(),(L[...,1]>.3).sum()*64/1e6,'km2')
im=np.ascontiguousarray(im); full=im.copy(); lh=cv2.resize(L[...,1],(1024,1024),interpolation=cv2.INTER_AREA); he=cv2.resize(L[...,2],(1024,1024)); x0=int(((10-1.6)*1000-6144+24576)/12); y0=int(((9-2.6)*1000-6144+24576)/12); r=full[y0:y0+1024,x0:x0+1024]; m=lh>.3; r[m]=np.stack([0*he[m],he[m]*200,120+he[m]*135],1).astype(np.uint8)
f=np.flipud(cv2.resize(full,(1400,1400),interpolation=cv2.INTER_AREA)); 
def cr(x,y,s): i=int((x*1000+24576)/12);j=int((y*1000+24576)/12); return np.flipud(cv2.resize(full[max(j-s,0):j+s,max(i-s,0):i+s],(700,700),interpolation=cv2.INTER_AREA))
cv2.imwrite('out/p.jpg',np.hstack([f,np.vstack([cr(9.5,8,500),cr(6,-14,400)]),np.vstack([cr(-18,3,420),cr(-3,-2,330)])]))
