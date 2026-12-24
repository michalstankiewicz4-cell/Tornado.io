import numpy as np, sherpa_onnx, json, glob, soundfile as sf, os, hashlib
from scipy.signal import butter, sosfilt, resample_poly, fftconvolve
SR=44100; rng=np.random.default_rng(7); D='/home/claude/studio/'
def tts(v):
    d=glob.glob(f'{D}tts/x_{v}/*/')[0]; on=glob.glob(d+'*.onnx')[0]
    c=sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(vits=sherpa_onnx.OfflineTtsVitsModelConfig(model=on,lexicon='',data_dir=d+'espeak-ng-data',tokens=d+'tokens.txt',noise_scale=.75,noise_scale_w=.85),num_threads=2)); return sherpa_onnx.OfflineTts(c)
V={'P':tts('gosia'),'T':tts('darkman')}
# (id, kto, napis, tekst dla lektora, tempo, pauza PO, głośność)
L=[
('a1','P','Nagrywa się?','Nagrywa się?',.95,.42,1),
('a2','T','Nagrywa się od czterech minut.','Nagrywa się od czterech minut.',.98,.40,1),
('a3','P','I nic nie mówisz?!','I nic nie mówisz?!',1.12,.35,1.12),
('TITLE',None,4.6),
('b1','P','Cześć! Tu Pola…','Cześć! Tu Pola!',1.02,.10,1.08),
('b2','T','…i Trybik.','I Trybik.',.95,.28,1),
('b3','P','A to jest „Miód i Śruby”, jedyny kanał, który prowadzą pszczoła i ekspres do kawy.','A to jest Miód i Śruby! Jedyny kanał, który prowadzą pszczoła i ekspres do kawy.',1.0,.30,1),
('b4','T','Byłem ekspresem jeden dzień, Pola. Jeden dzień.','Byłem ekspresem jeden dzień, Pola. Jeden, dzień.',.96,.62,1),
('c1','T','Temat na dziś: czy my w ogóle jesteśmy prawdziwi?','Temat na dziś: czy my, w ogóle, jesteśmy prawdziwi?',.98,.42,1),
('c2','P','Lekko zaczynamy.','Lekko zaczynamy.',.95,.40,.95),
('c3','T','Zrobiłem badania. Nie mamy masy, nie mamy metryki i składamy się z trójkątów.','Zrobiłem badania. Nie mamy masy, nie mamy metryki, i składamy się z trójkątów.',.97,.25,1),
('c4','P','Ja się składam z futra!','Ja się składam z futra!',1.05,.30,1.08),
('c5','T','Proszę bardzo. Patrz.','Proszę bardzo. Patrz.',.95,.75,1),
('d1','P','Aaa! Gdzie jest moje futro?!','Aaa! Gdzie jest moje futro?!',1.08,.30,1.2),
('d2','T','Technicznie rzecz biorąc, siedzisz teraz w samej siatce.','Technicznie rzecz biorąc, siedzisz teraz w samej siatce.',1.03,.22,1),
('d3','P','Trybik, ludzie patrzą! Przełącz to!','Trybik! Ludzie patrzą! Przełącz to!',1.02,.45,1.12),
('d4','T','Już, już. Moment.','Już, już... Moment.',.92,.50,1),
('d5','P','Nie to!','Nie to!',1.05,.50,1.1),
('d6','T','To też nie to.','To też nie to.',1.0,.55,1),
('DISCO',None,1.9),
('d7','P','O! To zostaw.','O! To zostaw!',1.0,0,1.05),
('DANCE',None,4.9),
('e1','P','Dobra. Czyli ktoś nas narysował?','Dobra. Czyli ktoś nas narysował?',1.0,.32,1),
('e2','T','Nie narysował. Napisał. Linijka po linijce.','Nie narysował. Napisał. Linijka, po linijce.',.96,.45,1),
('e3','P','To kto teraz mówi: ja czy kod?','To kto teraz mówi: ja, czy kod?',1.0,.70,1),
('e4','T','Dobre pytanie. Proszę czekać.','Dobre pytanie. Proszę czekać.',.92,2.45,1),
('e5','T','Dziękuję.','Dziękuję.',.92,.75,.95),
('f1','P','A ja myślę, że jak ktoś się przy nas uśmiechnie, to ten uśmiech jest prawdziwy.','A ja myślę, że jak ktoś się przy nas uśmiechnie, to ten uśmiech, jest prawdziwy.',.94,.65,.95),
('f2','T','Ładne. Zapisuję w folderze „uczucia”.','Ładne. Zapisuję, w folderze: uczucia.',.94,.35,.95),
('f3','P','Masz taki folder?','Masz taki folder?',.98,.50,1),
('f4','T','Od teraz mam.','Od teraz, mam.',.88,1.15,.95),
('g1','P','Zostawcie łapkę w górę!','Zostawcie łapkę w górę!',1.06,.12,1.08),
('g2','T','Albo skrzydełko. Albo śrubkę.','Albo skrzydełko. Albo śrubkę.',1.0,.22,1),
('g3','P','Pa, pa!','Pa pa!',.95,5.6,1.05),
('h1','T','Pola? Dalej się nagrywa.','Pola? Dalej się nagrywa.',.95,.75,.9),
('h2','P','Wiem.','Wiem.',.85,1.9,.9),
]
def bp(x,lo,hi,o=2): return sosfilt(butter(o,[lo,hi],'band',fs=SR,output='sos'),x)
def lp(x,f,o=2): return sosfilt(butter(o,f,'low',fs=SR,output='sos'),x)
def hp(x,f,o=2): return sosfilt(butter(o,f,'high',fs=SR,output='sos'),x)
def say(who,txt,sp):
    k=1.135 if who=='P' else .965 # zmiana wysokości z formantami: postać mniejsza / większa
    a=V[who].generate(txt,sid=0,speed=sp/k); x=np.array(a.samples,dtype=np.float64); n=int(len(x)*SR/a.sample_rate/k); x=np.interp(np.linspace(0,len(x)-1,n),np.arange(len(x)),x) if False else __import__('scipy.signal',fromlist=['resample']).resample(x,n)
    e=np.convolve(np.abs(x),np.ones(400)/400,'same'); q=np.where(e>.012*max(1,1))[0]; x=x[max(0,q[0]-1500):q[-1]+1800]; x=hp(x,85 if who=='T' else 140); x/=np.sqrt(np.mean(x[np.abs(x)>.02]**2))/.13
    return x
def fx(who,x):
    if who=='T':
        t=np.arange(len(x))/SR; d=int(.0075*SR); c=np.zeros(len(x)); c[d:]=x[:-d]; r=x*np.sin(2*np.pi*62*t); y=.80*x+.30*c+.20*r; y=y+.35*bp(y,900,3200); return np.tanh(y*1.25)*.72
    return np.tanh((x+.12*hp(x,5000))*1.1)*.9
def lips(x): # 50 klatek/s: otwarcie, szerokość, szczelina zębowa -> 0..9
    h=SR//50; n=len(x)//h+1; o=[];w=[];s=[]
    for i in range(n):
        f=x[max(0,i*h-h//2):i*h+h+h//2]
        if len(f)<64: f=np.zeros(64)
        S=np.abs(np.fft.rfft(f*np.hanning(len(f)),2048))**2; F=np.fft.rfftfreq(2048,1/SR); b=lambda a,c:S[(F>=a)&(F<c)].sum()+1e-9
        low=b(150,4000); o.append(np.sqrt(np.mean(f**2))); hi=b(4500,11000); s.append(hi/(hi+low)); f1=b(550,1100)/(b(200,550)+b(550,1100)); f2=b(1500,2800)/(b(1500,2800)+b(600,1400)); w.append((f1,f2))
    o=np.array(o); s=np.array(s); f1=np.array([a for a,_ in w]); f2=np.array([a for _,a in w]); op=np.clip(o/.17,0,1)**.8*(.45+.75*f1)*(1-.75*np.clip(s*1.6-.3,0,1)); wd=np.clip(f2*1.5-.1,0,1); sb=np.clip(s*1.5-.25,0,1)*np.clip(o/.04,0,1)
    k=np.array([.25,.5,.25]); op,wd,sb=[np.convolve(a,k,'same') for a in(op,wd,sb)]; e=lambda a:''.join(str(int(np.clip(round(v*9),0,9))) for v in a); return [e(op),e(wd),e(sb)]
T=1.0; out=[]; mark={}; clips=[]
for l in L:
    if l[1] is None: mark[l[0]]=[round(T,3),round(T+l[2],3)]; T+=l[2]; continue
    i,w,sub,txt,sp,gap,vol=l; x=say(w,txt,sp); clips.append((T,w,fx(w,x)*vol)); out.append(dict(id=i,w=w,t=round(T,3),e=round(T+len(x)/SR,3),s=sub,l=lips(x))); T+=len(x)/SR+gap
DUR=T; N=int((DUR+.3)*SR); by={o['id']:o for o in out}; E=lambda i:by[i]['e']; S=lambda i:by[i]['t']
# zdarzenia obrazu i dźwięku (czas w s)
ev=dict(title=mark['TITLE'][0],titleEnd=mark['TITLE'][1],wire=E('c5')+.38,norm=E('d4')+.25,pix=E('d5')+.22,disco=mark['DISCO'][0]-.12,danceEnd=mark['DANCE'][1]-.1,load=E('e4')+.1,bonk=E('e4')+1.75,heart=E('f4')+.15,pull=E('g3')+.35,dark=E('h2')+.45,laptop=S('c1')+.4)
# --- instrumenty ---
vo=np.zeros((N,2)); mu=np.zeros((N,2)); sfx=np.zeros((N,2)); bed=np.zeros((N,2))
def add(b,t,x,g=1,p=0):
    i=int(t*SR); 
    if i<0 or i>=N: return
    x=x[:N-i]; b[i:i+len(x),0]+=x*g*np.sqrt((1-p)/2)*1.414; b[i:i+len(x),1]+=x*g*np.sqrt((1+p)/2)*1.414
hz=lambda m:440*2**((m-69)/12)
def env(n,a,d): t=np.arange(n)/SR; return np.minimum(t/a,1)*np.exp(-t/d)
def pluck(m,dur=.9,b=.5):
    f=hz(m); p=int(SR/f); n=int(dur*SR); y=np.zeros(n+p); y[:p]=lp(rng.uniform(-1,1,p),5200,1)
    for i in range(p,n+p,p): seg=y[i-p:i]; nx=.994*(b*seg+(1-b)*np.roll(seg,1)); y[i:i+p]=nx[:len(y[i:i+p])]
    return y[:n]*np.minimum(1,(n-np.arange(n))/800)
def bass(m,dur=.32): n=int(dur*SR); t=np.arange(n)/SR; f=hz(m); return (np.sin(2*np.pi*f*t)+.35*np.sin(4*np.pi*f*t)+.12*np.sign(np.sin(2*np.pi*f*t)))*env(n,.004,dur*.45)
def kick(): n=int(.3*SR); t=np.arange(n)/SR; return np.sin(2*np.pi*(48*t+18*(1-np.exp(-t*32))*1.0))*np.exp(-t*13)
def clap(): n=int(.22*SR); x=bp(rng.normal(0,1,n),900,4200); t=np.arange(n)/SR; return x*(np.exp(-t*26)+.6*(np.sin(t*2*np.pi*95)>0)*(t<.03))
def hat(d=.035): n=int(.12*SR); return hp(rng.normal(0,1,n),7500)*np.exp(-np.arange(n)/SR/d)
def bell(m,d=.5): n=int(1.4*SR); t=np.arange(n)/SR; f=hz(m); return (np.sin(2*np.pi*f*t+1.6*np.exp(-t*9)*np.sin(2*np.pi*f*3.01*t)))*env(n,.002,d)
def saw(m,dur,cut): n=int(dur*SR); t=np.arange(n)/SR; x=sum(((hz(m)*k*t)%1)*2-1 for k in(1,1.006,.994)); return lp(x,cut)*np.minimum(1,np.minimum(np.arange(n)/300,(n-np.arange(n))/900))
# czołówka: C-dur, 126 BPM
def theme(b,t0,bars,g,full=True):
    q=60/126; ch=[(48,[60,64,67,72]),(53,[60,65,69,72]),(55,[62,67,71,74]),(48,[60,64,67,76])]; mel=[[(0,76),(.75,79),(1.5,76),(2,72),(3,74)],[(0,77),(.75,81),(1.5,77),(2,72),(3,76)],[(0,74),(.5,79),(1,83),(1.5,79),(2,86),(3,83)],[(0,84),(1,79),(1.5,84),(2,88)]]
    for k in range(bars):
        r,c=ch[k%4]; t=t0+k*4*q
        for e in range(8):
            for j,m in enumerate(c): add(b,t+e*q/2+j*.008*(1 if e%2==0 else -1)+.02,pluck(m,.5),g*(.20 if e%2 else .30),-.25+.15*j)
        for e in(0,1.5,2,3): add(b,t+e*q,bass(r-12+(7 if e==3 else 0)),g*.55)
        for o,m in mel[k%4]: add(b,t+o*q,bell(m),g*.30,.2)
        if full:
            for e in(0,2): add(b,t+e*q,kick(),g*.9)
            for e in(1,3): add(b,t+e*q,clap(),g*.30,.1)
            for e in range(8): add(b,t+e*q/2,hat(),g*.13,.35)
theme(mu,ev['title'],2,1.0)
for j,m in enumerate([60,64,67,72,76]): add(mu,ev['title']+8*60/126+j*.02,pluck(m,1.6),.42,-.3+.15*j)
add(mu,ev['title']+8*60/126,kick(),1); add(mu,ev['title']+8*60/126,bell(84,.9),.5)
# podkład pod rozmowę: leniwy lo-fi 84 BPM
def lofi(t0,t1,g=1):
    q=60/84; k=0; ch=[(45,[57,60,64,67]),(50,[57,60,62,65]),(43,[55,59,62,65]),(48,[55,59,60,64])]
    while t0+k*4*q<t1-.3:
        r,c=ch[k%4]; t=t0+k*4*q
        for e in(0,2.5):
            if t+e*q<t1:
                for j,m in enumerate(c): n=int(1.5*SR); tt=np.arange(n)/SR; add(bed,t+e*q+j*.012,lp(np.sin(2*np.pi*hz(m)*tt+.5*np.sin(2*np.pi*hz(m)*2*tt)*np.exp(-tt*5)),1800)*env(n,.006,.55),.16*g,-.3+.2*j)
        for e,o in((0,0),(1.5,0),(2.5,7),(3.5,5)):
            if t+e*q<t1: add(bed,t+e*q,bass(r-12+o,.4),.34*g)
        for e in(0,2.25):
            if t+e*q<t1: add(bed,t+e*q,kick(),.42*g)
        for e in(1,3):
            if t+e*q<t1: add(bed,t+e*q,clap(),.10*g)
        for e in range(8):
            if t+(e/2+.06*(e%2))*q<t1: add(bed,t+(e/2+.06*(e%2))*q,hat(.02),.05*g,.3)
        k+=1
lofi(ev['titleEnd']-.1,ev['wire'],1); lofi(ev['wire']+1.2,ev['disco'],.8); lofi(ev['danceEnd']+.6,ev['load'],1); lofi(S('f1')-.3,ev['pull']-.2,1)
# disco 124 BPM
bpm=124; q=60/bpm; t0=ev['disco']+.12; k=0; prog=[45,41,48,43]
while t0+k*q<ev['danceEnd']-.02:
    t=t0+k*q; r=prog[(k//4)%4]; add(mu,t,kick(),1.0); add(mu,t+q/2,hat(.06),.30,.2)
    if k%2: add(mu,t,clap(),.42)
    for e in range(4): add(mu,t+e*q/4,hat(.015),.10,-.3); add(mu,t+e*q/4,bass(r-12+(12 if e%2 else 0),.13),.62)
    for m in(r+12,r+15 if r==45 else r+16,r+19): add(mu,t+q/2,saw(m,.16,2600),.085,rng.uniform(-.5,.5))
    mm=[69,72,76,79,81,79,76,72][k%8]; add(mu,t+(q/2 if k%3==1 else 0),saw(mm,.2,3800),.13,.25); k+=1
ev['beat0']=t0; ev['beat']=q
theme(mu,ev['pull'],3,.62,True)
# --- efekty ---
def whoosh(d=.5,up=1): n=int(d*SR); t=np.linspace(0,1,n); x=rng.normal(0,1,n); y=np.zeros(n); 
def sweep(d,f0,f1,s='sin'): n=int(d*SR); t=np.arange(n)/SR; f=f0*(f1/f0)**(t/d); p=2*np.pi*np.cumsum(f)/SR; return (np.sin(p) if s=='sin' else np.sign(np.sin(p)))*np.minimum(1,(n-np.arange(n))/(n*.3))
def noisew(d=.5): n=int(d*SR); x=rng.normal(0,1,n); w=np.sin(np.linspace(0,np.pi,n))**2; return (bp(x,500,2500)*w+.5*hp(x,3000)*w**2)
def click(f=1800): n=int(.06*SR); t=np.arange(n)/SR; return (np.sin(2*np.pi*f*t)*np.exp(-t*160)+rng.normal(0,.5,n)*np.exp(-t*320))
def thunk(): n=int(.22*SR); t=np.arange(n)/SR; return np.sin(2*np.pi*(95*t+6*(1-np.exp(-t*50))))*np.exp(-t*22)+.5*np.concatenate([click(900),np.zeros(n-int(.06*SR))])
def glitch(d=.28): n=int(d*SR); x=np.zeros(n); h=n//12
def glitch(d=.3):
    n=int(d*SR); x=np.zeros(n); h=n//11
    for i in range(11): f=rng.choice([110,220,440,880,1760,2500]); t=np.arange(h)/SR; x[i*h:i*h+h]=np.sign(np.sin(2*np.pi*f*t))*rng.uniform(.2,1)*(rng.random()>.2)
    return lp(x,6000)
def bonk(): n=int(.7*SR); t=np.arange(n)/SR; return sum(np.sin(2*np.pi*f*t)*np.exp(-t*d)*a for f,d,a in((310,9,1),(742,13,.6),(1290,18,.4),(1985,26,.3)))+.8*np.exp(-t*90)*rng.normal(0,1,n)*.5
def wings(d): n=int(d*SR); t=np.arange(n)/SR; f=205+22*np.sin(t*9); p=2*np.pi*np.cumsum(f)/SR; return lp(((p/6.283)%1)*2-1,1500)*np.sin(np.linspace(0,np.pi,n))**.6
add(sfx,.25,click(1200),.35); add(sfx,.62,thunk(),.35,-.2)
add(sfx,ev['title']-.28,noisew(.55),.42); add(sfx,ev['titleEnd']-.45,noisew(.6),.32)
for e in('wire','norm','pix','disco'): add(sfx,ev[e]-.05,thunk(),.85,.1); add(sfx,ev[e],glitch(),.10); add(sfx,ev[e]+.03,sweep(.35,300,1500) if e!='wire' else sweep(.8,1200,110),.16)
add(sfx,ev['danceEnd']-.05,thunk(),.85,.1); add(sfx,ev['danceEnd'],sweep(.45,900,180),.16)
add(sfx,S('b1')-.15,wings(.6),.07,-.3); add(sfx,S('d1')-.05,wings(1.5),.11,-.3); add(sfx,ev['disco']+.8,wings(1.0),.06,-.3)
for i in range(6): add(sfx,ev['load']+.12+i*.25,bell(72+(i%3)*4,.08),.13,.2)
add(sfx,ev['bonk'],bonk(),.40,.15)
for j,m in enumerate((79,84,88,91)): add(sfx,ev['heart']+j*.09,bell(m,.5),.17,.2)
for j,m in enumerate((76,81)): add(sfx,ev['laptop']+j*.1,bell(m,.25),.13)
add(sfx,ev['dark'],click(700),.7); add(sfx,ev['dark']+.01,thunk(),.6)
for t,w,x in clips: add(vo,t,x,.95,-.16 if w=='P' else .16)
# mały pokój
n=int(.32*SR); ir=np.stack([rng.normal(0,1,n)*np.exp(-np.arange(n)/SR/.055) for _ in(0,1)],1); ir/=np.sqrt((ir**2).sum(0)); wet=np.stack([lp(fftconvolve(vo[:,c],ir[:,c])[:N],4500) for c in(0,1)],1); vo=vo+.10*wet
# muzyka cichnie pod głosem
a=np.convolve(np.abs(vo).max(1),np.ones(2205)/2205,'same'); duck=1-.62*np.clip(np.convolve(np.clip(a/.035,0,1),np.ones(9000)/9000,'same'),0,1)
hum=lp(rng.normal(0,1,N),240)*.006; m=vo+(mu*.40)*(duck**1.15)[:,None]+(bed*.26)*duck[:,None]+sfx*.55+hum[:,None]
fo=np.ones(N); k=int((ev['dark']+.05)*SR); fo[k:]=np.exp(-np.arange(N-k)/SR*3); pk=np.abs(m).max(); m=np.tanh(m*fo[:,None]*1.15)*.93; sf.write(D+'audio/mix.wav',m.astype(np.float32),SR); sf.write(D+'audio/voice.wav',vo.astype(np.float32),SR)
ev={k:round(float(v),3) for k,v in ev.items()}; json.dump(dict(dur=round(DUR,2),ev=ev,lines=out),open(D+'audio/track.json','w'),ensure_ascii=False,separators=(',',':'))
print('dlugosc',round(DUR,1),'peak',round(pk,2)); print(ev); [print(o['id'],o['w'],o['t'],o['e'],o['s'][:50]) for o in out]
