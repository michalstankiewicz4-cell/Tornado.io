"""Pole geotermalne: miejsce, poziomy gorących źródeł i wycinek mapy 32 x 32 punkty -> src/geotermia-dane.js (po rzeki.py)"""
import cv2,json,os,numpy as np
D=os.path.dirname(os.path.abspath(__file__))+'/../../'; S=49152
a=cv2.imread(D+'dane/mapy/wys.webp',-1); b=cv2.imread(D+'dane/mapy/wys2.webp',-1); H=np.vstack([q[:,:,1].astype(np.float32)*256+q[:,:,2] for q in (a,b)])*.08+400
def bs(x,y):
    q=np.array([(x/S+.5)*4096,(y/S+.5)*4096]); c=np.floor(q).astype(int); f=q-c-.5; w=[np.array([.5*(.5-t)**2,.75-t*t,.5*(.5+t)**2]) for t in f]; return float(w[1]@H[c[1]-1:c[1]+2,c[0]-1:c[0]+2]@w[0])
X,Y=2400,1700
# [dx, dy, promień, głębokość, wysokość brzegu nad gruntem w środku]; pierwsze to basen gejzeru typu Strokkur
Z=[(64,-40,5.0,4.2,.30),(-56,40,17,7.5,.45),(-36,-58,9,5,.35),(88,42,12,6,.40),(22,82,7,4.5,.30),(-104,-18,6,3.5,.30)]
zr=[[x,y,r,d,round(bs(X+x,Y+y)+k,2)] for x,y,r,d,k in Z]; W=[(-14,28),(38,14),(-78,-52),(56,74),(12,-34)]
i=int((X/S+.5)*4096); j=int((Y/S+.5)*4096); o=dict(p=[X,Y],z=round(bs(X,Y),2),h=[round(float(v),2) for v in H[j-16:j+16,i-16:i+16].ravel()],zr=zr,w=[[x,y] for x,y in W])
open(D+'src/geotermia-dane.js','w').write('/* Plik liczony przez narzedzia/wypiek/geotermia.py: pole geotermalne — środek, poziom, wycinek mapy, źródła [dx, dy, promień, głębokość, poziom wody], wyziewy pary */\nexport const GEO = '+json.dumps(o,separators=(',',':'))+';\n'); print(o['z'],zr)
