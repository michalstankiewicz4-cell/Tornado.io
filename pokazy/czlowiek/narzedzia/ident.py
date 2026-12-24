# Wymyslona osoba: mieszanka parametrow MakeHuman, bez wzoru w prawdziwym czlowieku
from mh import *
V0,VT,F,FT,G=obj(D+'3dobjs/base.obj'); T=target
def build(P):
    V=V0.copy()
    for k,w in P.items(): V+=w*T(k)
    return V
MAC={'macrodetails/caucasian-male-young':.86,'macrodetails/caucasian-male-old':.14,'macrodetails/universal-male-young-averagemuscle-averageweight':1.0}
A={**MAC,
 'head/head-oval':.25,'head/head-rectangular':.15,'head/head-scale-horiz-decr':.18,'head/head-fat-decr':.25,
 'chin/chin-width-decr':.12,'chin/chin-prominent-incr':.15,'chin/chin-cleft-incr':.18,'chin/chin-height-incr':.10,
 'cheek/l-cheek-bones-incr':.30,'cheek/r-cheek-bones-incr':.27,'cheek/l-cheek-inner-decr':.2,'cheek/r-cheek-inner-decr':.2,
 'nose/nose-hump-incr':.22,'nose/nose-scale-horiz-decr':.10,'nose/nose-point-up':.10,
 'mouth/mouth-lowerlip-volume-incr':.25,'mouth/mouth-upperlip-volume-incr':.18,'mouth/mouth-cupidsbow-incr':.25,'mouth/mouth-scale-horiz-incr':.12,
 'eyes/l-eye-eyefold-down':.04,'eyes/r-eye-eyefold-down':.10,'eyes/l-eye-bag-incr':.20,'eyes/r-eye-bag-incr':.22,'eyes/l-eye-height2-incr':.55,'eyes/r-eye-height2-incr':.50,
 'asym/asym-brown-1-l':.10,'asym/asym-mouth-1-r':.05,'asym/asym-nose-1-l':.05,'asym/asym-jaw-1-r':.03,'asym/asym-ear-1-l':.2,'asym/asym-eye-2-r':.05,
 'ears/l-ear-wing-decr':.15,'ears/r-ear-wing-decr':.1}
import os
MISSING=[k for k in A if not os.path.exists(D+'targets/'+k+'.target')]
if MISSING: print('brak',MISSING); A={k:v for k,v in A.items() if k not in MISSING}
if __name__=='__main__':
    import trimesh,cv2,sys
    V=build(A); body=F[(G=='body')|(np.char.find(G.astype(str),'eye')>=0)&(np.char.find(G.astype(str),'joint')<0)&(np.char.find(G.astype(str),'lash')<0)]; tri=np.vstack([body[:,[0,1,2]],body[:,[0,2,3]]]); m=trimesh.Trimesh(V,tri,process=False); 
    from trimesh.ray.ray_pyembree import RayMeshIntersector
    ri=RayMeshIntersector(m); N=m.vertex_normals; W,H=460,560; out=[]
    for az in (0,.6,1.57):
        d=np.array([-np.sin(az),0,-np.cos(az)]); r=np.array([np.cos(az),0,-np.sin(az)]); u=np.array([0,1,0]); c=np.array([0,7.0,.6]); yy,xx=np.mgrid[0:H,0:W]; s=3.6/H; o=c-d*8+((xx.ravel()-W/2)*s)[:,None]*r-((yy.ravel()-H/2)*s)[:,None]*u; dd=np.tile(d,(len(o),1)); ti,ri_,lo=ri.intersects_id(o,dd,multiple_hits=False,return_locations=True); b=trimesh.triangles.points_to_barycentric(m.triangles[ti],lo); n=(N[tri[ti]]*b[:,:,None]).sum(1); n/=np.linalg.norm(n,axis=1)[:,None]; L=np.array([.5,.6,.65]); L=r*L[0]+u*L[1]-d*L[2]; L/=np.linalg.norm(L); I=np.full(W*H,.12); I[ri_]=.18+.8*np.clip(n@L,0,1); out.append(I.reshape(H,W))
    cv2.imwrite('/home/claude/glowa/shots/id.png',(np.hstack(out)**.6*255).astype(np.uint8))
    print('oko',V[np.unique(F[G=='helper-l-eye'])].mean(0),'czubek',V[np.unique(F[G=='body'])].max(0))
