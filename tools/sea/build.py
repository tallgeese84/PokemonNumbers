# Builds one small glTF per sea creature from the extracted pack shapes (raw/*.npz):
# nose along +z, back up +y, centred, longest swimming dimension = 1, painted with vertex colours.
import json,sys,os,struct,numpy as np
RAW,OUT=sys.argv[1],sys.argv[2];os.makedirs(OUT,exist_ok=True)
info=json.load(open(os.path.join(RAW,'info.json')))
def lin(h):h=h.lstrip('#');c=np.array([int(h[i:i+2],16)/255 for i in (0,2,4)]);return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
# id: pack name, flip (nose at +pca end?), level (remove a dive/leap pitch), size by ('len' along z, 'max' any)
SPEC={
 'clownfish':   dict(src='clown_fish',flip=1,level=0,by='len'),
 'angelfish':   dict(src='angel_fish',flip=None,level=0,by='len'),
 'koi':         dict(src='koifish',flip=1,level=0,by='len'),
 'salmon':      dict(src='salmon',flip=1,level=0,by='len'),
 'anglerfish':  dict(src='angler_fish',flip=1,level=0,by='len'),
 'seahorse':    dict(src='sea_horse',flip=1,level=0,by='max'),
 'jellyfish':   dict(src='jellyfish2',flip=1,level=0,by='max'),
 'bigjelly':    dict(src='jellyfish',flip=1,level=0,by='max'),
 'hermitcrab':  dict(src='hermitcrab',flip=1,level=0,by='max'),
 'mantisshrimp':dict(src='mantisshrimp',flip=1,level=0,by='len'),
 'flapjack':    dict(src='flapjack_otcopus',flip=1,level=0,by='max'),
 'octopus':     dict(src='otcopus',flip=1,level=0,by='max'),
 'seaturtle':   dict(src='seaturtle',flip=1,level=1,by='len'),
 'stingray':    dict(src='stingray',flip=1,level=0,by='max'),
 'dolphin':     dict(src='dolphin',flip=1,level=1,by='len'),
 'humpback':    dict(src='humpback_whale',flip=1,level=1,by='len'),
}
def rot_y(a):c,s=np.cos(a),np.sin(a);return np.array([[c,0,s],[0,1,0],[-s,0,c]])
def rot_x(a):c,s=np.cos(a),np.sin(a);return np.array([[1,0,0],[0,c,-s],[0,s,c]])
def smooth(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def paint(id,P):
    y=(P[:,1]-P[:,1].min())/max(1e-6,np.ptp(P[:,1]));z=(P[:,2]-P[:,2].min())/max(1e-6,np.ptp(P[:,2]));x=P[:,0]
    def belly(back,bel,mid=.42,w=.18):t=smooth(mid-w,mid+w,y)[:,None];return lin(bel)*(1-t)+lin(back)*t
    if id=='clownfish':
        C=np.tile(lin('#ff7a1a'),(len(P),1))
        for c0,w in ((.74,.07),(.48,.08),(.13,.035)):
            d=np.abs(z-c0);C[d<w]=lin('#fbfbf6');C[(d>=w)&(d<w+.018)]=lin('#1c1410')
        return C
    if id=='angelfish':
        C=belly('#f3d64e','#fff3b0',.35,.25)
        for c0 in (.62,.38):C[np.abs(z-c0)<.035]=lin('#2b2a33')
        return C
    if id=='koi':
        n=np.sin(P[:,2]*23+1.3)*np.sin(P[:,0]*31+.4)+np.sin(P[:,2]*11-P[:,1]*17)
        C=np.where((n>.35)[:,None],lin('#ff6a10'),lin('#f6f2ea'));return C
    if id=='salmon':
        C=belly('#5e7466','#f2c9b9',.45,.2);sp=(np.sin(P[:,2]*90)*np.sin(P[:,0]*80+P[:,1]*70)>.85)&(y>.55);C[sp]=lin('#2d3530');return C
    if id=='anglerfish':return belly('#6e4a2e','#b58a62',.4,.25)
    if id=='seahorse':return belly('#f0702e','#ffc36a',.5,.5)
    if id=='jellyfish':return belly('#c9b6ff','#f2b8e6',.6,.3)
    if id=='bigjelly':return belly('#ffb27a','#ffd9a8',.75,.25)
    if id=='hermitcrab':t=smooth(.8,.88,z)[:,None];return lin('#e9b75a')*(1-t)+lin('#e0502c')*t
    if id=='mantisshrimp':
        h=z*0.85;import colorsys
        return np.array([lin('#%02x%02x%02x'%tuple(int(255*v) for v in colorsys.hsv_to_rgb((.33+hh*.67)%1,.75,.95))) for hh in h])
    if id=='flapjack':return belly('#ff8fb2','#ffd0de',.3,.3)
    if id=='octopus':return belly('#e0533a','#f6a48c',.3,.3)
    if id=='seaturtle':return belly('#4c7a3a','#d6d49a',.35,.15)
    if id=='stingray':return belly('#6f5d50','#ece6dd',.5,.12)
    if id=='dolphin':return belly('#5f84a0','#e6eff5',.42,.14)
    if id=='humpback':return belly('#3c4a5c','#e2e8ec',.4,.14)
    raise KeyError(id)
def write_gltf(path,name,P,N,C,I):
    P=P.astype('<f4');N=N.astype('<f4');C=np.c_[C,np.ones(len(C))].astype('<f4');I=I.astype('<u4')
    blobs=[P.tobytes(),N.tobytes(),C.tobytes(),I.tobytes()];offs=np.cumsum([0]+[len(b) for b in blobs[:-1]]).tolist()
    bv=[{'buffer':0,'byteOffset':o,'byteLength':len(b),**({'target':34962} if i<3 else {'target':34963})} for i,(o,b) in enumerate(zip(offs,blobs))]
    acc=[{'bufferView':0,'componentType':5126,'count':len(P),'type':'VEC3','min':P.min(0).tolist(),'max':P.max(0).tolist()},
         {'bufferView':1,'componentType':5126,'count':len(N),'type':'VEC3'},{'bufferView':2,'componentType':5126,'count':len(C),'type':'VEC4'},
         {'bufferView':3,'componentType':5125,'count':len(I),'type':'SCALAR'}]
    g={'asset':{'version':'2.0','generator':'cosmic-academy sea prep','copyright':'Based on "Animals Of The Sea" by The WarVet (CC BY 4.0), https://skfb.ly/owVnq; turned, recoloured and simplified'},
       'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'name':name,'mesh':0}],
       'meshes':[{'name':name,'primitives':[{'attributes':{'POSITION':0,'NORMAL':1,'COLOR_0':2},'indices':3,'material':0}]}],
       'materials':[{'name':name,'pbrMetallicRoughness':{'baseColorFactor':[1,1,1,1],'metallicFactor':0,'roughnessFactor':.55}}],
       'accessors':acc,'bufferViews':bv,'buffers':[{'uri':name+'.bin','byteLength':sum(len(b) for b in blobs)}]}
    json.dump(g,open(path,'w'));open(os.path.join(os.path.dirname(path),name+'.bin'),'wb').write(b''.join(blobs))
report={}
for id,s in SPEC.items():
    d=np.load(os.path.join(RAW,s['src']+'.npz'));P,N,I=d['P'].copy(),d['N'].copy(),d['I'];P-=(P.max(0)+P.min(0))/2
    R=np.eye(3)
    if s['flip'] is not None:
        ax=np.array(info[s['src']]['pca'])*s['flip'];a=np.arctan2(ax[0],ax[1]);R=rot_y(-a)@R
    P2=P@R.T
    if s['level']:
        w,v=np.linalg.eigh(np.cov(P2[:,[2,1]].T));m=v[:,np.argmax(w)];m=m if m[0]>0 else -m;pitch=np.arctan2(m[1],m[0]);R=rot_x(pitch)@R
    P=P@R.T;N=N@R.T;P-=(P.max(0)+P.min(0))/2
    sz=P.max(0)-P.min(0);k=1/(sz[2] if s['by']=='len' else sz.max());P*=k
    C=paint(id,P);write_gltf(os.path.join(OUT,id+'.gltf'),id,P,N,C,I)
    report[id]={'size':(P.max(0)-P.min(0)).round(3).tolist(),'tris':len(I)//3}
    print(id,report[id])
json.dump(report,open(os.path.join(OUT,'report.json'),'w'))
