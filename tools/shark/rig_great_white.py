"""Rig the great white shark for Jonah's app: a bone chain, a lower jaw that opens (morph target) and the
same eleven animations as before (Shark_Idle, Shark_Swim and nine tricks).

Source: "Shark low poly" by Agher, free on Fab/Sketchfab (https://www.fab.com/listings/6b300cce-72fc-4951-a4c2-38057920e805),
chosen by Jonah's dad (130,640 triangles, no skeleton). It is first slimmed with meshoptimizer's gltfpack, which keeps the look:
    npx gltfpack -i scene.gltf -o shark_lod.glb -si 0.2 -noq -kn -km
then:
    python3 rig_great_white.py shark_lod.glb ../../assets/shark.glb [--realistic] [--chunky=0.1] [--big-head=0.1]
By default the skin is repainted in a clean cartoon style (Jonah's dad's reference picture): smooth matte grey back,
a crisp white belly line that sweeps up under the eye, dark-red mouth, white teeth, glossy black eyes with a shine
that blink. --realistic keeps the downloaded painting. --chunky thickens the body and --big-head enlarges the head.
"""
import io, json, math, struct, sys
import numpy as np
from PIL import Image
from scipy.spatial.transform import Rotation as Rot
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

SRC, OUT = sys.argv[1], sys.argv[2]
CLEAN = '--realistic' not in sys.argv
def arg(name, default=0.0): return float(next((a.split('=', 1)[1] for a in sys.argv if a.startswith('--' + name + '=')), default))
BIG_HEAD, CHUNKY = arg('big-head'), arg('chunky')
REST_GRIN = 0.12 if CLEAN else 0.0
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

# ------------------------------------------------------------------ a smoother skin (clean style)
# The downloaded body is only ~2,750 triangles, which shows as lumps up close. One step of Loop subdivision
# (4x the triangles, positions smoothed on the welded surface, texture coordinates split along their seams)
# gives a smooth, sculpted-looking body. The model's own teeth are dropped here; new ones are made below.
def loop_subdivide(P, UV, F, N0):
    key = np.round(P, 6); uniq, wid = np.unique(key, axis=0, return_inverse=True); wid = wid.ravel(); nW = len(uniq)
    WP = np.zeros((nW, 3)); np.add.at(WP, wid, P); WP /= np.bincount(wid, minlength=nW)[:, None]
    WF = wid[F]; E = np.sort(np.concatenate([WF[:, [0, 1]], WF[:, [1, 2]], WF[:, [2, 0]]]), axis=1)
    opp = np.concatenate([WF[:, 2], WF[:, 0], WF[:, 1]]); ek = E[:, 0] * nW + E[:, 1]
    uk, einv, ecount = np.unique(ek, return_inverse=True, return_counts=True); ea, eb = uk // nW, uk % nW
    so = np.zeros((len(uk), 3)); np.add.at(so, einv, WP[opp])
    inner_e = ecount == 2
    EP = np.where(inner_e[:, None], 3 / 8 * (WP[ea] + WP[eb]) + 1 / 8 * so, 0.5 * (WP[ea] + WP[eb]))
    ns = np.zeros_like(WP); val = np.zeros(nW); np.add.at(ns, ea, WP[eb]); np.add.at(ns, eb, WP[ea]); np.add.at(val, ea, 1); np.add.at(val, eb, 1)
    bs = np.zeros_like(WP); bc = np.zeros(nW); be = ~inner_e
    np.add.at(bs, ea[be], WP[eb[be]]); np.add.at(bs, eb[be], WP[ea[be]]); np.add.at(bc, ea[be], 1); np.add.at(bc, eb[be], 1)
    beta = np.where(val > 3, 3 / (8 * np.maximum(val, 1)), 3 / 16)
    VP = (1 - val * beta)[:, None] * WP + beta[:, None] * ns
    VP = np.where((bc == 2)[:, None], 0.75 * WP + 0.125 * bs, np.where((bc > 0)[:, None], WP, VP))
    eid = {int(k): i for i, k in enumerate(uk)}
    newP = list(VP[wid]); newUV = list(UV); newN0 = list(N0); mid = {}; out = []
    def m(a, b):
        k = (min(a, b), max(a, b))
        if k not in mid:
            wa, wb = sorted((wid[a], wid[b])); mid[k] = len(newP); newP.append(EP[eid[wa * nW + wb]]); newUV.append((UV[a] + UV[b]) / 2); newN0.append(N0[a] + N0[b])
        return mid[k]
    for a, b, c in F:
        ab, bc_, ca = m(a, b), m(b, c), m(c, a); out += [[a, ab, ca], [ab, b, bc_], [ca, bc_, c], [ab, bc_, ca]]
    P2, UV2, F2 = np.array(newP), np.array(newUV), np.array(out)
    key2 = np.round(P2, 6); _, w2 = np.unique(key2, axis=0, return_inverse=True); w2 = w2.ravel()   # smooth normals on the welded surface
    fn = np.cross(P2[F2[:, 1]] - P2[F2[:, 0]], P2[F2[:, 2]] - P2[F2[:, 0]]); WN = np.zeros((w2.max() + 1, 3))
    for k in range(3): np.add.at(WN, w2[F2[:, k]], fn)
    N2 = WN[w2]; N2 /= np.maximum(np.linalg.norm(N2, axis=1, keepdims=True), 1e-12)
    N2 *= np.where(np.sum(N2 * np.array(newN0), 1) < 0, -1.0, 1.0)[:, None]   # some source triangles are wound the other way: follow the original normals
    keep = np.unique(F2); remap = -np.ones(len(P2), int); remap[keep] = np.arange(len(keep))   # drop points no triangle uses
    return P2[keep], N2[keep], UV2[keep], remap[F2]
if CLEAN:
    _lab = components(body['P'], body['F']); _main = np.bincount(_lab).argmax(); _fm = _lab[body['F'][:, 0]] == _main
    _P, _N, _UV, _F = loop_subdivide(body['P'], body['UV'], body['F'][_fm], body['N'])
    body = dict(P=_P, N=_N, T=None, UV=_UV, F=_F, mat=body['mat'])
    PRIMS[0] = body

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
def sphere(c, r, nu=28, nv=18):
    th = np.linspace(0, np.pi, nv); ph = np.linspace(0, 2 * np.pi, nu, endpoint=False)
    T, Ph = np.meshgrid(th, ph, indexing='ij'); N = np.stack([np.sin(T) * np.cos(Ph), np.cos(T), np.sin(T) * np.sin(Ph)], -1).reshape(-1, 3)
    F = []
    for i in range(nv - 1):
        for j in range(nu):
            a, b, cc, d = i * nu + j, i * nu + (j + 1) % nu, (i + 1) * nu + j, (i + 1) * nu + (j + 1) % nu
            F += [[a, b, cc], [b, d, cc]]
    return np.asarray(c) + N * r, N, np.array(F)
def sphere(c, r, nu=24, nv=16):
    th = np.linspace(0, np.pi, nv); ph = np.linspace(0, 2 * np.pi, nu, endpoint=False)
    T, Ph = np.meshgrid(th, ph, indexing='ij'); N = np.stack([np.sin(T) * np.cos(Ph), np.cos(T), np.sin(T) * np.sin(Ph)], -1).reshape(-1, 3)
    F = []
    for i in range(nv - 1):
        for j in range(nu):
            a, b, cc, d = i * nu + j, i * nu + (j + 1) % nu, (i + 1) * nu + j, (i + 1) * nu + (j + 1) % nu
            F += [[a, b, cc], [b, d, cc]]
    return np.asarray(c) + N * r, N, np.array(F)
EYE_PARTS = []
for side, name in ((1, 'EyeL'), (-1, 'EyeR')):
    m = np.sign(eyes['P'][:, 0]) == side; c0 = eyes['P'][m].mean(0); R = (eyes['P'][m].max(0) - eyes['P'][m].min(0)).max() / 2
    BONES[BI[name]] = (name, 'Head', c0)
    if not CLEAN: continue
    eyes['P'][m] = c0 + (eyes['P'][m] - c0) * 0.9 - np.array([side, 0, 0]) * R * 0.12   # a little smaller and set into the head
    d = np.array([side * 0.62, 0.62, 0.48]); d /= np.linalg.norm(d)
    P_, N_, F_ = sphere(c0 + d * R * 0.82 - np.array([side, 0, 0]) * R * 0.12, R * 0.22)
    EYE_PARTS.append(dict(P=P_, N=N_, T=None, UV=np.zeros((len(P_), 2)), F=F_, part='shine', bone=name))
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
for p in EYE_PARTS:          # each eye hangs on its own bone, so it can blink
    p['J'] = np.zeros((len(p['P']), 4), int); p['J'][:, 0] = BI[p['bone']]; p['W'] = np.zeros((len(p['P']), 4)); p['W'][:, 0] = 1
if CLEAN:
    for side, name in ((1, 'EyeL'), (-1, 'EyeR')):
        m = np.sign(eyes['P'][:, 0]) == side; eyes['J'][m] = 0; eyes['J'][m, 0] = BI[name]; eyes['W'][m] = 0; eyes['W'][m, 0] = 1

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
def eyes_scale(k): return {'EyeL': {'s': (1, k, 1)}, 'EyeR': {'s': (1, k, 1)}} if CLEAN else {}   # the eyes blink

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
# The clean cartoon skin is painted from the shark's shape, not from the downloaded painting: for every texel of the
# body we find the point of the shark it belongs to (rasterising the triangles in texture space), then colour it:
# white below a belly line that sweeps up under the eye, matte grey above (a little darker on the back), grey fins.
# Fine dark marks of the original (gill slits, nostrils) are kept, and its mouth colours become a dark red.
# the grin's lips (y as a function of z along the side of the head) and where it starts and ends
GRIN_Z = (0.705, 0.925)
def lip_up(z): return np.interp(z, [0.705, 0.73, 0.77, 0.82, 0.87, 0.925], [-0.056, -0.071, -0.079, -0.081, -0.079, -0.073])
def lip_low(z): return np.interp(z, [0.705, 0.73, 0.77, 0.82, 0.86, 0.89, 0.925], [-0.060, -0.099, -0.125, -0.136, -0.132, -0.118, -0.098])
def bake_clean(P, N, UV, F, orig, size=2048):
    H = W = size; pos = np.zeros((H, W, 3), np.float32); nor = np.zeros((H, W, 3), np.float32); hit = np.zeros((H, W), bool)
    uvp = UV * [W, H] - 0.5
    for f in F:
        A, B, C = uvp[f]; x0, y0 = np.floor(np.minimum(np.minimum(A, B), C)).astype(int); x1, y1 = np.ceil(np.maximum(np.maximum(A, B), C)).astype(int)
        x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, W - 1), min(y1, H - 1)
        if x1 < x0 or y1 < y0: continue
        yy, xx = np.mgrid[y0:y1 + 1, x0:x1 + 1]; v0 = B - A; v1 = C - A; den = v0[0] * v1[1] - v1[0] * v0[1]
        if abs(den) < 1e-12: continue
        px = xx - A[0]; py = yy - A[1]; l1 = (px * v1[1] - v1[0] * py) / den; l2 = (v0[0] * py - px * v0[1]) / den; l0 = 1 - l1 - l2
        ins = (l0 >= -0.02) & (l1 >= -0.02) & (l2 >= -0.02)
        if not ins.any(): continue
        bc = np.stack([l0[ins], l1[ins], l2[ins]], -1)
        pos[yy[ins], xx[ins]] = bc @ P[f]; nor[yy[ins], xx[ins]] = bc @ N[f]; hit[yy[ins], xx[ins]] = True
    x, y, z = pos[..., 0], pos[..., 1], pos[..., 2]
    yc = np.interp(z, [-1.25, -0.85, -0.65, -0.35, -0.05, 0.25, 0.55, 0.75, 1.0], [-0.06, -0.07, -0.065, -0.056, -0.05, -0.06, -0.054, -0.04, -0.01])
    th = np.arctan2(y - yc, np.abs(x) + 1e-6)
    th0 = np.interp(z, [-1.25, -0.85, -0.5, 0.0, 0.4, 0.62, 0.8, 0.92, 1.0], [-0.85, -0.8, -0.72, -0.58, -0.38, -0.08, -0.02, -0.06, -0.12]) + 0.025 * np.sin(z * 9)
    white = 1 - smooth(-0.025, 0.025, th - th0)
    half_w = np.interp(z, [-0.9, -0.6, -0.3, 0.0, 0.3, 0.6, 0.9], [0.06, 0.1, 0.15, 0.17, 0.175, 0.15, 0.08])
    fin = np.maximum(smooth(-0.005, 0.025, np.abs(x) - half_w) * (z > -0.15) * (z < 0.5), smooth(-0.86, -0.92, z))   # pectoral fins and the tail
    white = white * (1 - fin)
    up = np.clip((th - th0) / (np.pi / 2 - th0 + 1e-6), 0, 1)
    grey = np.array([116, 130, 146]) * (1 - up[..., None]) + np.array([72, 86, 103]) * up[..., None]
    col = grey * (1 - white[..., None]) + np.array([238, 238, 232]) * white[..., None]
    o = np.asarray(orig.resize((W, H), Image.LANCZOS)).astype(float) / 255
    lum = o @ [0.3, 0.59, 0.11]
    from scipy.ndimage import gaussian_filter, distance_transform_edt
    ratio = lum / np.maximum(gaussian_filter(lum, 7), 1e-3)
    mark = np.clip((0.78 - ratio) / 0.3, 0, 1) * (lum < 0.45) * (z > 0.8)              # nostrils only
    col = col * (1 - 0.55 * mark[..., None])
    side = np.abs(x) > 0.045
    # five gill slits behind the head: a dark groove, a soft shadow in front, a light edge behind
    for zi in (0.556, 0.527, 0.498, 0.469, 0.44):
        yt, yb = -0.012 - (0.556 - zi) * 0.2, -0.14 + (0.556 - zi) * 0.12; u = np.clip((yt - y) / (yt - yb), 0, 1)
        on = side & (y < yt) & (y > yb); taper = np.clip(np.sin(np.pi * u), 0, 1) ** 0.6 * on
        zs = zi - 0.014 * u ** 1.4; dz = z - zs
        col = col * (1 - 0.55 * np.exp(-(dz / 0.0026) ** 2) * taper)[..., None] * (1 - 0.18 * np.exp(-((dz - 0.006) / 0.004) ** 2) * taper)[..., None]
        col = col * (1 + 0.10 * np.exp(-((dz + 0.0055) / 0.0024) ** 2) * taper)[..., None]
    # a soft socket around each eye and a crease at the corners of the mouth
    for sg in (1, -1):
        ec = np.array([sg * 0.092, -0.014, 0.75]); d = np.linalg.norm(pos - ec, axis=-1)
        col = col * (1 - 0.28 * np.exp(-((d - 0.03) / 0.012) ** 2) * (np.sign(x) == sg))[..., None]
        cc = np.array([sg * 0.1, -0.058, 0.706]); d = np.linalg.norm(pos - cc, axis=-1)
        col = col * (1 - 0.35 * np.exp(-(d / 0.013) ** 2) * (np.sign(x) == sg))[..., None]
    # subtle mottling on the grey so it reads as skin, not plastic
    nz = (np.sin(x * 61 + y * 23) + np.sin(y * 47 - z * 31 + 1.3) + np.sin(z * 83 + x * 17 + 2.1) + 0.6 * np.sin(z * 190 + y * 140)) / 3.6
    col = col * (1 + 0.045 * nz * (1 - 0.7 * white))[..., None]
    red = np.clip((o[..., 0] - np.maximum(o[..., 1], o[..., 2]) - 0.12) / 0.25, 0, 1); dark = o.max(-1) < 0.1
    mouth = np.clip(red + dark, 0, 1)
    col = col * (1 - mouth[..., None]) + (np.array([60, 14, 22]) * (1 - dark[..., None]) + np.array([40, 10, 16]) * dark[..., None]) * mouth[..., None]
    # the grin: a wide dark-red mouth from below the eye (corner curled up into a smile) to under the snout
    yu, yl = lip_up(z), lip_low(z); inside = (z > GRIN_Z[0]) & (z < GRIN_Z[1]) & (y < yu) & (y > yl)
    edge = np.minimum(yu - y, y - yl); soft = smooth(0.0, 0.0022, edge) * inside
    t = np.clip((yu - y) / np.maximum(yu - yl, 1e-4), 0, 1)[..., None]
    grin = np.array([48, 9, 15]) * (1 - t) + np.array([92, 22, 32]) * t        # darker under the upper teeth, like a shadow
    grin = grin * (1 - 0.5 * smooth(0.2, 0.8, nor[..., 1]))[..., None]   # surfaces facing up inside the mouth stay in shadow
    grin = grin * (0.45 + 0.55 * smooth(0.70, 0.80, z))[..., None]                 # and it gets darker towards the throat
    col = col * (1 - soft[..., None]) + grin * soft[..., None]
    _, idx = distance_transform_edt(~hit, return_indices=True)               # fill around the islands so seams don't show
    col = col[idx[0], idx[1]]
    # roughness: satin skin, but no shine at all inside the mouth (a shiny dark surface would look grey)
    rough = np.clip(0.62 + 0.38 * np.maximum(soft, mouth), 0, 1)[idx[0], idx[1]]
    mr = np.zeros((H, W, 3), np.uint8); mr[..., 1] = (rough * 255).astype(np.uint8)
    return Image.fromarray(col.clip(0, 255).astype(np.uint8)), Image.fromarray(mr).resize((512, 512), Image.BILINEAR), (pos, nor, hit)
skin_tex = tex_of(body['mat'], 'baseColorTexture')
skin_f = body['F'][body_lab[body['F'][:, 0]] == main]
if CLEAN: skin_img, rough_img, SURF = bake_clean(body['P'], body['N'], body['UV'], skin_f, skin_tex)

# white 3D teeth along both lips of the grin, standing on the skin: upper ones hang down, lower ones point up
TEETH = None
if CLEAN:
    from scipy.spatial import cKDTree
    sp, sn, sh = SURF; SP = sp[sh].astype(float); SN = sn[sh].astype(float); SN /= np.maximum(np.linalg.norm(SN, axis=1, keepdims=True), 1e-9)
    def surf(match, score):
        m = match(SP)
        if not m.any(): return None
        k = np.where(m)[0][np.argmax(score(SP[m]))]; return SP[k], SN[k]
    def side_pt(sg, y, z, tol=0.004): return surf(lambda Q: (np.sign(Q[:, 0]) == sg) & (np.abs(Q[:, 1] - y) < tol) & (np.abs(Q[:, 2] - z) < tol), lambda Q: np.abs(Q[:, 0]))
    def front_pt(x, y, tol=0.004): return surf(lambda Q: (np.abs(Q[:, 0] - x) < tol) & (np.abs(Q[:, 1] - y) < tol), lambda Q: Q[:, 2])
    def tooth(b, n, down, h, half_w=1.0):
        d = np.array([0.0, -1.0 if down else 1.0, 0.0]); d = d - (d @ n) * n; d /= np.linalg.norm(d); tc = np.cross(n, d); tc /= np.linalg.norm(tc)
        w, th = min(0.36 * h, half_w), 0.16 * h; base_c = b + n * 0.0012; tip = base_c + d * h + n * 0.0025
        ctr = base_c + n * th * 0.5
        ring = [ctr + tc * w * math.cos(a) + n * th * 0.5 * math.sin(a) for a in np.linspace(0, 2 * math.pi, 9)[:-1]]
        tris = [(tip, ring[i], ring[(i + 1) % 8]) for i in range(8)] + [(ctr, ring[(i + 1) % 8], ring[i]) for i in range(8)]
        P_, N_ = [], []
        for t3 in tris:
            fn = np.cross(t3[1] - t3[0], t3[2] - t3[0]); fn /= max(np.linalg.norm(fn), 1e-12)
            if fn @ (np.mean(t3, 0) - (base_c + d * h * 0.3)) < 0: t3 = (t3[0], t3[2], t3[1]); fn = -fn
            P_ += list(t3); N_ += [fn] * 3
        return np.array(P_), np.array(N_)
    parts_p, parts_n, lower = [], [], []
    def add(pt, down, h, half_w=1.0):
        if pt is None: return
        P_, N_ = tooth(pt[0], pt[1], down, h, half_w); parts_p.append(P_); parts_n.append(N_); lower.append(np.full(len(P_), 0.0 if down else 1.0))
    for sg in (1, -1):
        zs = np.linspace(0.728, 0.89, 13); hw = (zs[1] - zs[0]) * 0.55
        for k, zz in enumerate(zs): add(side_pt(sg, lip_up(zz) - 0.0012, zz), True, 0.025 * (0.5 + 0.5 * math.sin(math.pi * (k + 1) / (len(zs) + 1))), hw)
        zs = np.linspace(0.738, 0.862, 10); hw = (zs[1] - zs[0]) * 0.55
        for k, zz in enumerate(zs): add(side_pt(sg, lip_low(zz) + 0.0012, zz), False, 0.019 * (0.55 + 0.45 * math.sin(math.pi * (k + 1) / (len(zs) + 1))), hw)
    TP = np.vstack(parts_p); TN = np.vstack(parts_n); TL = np.concatenate(lower)
    TEETH = dict(P=TP, N=TN, T=None, UV=np.zeros((len(TP), 2)), F=np.arange(len(TP)).reshape(-1, 3))
    TEETH['D'], TEETH['DN'] = jaw_open(TP, TN, TL * smooth(0.64, 0.77, TP[:, 2]))
    TEETH['J'], TEETH['W'] = chain_weights(TP[:, 2])
    print('teeth', len(parts_p))
IMGS = [jpeg(skin_img if CLEAN else skin_tex, 2048, 88),
        jpeg(tex_of(body['mat'], 'normalTexture'), 1024, 92), jpeg(tex_of(eyes['mat'], 'normalTexture'), 256, 92)]
MIMES = ['image/jpeg'] * 3
if CLEAN:
    _b = io.BytesIO(); rough_img.save(_b, 'PNG', optimize=True); IMGS.append(_b.getvalue()); MIMES.append('image/png')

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
    {'name': 'SharkSkin', 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0.0, 'roughnessFactor': 1.0 if CLEAN else 0.36,
                                                   **({'metallicRoughnessTexture': {'index': 3}} if CLEAN else {})},
     'normalTexture': {'index': 1, 'scale': 0.3 if CLEAN else 1.0}, 'doubleSided': True},
    {'name': 'SharkEye', 'pbrMetallicRoughness': {'baseColorFactor': [0.012, 0.012, 0.014, 1], 'metallicFactor': 0.0, 'roughnessFactor': 0.12 if CLEAN else 0.22},
     'normalTexture': {'index': 2}},
    {'name': 'MouthInside', 'pbrMetallicRoughness': {'baseColorFactor': [0.035, 0.004, 0.007, 1], 'metallicFactor': 0.0, 'roughnessFactor': 1.0}, 'doubleSided': True},
    {'name': 'Teeth', 'pbrMetallicRoughness': {'baseColorFactor': [0.92, 0.91, 0.86, 1], 'metallicFactor': 0.0, 'roughnessFactor': 0.35}},
    {'name': 'Gums', 'pbrMetallicRoughness': {'baseColorFactor': [0.30, 0.03, 0.05, 1], 'metallicFactor': 0.0, 'roughnessFactor': 0.6}},
    {'name': 'EyeShine', 'pbrMetallicRoughness': {'baseColorFactor': [1, 1, 1, 1], 'metallicFactor': 0.0, 'roughnessFactor': 0.5}, 'emissiveFactor': [1, 1, 1]},
]
def merge_parts(parts):
    out = {k: np.concatenate([p[k] for p in parts]) for k in ('P', 'N', 'UV', 'J', 'W')}; out['T'] = None; off = 0; F = []
    for p in parts: F.append(p['F'] + off); off += len(p['P'])
    out['F'] = np.concatenate(F); return out
# optional shape changes: a thicker body (--chunky) and a bigger head (--big-head), fading in and out smoothly
if BIG_HEAD or CHUNKY:
    HC = np.array([0.0, -0.05, 0.30])
    def warp(P):
        P = P.copy(); z = P[:, 2]
        t = 1 + CHUNKY * smooth(-1.0, -0.6, z) * (1 - 0.5 * smooth(0.85, 1.0, z))
        yc = np.interp(z, [-1.25, -0.85, -0.35, 0.25, 0.75, 1.0], [-0.06, -0.07, -0.056, -0.06, -0.04, -0.01])
        P[:, 0] *= t; P[:, 1] = yc + (P[:, 1] - yc) * t
        f = 1 + BIG_HEAD * smooth(0.30, 0.72, P[:, 2]); return HC + (P - HC) * f[:, None]
    for p in [body, gums, lining, eyes] + EYE_PARTS + ([TEETH] if TEETH else []):
        P0 = p['P']
        if 'D' in p: P1 = warp(P0 + p['D']); p['P'] = warp(P0); p['D'] = P1 - p['P']
        else: p['P'] = warp(P0)
    BONES = [(n, par, warp(np.asarray(pos, float)[None])[0]) for n, par, pos in BONES]
else:
    def warp(P): return P
# where things to wear go (in the app's loader): the top of the head between the eyes and the gills, and the
# body's cross-section just behind the gills, measured on the skin and moved with any shape change
ANCHORS = {}
if CLEAN:
    zt = 0.66; m = (np.abs(SP[:, 0]) < 0.008) & (np.abs(SP[:, 2] - zt) < 0.004); k = np.where(m)[0][np.argmax(SP[m, 1])]
    top, tn = warp(SP[k][None])[0], SN[k]
    zc = 0.45; mm = (body_lab == main) & (np.abs(body['P'][:, 2] - zc) < 0.025) & (np.abs(body['P'][:, 0]) < 0.2)
    Q = body['P'][mm]; xm, y0, y1 = np.abs(Q[:, 0]).max(), Q[:, 1].min(), Q[:, 1].max()
    ANCHORS = {'headTop': [round(float(v), 4) for v in top], 'headTilt': round(float(math.atan2(tn[2], tn[1])), 3),
               'collar': {'y': round(float((y0 + y1) / 2), 4), 'z': round(float(Q[:, 2].mean()), 4), 'rx': round(float(xm), 4), 'ry': round(float((y1 - y0) / 2), 4)}}
    print('anchors', ANCHORS)
def subset(p, fmask):
    F = p['F'][fmask]; keep = np.unique(F); remap = -np.ones(len(p['P']), int); remap[keep] = np.arange(len(keep))
    out = {k: (p[k][keep] if p.get(k) is not None else None) for k in ('P', 'N', 'T', 'UV', 'J', 'W', 'D', 'DN')}; out['F'] = remap[F]; return out
fmain = body_lab[body['F'][:, 0]] == main
if CLEAN:   # skin, teeth and gums as separate parts with their own colours; all three open with the jaw
    parts = [prim(subset(body, fmain), 0, True), prim(TEETH, 3, True), prim(lining, 2, True)]   # the model's own teeth and gums are replaced
else:       # the downloaded painting colours everything
    skin_part = {k: np.concatenate([body[k], gums[k]]) for k in ('P', 'N', 'T', 'UV', 'J', 'W', 'D', 'DN')}
    skin_part['F'] = np.concatenate([body['F'], gums['F'] + len(body['P'])]); parts = [prim(skin_part, 0, True), prim(lining, 2, True)]
meshes = [{'name': 'SharkBody', 'primitives': parts, 'weights': [0.0], 'extras': {'targetNames': ['mouthOpen']}},
          {'name': 'SharkEyes', 'primitives': [prim(eyes, 1)] + ([prim(merge_parts(EYE_PARTS), 5)] if EYE_PARTS else [])}]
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
    for name, sv in c['sc'].items():          # eye blinks
        if not np.allclose(sv, 1): chan(sv, BI[name], 'scale', 'VEC3')
    chan(c['tr'] + world['Root'], 0, 'translation', 'VEC3')
    m = c['mouth'].astype(np.float32)
    if CLEAN and c['name'] in ('Shark_Idle', 'Shark_Swim'): m = np.maximum(m, REST_GRIN)   # a friendly resting grin
    chan(m, mesh_nodes[0], 'weights', 'SCALAR')
    anims.append({'name': c['name'], 'samplers': samplers, 'channels': channels})
gltf = {'asset': {'version': '2.0', 'generator': 'PokeMath great white rig (tools/shark/rig_great_white.py)',
                  **({'extras': {'anchors': ANCHORS}} if ANCHORS else {}),
                  'copyright': '"Shark low poly" by Agher (fab.com/listings/6b300cce-72fc-4951-a4c2-38057920e805); slimmed, skeleton, opening jaw and animations added for Jonah\'s PokeMath app'},
        'scene': 0, 'scenes': [{'name': 'Shark', 'nodes': [0] + mesh_nodes}], 'nodes': nodes, 'meshes': meshes, 'skins': [skin], 'materials': materials,
        'textures': [{'source': i, 'sampler': 0} for i in range(len(IMGS))], 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 10497, 'wrapT': 10497}],
        'images': [{'bufferView': v, 'mimeType': mt} for v, mt in zip(img_views, MIMES)], 'animations': anims, 'accessors': accessors, 'bufferViews': views}
while len(blob) % 4: blob.append(0)
gltf['buffers'] = [{'byteLength': len(blob)}]
js = json.dumps(gltf, separators=(',', ':')).encode()
while len(js) % 4: js += b' '
glb = b'glTF' + struct.pack('<II', 2, 12 + 8 + len(js) + 8 + len(blob)) + struct.pack('<I', len(js)) + b'JSON' + js + struct.pack('<I', len(blob)) + b'BIN\x00' + bytes(blob)
open(OUT, 'wb').write(glb)
print(f'wrote {OUT}: {len(glb)/1e6:.2f} MB; tris {sum(len(p["F"]) for p in PRIMS)}; jaw verts {(Wj > .01).sum()} + gum {(Wg > 0).sum()}; fin verts {(fw > .02).sum()}; images kB {[len(b)//1000 for b in IMGS]}')
print('bones', {b[0]: np.round(b[2], 3).tolist() for b in BONES})
