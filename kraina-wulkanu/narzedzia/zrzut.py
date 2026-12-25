import sys,time,base64,os
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'; WY=os.environ.get('WY','/tmp/'); ARGS=['--no-sandbox','--enable-unsafe-webgpu','--use-webgpu-adapter=swiftshader','--enable-dawn-features=allow_unsafe_apis','--disable-gpu-watchdog','--use-angle=swiftshader','--enable-features=Vulkan','--use-vulkan=swiftshader']
CT={'js':'text/javascript','webp':'image/webp','html':'text/html','css':'text/css','gz':'application/gzip'}
def route(r):
    u=r.request.url
    if u.startswith('https://x.test/'):
        f=u[15:].split('?')[0] or 'index.html'
        if os.path.exists(R+f): r.fulfill(path=R+f,content_type=CT.get(f.split('.')[-1],'application/octet-stream'))
        else: r.fulfill(status=404,body='')
    else: r.abort()
def page(b,w,h,fixed=True,te=760,limit=600):
    pg=b.new_page(viewport={'width':w,'height':h}); pg.route('**/*',route); n=[0]
    def log(m):
        if m.type in('error','warning') and 'net::ERR' not in m.text and n[0]<4: n[0]+=1; print('LOG',m.type,m.text[:1500],flush=True)
    pg.on('console',log); bl=[]; pg.on('pageerror',lambda e:(bl.append(1),print('ERR',str(e)[:900],flush=True)))
    if fixed: pg.add_init_script(f'window.__fixed=true;window.__te={te}')
    t=time.time(); pg.goto('https://x.test/index.html'+os.environ.get('PYT','?lang=pl'),wait_until='commit')
    while time.time()-t<limit:
        if bl: os._exit(1)
        s=pg.evaluate("document.getElementById('lt')?document.getElementById('lt').textContent:''")
        if s in('Gotowe','Ready') or s.startswith(('Nie uda','Could')): break
        if s!=getattr(page,'o',''): page.o=s; print('  ',round(time.time()-t,1),s,flush=True)
        pg.wait_for_timeout(500)
    if s not in('Gotowe','Ready'): print('STOP',s[:900]); os._exit(1)
    print('boot',round(time.time()-t,1),s[:900],flush=True); return pg
JS='''async (a)=>{const x=__e,[js,n]=a; await eval(`(async()=>{${js}})()`); x.S.fly=null; for(let i=0;i<3;i++){ x.draw(0); await new Promise(r=>setTimeout(r,200)); } for(let i=0;i<n;i++) x.draw(.8); await x.SC.renderer.backend.device.queue.onSubmittedWorkDone(); x.draw(n?.86:0); const u=document.getElementById("c").toDataURL("image/png"); return [u,x.st()]}'''
if __name__=='__main__':
  w,h,out,n=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3],int(sys.argv[4])
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS); pg=page(b,w,h)
    for i,s in enumerate(sys.argv[5:]):
      t=time.time()
      try: d=pg.evaluate(JS,[s,n])
      except Exception as e: print('BLAD',i,str(e)[:900],flush=True); continue
      open(f'{WY}{out}_{i:02d}.png','wb').write(base64.b64decode(d[0].split(',')[1])); print(i,s[:60],round(time.time()-t,1),'s',d[1:],flush=True)
    b.close()
