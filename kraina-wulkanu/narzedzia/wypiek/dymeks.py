import numpy as np,cv2,os,sys
a=np.memmap('out/dym1.u8',np.uint8,'r').reshape(-1,160,112,192); n=len(a); os.makedirs('d',exist_ok=True); q=int(sys.argv[1]); END=n-1; L0=112; XF=14; s=0
for i in range(n):
    v=a[i].astype(np.float32)
    if i>END-XF:     # przenikanie do poczatku petli
        k=(i-(END-XF))/XF; k=k*k*(3-2*k); j=i-(END-L0); w=a[j].astype(np.float32); v=v*(1-k)+w*k
    v=np.clip(v/1.031/255+.03*(v>1),0,1)*255; at=np.zeros((20*112,8*192),np.uint8)
    for z in range(160): at[z//8*112:z//8*112+112,z%8*192:z%8*192+192]=v[z]
    cv2.imwrite(f'd/{i}.webp',at,[cv2.IMWRITE_WEBP_QUALITY,q]); s+=os.path.getsize(f'd/{i}.webp')
print(n,s/1e6)
