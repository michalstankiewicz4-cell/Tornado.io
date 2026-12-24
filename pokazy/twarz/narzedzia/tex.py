import ctypes,numpy as np
L=ctypes.CDLL('/home/claude/glowa/bake/lib.so'); f32=np.float32
p=lambda a,t=ctypes.c_float: a.ctypes.data_as(ctypes.POINTER(t))
def raster(uv,t,W,H):
    uv=np.ascontiguousarray(uv,f32); t=np.ascontiguousarray(t,np.int32); i=np.empty(W*H,np.int32); b=np.zeros((W*H,3),f32); L.raster(p(uv),p(t,ctypes.c_int),len(t),W,H,p(i,ctypes.c_int),p(b)); return i,b
def fbm(P,f,o=4,g=.5,s=1): r=np.empty(len(P),f32); L.fbm(p(P),len(P),ctypes.c_float(f),o,ctypes.c_float(g),ctypes.c_uint32(s),p(r)); return r
def worley(P,f,j=1.,s=1): a,b,c=(np.empty(len(P),f32) for _ in range(3)); L.worley(p(P),len(P),ctypes.c_float(f),ctypes.c_float(j),ctypes.c_uint32(s),p(a),p(b),p(c)); return a,b,c
