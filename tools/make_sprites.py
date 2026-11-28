# tools/make_sprites.py — Fabrique js/render/sprites-data.js à partir du « Particle Pack » de Kenney.
#
# Le pack : « Particle Pack » 1.1 de Kenney Vleugels (kenney.nl), licence CC0 (domaine public) :
# libre pour un jeu publié, même commercial, sans obligation de citer (on le cite quand même, dans les docs).
# Copie utilisée : le dépôt GitHub « Calinou/kenney-particle-pack » (dossier addons/kenney_particle_pack).
#
# Lance (Python 3 + Pillow) :
#   python3 -I tools/make_sprites.py /chemin/vers/addons/kenney_particle_pack js/render/sprites-data.js
# (-I : mode isolé. Les fichiers téléchargés sont lus comme des données, jamais exécutés.)
#
# Ce que fait le script, pour chaque image choisie (512 × 512, gris + transparence) :
# - il recadre autour du centre (le dessin reste centré) ;
# - il réduit à la taille voulue (en alpha prémultiplié : pas de liseré sombre) ;
# - « white » : blanc + transparence (la couleur viendra du jeu) ;
#   « grey »  : gris + transparence (le jeu multiplie par une couleur : le relief de la fumée reste) ;
# - il écrit le tout en data URI dans un fichier JavaScript (rien n'est téléchargé pendant le jeu, et le jeu
#   marche toujours en double-cliquant sur index.html).
import base64, io, os, sys
from PIL import Image

# clé dans le jeu, image du pack, taille (px) ou (largeur, hauteur), genre
SPRITES = [
    ('spark',   'star_06',   48,       'white'),   # étincelle à 4 branches (étincelles, feux d'artifice)
    ('twinkle', 'star_07',   48,       'white'),   # scintillement à 8 branches (victoire, verglas, reflets)
    ('burst',   'magic_05',  64,       'white'),   # éclat doux (impact du regard, victoire)
    ('glow',    'circle_05', 48,       'white'),   # lueur ronde (halo chaud)
    ('trace',   'trace_06',  (16, 64), 'white'),   # trait de vitesse
    ('puff',    'smoke_04',  64,       'grey'),    # bouffée de poussière
    ('smoke',   'smoke_07',  96,       'grey'),    # fumée (grillé)
]

def crop_center(im, rect):
    """Recadre symétriquement autour du centre, au plus près du dessin (alpha > 4)."""
    w, h = im.size
    a = im.getchannel('A').point(lambda v: 255 if v > 4 else 0)
    box = a.getbbox() or (0, 0, w, h)
    cx, cy = w / 2, h / 2
    hx = max(cx - box[0], box[2] - cx) + 2
    hy = max(cy - box[1], box[3] - cy) + 2
    if not rect: hx = hy = max(hx, hy)
    hx, hy = min(hx, cx), min(hy, cy)
    return im.crop((int(cx - hx), int(cy - hy), int(cx + hx), int(cy + hy)))

def make(src_dir, name, size, kind):
    im = Image.open(os.path.join(src_dir, name + '.png')).convert('RGBA')
    r, g, b, a = im.split()
    lum = r
    if kind == 'white':                            # la luminosité devient de la couverture, la couleur est blanche
        alpha =Image.frombytes('L', im.size, bytes(int(x * y / 255) for x, y in zip(lum.tobytes(), a.tobytes())))
        white = Image.new('L', im.size, 255)
        im = Image.merge('RGBA', (white, white, white, alpha))
    else:                                          # gris éclairci (pas de bord noir), transparence d'origine
        top = max((v for v, al in zip(lum.tobytes(), a.tobytes()) if al > 8), default=255) or 255
        grey = Image.frombytes('L', im.size, bytes(min(255, int(110 + 145 * min(1.0, v / top))) for v in lum.tobytes()))
        im = Image.merge('RGBA', (grey, grey, grey, a))
    rect = isinstance(size, tuple)
    im = crop_center(im, rect)
    tw, th = size if rect else (size, size)
    im = im.convert('RGBa').resize((tw, th), Image.LANCZOS).convert('RGBA')
    out = im.convert('LA')
    buf = io.BytesIO(); out.save(buf, 'PNG', optimize=True)
    return tw, th, 'data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode('ascii')

def main():
    if len(sys.argv) != 3:
        print('Usage : python3 -I tools/make_sprites.py /chemin/vers/kenney_particle_pack js/render/sprites-data.js'); sys.exit(2)
    src_dir, out_path = sys.argv[1], sys.argv[2]
    lines = []
    total = 0
    for key, name, size, kind in SPRITES:
        w, h, uri = make(src_dir, name, size, kind)
        total += len(uri)
        lines.append(f"  {key}: {{ w: {w}, h: {h}, kind: '{kind}', from: '{name}', src: '{uri}' }}")
    head = ("/* js/render/sprites-data.js — FICHIER FABRIQUÉ par tools/make_sprites.py : ne pas le modifier à la main.\n"
            "   Les effets du « Particle Pack » 1.1 de Kenney Vleugels (kenney.nl), licence CC0 (domaine public).\n"
            "   Réduits, en gris + transparence, rangés ici en data URI : rien n'est téléchargé pendant le jeu.\n"
            "   Le dessin et la teinte sont dans js/render/sprites.js. */\n"
            "(function (S) {\n'use strict';\nS.SPRITE_DATA = {\n")
    with open(out_path, 'w', encoding='utf-8') as f:
        f.write(head + ',\n'.join(lines) + '\n};\n})(window.Soleil);\n')
    print(f'{len(SPRITES)} images, {total // 1024} Ko de data URI → {out_path}')

main()
