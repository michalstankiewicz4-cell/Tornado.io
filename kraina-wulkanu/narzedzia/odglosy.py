"""Odgłosy krainy wymówione głosem: nagrywa je syntezator Piper (głosy „gosia” i „darkman”, zbiory CC0) i składa w jeden plik.
python3 narzedzia/odglosy.py FOLDER, gdzie FOLDER ma rozpakowane x_gosia i x_darkman z github.com/k2-fsa/sherpa-onnx (wydanie tts-models).
Zapisuje dane/odglosy.mp3 i src/odglosy-dane.js: źródło -> [napis, [początek, długość] kobieta, [początek, długość] mężczyzna]. Wymaga: pip install sherpa-onnx soundfile scipy, ffmpeg"""
import glob,json,os,subprocess,sys,numpy as np,sherpa_onnx,soundfile as sf
from scipy.signal import butter,sosfilt,resample
D=os.path.dirname(os.path.abspath(__file__))+'/../'; T=sys.argv[1]+'/'; SR=32000
def glos(v):
    d=glob.glob(f'{T}x_{v}/*/')[0]; return sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(vits=sherpa_onnx.OfflineTtsVitsModelConfig(model=glob.glob(d+'*.onnx')[0],lexicon='',data_dir=d+'espeak-ng-data',tokens=d+'tokens.txt',noise_scale=.8,noise_scale_w=.9),num_threads=2)))
FILTR=lambda k:('rubberband=tempo=%.4f:transients=smooth:window=long'%(1/k)) if 'rubberband' in subprocess.run(['ffmpeg','-hide_banner','-filters'],capture_output=True,text=True).stdout else 'atempo=%.4f'%(1/k)
V=[glos('gosia'),glos('darkman')]
# napis; po | tekst dla lektora, gdy inny; po @ tempo (1 = zwykłe, mniej = wolniej), po drugim @ ile razy wydłużyć gotowe nagranie
O={
'rzeka':['Ciur, ciur, ciur…@1.1','Chlup, chlup!@1','Plum!@.9','Plusk, plum, plusk!@1.1','Szur, szur, szur…@.95'],
'wodospad':['Szuuum!@.7@1.9','Bryzg, bryzg!@1','Łuuup, szuuum!@.8@1.5','Chlust!@.85'],
'przyboj':['Szuuu… chlast!|Szuuu, chlast!@.75@1.4','Plusk!@.85','Szuuu, szuuu…@.65@1.8','Bach! Szuuu…|Bach! Szuuu.@.8@1.4','Chlup, chlup, chlup@1'],
'morze':['Chlupu, chlup…@.85','Buju, buju…@.75@1.3','Szuuu…@.6@2.4'],
'ogien':['Buch!@.85','Trzask, prask!@1.05','Pyk, pyk, pyk!@1.1','Huuu!@.7@1.9'],
'lawa':['Syk…|Syyk.@.65@1.7','Trzask!@.95','Skwierk, skwierk!@1','Psss… pyk!|Psss, pyk!@.85@1.3'],
'jezioroLawy':['Bul, bul, bul!@.85','Blup!@.8','Glup, glup…@.8','Plask!@.9'],
'trzcina':['Szelest, szelest!@.95','Szu, szu, szu…@.9@1.3','Szuuu, szur, szur…@.85@1.2','Szust!@.8@1.3'],
'krople':['Kap…|Kap.@.8','Plum… kap…|Plum, kap.@.75','Kap, kap… plum!|Kap, kap, plum!@.85'],
'wrzatek':['Bulgu, bulgu!@1.1','Pyr, pyr, pyr…@1.1','Bul, bul, bul…@1.15'],
'gejzer':['Psssyk!@.7@1.5','Fruuu!@.75@1.8','Fiuuu… chlust!|Fiuuu, chlust!@.8@1.5','Siuuu!@.7@1.9'],
'zbocze':['Łubudu!@.85','Łup, łup, łup!@.95','Rum, rum, rum!@.9','Turu, turu, tur!@1.05'],
'wulkan':['Buuum!@.7@1.7','Ba-bach!|Babach!@.85','Grrrum!@.75@1.4','Bum, bum!@.8'],
'wiatr':['Fiuuu!@.65@2.1','Wiuuu!@.65@2.1','Huuu, huuu!@.65@1.7','Szuuu…@.65@2.4'],
'deszcz':['Kap, kap, kap@1','Kapu, kap, kapu, kap@1.1','Stuk, puk, stuk, puk!@1.1','Plum, plum…@1'],
'grad':['Tuk, tuk, tuk!@1.15','Stuk, stuk, puk!@1.1','Brzdęk!@.9','Tup, tup, łup!@1.1'],
'grzmot':['Trrrach!@.75@1.5','Bum, burum, bum, bum!@.85','Łuuup!@.7@1.7','Grrruch!@.75@1.6']}
def dluzej(x,k):
    sf.write('/tmp/a.wav',x,SR); subprocess.run(['ffmpeg','-y','-loglevel','error','-i','/tmp/a.wav','-af',FILTR(k),'/tmp/b.wav'],check=True); return sf.read('/tmp/b.wav')[0]
def powiedz(w,t,tempo,ile):
    k=[1.05,.985][w]; a=V[w].generate(t,sid=0,speed=tempo/k); x=np.array(a.samples,dtype=np.float64); x=resample(x,int(len(x)*SR/a.sample_rate/k)); x=sosfilt(butter(2,[140,80][w],'high',fs=SR,output='sos'),x)
    e=np.convolve(np.abs(x),np.ones(320)/320,'same'); q=np.where(e>.010)[0]; x=x[max(0,q[0]-700):q[-1]+1300]; x=dluzej(x,ile) if ile>1 else x; x=x/np.sqrt(np.mean(x[np.abs(x)>.02]**2))*.15; x=np.tanh(x*1.15)*.85; n=250; x[:n]*=np.linspace(0,1,n); x[-900:]*=np.linspace(1,0,900); return x
np.random.seed(5); cz=[np.zeros(1600)]; t=.05; J={}
for z,L in O.items():
    J[z]=[]
    for s in L:
        s,tempo,ile=(s.split('@')+['1'])[:3]; nap,tek=(s.split('|')+[s])[:2]; r=[nap]
        for w in (0,1):
            x=powiedz(w,tek,float(tempo),float(ile)); r.append([round(t,3),round(len(x)/SR,3)]); g=np.zeros(int(.12*SR)); cz+=[x,g]; t+=(len(x)+len(g))/SR
        J[z].append(r); print(z,r,flush=True)
x=np.concatenate(cz); sf.write('/tmp/odglosy.wav',x,SR); subprocess.run(['ffmpeg','-y','-loglevel','error','-i','/tmp/odglosy.wav','-ac','1','-c:a','libmp3lame','-b:a','64k',D+'dane/odglosy.mp3'],check=True)
open(D+'src/odglosy-dane.js','w').write('/* Plik liczony przez narzedzia/odglosy.py: źródło dźwięku -> [napis, [początek, długość] głosu kobiety, [początek, długość] głosu mężczyzny] w dane/odglosy.mp3 [s] */\nexport const ODGLOSY = '+json.dumps(J,ensure_ascii=False,separators=(',',':')).replace(']],"',']],\n"')+';\n')
print('razem',round(t,1),'s',os.path.getsize(D+'dane/odglosy.mp3')//1024,'kB')
