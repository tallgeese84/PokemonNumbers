"""Rig a killer whale for Jonah's app: a bone chain, a lower jaw that opens (morph target "mouthOpen") with a pink
mouth inside and rows of teeth, and the same eleven animations as Buddy's other sea animals (Buddy_Idle, Buddy_Swim
and nine tricks), with an up-and-down tail beat because whales swim that way.

Sources (both CC BY 4.0, chosen by Jonah's dad):
  a: "Killer Whale" by Trouvaille / Abner Wu (sketchfab.com/dashdu), https://skfb.ly/6SI7C
  b: "Low poly Killer Whale (Orca)" by ButterStudio / milaggp (sketchfab.com/milaggp), https://skfb.ly/o9NtU
First made into a .glb with meshoptimizer's gltfpack (b is also slimmed from 233,472 to ~23,000 triangles):
    npx gltfpack -i a/scene.gltf -o orca_a.glb -noq -kn -km
    npx gltfpack -i b/scene.gltf -o orca_b.glb -si 0.1 -noq -kn -km
then:
    python3 rig_orca.py a orca_a.glb ../../assets/orca.glb
    python3 rig_orca.py b orca_b.glb ../../assets/orca2.glb
"""
import io, json, math, struct, sys
import numpy as np
from PIL import Image
from scipy.spatial.transform import Rotation as Rot
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

MODEL, SRC, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
CREDIT = {'a': '"Killer Whale" by Trouvaille (Abner Wu, sketchfab.com/dashdu), CC BY 4.0, https://skfb.ly/6SI7C',
          'b': '"Low poly Killer Whale (Orca)" by ButterStudio (milaggp, sketchfab.com/milaggp), CC BY 4.0, https://skfb.ly/o9NtU'}[MODEL]
def smooth(a, b, x):
    x = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)

# ------------------------------------------------------------------ read the model, bake node transforms
raw = open(SRC, 'rb').read(); n = struct.unpack('<I', raw[12:16])[0]; G = json.loads(raw[20:20 + n]); BIN = raw[20 + n + 8:]
def acc(i):
    a = G['accessors'][i]; bv = G['bufferViews'][a['bufferView']]; o = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    comp = {'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'SCALAR': 1}[a['type']]
    dt = np.dtype({5126: np.float32, 5125: np.uint32, 5123: np.uint16, 5121: np.uint8}[a['componentType']])
    stride = bv.get('byteStride', comp * dt.itemsize)
    rows = np.frombuffer(BIN, np.uint8, count=stride * (a['count'] - 1) + comp * dt.itemsize, offset=o)
    rows = np.lib.stride_tricks.as_strided(rows, (a['count'], comp * dt.itemsize), (stride, 1))
    x = np.frombuffer(np.ascontiguousarray(rows).tobytes(), dt).reshape(a['count'], comp)
    if a.get('normalized') and dt.kind in 'ui': return x / np.iinfo(dt).max
    return x.astype(np.float64) if dt.kind == 'f' else x.astype(np.int64)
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
PARTS = []
def walk(i, M):
    nd = G['nodes'][i]; W = M @ local(nd)
    if 'mesh' in nd:
        for p in G['meshes'][nd['mesh']]['primitives']:
            at = p['attributes']; L = W[:3, :3]
            P = acc(at['POSITION']) @ L.T + W[:3, 3]; N = acc(at['NORMAL']) @ np.linalg.inv(L); N /= np.linalg.norm(N, axis=1, keepdims=True)
            F = acc(p['indices']).reshape(-1, 3)
            if np.linalg.det(L) < 0: F = F[:, ::-1]
            C = acc(at['COLOR_0'])[:, :3] if 'COLOR_0' in at else None
            UV = acc(at['TEXCOORD_0']) if 'TEXCOORD_0' in at else np.zeros((len(P), 2))
            PARTS.append(dict(P=P, N=N, UV=UV, F=F, C=C, mat=p.get('material', 0)))
    for c in nd.get('children', []): walk(c, W)
for r in G['scenes'][G.get('scene', 0)]['nodes']: walk(r, np.eye(4))
# one skin: merge the parts (b comes in two pieces because of the 65,535-point limit)
off = 0; Fs = []
for p in PARTS: Fs.append(p['F'] + off); off += len(p['P'])
body = {k: (np.concatenate([p[k] for p in PARTS]) if PARTS[0][k] is not None else None) for k in ('P', 'N', 'UV', 'C')}
body['F'] = np.concatenate(Fs); MAT0 = PARTS[0]['mat']

# canonical frame: nose along +z, up +y, 2.25 units long, nose tip at z = 1.0
P = body['P']; ext = P.max(0) - P.min(0); long_ax = int(np.argmax(ext))
if long_ax == 0: P = np.stack([-P[:, 2], P[:, 1], P[:, 0]], 1); body['N'] = np.stack([-body['N'][:, 2], body['N'][:, 1], body['N'][:, 0]], 1)
# the nose is the narrow, low end with the jaw; the tail end carries the flukes, which are wide: compare widths near each end
zlo, zhi = P[:, 2].min(), P[:, 2].max(); L = zhi - zlo
w_hi = np.abs(P[P[:, 2] > zhi - 0.08 * L, 0]).max(); w_lo = np.abs(P[P[:, 2] < zlo + 0.08 * L, 0]).max()
if w_hi > w_lo:   # flukes at +z: turn round so the nose points along +z
    P = P * [-1, 1, -1]; body['N'] = body['N'] * [-1, 1, -1]; zlo, zhi = -zhi, -zlo
S = 2.25 / L; yc = (np.percentile(P[:, 1], 5) + np.percentile(P[:, 1], 60)) / 2
body['P'] = (P - [0, yc, zhi]) * S + [0, 0, 1.0]

def components(P, F):
    key = np.round(P, 5); _, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.ravel()
    Fw = inv[F]; m = inv.max() + 1
    r = np.concatenate([Fw[:, 0], Fw[:, 1], Fw[:, 2]]); c = np.concatenate([Fw[:, 1], Fw[:, 2], Fw[:, 0]])
    k, lab = connected_components(coo_matrix((np.ones(len(r)), (r, c)), shape=(m, m)), directed=False)
    return lab[inv]

# ------------------------------------------------------------------ the black-and-white colour of each point
if body['C'] is not None:
    COL = body['C']
else:
    TEX = image(G['textures'][G['materials'][MAT0]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']).convert('RGB')
    A = np.asarray(TEX).astype(float) / 255; H, W = A.shape[:2]
    COL = A[np.clip((body['UV'][:, 1] % 1) * H, 0, H - 1).astype(int), np.clip((body['UV'][:, 0] % 1) * W, 0, W - 1).astype(int)]
LUM = COL @ [0.3, 0.59, 0.11]

if '--probe' in sys.argv:
    P = body['P']
    print('bounds', P.min(0).round(3), P.max(0).round(3), 'points', len(P), 'triangles', len(body['F']))
    for z0 in np.arange(0.70, 1.001, 0.025):
        m = (np.abs(P[:, 2] - z0) < 0.0125) & (P[:, 0] > -0.001)
        if m.any():
            q = P[m]; o = np.argsort(q[:, 1])
            print(round(z0, 3), ' '.join(f'{y:+.3f}:{"W" if l > .6 else ("D" if l < .1 else "k")}' for y, l in zip(q[o, 1], LUM[m][o])))
    sys.exit()

# ------------------------------------------------------------------ mouth line (measured on each model)
# y of the lips along the side of the head, from the corner of the mouth (z0) to the tip of the snout
MOUTH = {'a': dict(z=[0.765, 0.80, 0.875, 0.95, 0.975, 1.0], y=[0.058, 0.061, 0.064, 0.064, 0.05, 0.052], z0=0.765, subdivide=True),
         'b': dict(z=[0.775, 0.80, 0.875, 0.95, 0.975, 1.0], y=[0.160, 0.166, 0.169, 0.172, 0.176, 0.184], z0=0.775, subdivide=False)}[MODEL]
def y_mouth(z): return np.interp(z, MOUTH['z'], MOUTH['y'])
Z0 = MOUTH['z0']

# ------------------------------------------------------------------ a smoother skin (one step of Loop subdivision)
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

if MOUTH['subdivide']:
    # colours ride along as texture coordinates (a) or are averaged at the new points (b has none to subdivide)
    body['P'], body['N'], body['UV'], body['F'] = loop_subdivide(body['P'], body['UV'], body['F'], body['N'])
    if body['C'] is not None: raise SystemExit('subdividing vertex colours is not supported')
    A_ = np.asarray(TEX).astype(float) / 255
    COL = A_[np.clip((body['UV'][:, 1] % 1) * H, 0, H - 1).astype(int), np.clip((body['UV'][:, 0] % 1) * W, 0, W - 1).astype(int)]

# ------------------------------------------------------------------ open the mouth: cut the skin along the lips
# Faces below the lip line (in front of the corner) belong to the lower jaw. Points shared by upper and lower faces
# along the lips get a copy for the lower jaw, so the jaw can drop away and leave a real opening.
P, F = body['P'], body['F']; nV = len(P)
cen = P[F].mean(1); lower_f = (cen[:, 1] < y_mouth(np.maximum(cen[:, 2], Z0))) & (cen[:, 2] > Z0 - 0.02)
key = np.round(P, 5); _, wid = np.unique(key, axis=0, return_inverse=True); wid = wid.ravel()
touch_lo = np.zeros(wid.max() + 1, bool); touch_up = np.zeros(wid.max() + 1, bool)
np.logical_or.at(touch_lo, wid[F[lower_f]].ravel(), True); np.logical_or.at(touch_up, wid[F[~lower_f]].ravel(), True)
crease_w = touch_lo & touch_up
crease = crease_w[wid] & (P[:, 2] > Z0)
dup = -np.ones(nV, int); idx = np.where(crease)[0]; dup[idx] = nV + np.arange(len(idx))
F2 = F.copy(); sel = lower_f[:, None] & crease[F]; F2[sel] = dup[F[sel]]
for k in ('P', 'N', 'UV'): body[k] = np.concatenate([body[k], body[k][idx]])
COL = np.concatenate([COL, COL[idx]]); body['F'] = F2
is_low = np.zeros(len(body['P']), bool); is_low[nV:] = True
only_lo = touch_lo & ~touch_up; is_low[:nV] |= only_lo[wid] & (P[:, 2] > Z0 - 0.06)
LIP = body['P'][idx]                                          # points along the lips (both sides and the tip)
print('lip points', len(idx), 'lower-jaw faces', int(lower_f.sum()))

HINGE = np.array([0.0, y_mouth(Z0), Z0 - 0.025]); JAW_ANGLE = math.radians(26)
def jaw_open(P, N, w):
    ang = JAW_ANGLE * w; c, s = np.cos(ang), np.sin(ang); q = P - HINGE
    Po = np.c_[q[:, 0], q[:, 1] * c - q[:, 2] * s, q[:, 1] * s + q[:, 2] * c] + HINGE
    No = np.c_[N[:, 0], N[:, 1] * c - N[:, 2] * s, N[:, 1] * s + N[:, 2] * c]
    return Po - P, No - N
Wj = is_low * smooth(Z0 - 0.03, Z0 + 0.07, body['P'][:, 2])
body['D'], body['DN'] = jaw_open(body['P'], body['N'], Wj)

# half-width of the mouth at each z, from the lip points
zb = np.linspace(Z0, 1.0, 24); hw = np.array([np.abs(LIP[np.abs(LIP[:, 2] - z) < 0.02, 0]).max() if (np.abs(LIP[:, 2] - z) < 0.02).any() else 0 for z in zb])
hw = np.maximum.accumulate(hw[::-1])[::-1] * 0 + hw                       # keep as measured
def half_w(z): return np.interp(z, zb, hw)

# ------------------------------------------------------------------ inside the mouth: palate, tongue, inner cheeks and teeth
def strip(z, f_left, f_right, rows=9):
    """a sheet across the mouth: for each z, points from left to right given by f(z, u) with u in [-1, 1]"""
    P_, F_ = [], []
    for i, zz in enumerate(z):
        for r in range(rows):
            u = -1 + 2 * r / (rows - 1); P_.append(f_left(zz, u))
    for i in range(len(z) - 1):
        for r in range(rows - 1):
            a, b, c, d = i * rows + r, i * rows + r + 1, (i + 1) * rows + r, (i + 1) * rows + r + 1
            F_ += [[a, c, b], [b, c, d]]
    P_ = np.array(P_); F_ = np.array(F_); N_ = np.zeros_like(P_)
    fn = np.cross(P_[F_[:, 1]] - P_[F_[:, 0]], P_[F_[:, 2]] - P_[F_[:, 0]])
    for k in range(3): np.add.at(N_, F_[:, k], fn)
    N_ /= np.maximum(np.linalg.norm(N_, axis=1, keepdims=True), 1e-12)
    return P_, N_, F_
zz = np.linspace(Z0 - 0.01, 0.995, 30)
inset = lambda z: np.maximum(half_w(z) - 0.004, 0.0)
pal_P, pal_N, pal_F = strip(zz, lambda z, u: [u * inset(z), y_mouth(z) + 0.004 + 0.022 * (1 - u * u) * smooth(Z0 - 0.01, Z0 + 0.05, z), z], None)
ton_P, ton_N, ton_F = strip(zz, lambda z, u: [u * inset(z) * 0.98, y_mouth(z) - 0.004 - 0.016 * (1 - u * u) * smooth(Z0 - 0.01, Z0 + 0.05, z) + 0.008 * (1 - u * u) * smooth(Z0 + 0.03, 0.85, z) * smooth(0.97, 0.9, z), z], None)
PAL = dict(P=pal_P, N=-pal_N if pal_N[:, 1].mean() > 0 else pal_N, UV=np.zeros((len(pal_P), 2)), F=pal_F)
TON = dict(P=ton_P, N=ton_N if ton_N[:, 1].mean() > 0 else -ton_N, UV=np.zeros((len(ton_P), 2)), F=ton_F)
PAL['D'], PAL['DN'] = np.zeros_like(pal_P), np.zeros_like(pal_P)
wt = smooth(Z0 - 0.03, Z0 + 0.07, ton_P[:, 2]); TON['D'], TON['DN'] = jaw_open(ton_P, TON['N'], wt)
# inner cheeks near the corners, so the open mouth never shows the water through its sides
def cheeks():
    P_, W_, F_ = [], [], []
    z = np.linspace(Z0 - 0.01, Z0 + 0.09, 10)
    for side in (1, -1):
        base = len(P_)
        for i, zz_ in enumerate(z):
            for r in range(5):
                f = r / 4; P_.append([side * inset(zz_) * 0.97, y_mouth(zz_) + 0.004 - 0.008 * f, zz_]); W_.append(f)
        for i in range(len(z) - 1):
            for r in range(4):
                a, b, c, d = base + i * 5 + r, base + i * 5 + r + 1, base + (i + 1) * 5 + r, base + (i + 1) * 5 + r + 1
                F_ += [[a, b, c], [b, d, c]]
    P_ = np.array(P_); N_ = np.zeros_like(P_); N_[:, 0] = -np.sign(P_[:, 0])
    w = np.array(W_) * smooth(Z0 - 0.03, Z0 + 0.07, P_[:, 2]); D, DN = jaw_open(P_, N_, w)
    return dict(P=P_, N=N_, UV=np.zeros((len(P_), 2)), F=np.array(F_), D=D, DN=DN)
CHEEK = cheeks()
# conical teeth, a row along each lip, just inside it: upper ones hang down, lower ones point up
def cone(base, axis, h, r, seg=8):
    axis = axis / np.linalg.norm(axis); t1 = np.cross(axis, [1, 0, 0]) if abs(axis[0]) < 0.9 else np.cross(axis, [0, 1, 0]); t1 /= np.linalg.norm(t1); t2 = np.cross(axis, t1)
    ring = [base + r * (math.cos(a) * t1 + math.sin(a) * t2) for a in np.linspace(0, 2 * math.pi, seg + 1)[:-1]]; tip = base + axis * h
    P_, N_ = [], []
    for i in range(seg):
        a_, b_ = ring[i], ring[(i + 1) % seg]; fn = np.cross(b_ - a_, tip - a_); fn /= np.linalg.norm(fn)
        if fn @ ((a_ + b_) / 2 - base) < 0: a_, b_, fn = b_, a_, -fn
        P_ += [a_, b_, tip]; N_ += [fn, fn, fn]
    return np.array(P_), np.array(N_)
tp, tn, tl = [], [], []
for side in (1, -1):
    for k, z in enumerate(np.linspace(Z0 + 0.03, 0.965, 11)):
        x = side * max(inset(z) - 0.006, 0.004); h = 0.016 * (0.65 + 0.35 * math.sin(math.pi * (k + 1) / 12))
        for down in (True, False):
            b = np.array([x, y_mouth(z) + (0.003 if down else -0.003), z])
            P_, N_ = cone(b, np.array([0, -1.0 if down else 1.0, 0.0]), h, 0.0055)
            tp.append(P_); tn.append(N_); tl.append(np.full(len(P_), 0.0 if down else 1.0))
tp = np.vstack(tp); tn = np.vstack(tn); tl = np.concatenate(tl)
TEETH = dict(P=tp, N=tn, UV=np.zeros((len(tp), 2)), F=np.arange(len(tp)).reshape(-1, 3))
TEETH['D'], TEETH['DN'] = jaw_open(tp, tn, tl * smooth(Z0 - 0.03, Z0 + 0.07, tp[:, 2]))

# ------------------------------------------------------------------ eyes: glossy black, just in front of and below the white eye patch
def sphere(c, r, nu=24, nv=16):
    th = np.linspace(0, np.pi, nv); ph = np.linspace(0, 2 * np.pi, nu, endpoint=False)
    T_, Ph = np.meshgrid(th, ph, indexing='ij'); N_ = np.stack([np.sin(T_) * np.cos(Ph), np.cos(T_), np.sin(T_) * np.sin(Ph)], -1).reshape(-1, 3)
    F_ = []
    for i in range(nv - 1):
        for j in range(nu):
            a, b, cc, d = i * nu + j, i * nu + (j + 1) % nu, (i + 1) * nu + j, (i + 1) * nu + (j + 1) % nu
            F_ += [[a, b, cc], [b, d, cc]]
    return np.asarray(c) + N_ * r, N_, np.array(F_)
EYE = {'a': dict(y=0.088, z=0.772, r=0.0125), 'b': dict(y=0.19, z=0.79, r=0.011)}[MODEL]
eye_parts = {'ball': [], 'shine': []}
for side in (1, -1):
    m = (np.sign(body['P'][:, 0]) == side) & (np.abs(body['P'][:, 1] - EYE['y']) < 0.012) & (np.abs(body['P'][:, 2] - EYE['z']) < 0.012)
    k = np.where(m)[0][np.argmax(np.abs(body['P'][m, 0]))]; p0 = body['P'][k]; n0 = body['N'][k] / np.linalg.norm(body['N'][k])
    c = p0 - n0 * EYE['r'] * 0.35
    eye_parts['ball'].append(sphere(c, EYE['r']))
    d = n0 + np.array([0, 0.7, 0.5]); d /= np.linalg.norm(d); eye_parts['shine'].append(sphere(c + d * EYE['r'] * 0.86, EYE['r'] * 0.28, 12, 8))
def merge_mesh(lst):
    P_, N_, F_, off = [], [], [], 0
    for a, b, c in lst: P_.append(a); N_.append(b); F_.append(c + off); off += len(a)
    P_ = np.vstack(P_); return dict(P=P_, N=np.vstack(N_), F=np.vstack(F_), UV=np.zeros((len(P_), 2)), D=np.zeros_like(P_), DN=np.zeros_like(P_))
EYEB, EYES = merge_mesh(eye_parts['ball']), merge_mesh(eye_parts['shine'])

# ------------------------------------------------------------------ skeleton and skin weights
P = body['P']
def ycentre(z):
    m = (np.abs(P[:, 2] - z) < 0.03) & (np.abs(P[:, 0]) < 0.06)
    return (np.percentile(P[m, 1], 3) + np.percentile(P[m, 1], 97)) / 2 if m.sum() > 6 else 0.0
BONES = [('Root', None, np.array([0, 0, 0.0]))]
for name, parent, z in (('Body', 'Root', 0.26), ('Head', 'Body', 0.59), ('Tail1', 'Body', -0.07), ('Tail2', 'Tail1', -0.39), ('Tail3', 'Tail2', -0.665), ('TailFin', 'Tail3', -0.88)):
    BONES.append((name, parent, np.array([0, ycentre(z) if z > -0.8 else ycentre(-0.8), z])))
# the dorsal fin lifts the measured centre near Tail1: use its neighbours there
ys = [b_[2][1] for b_ in BONES]
for i in range(2, len(BONES) - 1):
    nb = (ys[i - 1] + ys[i + 1]) / 2 if i != 2 else ys[i]
for name in ('Tail1',):
    i = [b_[0] for b_ in BONES].index(name); yy = (BONES[1][2][1] + BONES[i + 1][2][1]) / 2
    if abs(BONES[i][2][1] - yy) > 0.05: BONES[i] = (name, BONES[i][1], np.array([0, yy, BONES[i][2][2]]))
BI = {b[0]: i for i, b in enumerate(BONES)}
# pectoral fins: the paddles that stick out sideways from the lower front of the body
body_hw = lambda z: np.interp(z, *zip(*[(z_, np.percentile(np.abs(P[(np.abs(P[:, 2] - z_) < 0.03) & (P[:, 1] > ycentre(z_) - 0.02), 0]), 98)) for z_ in np.linspace(-0.6, 0.9, 16)]))
fw = smooth(0.0, 0.05, np.abs(P[:, 0]) - body_hw(P[:, 2])) * (P[:, 2] > -0.3) * (P[:, 2] < 0.7) * (P[:, 1] < np.array([ycentre(z) for z in np.round(P[:, 2], 2)]) + 0.02)
for side, name in ((1, 'FinL'), (-1, 'FinR')):
    m = (fw > 0.02) & (np.sign(P[:, 0]) == side); m2 = m & (fw < 0.6)
    root = P[m2].mean(0) if m2.any() else (P[m].mean(0) if m.any() else np.array([side * 0.2, -0.05, 0.3]))
    BONES.append((name, 'Body', root))
BI = {b[0]: i for i, b in enumerate(BONES)}
CHAIN = ['TailFin', 'Tail3', 'Tail2', 'Tail1', 'Body', 'Head']; CHAIN_Z = [BONES[BI[c]][2][2] for c in CHAIN]
def chain_weights(z):
    J = np.zeros((len(z), 4), int); Wt = np.zeros((len(z), 4))
    for k, zz_ in enumerate(z):
        if zz_ <= CHAIN_Z[0]: J[k, 0] = BI['TailFin']; Wt[k, 0] = 1; continue
        if zz_ >= CHAIN_Z[-1]: J[k, 0] = BI['Head']; Wt[k, 0] = 1; continue
        i = np.searchsorted(CHAIN_Z, zz_) - 1; f = (zz_ - CHAIN_Z[i]) / (CHAIN_Z[i + 1] - CHAIN_Z[i]); f = f * f * (3 - 2 * f)
        J[k, :2] = [BI[CHAIN[i]], BI[CHAIN[i + 1]]]; Wt[k, :2] = [1 - f, f]
    return J, Wt
for p in (body, PAL, TON, CHEEK, TEETH, EYEB, EYES): p['J'], p['W'] = chain_weights(p['P'][:, 2])
J, Wt = body['J'], body['W']
for k in np.where(fw > 0)[0]:
    Wt[k, :2] *= (1 - fw[k]); J[k, 2] = BI['FinL'] if P[k, 0] > 0 else BI['FinR']; Wt[k, 2] = fw[k]

# ------------------------------------------------------------------ animations
WHALE = True     # whales beat their tails up and down: the wave turns about x, not y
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

def wv(v): return (v, 0, 0) if WHALE else (0, v, 0)
def base_pose(t, amp=.16, freq=.75, bob=.03, fins=.10):
    w = tail_wave(t, amp, freq); p = {k: {'r': wv(v)} for k, v in w.items()}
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
def eyes_scale(k): return {}


CLIPS = []
CLIPS.append(clip('Buddy_Idle', 4.0, lambda t: merge(base_pose(t, .12, .5, .035, .08), {})))
CLIPS.append(clip('Buddy_Swim', 2.0, lambda t: merge(base_pose(t, .28, 1.0, .02, .16), {'Root': {'r': (0, 0.05 * math.sin(2 * math.pi * 1.0 * t + 2), 0)}})))
def trick(name, dur, extra):
    CLIPS.append(clip(name, dur, lambda t: merge(base_pose(t, .12, .5, 0.0, .08), extra(t, env(t, dur)))))
trick('Buddy_Nod', 1.6, lambda t, e: {'Head': {'r': (-0.2 * e * math.sin(2 * math.pi * 2 * t), 0, 0)}, 'Body': {'r': (-0.05 * e * math.sin(2 * math.pi * 2 * t), 0, 0)}, 'mouth': 0.3 * e})
trick('Buddy_LookAround', 2.4, lambda t, e: {'Head': {'r': (0, 0.35 * e * math.sin(2 * math.pi * t / 2.4), 0)}, 'Body': {'r': (0, 0.15 * e * math.sin(2 * math.pi * t / 2.4), 0)}})
trick('Buddy_Shake', 1.4, lambda t, e: {'Head': {'r': (0, 0.24 * e * math.sin(2 * math.pi * 3 * t), 0)}, 'Body': {'r': (0, 0.07 * e * math.sin(2 * math.pi * 3 * t + 3), 0)}})
trick('Buddy_Spin', 1.6, lambda t, e: {'Root': {'r': (0, 0, 2 * math.pi * smooth(.2, 1.4, t))}, 'Tail1': {'r': (.2 * e * math.sin(t * 12), 0, 0)}})
trick('Buddy_Dash', 1.8, lambda t, e: merge(merge({k: {'r': wv(v * e)} for k, v in tail_wave(t, .36, 2.6).items()}, {'Root': {'t': (0, 0, .28 * math.sin(math.pi * smooth(0, 1.8, t)))}}), {'FinL': {'r': (0, 0, .3 * e)}, 'FinR': {'r': (0, 0, -.3 * e)}}))
trick('Buddy_TailWave', 2.0, lambda t, e: merge({'Root': {'r': (0, 0.9 * e, 0)}}, {k: {'r': wv(v * e)} for k, v in tail_wave(t, .45, 1.4, .7).items() if k.startswith('Tail')}))
def chomp(t, e, n=3, dur=1.8):
    k = max(0, math.sin(2 * math.pi * n * t / dur)) ** .6 * e
    return {'mouth': k, 'Head': {'r': (-0.16 * k, 0, 0)}, 'Root': {'t': (0, 0, .10 * k)}}
trick('Buddy_Chomp', 1.8, lambda t, e: chomp(t, e))
trick('Buddy_Flip', 1.8, lambda t, e: {'Root': {'r': (-2 * math.pi * smooth(.25, 1.55, t), 0, 0), 't': (0, .38 * math.sin(math.pi * smooth(.1, 1.7, t)), 0)}, 'Tail1': {'r': (.25 * e, 0, 0)}, 'Tail2': {'r': (.3 * e, 0, 0)}})
trick('Buddy_Dance', 3.2, lambda t, e: merge(merge({'Root': {'r': (0, .35 * e * math.sin(2 * math.pi * t / 0.8), .3 * e * math.sin(2 * math.pi * t / 0.8 + 1)), 't': (0, .08 * abs(math.sin(2 * math.pi * t / 0.8)) * e, 0)}},
                                               {k: {'r': wv(v * e)} for k, v in tail_wave(t, .3, 2.5).items() if k.startswith('Tail')}), chomp(t, e, n=2, dur=3.2)))
for c in CLIPS:
    if c['name'] in ('Buddy_Idle', 'Buddy_Swim'): c['mouth'] = np.maximum(c['mouth'], 0.06)

# ------------------------------------------------------------------ where things to wear go (read by the app's loader)
m = (np.abs(P[:, 0]) < 0.012) & (np.abs(P[:, 2] - 0.66) < 0.02) & ~is_low
k = np.where(m)[0][np.argmax(P[m, 1])]; tn_ = body['N'][k]
mm = (np.abs(P[:, 2] - 0.45) < 0.025) & (fw < 0.02)
Q = P[mm]; xm = np.abs(Q[:, 0]).max(); y0, y1 = Q[:, 1].min(), np.percentile(Q[:, 1], 99)
ANCHORS = {'headTop': [0.0, round(float(P[k, 1]), 4), round(float(P[k, 2]), 4)], 'headTilt': round(float(math.atan2(tn_[2], tn_[1])), 3),
           'collar': {'y': round(float((y0 + y1) / 2), 4), 'z': 0.45, 'rx': round(float(xm), 4), 'ry': round(float((y1 - y0) / 2), 4)}, 'hover': 0.95}
print('anchors', ANCHORS)

# ------------------------------------------------------------------ textures and materials
def jpeg(im, size, q):
    if im.size[0] != size: im = im.resize((size, size), Image.LANCZOS)
    b = io.BytesIO(); im.save(b, 'JPEG', quality=q, optimize=True); return b.getvalue()
IMGS, MIMES = [], []
skin_mat = {'name': 'OrcaSkin', 'pbrMetallicRoughness': {'baseColorFactor': [1, 1, 1, 1], 'metallicFactor': 0.0, 'roughnessFactor': 0.32}, 'doubleSided': True}
if body['C'] is None:
    t_ = np.asarray(TEX).astype(float); lum_ = t_ @ [0.3, 0.59, 0.11]; k_ = smooth(120, 200, lum_)[..., None]
    t_ = t_ * (1 - 0.75 * k_) + np.repeat(lum_[..., None] * 1.03, 3, -1) * 0.75 * k_        # cream → clean white
    IMGS.append(jpeg(Image.fromarray(t_.clip(0, 255).astype(np.uint8)), 2048, 90)); MIMES.append('image/jpeg'); skin_mat['pbrMetallicRoughness']['baseColorTexture'] = {'index': 0}
    nt = G['materials'][MAT0].get('normalTexture')
    if nt:
        IMGS.append(jpeg(image(G['textures'][nt['index']]['source']).convert('RGB'), 1024, 92)); MIMES.append('image/jpeg'); skin_mat['normalTexture'] = {'index': 1, 'scale': 0.6}
materials = [skin_mat,
    {'name': 'Mouth', 'pbrMetallicRoughness': {'baseColorFactor': [0.22, 0.045, 0.06, 1], 'metallicFactor': 0.0, 'roughnessFactor': 0.75}, 'doubleSided': True},
    {'name': 'Tongue', 'pbrMetallicRoughness': {'baseColorFactor': [0.42, 0.13, 0.16, 1], 'metallicFactor': 0.0, 'roughnessFactor': 0.6}, 'doubleSided': True},
    {'name': 'Teeth', 'pbrMetallicRoughness': {'baseColorFactor': [0.93, 0.92, 0.86, 1], 'metallicFactor': 0.0, 'roughnessFactor': 0.35}},
    {'name': 'Eye', 'pbrMetallicRoughness': {'baseColorFactor': [0.01, 0.01, 0.012, 1], 'metallicFactor': 0.0, 'roughnessFactor': 0.08}},
    {'name': 'EyeShine', 'pbrMetallicRoughness': {'baseColorFactor': [1, 1, 1, 1], 'metallicFactor': 0.0, 'roughnessFactor': 0.5}, 'emissiveFactor': [1, 1, 1]}]
body['T'] = None; body['COLOR'] = body['C'] if body['C'] is not None else None
if body['COLOR'] is not None: body['COLOR'] = np.concatenate([body['COLOR'], body['COLOR'][idx]]) if len(body['COLOR']) < len(body['P']) else body['COLOR']
for p in (PAL, TON, CHEEK, TEETH, EYEB, EYES): p['T'] = None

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
    if p.get('T') is not None: at['TANGENT'] = accessor(p['T'], 5126, 'VEC4', 34962)
    if p.get('COLOR') is not None: at['COLOR_0'] = accessor(np.c_[p['COLOR'], np.ones(len(p['COLOR']))], 5126, 'VEC4', 34962)
    out = {'attributes': at, 'indices': accessor(p['F'].ravel(), 5123 if len(p['P']) < 65536 else 5125, 'SCALAR', 34963), 'material': material}
    if morph: out['targets'] = [{'POSITION': accessor(p['D'], 5126, 'VEC3', 34962, True), 'NORMAL': accessor(p['DN'], 5126, 'VEC3', 34962)}]
    return out

img_views = [add_view(b) for b in IMGS]
meshes = [{'name': 'BuddyBody', 'primitives': [prim(body, 0, True), prim(PAL, 1, True), prim(TON, 2, True), prim(CHEEK, 1, True), prim(TEETH, 3, True), prim(EYEB, 4, True), prim(EYES, 5, True)],
           'weights': [0.0], 'extras': {'targetNames': ['mouthOpen']}}]
nodes = []; world = {b[0]: np.asarray(b[2], float) for b in BONES}
for name, parent, pos in BONES: nodes.append({'name': name, 'translation': [float(x) for x in world[name] - (world[parent] if parent else 0)]})
for i, (name, parent, pos) in enumerate(BONES):
    kids = [j for j, b in enumerate(BONES) if b[1] == name]
    if kids: nodes[i]['children'] = kids
ibm = np.stack([np.array([[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [-world[b[0]][0], -world[b[0]][1], -world[b[0]][2], 1]], np.float32).ravel() for b in BONES])
skin = {'joints': list(range(len(BONES))), 'inverseBindMatrices': accessor(ibm, 5126, 'MAT4'), 'skeleton': 0}
mesh_nodes = []
for k, m_ in enumerate(meshes): nodes.append({'name': m_['name'], 'mesh': k, 'skin': 0}); mesh_nodes.append(len(nodes) - 1)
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
gltf = {'asset': {'version': '2.0', 'generator': 'PokeMath orca rig (tools/orca/rig_orca.py)', 'extras': {'anchors': ANCHORS},
                  'copyright': CREDIT + '; skeleton, opening mouth with teeth and animations added for Jonah\'s PokeMath app'},
        'scene': 0, 'scenes': [{'name': 'Orca', 'nodes': [0] + mesh_nodes}], 'nodes': nodes, 'meshes': meshes, 'skins': [skin], 'materials': materials,
        'animations': anims, 'accessors': accessors, 'bufferViews': views}
if IMGS:
    gltf['textures'] = [{'source': i, 'sampler': 0} for i in range(len(IMGS))]; gltf['samplers'] = [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 10497, 'wrapT': 10497}]
    gltf['images'] = [{'bufferView': v, 'mimeType': mt} for v, mt in zip(img_views, MIMES)]
while len(blob) % 4: blob.append(0)
gltf['buffers'] = [{'byteLength': len(blob)}]
js = json.dumps(gltf, separators=(',', ':')).encode()
while len(js) % 4: js += b' '
glb = b'glTF' + struct.pack('<II', 2, 12 + 8 + len(js) + 8 + len(blob)) + struct.pack('<I', len(js)) + b'JSON' + js + struct.pack('<I', len(blob)) + b'BIN\x00' + bytes(blob)
open(OUT, 'wb').write(glb)
print(f'wrote {OUT}: {len(glb)/1e6:.2f} MB; skin triangles {len(body["F"])}; teeth {len(tp)//24}')
print('bones', {b[0]: np.round(b[2], 3).tolist() for b in BONES})
