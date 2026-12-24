# szybki podglad: rzut z przodu z kolorem z wierzcholkow
from export import *; import trimesh,cv2
from trimesh.ray.ray_pyembree import RayMeshIntersector
def view(P,Q,col,c=(0,-.3,.6),h=2.6,W=700,H=800,az=0.,shade=True):
    tri=np.vstack([Q[:,[0,1,2]],Q[:,[0,2,3]]]); m=trimesh.Trimesh(P,tri,process=False); ri=RayMeshIntersector(m); N=m.vertex_normals
    d=np.array([-np.sin(az),0,-np.cos(az)]); r=np.array([np.cos(az),0,-np.sin(az)]); u=np.array([0,1.,0]); yy,xx=np.mgrid[0:H,0:W]; s=h/H; o=np.array(c)-d*8+((xx.ravel()-W/2)*s)[:,None]*r-((yy.ravel()-H/2)*s)[:,None]*u
    ti,rr,lo=ri.intersects_id(o,np.tile(d,(len(o),1)),multiple_hits=False,return_locations=True); b=trimesh.triangles.points_to_barycentric(m.triangles[ti],lo); n=(N[tri[ti]]*b[:,:,None]).sum(1); C=(col[tri[ti]]*b[:,:,None]).sum(1); L=r*.4+u*.5-d*.75; L/=np.linalg.norm(L); I=np.full((W*H,3),.1); I[rr]=C*(.3+.7*np.clip(n@L,0,1))[:,None] if shade else C; return (np.clip(I.reshape(H,W,3),0,1)*255).astype(np.uint8)
