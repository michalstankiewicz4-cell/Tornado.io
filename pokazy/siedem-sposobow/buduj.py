import os
R=os.path.dirname(os.path.abspath(__file__));S=R+'/src/';rd=lambda f:open(S+f).read()
mods=[m for m in('sily','wzrost','turing','uklad','hodowla','rysunek','zdjecia') if os.path.exists(S+m+'.js')]
js=rd('jezyk.js')+'\n'+rd('silnik.js')+'\nconst METHODS=[];\n'+'\n'.join(rd(m+'.js') for m in mods)+'\n'+rd('glowny.js')
open(R+'/index.html','w').write(rd('strona.html').replace('/*KOD*/',js));print(len(js),mods)
