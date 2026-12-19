# tools/make_decor.py — Fabrique js/render/decor-data.js : le décor 3D du monde 1 « La cour de récré ».
#
# Les modèles : faits avec Meshy (meshy.ai, offre gratuite), image → 3D « Meshy 6 Lite » puis texture.
# Licence des modèles de l'offre gratuite : CC BY 4.0 (creativecommons.org/licenses/by/4.0) : usage commercial permis,
# en citant Meshy. Le crédit est dans le jeu (menu pause d'un niveau du monde 1), dans README.md et ci-dessous.
# Changements faits aux modèles : rendus en images « dessin animé » (éclairage en 2 tons, contour noir), réduits.
# Le ballon n'est pas un modèle Meshy : c'est une sphère faite ici (tools/decor3d/render.html).
#
# Lance (Python 3 + Pillow + numpy + scipy + Playwright, Google Chrome, et « npm install » dans tools/web3d) :
#   python3 -I tools/make_decor.py <dossier des GLB> js/render/decor-data.js [dossier des aperçus] [--seulement=a,b]
# (-I : mode isolé. Les fichiers téléchargés sont lus comme des données, jamais exécutés.)
# Le dossier des GLB contient : tree.glb, bench.glb, hoop.glb, cone.glb, school.glb, et depuis la v3.5 planter.glb
# (la jardinière fleurie) et playground.glb (la structure de jeux avec son toboggan). Un objet dont le GLB manque (ou
# qui n'est pas dans --seulement) garde l'image déjà dans js/render/decor-data.js (v3.5 : avant, il disparaissait et
# le jeu reprenait son dessin d'avant pour cet objet).
#
# Ce que fait le script, pour chaque objet :
# - Chrome (sans écran) ouvre tools/decor3d/render.html, qui pose le modèle (base au sol, à sa taille en mètres) et le
#   rend sous 2 angles (vu depuis la gauche et depuis la droite du chemin), 3 fois plus grand que l'image finale :
#   la couleur (la texture de Meshy, en 2 tons : au soleil / à l'ombre, comme les personnages 3D), les normales et la
#   profondeur ;
# - ici : le contour noir (dehors) et les traits intérieurs (là où la profondeur saute ou la surface se plie), l'ombre
#   douce posée au sol, puis la réduction (alpha prémultiplié : pas de liseré) et le recadrage ;
# - tout est écrit en WebP, en data URI, dans un fichier JavaScript (rien n'est téléchargé pendant le jeu, et le jeu
#   marche toujours en double-cliquant sur index.html). Si le navigateur ne lit pas le WebP, le jeu garde son dessin
#   d'avant (js/render/decor.js).
import asyncio, base64, functools, http.server, io, json, math, os, re, socketserver, sys, threading
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

HERE = os.path.dirname(os.path.abspath(__file__))
INK = (33, 26, 36)                     # le contour des personnages 3D (js/render/chars3d.js : 0.13, 0.10, 0.14)
LIGHT = [-0.45, 0.55, 0.7]             # la lumière des personnages 3D (vue de la caméra : en haut à gauche, devant)
SHADE = [0.7, 0.62, 0.82]              # la teinte de l'ombre des personnages 3D
SS = 3                                 # rendu 3 fois plus grand, puis réduit (bords lisses)
VIEWS = [{'az': 22, 'el': 11}, {'az': -22, 'el': 11}]   # [0] : objet à gauche du chemin, [1] : à droite

# clé, fichier (ou modèle fait ici), hauteur (m), pixels par mètre, tourné de (°), ombre au sol (largeur en m, 0 : pas
# d'ombre), contour (m), plis (°)
OBJECTS = [
    dict(key='tree',   glb='tree.glb',   height=3.7,  ppm=95,  yaw0=0, shadow=2.0,  ink=0.05,  crease=62),
    dict(key='bench',  glb='bench.glb',  height=0.95, ppm=170, yaw0=0, shadow=1.7,  ink=0.03,  crease=55),
    dict(key='hoop',   glb='hoop.glb',   height=3.7,  ppm=95,  yaw0=0, shadow=0.9,  ink=0.045, crease=55),
    dict(key='cone',   glb='cone.glb',   height=0.55, ppm=210, yaw0=0, shadow=0.5,  ink=0.018, crease=60),
    dict(key='ball',   proc='ball', color='#EF476F', seam='#C8385A', height=0.44, ppm=210, shadow=0.42, ink=0.016, crease=70),
    dict(key='ball2',  proc='ball', color='#FFD166', seam='#E0A93C', height=0.44, ppm=210, shadow=0.42, ink=0.016, crease=70),
    dict(key='school', glb='school.glb', height=9.0,  ppm=56,  yaw0=0, shadow=0,    ink=0.09,  crease=50,
         views=[{'az': 14, 'el': 4}]),                       # l'école de face : la carte du monde 1
    # v3.5 — la vraie cour d'école
    dict(key='planter', glb='planter.glb', height=0.9, ppm=170, yaw0=0, shadow=1.9, ink=0.025, crease=55),
    dict(key='play',   glb='playground.glb', height=3.3, ppm=95, yaw0=90, shadow=2.6, ink=0.045, crease=55),
    # l'école posée au sol à gauche du chemin, sa façade vers le chemin (tournée de 90°) : vue de trois quarts
    dict(key='schoolSide', glb='school.glb', height=9.0, ppm=56, yaw0=90, shadow=10, ink=0.09, crease=50,
         views=[{'az': 38, 'el': 8}]),
]

def decode(durl):
    return np.array(Image.open(io.BytesIO(base64.b64decode(durl.split(',', 1)[1]))).convert('RGBA'))

def disk(r):
    r = max(0.5, r); n = int(math.ceil(r))
    y, x = np.mgrid[-n:n + 1, -n:n + 1]
    return x * x + y * y <= r * r + 0.25

def toon(view, o):
    """Contour, traits intérieurs, ombre au sol, réduction : l'image finale (RGBA) et son ancre (le pied)."""
    col, nrm, dep = decode(view['color']), decode(view['normal']), decode(view['depth'])
    a = col[..., 3] > 127
    rpx = view['ppm']                                          # pixels par mètre du rendu (3 × l'image finale)
    d = (dep[..., 0].astype(np.float64) + dep[..., 1] / 255.0) / 255.0 * view['depthRange']
    d[~a] = 1e9
    edge = np.zeros_like(a)
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):          # la profondeur saute : trait du côté le plus proche
        q = np.roll(np.roll(d, dy, 0), dx, 1)
        edge |= a & (q - d > max(0.06, o['height'] * 0.025)) & (q < 1e8)
    n = nrm[..., :3].astype(np.float64) / 127.5 - 1.0
    cs = math.cos(math.radians(o['crease']))
    for dy, dx in ((0, 1), (1, 0), (1, 1), (1, -1)):           # la surface se plie fort : trait
        q = np.roll(np.roll(n, dy, 0), dx, 1)
        qa = np.roll(np.roll(a, dy, 0), dx, 1)
        edge |= a & qa & ((n * q).sum(-1) < cs)
    lab, nb = ndimage.label(edge, structure=np.ones((3, 3)))   # les points isolés (surface un peu bosselée) : effacés
    if nb:
        keep = np.zeros(nb + 1, bool)
        keep[1:] = ndimage.sum(edge, lab, index=np.arange(1, nb + 1)) >= 10 * SS
        edge = keep[lab]
    r_out = o['ink'] * rpx                                     # épaisseur du contour (px du rendu)
    inner = ndimage.binary_dilation(edge, disk(r_out * 0.32)) & a
    ring = ndimage.binary_dilation(a, disk(r_out)) & ~a
    rgb = col[..., :3].astype(np.float64)
    rgb[inner | ring] = INK
    alpha = (a | ring).astype(np.float64)
    # l'ombre douce au sol (sous les pieds), derrière l'objet
    H, W = a.shape
    fx, fy = view['footX'], view['footY']
    sh = np.zeros((H, W))
    if o.get('shadow'):
        im = Image.new('L', (W, H), 0)
        rw = o['shadow'] * rpx / 2; rh = rw * 0.24
        ImageDraw.Draw(im).ellipse((fx - rw, fy - rh, fx + rw, fy + rh), fill=255)
        im = im.filter(ImageFilter.GaussianBlur(rh * 0.45))
        sh = np.asarray(im, dtype=np.float64) / 255.0 * 0.3
    out_a = alpha + sh * (1 - alpha)
    pre = rgb * alpha[..., None] + np.array(INK, dtype=np.float64) * (sh * (1 - alpha))[..., None]   # prémultiplié
    # réduction (alpha prémultiplié) puis retour en couleurs « droites »
    hw, hh = W // SS, H // SS
    pre = pre[:hh * SS, :hw * SS].reshape(hh, SS, hw, SS, 3).mean((1, 3))
    out_a = out_a[:hh * SS, :hw * SS].reshape(hh, SS, hw, SS).mean((1, 3))
    rgb2 = np.where(out_a[..., None] > 1e-4, pre / np.maximum(out_a[..., None], 1e-4), 0)
    img = np.dstack([np.clip(rgb2, 0, 255), np.clip(out_a * 255, 0, 255)]).round().astype(np.uint8)
    # recadrage serré (2 px de marge) ; l'ancre suit
    ys, xs = np.nonzero(img[..., 3] > 2)
    x0, x1 = max(0, xs.min() - 2), min(hw, xs.max() + 3)
    y0, y1 = max(0, ys.min() - 2), min(hh, ys.max() + 3)
    img = img[y0:y1, x0:x1]
    return Image.fromarray(img, 'RGBA'), (fx / SS - x0, fy / SS - y0)

def webp(im):
    b = io.BytesIO(); im.save(b, 'WEBP', quality=86, method=6, alpha_quality=90)
    return b.getvalue()

class Quiet(http.server.SimpleHTTPRequestHandler):
    models = None
    def log_message(self, *a): pass
    def translate_path(self, path):                            # /models/x.glb → le dossier des GLB ; le reste : tools/
        p = path.split('?', 1)[0]
        if p.startswith('/models/'):
            return os.path.join(self.models, os.path.basename(p))
        return super().translate_path(path)

async def render_all(models, preview, only=None):
    from playwright.async_api import async_playwright
    Quiet.models = models
    socketserver.TCPServer.allow_reuse_address = True
    srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=HERE))
    port = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    done = {}
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome',
                                    args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        page = await b.new_page()
        errs = []
        page.on('pageerror', lambda e: errs.append(str(e)))
        page.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        await page.goto(f'http://127.0.0.1:{port}/decor3d/render.html')
        await page.wait_for_function('window.rendererReady === true', timeout=30000)
        for o in OBJECTS:
            if only and o['key'] not in only: continue
            if 'glb' in o and not os.path.exists(os.path.join(models, o['glb'])):
                print(f"  {o['key']:7s} : pas de {o['glb']}, image gardée"); continue
            spec = dict(light=LIGHT, shade=SHADE, band=[0.0, 0.1], views=o.get('views', VIEWS), height=o['height'],
                        ppm=o['ppm'] * SS, yaw0=o.get('yaw0', 0))
            if 'glb' in o: spec['url'] = '/models/' + o['glb']
            else: spec.update(proc=o['proc'], color=o.get('color'), seam=o.get('seam'))
            res = await page.evaluate('s => renderModel(s)', spec)
            views = []
            for i, v in enumerate(res['views']):
                im, (ax, ay) = toon(v, o)
                data = webp(im)
                views.append(dict(w=im.width, h=im.height, ax=round(ax, 1), ay=round(ay, 1),
                                  src='data:image/webp;base64,' + base64.b64encode(data).decode()))
                if preview: im.save(os.path.join(preview, f"{o['key']}_{i}.png"))
                print(f"  {o['key']:7s} vue {i} : {im.width}×{im.height} px, {len(data) / 1024:.1f} Ko")
            done[o['key']] = dict(ppm=o['ppm'], m=[round(x, 2) for x in res['size']], tris=int(res['tris']), views=views)
        if errs: print('erreurs de la page :', errs[:5])
        await b.close()
    srv.shutdown()
    return done

HEAD = """/* js/render/decor-data.js — FICHIER FABRIQUÉ par tools/make_decor.py : ne pas le modifier à la main.
   Le décor 3D du monde 1 « La cour de récré » (arbre, banc, panier de basket, plot, école de face et vue de côté,
   jardinière fleurie, structure de jeux avec toboggan) : modèles faits avec
   Meshy (meshy.ai), licence CC BY 4.0 (creativecommons.org/licenses/by/4.0), rendus en images « dessin animé »
   (2 tons, contour noir) et réduits par tools/make_decor.py. Le ballon est une sphère faite pour le jeu.
   Une image par côté du chemin (views[0] : objet à gauche, views[1] : à droite) ; ppm = pixels par mètre ;
   ax, ay = le point posé au sol (px). Le dessin est dans js/render/decor.js. */
(function (S) {
'use strict';
S.DECOR_DATA = """

def existing(path):
    """Les objets déjà dans js/render/decor-data.js (une ligne par objet : « clé: {…} »), pour garder ceux qu'on ne
    refait pas."""
    old = {}
    if os.path.exists(path):
        for line in open(path, encoding='utf-8'):
            m = re.match(r'^  (\w+): (\{.*\}),?$', line.rstrip('\n'))
            if m: old[m.group(1)] = json.loads(m.group(2))
    return old

def main():
    only = next((set(a.split('=', 1)[1].split(',')) for a in sys.argv[1:] if a.startswith('--seulement=')), None)
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    if len(args) < 2:
        print('python3 -I tools/make_decor.py <dossier des GLB> js/render/decor-data.js [aperçus] [--seulement=a,b]'); sys.exit(1)
    models, out = os.path.abspath(args[0]), args[1]
    preview = args[2] if len(args) > 2 else None
    if preview: os.makedirs(preview, exist_ok=True)
    old = existing(out)
    done = asyncio.run(render_all(models, preview, only))
    for k in old:
        if k not in done: print(f'  {k:7s} : image gardée (déjà dans {os.path.basename(out)})')
    keys = [o['key'] for o in OBJECTS if o['key'] in done or o['key'] in old]
    lines = [f'  {k}: ' + json.dumps(done.get(k) or old[k], ensure_ascii=False, separators=(',', ':')) for k in keys]
    with open(out, 'w', encoding='utf-8') as f:
        f.write(HEAD + '{\n' + ',\n'.join(lines) + '\n};\n})(window.Soleil);\n')
    print(f'{out} : {os.path.getsize(out) / 1024:.0f} Ko, objets : {", ".join(keys)}')

if __name__ == '__main__':
    main()
