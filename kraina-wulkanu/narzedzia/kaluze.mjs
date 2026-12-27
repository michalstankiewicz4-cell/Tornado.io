/* Deszcz i podłoże: ziemia ciemnieje stopniowo, potem woda zbiera się w kałużach tam, gdzie wynika to z ukształtowania terenu */
import './zamiec.mjs'; import { PARTS as P } from './pogoda.mjs'; import { R } from './port.mjs'; const r = (k, a, b, n = 1) => { P[k] = R(P[k], a, b, n); };
/* klN: drobne nierówności gruntu (zagłębienia od metra do kilkunastu metrów, głębokie na kilka centymetrów); 0,5 = średnio.
   klL: poziom wody w tych samych jednostkach. Rośnie z ilością wody (uKl), z powierzchnią, z której woda tu spływa (mapa spływu), i maleje z nachyleniem;
   log2(powierzchnia / nachylenie) to znany wskaźnik wilgotności topograficznej (Beven i Kirkby 1979) */
r('terenf', 'vec4 terenF(vec3 vP,float vL){', `float klN(vec2 p,float fp){ return .50*textureLod(uD,vec3(p/47.,6.),max(log2(fp*10.9),0.)).g+.32*textureLod(uD,vec3(p.yx/17.3+.31,6.),max(log2(fp*29.6),0.)).g+.18*textureLod(uD,vec3(p/5.1+.17,6.),max(log2(fp*100.),0.)).g; }
float klL(vec2 p,float s){ float a=mix(2.,textureLod(uK,iu(p),0.).g*22.,inn(p)); float w=smoothstep(4.5,13.,a-log2(max(s,.004))); return .30+uKl*(.07+.16*w)-2.2*max(s-.008,0.); }
vec4 terenF(vec3 vP,float vL){`);
r('terenf', 'if(uMk>.01){ vec3 n0=nrmOf(nm); float s0=length(n0.xy)/n0.z; pd=smoothstep(.055,.012,s0)*smoothstep(.55,.64,fb(P.xy/31.)*.6+fb(P.xy/7.)*.4*(1.-smoothstep(.5,3.,fp))+.2*smoothstep(.5,3.,fp)+.16*(uMk-.6))*smoothstep(.35,.8,uMk)*(1.-smoothstep(.02,.2,dune(P.xy))); pd*=1.-m.snow;',
	'if(uMk>.01||uKl>.01){ vec3 n0=nrmOf(nm); float s0=length(n0.xy)/n0.z; float zg_=0.; if(uKl>.01&&s0<.12){ float lv_=klL(P.xy,s0); zg_=lv_-klN(P.xy,fp); float ch_=(1.-smoothstep(.02,.2,dune(P.xy)))*(1.-m.snow)*smoothstep(.0,.06,uKl); pd=mix(smoothstep(-.002-fp*.02,.002+fp*.02,zg_),smoothstep(.36,.64,lv_),smoothstep(1.5,6.,fp))*ch_; wm=max(wm,smoothstep(-.040,-.004,zg_)*ch_*min(uKl*5.,1.)); }');
r('terenf', 'm.a=mix(m.a,m.a*.55,pd); m.wet=max(m.wet,max(pd,', 'm.a=mix(m.a,mix(m.a*.62,vec3(.105,.080,.056),clamp(zg_*11.,0.,.75)),pd); if(uZi.w>.01&&pd>0.){ /* lód od brzegu ku środkowi */ float zl=smoothstep(.0,.03,uZi.w*.16-max(zg_,0.)+.02*(vn(P.xy*1.9)-.5)); vec4 k0=texture(uD,vec3(P.xy/2.7,4.)); m.a=mix(m.a,mix(vec3(.13,.145,.145),vec3(.50,.55,.58),clamp(.2+.8*smoothstep(.45,.9,k0.b)+.5*(vn(P.xy*3.1)-.5),0.,1.)),pd*zl*.85); } m.wet=max(m.wet,max(pd,');
r('terenf', 'if(uMk>.01){ float Fw=', 'if(uMk>.01||uKl>.01){ float Fw=');
