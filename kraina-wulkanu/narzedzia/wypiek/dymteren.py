import numpy as np,cv2
z=np.fromfile('out/z.f32',np.float32).reshape(4096,4096); a=0.35; c,s=np.cos(a),np.sin(a)   # wiatr: 20 st. na polnoc od wschodu
x=(np.arange(192)+.5)*100-6000; y=(np.arange(112)+.5)*100-5600; X,Y=np.meshgrid(x,y); wx=10000+X*c-Y*s; wy=9000+X*s+Y*c
zz=cv2.GaussianBlur(z,(0,0),3); m=cv2.remap(zz,((wx+24576)/12-.5).astype(np.float32),((wy+24576)/12-.5).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); print(m.min(),m.max()); m.astype(np.float32).tofile('out/dymteren.f32')
