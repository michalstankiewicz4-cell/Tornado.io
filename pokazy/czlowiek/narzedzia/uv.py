from ident import *; import cv2
import json
V=build(A); W=1400; im=np.full((W,W,3),255,np.uint8); b=G=='body'
w=json.load(open(D+'rigs/default_weights.mhw'))['weights']; nb=np.zeros((13380+6000,)); arm=np.zeros(19158)
for k,l in w.items():
    if any(s in k for s in('arm','wrist','finger','metac','shoulder01')):
        for i,q in l: arm[i]+=q
for f,t in zip(F[b],FT[b]):
    p=VT[t]*[1,-1]*W+[0,W]; a=arm[f].mean(); cv2.polylines(im,[p.astype(np.int32)],True,(0,int(180*a),255-int(255*a)),1,cv2.LINE_AA)
cv2.imwrite('/home/claude/czl/shots/uv.png',im); print(V.min(0),V.max(0),b.sum(),len(np.unique(F[b])), sorted(set(G))[:200])
