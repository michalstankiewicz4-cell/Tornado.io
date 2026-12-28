/* ===== strona ===== */
{
const $=(i)=>document.getElementById(i),msg=(t)=>put($('msg'),t);let E;
try{E=createEngine($('c'))}catch(e){msg(e.message);console.error(e)}
document.querySelectorAll('[data-t]').forEach((e)=>put(e,e.textContent));put($('v'),'Widok 3D','aria-label');put($('jez'),'Język','aria-label');
const lang=(l)=>{setLang(l);for(const k of['pl','en'])$('l'+k).setAttribute('aria-pressed',k===l)};for(const k of['pl','en'])$('l'+k).onclick=()=>{lang(k);try{localStorage.setItem(KLUCZ,k)}catch{}};lang(LANG);
if(E){let cur=null;
  const mk=(t,p,c)=>{const e=document.createElement(t);if(c)e.className=c;p.append(e);return e};
  const UI=(root)=>({slider(name,a,b,s,v,fmt,cb){const l=mk('label',root),n=mk('span',l);put(n,name);l.append(' ');const o=mk('output',l),i=mk('input',l);Object.assign(i,{type:'range',min:a,max:b,step:s});i.value=v;o.textContent=fmt(+v);i.oninput=()=>{o.textContent=fmt(+i.value);cb(+i.value)};poZmianie.push(()=>{o.textContent=fmt(+i.value)});return{name:n,set(x){i.value=x;o.textContent=fmt(+x)},root:l}},
    seg(opts,v,cb){const d=mk('div',root,'seg'),bs=opts.map(([k,n])=>{const b=mk('button',d);b.type='button';put(b,n);b.onclick=()=>{set(k);cb(k)};b.k=k;return b}),set=(k)=>bs.forEach((b)=>b.setAttribute('aria-pressed',b.k===k));set(v);return{set,root:d}},
    btn(n,cb){const b=mk('button',root,'b');b.type='button';put(b,n);b.onclick=cb;return b},stat(){const p=mk('p',root,'stat');p.setAttribute('role','status');return p},add(t,c){return mk(t,root,c)}});
  METHODS.forEach((M,i)=>{const li=mk('li',$('list')),b=mk('button',li);b.type='button';put(b,M.name);const d=mk('div',li);put(mk('p',d),M.text);M.li=li;M.over=$('over');M.init(E,UI(d));b.onclick=()=>open(i)});
  const open=(i)=>{const M=METHODS[i];if(cur===M)return;if(cur){cur.stop&&cur.stop();E.clear();$('over').replaceChildren()}METHODS.forEach((m)=>{m.li.classList.toggle('on',m===M);m.li.firstElementChild.setAttribute('aria-expanded',m===M)});cur=M;setTimeout(()=>{const a=M.li.closest('aside');if(a&&a.scrollHeight>a.clientHeight+4)a.scrollTo({top:M.li.offsetTop-(M.li.offsetParent===a?0:a.offsetTop),behavior:calm?'auto':'smooth'})},30);document.documentElement.style.setProperty('--on',M.on);Object.assign(E,{bgA:M.bgA,bgB:M.bgB,floor:M.floor,onTap:null,onHover:null,ground:true,grid:0,touched:false,minPitch:.02,baseY:0});msg(M.hint);M.start();if(innerWidth<820)M.li.scrollIntoView({block:'start'})};
  let last=0;const loop=(n)=>{requestAnimationFrame(loop);const dt=Math.min(.1,(n-last)/1000);last=n;if(window.__stop)return;cur.frame&&cur.frame(dt);E.render()};
  $('c').addEventListener('webglcontextlost',(e)=>{e.preventDefault();msg('Karta graficzna przerwała pracę. Odśwież stronę.')});
  window.ksztalty={E,METHODS,open,get cur(){return cur},step(dt=.016){cur.frame&&cur.frame(dt);E.render()}};open(+(location.hash.slice(1)||1)-1||0);requestAnimationFrame(loop)}
}
