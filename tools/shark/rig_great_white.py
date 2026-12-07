"""Rig the great white shark for Jonah's app: a bone chain, a lower jaw that opens (morph target) and the
same eleven animations as before (Shark_Idle, Shark_Swim and nine tricks).

Source: "Shark low poly" by Agher, free on Fab/Sketchfab (https://www.fab.com/listings/6b300cce-72fc-4951-a4c2-38057920e805),
chosen by Jonah's dad (130,640 triangles, no skeleton). It is first slimmed with meshoptimizer's gltfpack, which keeps the look:
    npx gltfpack -i scene.gltf -o shark_lod.glb -si 0.2 -noq -kn -km
then:
    python3 rig_great_white.py shark_lod.glb ../../assets/shark.glb
"""
import io, json, math, struct, sys
import numpy as np
from PIL import Image
from scipy.spatial.transform import Rotation as Rot
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

SRC, OUT = sys.argv[1], sys.argv[2]
def smooth(a, b, x):
    x = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)

# ------------------------------------------------------------------ read the slimmed model, bake node transforms
raw = open(SRC, 'rb').read(); n = struct.unpack('<I', raw[12:16])[0]; G = json.loads(raw[20:20 + n]); BIN = raw[20 + n + 8:]
def acc(i):
    a = G['accessors'][i]; bv = G['bufferViews'][a['bufferView']]; o = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    comp = {'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'SCALAR': 1}[a['type']]
    dt = np.dtype({5126: np.float32, 5125: np.uint32, 5123: np.uint16, 5121: np.uint8}[a['componentType']])
    stride = bv.get('byteStride', comp * dt.itemsize)
    rows = np.frombuffer(BIN, np.uint8, count=stride * (a['count'] - 1) + comp * dt.itemsize, offset=o)
    rows = np.lib.stride_tricks.as_strided(rows, (a['count'], comp * dt.itemsize), (stride, 1))
    x = np.frombuffer(np.ascontiguousarray(rows).tobytes(), dt).reshape(a['count'], comp)
    if a.get('normalized') and dt.kind in 'ui': x = x / np.iinfo(dt).max
    return x.astype(np.float64) if (dt.kind == 'f' or a.get('normalized')) else x.astype(np.int64)
def image(i):
    im = G['images'][i]; bv = G['bufferViews'][im['bufferView']]; o = bv.get('byteOffset', 0)
    return Image.open(io.BytesIO(BIN[o:o + bv['byteLength']]))
def local(nd):
    if 'matrix' in nd: return np.array(nd['matrix']).reshape(4, 4).T
    M = np.eye(4)
    if 'scale' in nd: M = np.diag(list(nd['scale']) + [1]) @ M
    if 'rotation' in nd: R = np.eye(4); R[:3, :3] = Rot.from_quat(nd['rotation']).as_matrix(); M = R @ M
    if 'translation' in nd: T = np.eye(4); T[:3, 3] = nd['translation']; M = T @ M
    return M
PRIMS = []
def walk(i, M):
    nd = G['nodes'][i]; W = M @ local(nd)
    if 'mesh' in nd:
        for p in G['meshes'][nd['mesh']]['primitives']:
            at = p['attributes']; L = W[:3, :3]; NM = np.linalg.inv(L).T
            P = acc(at['POSITION']) @ L.T + W[:3, 3]
            N = acc(at['NORMAL']) @ NM.T; N /= np.linalg.norm(N, axis=1, keepdims=True)
            Tg = acc(at['TANGENT']) if 'TANGENT' in at else None
            if Tg is not None:
                t3 = Tg[:, :3] @ L.T; t3 /= np.maximum(np.linalg.norm(t3, axis=1, keepdims=True), 1e-12); Tg = np.c_[t3, Tg[:, 3] * np.sign(np.linalg.det(L))]
            F = acc(p['indices']).reshape(-1, 3)
            if np.linalg.det(L) < 0: F = F[:, ::-1]
            PRIMS.append(dict(P=P, N=N, T=Tg, UV=acc(at['TEXCOORD_0']), F=F, mat=p['material']))
    for c in nd.get('children', []): walk(c, W)
for r in G['scenes'][G.get('scene', 0)]['nodes']: walk(r, np.eye(4))
body, gums, eyes = PRIMS          # main mesh (body + teeth), the small gum pieces, the two eyes

# canonical frame: nose along +z, up +y, 2.25 units long, nose tip at z = 1.0, body centred on y = 0
def canon(v): return np.stack([-v[:, 2], v[:, 1], v[:, 0]], 1)
allp = np.concatenate([canon(p['P']) for p in PRIMS]); zmax = allp[:, 2].max(); S = 2.25 / (zmax - allp[:, 2].min())
yc = (canon(body['P'])[:, 1].min() + canon(body['P'])[:, 1].max()) / 2
for p in PRIMS:
    p['P'] = (canon(p['P']) - [0, yc, zmax]) * S + [0, 0, 1.0]; p['N'] = canon(p['N'])
    if p['T'] is not None: p['T'] = np.c_[canon(p['T'][:, :3]), p['T'][:, 3]]

def components(P, F):
    key = np.round(P, 5); _, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.ravel()
    Fw = inv[F]; m = inv.max() + 1
    r = np.concatenate([Fw[:, 0], Fw[:, 1], Fw[:, 2]]); c = np.concatenate([Fw[:, 1], Fw[:, 2], Fw[:, 0]])
    k, lab = connected_components(coo_matrix((np.ones(len(r)), (r, c)), shape=(m, m)), directed=False)
    return lab[inv]

# ------------------------------------------------------------------ the lower jaw (measured on this model)
# Midline: the roof of the mouth sits at y ≈ -0.075, the lower gum at y ≈ -0.11 to -0.127, the chin at -0.15…-0.2;
# the mouth corners are at z ≈ 0.75 and the throat at z ≈ 0.72. The lower jaw swings down about a hinge just behind.
HINGE = np.array([0.0, -0.095, 0.70]); JAW_ANGLE = math.radians(24)
def jaw_weight(P): return smooth(-0.080, -0.094, P[:, 1]) * smooth(0.64, 0.77, P[:, 2])
body_lab = components(body['P'], body['F']); main = np.bincount(body_lab).argmax()
Wj = jaw_weight(body['P'])
for c in np.unique(body_lab):          # teeth move as whole pieces: lower teeth stand on the lower gum
    if c == main: continue
    m = body_lab == c; Wj[m] = 1.0 if body['P'][m, 1].min() < -0.105 else 0.0
gum_lab = components(gums['P'], gums['F']); Wg = np.zeros(len(gums['P']))
for c in np.unique(gum_lab):
    m = gum_lab == c; Wg[m] = 1.0 if gums['P'][m, 1].min() < -0.105 else 0.0
def jaw_open(P, N, w):
    ang = JAW_ANGLE * w; c, s = np.cos(ang), np.sin(ang); q = P - HINGE
    Po = np.c_[q[:, 0], q[:, 1] * c - q[:, 2] * s, q[:, 1] * s + q[:, 2] * c] + HINGE
    No = np.c_[N[:, 0], N[:, 1] * c - N[:, 2] * s, N[:, 1] * s + N[:, 2] * c]
    return Po - P, No - N
body['D'], body['DN'] = jaw_open(body['P'], body['N'], Wj)
# The model has no cheeks inside the mouth, so an open jaw would show the water through it. Two dark inner
# cheeks run along the inside of the jaws from the mouth corners part-way forward; while the mouth is shut they are
# a thin strip hidden between the lips, and when the jaw drops their lower edge goes with it.
def mouth_lining(nv=28, rows=5):
    z = np.linspace(0.70, 0.815, nv)
    half_w = np.interp(z, [0.70, 0.74, 0.78, 0.815], [0.05, 0.066, 0.066, 0.058])
    top = np.interp(z, [0.70, 0.815], [-0.075, -0.077]); bot = np.interp(z, [0.70, 0.76, 0.815], [-0.10, -0.105, -0.114])
    P, W, F = [], [], []
    for side in (1, -1):
        base = len(P)
        for i in range(nv):
            for r in range(rows):
                f = r / (rows - 1); P.append([side * half_w[i], top[i] + (bot[i] - top[i]) * f, z[i]]); W.append(f)
        for i in range(nv - 1):
            for r in range(rows - 1):
                a, b, c, d = base + i * rows + r, base + i * rows + r + 1, base + (i + 1) * rows + r, base + (i + 1) * rows + r + 1
                F += [[a, b, c], [b, d, c]] if side > 0 else [[a, c, b], [b, c, d]]
    P = np.array(P); F = np.array(F); N = np.zeros_like(P)
    fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
    for k in range(3): np.add.at(N, F[:, k], fn)
    N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
    w = smooth(0.0, 1.0, np.array(W)) * smooth(0.64, 0.77, P[:, 2])
    return dict(P=P, N=N, T=None, UV=np.zeros((len(P), 2)), F=F, mat=None), w
lining, Wl = mouth_lining()
lining['D'], lining['DN'] = jaw_open(lining['P'], lining['N'], Wl)

gums['D'], gums['DN'] = jaw_open(gums['P'], gums['N'], Wg)

# ------------------------------------------------------------------ skeleton (same bones and names as before)
BONES = [('Root', None, np.array([0, 0, 0.0])),
         ('Body', 'Root', np.array([0, -0.060, 0.26])), ('Head', 'Body', np.array([0, -0.055, 0.59])),
         ('Tail1', 'Body', np.array([0, -0.055, -0.07])), ('Tail2', 'Tail1', np.array([0, -0.058, -0.39])),
         ('Tail3', 'Tail2', np.array([0, -0.065, -0.665])), ('TailFin', 'Tail3', np.array([0, -0.070, -0.85])),
         ('FinL', 'Body', None), ('FinR', 'Body', None), ('Dorsal', 'Body', np.array([0, 0.16, -0.12])),
         ('EyeL', 'Head', None), ('EyeR', 'Head', None)]
BI = {b[0]: i for i, b in enumerate(BONES)}
# pectoral fins: whatever sticks out sideways beyond the body between the gills and the belly
FIN_Z = (-0.12, 0.46)
def fin_weight(P): return smooth(0.165, 0.225, np.abs(P[:, 0])) * ((P[:, 2] > FIN_Z[0]) & (P[:, 2] < FIN_Z[1]) & (P[:, 1] < 0.02))
fw = fin_weight(body['P']) * (body_lab == main)
for side, name in ((1, 'FinL'), (-1, 'FinR')):
    m = (fw > 0.02) & (np.sign(body['P'][:, 0]) == side) & (np.abs(body['P'][:, 0]) < 0.2)
    root = body['P'][m].mean(0) if m.any() else np.array([side * 0.17, -0.17, 0.2])
    BONES[BI[name]] = (name, 'Body', root)
for side, name in ((1, 'EyeL'), (-1, 'EyeR')):
    m = np.sign(eyes['P'][:, 0]) == side; BONES[BI[name]] = (name, 'Head', eyes['P'][m].mean(0))
CHAIN = ['TailFin', 'Tail3', 'Tail2', 'Tail1', 'Body', 'Head']; CHAIN_Z = [BONES[BI[c]][2][2] for c in CHAIN]
def chain_weights(z):
    J = np.zeros((len(z), 4), int); Wt = np.zeros((len(z), 4))
    for k, zz in enumerate(z):
        if zz <= CHAIN_Z[0]: J[k, 0] = BI['TailFin']; Wt[k, 0] = 1; continue
        if zz >= CHAIN_Z[-1]: J[k, 0] = BI['Head']; Wt[k, 0] = 1; continue
        i = np.searchsorted(CHAIN_Z, zz) - 1; f = (zz - CHAIN_Z[i]) / (CHAIN_Z[i + 1] - CHAIN_Z[i]); f = f * f * (3 - 2 * f)
        J[k, :2] = [BI[CHAIN[i]], BI[CHAIN[i + 1]]]; Wt[k, :2] = [1 - f, f]
    return J, Wt
for p in PRIMS + [lining]: p['J'], p['W'] = chain_weights(p['P'][:, 2])
J, Wt = body['J'], body['W']
for k in np.where(fw > 0)[0]:
    Wt[k, :2] *= (1 - fw[k]); J[k, 2] = BI['FinL'] if body['P'][k, 0] > 0 else BI['FinR']; Wt[k, 2] = fw[k]

# ------------------------------------------------------------------ animations
FPS = 30
def eul(x=0, y=0, z=0): return Rot.from_euler('xyz', [x, y, z]).as_quat()  # x y z w
def tail_wave(t, amp, freq, lag=.9):
    out = {}
    for k, (name, a) in enumerate((('Tail1', .55), ('Tail2', .8), ('Tail3', 1.0), ('TailFin', 1.15))):
        out[name] = a * amp * math.sin(2 * math.pi * freq * t - k * lag)
    out['Body'] = -0.22 * amp * math.sin(2 * math.pi * freq * t + .6)
    out['Head'] = -0.10 * amp * math.sin(2 * math.pi * freq * t + 1.2)
    return out
def env(t, dur, edge=.25):  # 0→1→0 envelope so every trick starts and ends at rest
    return smooth(0, edge, t) * smooth(dur, dur - edge, t)
def blink(t, at, length=.18):
    k = abs(t - at) / (length / 2); return 1 - 0.92 * max(0, 1 - k) if abs(t - at) < length / 2 else 1.0

def clip(name, dur, pose):
    """pose(t) → dict bone → {'r':(x,y,z), 't':(x,y,z), 's':(x,y,z)}, plus 'mouth': weight"""
    n = int(round(dur * FPS)) + 1; ts = np.linspace(0, dur, n)
    rot = {b[0]: [] for b in BONES}; tr = []; sc = {'EyeL': [], 'EyeR': []}; mouth = []
    for t in ts:
        p = pose(t)
        for b in BONES:
            r = p.get(b[0], {}).get('r', (0, 0, 0)); rot[b[0]].append(eul(*r))
        tr.append(np.array(p.get('Root', {}).get('t', (0, 0, 0))))
        for e in sc: sc[e].append(p.get(e, {}).get('s', (1, 1, 1)))
        mouth.append(p.get('mouth', 0.0))
    return dict(name=name, times=ts, rot={k: np.array(v) for k, v in rot.items()}, tr=np.array(tr), sc={k: np.array(v, float) for k, v in sc.items()}, mouth=np.array(mouth))

def base_pose(t, amp=.16, freq=.75, bob=.03, fins=.10):
    w = tail_wave(t, amp, freq); p = {k: {'r': (0, v, 0)} for k, v in w.items()}
    p['Root'] = {'t': (0, bob * math.sin(2 * math.pi * t / 3.0), 0), 'r': (0.03 * math.sin(2 * math.pi * t / 3.0 + 1), 0, 0)}
    f = fins * math.sin(2 * math.pi * freq * t + .5)
    p['FinL'] = {'r': (0, 0, -f)}; p['FinR'] = {'r': (0, 0, f)}
    return p
def merge(p, extra):
    for k, v in extra.items():
        if k == 'mouth': p['mouth'] = v; continue
        cur = p.setdefault(k, {})
        for kk, vv in v.items():
            if kk == 'r' and 'r' in cur: cur['r'] = tuple(a + b for a, b in zip(cur['r'], vv))
            elif kk == 't' and 't' in cur: cur['t'] = tuple(a + b for a, b in zip(cur['t'], vv))
            else: cur[kk] = vv
    return p
def eyes_scale(k): return {}   # the great white's eyes stay open

CLIPS = []
# Idle: 4 s, two gentle tail beats per 2.67 s… keep everything periodic over 4 s
CLIPS.append(clip('Shark_Idle', 4.0, lambda t: merge(base_pose(t, .14, .75, .035, .08), eyes_scale(blink(t, 2.6)))))
CLIPS.append(clip('Shark_Swim', 2.0, lambda t: merge(base_pose(t, .30, 1.5, .02, .16), {'Root': {'r': (0, 0.06 * math.sin(2 * math.pi * 1.5 * t + 2), 0)}})))
def trick(name, dur, extra):
    CLIPS.append(clip(name, dur, lambda t: merge(base_pose(t, .14, .75, 0.0, .08), extra(t, env(t, dur)))))
trick('Shark_Nod', 1.6, lambda t, e: {'Head': {'r': (-0.22 * e * math.sin(2 * math.pi * 2 * t), 0, 0)}, 'Body': {'r': (-0.06 * e * math.sin(2 * math.pi * 2 * t), 0, 0)}, 'mouth': 0.25 * e})
trick('Shark_LookAround', 2.4, lambda t, e: merge({'Head': {'r': (0, 0.45 * e * math.sin(2 * math.pi * t / 2.4 * 1.0), 0)}, 'Body': {'r': (0, 0.15 * e * math.sin(2 * math.pi * t / 2.4), 0)}}, eyes_scale(blink(t, 1.2))))
trick('Shark_Shake', 1.4, lambda t, e: {'Head': {'r': (0, 0.28 * e * math.sin(2 * math.pi * 3 * t), 0)}, 'Body': {'r': (0, 0.08 * e * math.sin(2 * math.pi * 3 * t + 3), 0)}})
trick('Shark_Spin', 1.6, lambda t, e: {'Root': {'r': (0, 0, 2 * math.pi * smooth(.2, 1.4, t))}, 'Tail1': {'r': (0, .2 * e * math.sin(t * 12), 0)}})
trick('Shark_Dash', 1.8, lambda t, e: merge(merge({k: {'r': (0, v * e, 0)} for k, v in tail_wave(t, .38, 3.0).items()}, {'Root': {'t': (0, 0, .28 * math.sin(math.pi * smooth(0, 1.8, t)))}}), {'FinL': {'r': (0, 0, .35 * e)}, 'FinR': {'r': (0, 0, -.35 * e)}}))
trick('Shark_TailWave', 2.0, lambda t, e: merge({'Root': {'r': (0, 0.9 * e, 0)}}, {k: {'r': (0, v * e, 0)} for k, v in tail_wave(t, .45, 1.6, .7).items() if k.startswith('Tail')}))
def chomp(t, e, n=3, dur=1.8):
    k = max(0, math.sin(2 * math.pi * n * t / dur)) ** .6 * e
    return {'mouth': k, 'Head': {'r': (-0.20 * k, 0, 0)}, 'Root': {'t': (0, 0, .10 * k)}}
trick('Shark_Chomp', 1.8, lambda t, e: chomp(t, e))
trick('Shark_Flip', 1.8, lambda t, e: {'Root': {'r': (-2 * math.pi * smooth(.25, 1.55, t), 0, 0), 't': (0, .38 * math.sin(math.pi * smooth(.1, 1.7, t)), 0)}, 'Tail1': {'r': (.25 * e, 0, 0)}, 'Tail2': {'r': (.3 * e, 0, 0)}})
trick('Shark_Dance', 3.2, lambda t, e: merge(merge({'Root': {'r': (0, .35 * e * math.sin(2 * math.pi * t / 0.8), .3 * e * math.sin(2 * math.pi * t / 0.8 + 1)), 't': (0, .08 * abs(math.sin(2 * math.pi * t / 0.8)) * e, 0)}},
                                                    {k: {'r': (0, v * e, 0)} for k, v in tail_wave(t, .35, 2.5).items()}), chomp(t, e * smooth(1.6, 2.0, t), 2, 3.2)))


# ------------------------------------------------------------------ textures: colour as JPEG, normal maps smaller
def tex_of(mat, key):
    m = G['materials'][mat]; ref = m['pbrMetallicRoughness'].get(key) if key != 'normalTexture' else m.get('normalTexture')
    return image(G['textures'][ref['index']]['source']).convert('RGB')
def jpeg(im, size, q):
    if im.size[0] != size: im = im.resize((size, size), Image.LANCZOS)
    b = io.BytesIO(); im.save(b, 'JPEG', quality=q, optimize=True); return b.getvalue()
IMGS = [jpeg(tex_of(body['mat'], 'baseColorTexture'), 2048, 88), jpeg(tex_of(body['mat'], 'normalTexture'), 1024, 92),
        jpeg(tex_of(eyes['mat'], 'normalTexture'), 256, 92)]

# ------------------------------------------------------------------ GLB writer
blob = bytearray(); views = []; accessors = []
def add_view(data, target=None):
    while len(blob) % 4: blob.append(0)
    off = len(blob); blob.extend(data); v = {'buffer': 0, 'byteOffset': off, 'byteLength': len(data)}
    if target: v['target'] = target
    views.append(v); return len(views) - 1
def accessor(arr, ctype, atype, target=None, minmax=False):
    dt = {5126: np.float32, 5125: np.uint32, 5123: np.uint16, 5121: np.uint8}[ctype]
    a = np.ascontiguousarray(arr).astype(dt); vi = add_view(a.tobytes(), target)
    ac = {'bufferView': vi, 'componentType': ctype, 'count': int(a.shape[0]), 'type': atype}
    if minmax: ac['min'] = [float(x) for x in np.atleast_1d(a.min(0))]; ac['max'] = [float(x) for x in np.atleast_1d(a.max(0))]
    accessors.append(ac); return len(accessors) - 1
def prim(p, material, morph=False):
    Wn = p['W'] / np.maximum(p['W'].sum(1, keepdims=True), 1e-9); Jn = np.where(Wn > 0, p['J'], 0)
    at = {'POSITION': accessor(p['P'], 5126, 'VEC3', 34962, True), 'NORMAL': accessor(p['N'], 5126, 'VEC3', 34962),
          'TEXCOORD_0': accessor(p['UV'], 5126, 'VEC2', 34962), 'JOINTS_0': accessor(Jn, 5121, 'VEC4', 34962), 'WEIGHTS_0': accessor(Wn, 5126, 'VEC4', 34962)}
    if p['T'] is not None: at['TANGENT'] = accessor(p['T'], 5126, 'VEC4', 34962)
    out = {'attributes': at, 'indices': accessor(p['F'].ravel(), 5123 if len(p['P']) < 65536 else 5125, 'SCALAR', 34963), 'material': material}
    if morph: out['targets'] = [{'POSITION': accessor(p['D'], 5126, 'VEC3', 34962, True), 'NORMAL': accessor(p['DN'], 5126, 'VEC3', 34962)}]
    return out
img_views = [add_view(b) for b in IMGS]
materials = [
    {'name': 'SharkSkin', 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0.0, 'roughnessFactor': 0.36},
     'normalTexture': {'index': 1}, 'doubleSided': True},
    {'name': 'SharkEye', 'pbrMetallicRoughness': {'baseColorFactor': [0.012, 0.012, 0.014, 1], 'metallicFactor': 0.0, 'roughnessFactor': 0.22},
     'normalTexture': {'index': 2}},
    {'name': 'MouthInside', 'pbrMetallicRoughness': {'baseColorFactor': [0.07, 0.008, 0.013, 1], 'metallicFactor': 0.0, 'roughnessFactor': 0.85}, 'doubleSided': True},
]
# one primitive for the body, teeth and gums (same material), so the jaw is a single morph target
skin_part = {k: np.concatenate([body[k], gums[k]]) for k in ('P', 'N', 'T', 'UV', 'J', 'W', 'D', 'DN')}
skin_part['F'] = np.concatenate([body['F'], gums['F'] + len(body['P'])])
meshes = [{'name': 'SharkBody', 'primitives': [prim(skin_part, 0, True), prim(lining, 2, True)], 'weights': [0.0], 'extras': {'targetNames': ['mouthOpen']}},
          {'name': 'SharkEyes', 'primitives': [prim(eyes, 1)]}]
nodes = []; world = {b[0]: np.asarray(b[2], float) for b in BONES}
for name, parent, pos in BONES: nodes.append({'name': name, 'translation': [float(x) for x in world[name] - (world[parent] if parent else 0)]})
for i, (name, parent, pos) in enumerate(BONES):
    kids = [j for j, b in enumerate(BONES) if b[1] == name]
    if kids: nodes[i]['children'] = kids
ibm = np.stack([np.array([[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [-world[b[0]][0], -world[b[0]][1], -world[b[0]][2], 1]], np.float32).ravel() for b in BONES])
skin = {'joints': list(range(len(BONES))), 'inverseBindMatrices': accessor(ibm, 5126, 'MAT4'), 'skeleton': 0}
mesh_nodes = []
for k, m in enumerate(meshes): nodes.append({'name': m['name'], 'mesh': k, 'skin': 0}); mesh_nodes.append(len(nodes) - 1)
anims = []
for c in CLIPS:
    tin = accessor(c['times'].astype(np.float32), 5126, 'SCALAR', minmax=True); samplers, channels = [], []
    def chan(out, node, path, atype):
        samplers.append({'input': tin, 'output': accessor(out, 5126, atype), 'interpolation': 'LINEAR'}); channels.append({'sampler': len(samplers) - 1, 'target': {'node': node, 'path': path}})
    for b, (name, _, _) in enumerate(BONES):
        q = c['rot'][name]
        if not np.allclose(q, [0, 0, 0, 1], atol=1e-6): chan(q, b, 'rotation', 'VEC4')
    chan(c['tr'] + world['Root'], 0, 'translation', 'VEC3')
    chan(c['mouth'].astype(np.float32), mesh_nodes[0], 'weights', 'SCALAR')
    anims.append({'name': c['name'], 'samplers': samplers, 'channels': channels})
gltf = {'asset': {'version': '2.0', 'generator': 'PokeMath great white rig (tools/shark/rig_great_white.py)',
                  'copyright': '"Shark low poly" by Agher (fab.com/listings/6b300cce-72fc-4951-a4c2-38057920e805); slimmed, skeleton, opening jaw and animations added for Jonah\'s PokeMath app'},
        'scene': 0, 'scenes': [{'name': 'Shark', 'nodes': [0] + mesh_nodes}], 'nodes': nodes, 'meshes': meshes, 'skins': [skin], 'materials': materials,
        'textures': [{'source': i, 'sampler': 0} for i in range(3)], 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 10497, 'wrapT': 10497}],
        'images': [{'bufferView': v, 'mimeType': 'image/jpeg'} for v in img_views], 'animations': anims, 'accessors': accessors, 'bufferViews': views}
while len(blob) % 4: blob.append(0)
gltf['buffers'] = [{'byteLength': len(blob)}]
js = json.dumps(gltf, separators=(',', ':')).encode()
while len(js) % 4: js += b' '
glb = b'glTF' + struct.pack('<II', 2, 12 + 8 + len(js) + 8 + len(blob)) + struct.pack('<I', len(js)) + b'JSON' + js + struct.pack('<I', len(blob)) + b'BIN\x00' + bytes(blob)
open(OUT, 'wb').write(glb)
print(f'wrote {OUT}: {len(glb)/1e6:.2f} MB; tris {sum(len(p["F"]) for p in PRIMS)}; jaw verts {(Wj > .01).sum()} + gum {(Wg > 0).sum()}; fin verts {(fw > .02).sum()}; images kB {[len(b)//1000 for b in IMGS]}')
print('bones', {b[0]: np.round(b[2], 3).tolist() for b in BONES})
