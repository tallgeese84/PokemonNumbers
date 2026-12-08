# Reads the pack (untrusted data, read only) and writes each creature's vertices in Y-up world space as .npz
import json,sys,numpy as np,os
SRC=sys.argv[1];OUT=sys.argv[2];os.makedirs(OUT,exist_ok=True)
g=json.load(open(os.path.join(SRC,'scene.gltf')));binf=open(os.path.join(SRC,'f.bin'),'rb').read()
A,BV=g['accessors'],g['bufferViews']
CT={5126:('f4',4),5125:('u4',4),5123:('u2',2),5121:('u1',1)};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def acc(i):
    a=A[i];bv=BV[a['bufferView']];dt,sz=CT[a['componentType']];n=NC[a['type']]
    off=bv.get('byteOffset',0)+a.get('byteOffset',0);stride=bv.get('byteStride',0) or sz*n
    raw=np.frombuffer(binf,dtype=np.uint8,count=stride*(a['count']-1)+sz*n,offset=off)
    out=np.lib.stride_tricks.as_strided(raw,shape=(a['count'],sz*n),strides=(stride,1)).copy().view(dt).reshape(a['count'],n)
    return out
M=lambda n:np.array(n.get('matrix',[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),dtype='f8').reshape(4,4).T
parent={c:i for i,n in enumerate(g['nodes']) for c in n.get('children',[])}
def world(i):
    m=M(g['nodes'][i])
    while i in parent:i=parent[i];m=M(g['nodes'][i])@m
    return m
info={}
for hi in g['nodes'][2]['children']:
    h=g['nodes'][hi];name=h['name'].rsplit('_',1)[0];P=[];N=[];I=[];C=[];base=0
    for ci in h.get('children',[]):
        n=g['nodes'][ci];W=world(ci);R=W[:3,:3]
        for pr in g['meshes'][n['mesh']]['primitives']:
            p=acc(pr['attributes']['POSITION']).astype('f8');nn=acc(pr['attributes']['NORMAL']).astype('f8');ix=acc(pr['indices']).reshape(-1).astype('u4')
            p=(np.c_[p,np.ones(len(p))]@W.T)[:,:3];nn=nn@np.linalg.inv(R).T;nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-9
            col=g['materials'][pr['material']]['pbrMetallicRoughness'].get('baseColorFactor',[1,1,1,1])
            P.append(p);N.append(nn);I.append(ix+base);C.append(np.tile(col[:3],(len(p),1)));base+=len(p)
    P=np.vstack(P);np.savez(os.path.join(OUT,name+'.npz'),P=P,N=np.vstack(N),I=np.concatenate(I),C=np.vstack(C))
    c=P.mean(0);X=P-c;w,v=np.linalg.eigh(np.cov(X[:,[0,2]].T));ax=v[:,np.argmax(w)]
    info[name]={'size':(P.max(0)-P.min(0)).round(2).tolist(),'pca':ax.round(3).tolist(),'tris':int(len(np.concatenate(I))//3)}
    print(name,info[name])
json.dump(info,open(os.path.join(OUT,'info.json'),'w'))
