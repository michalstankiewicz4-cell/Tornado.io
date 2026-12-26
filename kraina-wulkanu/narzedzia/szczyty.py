"""Najwyższe szczyty z terenu takiego, jaki rysuje karta (mapa szczegółowa, mapa świata i ich styk razem): zapisuje je w src/liczby.js.
   python3 szczyty.py    Uruchamiać po każdej zmianie wysokości gór. Południe: 6 szczytów, północ: 7, co najmniej 3 km od siebie."""
import base64,json,os,re,numpy as np
from zrzut import *
from scipy.ndimage import maximum_filter
P=os.path.dirname(os.path.abspath(__file__))+'/../src/liczby.js'; X0,X1,Y0,Y1,K=-40000,-8000,-24576,73728,16
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS); pg=page(b,64,48); nx=(X1-X0)//K; ny=(Y1-Y0)//K; H=np.zeros((ny,nx),np.float32)
    for j in range(0,ny,256):
        n=min(256,ny-j); s=pg.evaluate("""async([nx,n,x0,y0,k])=>{const T=await import('three/tsl'),M=await import('https://x.test/src/tsl/teren.js'),R=__e.SC.renderer,C=T.instancedArray(nx*n,'float');
        R.compute(T.Fn(()=>{const i=T.int(T.instanceIndex);C.element(T.instanceIndex).assign(M.hgt(T.vec2(T.float(i.mod(nx)),T.float(i.div(nx))).add(.5).mul(k).add(T.vec2(x0,y0)),T.float(0)))})().compute(nx*n));
        const u=new Uint8Array(await R.getArrayBufferAsync(C.value));let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)}""",[nx,n,X0,Y0+j*K,K]); H[j:j+n]=np.frombuffer(base64.b64decode(s),np.float32)[:nx*n].reshape(n,nx)
    b.close()
j,i=np.where((H==maximum_filter(H,size=61))&(H>2200)); o=np.argsort(-H[j,i]); L=[(int(round(float(H[j[q],i[q]]))),int(X0+(i[q]+.5)*K),int(Y0+(j[q]+.5)*K)) for q in o]
def wybierz(L,n):
    r=[]
    for s in L:
        if all(np.hypot(s[1]-t[1],s[2]-t[2])>3000 for t in r): r.append(s)
        if len(r)==n: break
    return [list(s) for s in r]
po,pn=wybierz([s for s in L if s[2]<24576],6),wybierz([s for s in L if s[2]>=24576],7); print('południe',po); print('północ',pn)
t=open(P).read(); t=re.sub(r'"szczyty":\[\[.*?\]\]','"szczyty":'+json.dumps(po,separators=(',',':')),t); t=re.sub(r'"szczyty2":\[\[.*?\]\]','"szczyty2":'+json.dumps(pn,separators=(',',':')),t); open(P,'w').write(t)
