import numpy as np,cv2,sys; sys.path.insert(0,'bake'); from pod import hill
z=np.fromfile('out/'+sys.argv[1],np.float32).reshape(4608,4608); print(z.min(),z.max())
def im(a,dx,s): 
    b=cv2.resize(a,(s,int(s*a.shape[0]/a.shape[1])),interpolation=cv2.INTER_AREA); h=hill(b,dx*a.shape[1]/s,315,32); n=np.clip((b-600)/2600,0,1)**.5; c=cv2.applyColorMap((n*255).astype(np.uint8),cv2.COLORMAP_TURBO)/255.; return np.flipud((np.clip((c*.45+.55)*(h*1.15+.05)[...,None],0,1)*255).astype(np.uint8))
def cr(x0,y0,s=6): i=int((x0+27.648)/.012);j=int((y0-18.432)/.012);k=int(s/.012);return im(z[j:j+k,i:i+k],12,700)
cv2.imwrite('out/p.jpg',np.hstack([im(z,12,1400),np.vstack([cr(9,32,7),cr(-5,57,7)]),np.vstack([cr(-16,40,9),cr(-5,28,7)])]))
