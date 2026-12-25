# Gwiazdy do 6,2 mag i linie gwiazdozbiorów z danych d3-celestial (BSD) -> dane/niebo/gwiazdy.json
# python3 gwiazdy.py FOLDER_Z_DANYMI   (npm pack d3-celestial, folder package/data)
import json,os,sys
Z=sys.argv[1]+'/'; W=os.path.dirname(os.path.abspath(__file__))+'/../../dane/niebo/'
PL={'UMa':'Wielka Niedźwiedzica','UMi':'Mała Niedźwiedzica','Cas':'Kasjopeja','Cep':'Cefeusz','Dra':'Smok','Per':'Perseusz','And':'Andromeda','Peg':'Pegaz','Psc':'Ryby','Ari':'Baran','Tau':'Byk','Gem':'Bliźnięta','Cnc':'Rak','Leo':'Lew','Vir':'Panna','Lib':'Waga','Sco':'Skorpion','Sgr':'Strzelec','Cap':'Koziorożec','Aqr':'Wodnik','Ori':'Orion','CMa':'Wielki Pies','CMi':'Mały Pies','Aur':'Woźnica','Boo':'Wolarz','CrB':'Korona Północna','Her':'Herkules','Lyr':'Lutnia','Cyg':'Łabędź','Aql':'Orzeł','Del':'Delfin','Oph':'Wężownik','Ser':'Wąż','Cet':'Wieloryb','Eri':'Erydan','Lep':'Zając','Hya':'Hydra','Crv':'Kruk','Crt':'Puchar','CVn':'Psy Gończe','Com':'Warkocz Bereniki','Tri':'Trójkąt','Sge':'Strzała','Lyn':'Ryś','LMi':'Mały Lew','PsA':'Ryba Południowa','Cen':'Centaur','Lup':'Wilk','CrA':'Korona Południowa','Sct':'Tarcza','Vul':'Lisek','Lac':'Jaszczurka','Equ':'Źrebię','Mon':'Jednorożec','Pup':'Rufa','Vel':'Żagiel','Col':'Gołąb','Gru':'Żuraw','Phe':'Feniks'}
r=lambda x:round((x%360)*100); G=[]
for f in json.load(open(Z+'stars.6.json'))['features']:
    m=f['properties']['mag']; a,d=f['geometry']['coordinates']
    if m<=6.2: G+= [r(a),round(d*100),round((m+2)*20),round(float(f['properties']['bv'] or .6)*50)]
L={}; 
for f in json.load(open(Z+'constellations.lines.json'))['features']:
    if f['id'] in PL: L.setdefault(f['id'],[]).extend([[v for a,d in s for v in (r(a),round(d*100))] for s in f['geometry']['coordinates']])
N={f['id']:[PL[f['id']],r(f['geometry']['coordinates'][0]),round(f['geometry']['coordinates'][1]*100),f['properties']['name']] for f in json.load(open(Z+'constellations.json'))['features'] if f['id'] in PL and f['id'] in L}
os.makedirs(W,exist_ok=True); open(W+'gwiazdy.json','w').write(json.dumps({'g':G,'l':L,'n':N},ensure_ascii=False,separators=(',',':'))); print(len(G)//4,'gwiazd',len(L),'gwiazdozbiorów')
