import os,re,json,glob
os.makedirs('p',exist_ok=True); [os.remove(f) for f in glob.glob('p/*')]; G={}
for d in 'tn':
    for f in sorted(os.listdir(d)):
        z,x,y=map(int,re.findall(r'\d+',f)); g=f'{d}a' if z<3 else f'{d}{z}_{x//4}_{y//4}' if z<5 else f'{d}5_{x//4}_{y//4}'; G.setdefault(g,[]).append((f'{d}/{z}_{x}_{y}',f'{d}/{f}'))
idx={}
for g,L in G.items():
    b=b''
    for k,f in L: a=open(f,'rb').read(); idx[k]=[g,len(b),len(a)]; b+=a
    open(f'p/{g}.bin','wb').write(b)
s=open('src/data.js').read(); i=s.index('=')+1; j=s.index(';\nconst BLOB'); d=json.loads(s[i:j]); d['pk']=idx
nm=dict(); d['names']=[[{'Demokratyczna Republika Konga':'DR Konga'}.get(n[0],n[0]),*n[1:]] for n in d['names']]
open('src/data.js','w').write(s[:i]+json.dumps(d,ensure_ascii=False,separators=(',',':'))+s[j:]); print(len(G),'paczek',sum(os.path.getsize(f) for f in glob.glob('p/*'))/1e6,'MB, najwieksza',max(os.path.getsize(f) for f in glob.glob('p/*'))/1e6)
