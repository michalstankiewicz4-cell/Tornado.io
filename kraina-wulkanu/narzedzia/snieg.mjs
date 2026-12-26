/* Narastanie śniegu: uSg = grubość świeżego śniegu na równinie [m]. Najpierw biało robi się na płaskim, potem warstwa wchodzi na stoki,
   wygładza nierówności i zasypuje kamienie; w górach śniegu jest więcej */
import './kaluze.mjs'; import { PARTS as P } from './pogoda.mjs'; import { R } from './port.mjs'; const r = (k, a, b, n = 1) => { P[k] = R(P[k], a, b, n); };
r('materialy', 'float fc=uSw*(1.+.30*smoothstep(900.,2400.,z));', 'float fc=uSw*(1.+.30*smoothstep(900.,2400.,z))+.42*smoothstep(.10,.80,uSg*(1.+.6*smoothstep(900.,2400.,z)));');
r('terenf', 'if(uMk>.01||uKl>.01){ vec3 n0=nrmOf(nm);', 'if(uSg>.03&&m.snow>.01){ float gs=smoothstep(.04,.42,uSg*(1.+.6*smoothstep(900.,2400.,P.z)))*m.snow; m.n=normalize(mix(m.n,nrmOf(nm),.82*gs)); m.a=mix(m.a,vec3(.86,.885,.93),.75*gs); } if(uMk>.01||uKl>.01){ vec3 n0=nrmOf(nm);');
/* kamień zapada się o grubość śniegu, bo teren zostaje na swojej wysokości */
r('glazy', 'vec3 P=vec3(p,z-s*.18)+v*s;', 'float zs_=uSg*(1.+.6*smoothstep(900.,2400.,z)); vec3 P=vec3(p,z-s*.18-zs_)+v*s;');
r('glazy', 'vW*smoothstep(.30,.62,n.z+.30*(t.b-.5))', 'vW*smoothstep(.30-.28*smoothstep(.05,.5,uSg),.62-.30*smoothstep(.05,.5,uSg),n.z+.30*(t.b-.5))');
