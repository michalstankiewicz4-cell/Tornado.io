# Osobliwości: wycinki mapy wysokości wokół miejsc (dla procesora i wypieku jaskiń) i poziomy odniesienia -> src/osobliwosci-dane.js
import cv2,json,os,sys,numpy as np
D=os.path.dirname(os.path.abspath(__file__))+'/../../'; T=sys.argv[1] if len(sys.argv)>1 else '/tmp/'; S=49152
a=cv2.imread(D+'dane/mapy/wys.webp',-1); H=(a[:,:,1].astype(np.float32)*256+a[:,:,2])*.08+400
M={'gaz':(3288,-13128),'ropa':(8688,-6600),'bloto':(1728,-4272),'lawa':(3600,8112),'gora':(-15648,288),'lej':(-8856,-5520),'bagno':(7002,-8994)}; O={}
def bs(x,y):
    q=np.array([(x/S+.5)*4096,(y/S+.5)*4096]); c=np.floor(q).astype(int); f=q-c-.5; w=[np.array([.5*(.5-t)**2,.75-t*t,.5*(.5+t)**2]) for t in f]; return float(w[1]@H[c[1]-1:c[1]+2,c[0]-1:c[0]+2]@w[0])
for k,(x,y) in M.items():
    i=int((x/S+.5)*4096); j=int((y/S+.5)*4096); O[k]={'p':[x,y],'z':round(bs(x,y),2),'h':[round(float(v),2) for v in H[j-16:j+16,i-16:i+16].ravel()]}
    if k in('gora','lej'): H[j-32:j+32,i-32:i+32].astype('<f4').tofile(T+k+'.f32')
L=[(0,0,58),(116,-44,34),(34,112,24)]; O['lawa']['j']=[[a,b,r,round(min(bs(3600+a+(r+4)*np.cos(t),8112+b+(r+4)*np.sin(t)) for t in np.arange(0,6.3,.3))-6-r*.03,1)] for a,b,r in L]
R=[(0,0,40),(74,30,19),(-58,46,13),(38,-66,9),(-52,-40,6)]; O['ropa']['j']=[[a,b,r,round(min(bs(8688+a+r*np.cos(t),-6600+b+r*np.sin(t)) for t in np.arange(0,6.3,.3))-.35,2)] for a,b,r in R]
# tafla bagna: przy najniższym brzegu, żeby woda nie stała ponad okolicą
h=np.array(O['bagno']['h']).reshape(32,32); v,u=np.mgrid[0:32,0:32]; q=np.hypot(u-15.5,v-15.5)*12; O['bagno']['z']=round(float(np.percentile(h[(q>120)&(q<170)],6)),2)
open(D+'src/osobliwosci-dane.js','w').write('/* Plik liczony przez narzedzia/wypiek/miejsca.py: miejsca osobliwości, poziomy i wycinki mapy wysokości 32 x 32 punkty co 12 m */\nexport const MIEJSCA = '+json.dumps(O,separators=(',',':')).replace('},"','},\n"')+';\n')
for k in O: print(k,O[k]['p'],O[k]['z'],O[k].get('j'))
