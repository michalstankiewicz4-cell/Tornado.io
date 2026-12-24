import numpy as np,cv2,sys
def hill(z,dx,az=315,al=38):
    gy,gx=np.gradient(z,dx); a=np.radians(az); s=np.array([np.sin(a),np.cos(a),np.tan(np.radians(al))]); s/=np.linalg.norm(s); return np.clip((-gx*s[0]-gy*s[1]+s[2])/np.sqrt(1+gx*gx+gy*gy),0,1)
def show(z,dx,f,size=1400):
    z2=cv2.resize(z,(size,size),interpolation=cv2.INTER_AREA); h=hill(z2,dx*z.shape[0]/size); n=(z2-z2.min())/(z2.max()-z2.min()); c=cv2.applyColorMap((n*255).astype(np.uint8),cv2.COLORMAP_TURBO)/255.; cv2.imwrite(f,(np.flipud((c*.45+.55)*h[...,None])*255).astype(np.uint8))
if __name__=='__main__':
    w=np.fromfile('out/w.f32',np.float32).reshape(2048,2048); h=np.fromfile('out/h0.f32',np.float32).reshape(4096,4096); print(w.min(),w.max(),h.min(),h.max()); show(w,120,'out/w.png',1000); show(h,12,'out/h.png',1400)
    a=cv2.imread('out/h.png'); b=cv2.imread('out/w.png'); cv2.imwrite('out/p.jpg',np.hstack([a,cv2.resize(b,(1400,1400))]))
