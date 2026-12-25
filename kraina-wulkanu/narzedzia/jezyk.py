"""Szuka polskich słów na stronie po angielsku: przechodzi wszystkie miejsca, pogody i pory roku i czyta napisy.
   python3 narzedzia/jezyk.py        (wypisuje napisy bez tłumaczenia; WSZYSTKO=1 wypisuje także pozostałe)"""
import os,re
os.environ['PYT']='?lang=en'
from zrzut import page,ARGS,R
from playwright.sync_api import sync_playwright
s=open(R+'src/jezyk.js',encoding='utf8').read().split('const S = {')[1].split('};')[0]
par=re.findall(r"'((?:[^'\\\\]|\\\\.)*)': '((?:[^'\\\\]|\\\\.)*)'",s); sl=lambda t:set(re.findall(r'[^\W\d_]{3,}',t.lower()))
pl=set().union(*(sl(a) for a,_ in par)); en=set().union(*(sl(b) for _,b in par)); zle=pl-en
JS="""async()=>{const x=__e,o=new Set(),P=CanvasRenderingContext2D.prototype,f=P.fillText;P.fillText=function(t,...a){o.add(t);return f.call(this,t,...a)};x.S.lab=true;document.getElementById('info').hidden=false;
const zb=()=>{x.labels();x.hud();x.info();const w=document.createTreeWalker(document.body,4);while(w.nextNode()){const n=w.currentNode;if(!/^(SCRIPT|STYLE)$/.test(n.parentNode.nodeName)&&n.data.trim())o.add(n.data.trim())}for(const e of document.querySelectorAll('[title],[aria-label]'))for(const a of['title','aria-label'])if(e.hasAttribute(a))o.add(e.getAttribute(a))};
await x.NB.wczytaj();o.add(document.title);for(const q of x.PLACES){x.go(q.k,true);x.step(0);zb();for(const y of[1.2,-2.4,2.2]){x.C.yaw+=y;zb()}}
x.go('droga',true);x.step(0);for(let i=0;i<12;i++){x.C.yaw+=.55;x.C.pit=.7;zb()}
for(const d of[15,60,100,140,180,220,267,282,300,330,350])for(const k in x.PG.STANY){x.pog(k,d,k==='zorza'?23:9.96);zb()}
for(const b of document.querySelectorAll('#er'))b.click();zb();return[...o]}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS); t=page(b,1280,800).evaluate(JS); b.close()
t={re.sub(r'\d+','0',x) for x in t}; w=sorted(x for x in t if re.search('[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]',x) or sl(x)&zle)
if os.environ.get('WSZYSTKO'): print('\n'.join(sorted(t)))
print(len(t),'napisów, bez tłumaczenia:',len(w)); print('\n'.join(w))
