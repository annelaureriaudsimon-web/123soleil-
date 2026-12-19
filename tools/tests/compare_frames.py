# Compare, image par image, le dessin du jeu entre une ancienne version et celle-ci (Playwright).
# But : prouver qu'une phase n'a rien changé à ce qui devait rester pareil (course infinie, monde 1).
# v2.7 : compare aussi l'ÉTAT DU JEU à chaque image (où est chacun, ce que fait le soleil, le résultat…).
# Contre une version d'avant la v2.7 (sans js/render/sprites.js), toutes les images changent, et c'est voulu :
# c'est la passe graphismes (ombrage, reflets, lumière du soir, effets de Kenney). Ce qui doit rester identique,
# c'est le jeu lui-même : l'état de la partie, image par image. Pour la suite, comparer avec la v2.7.
# v2.8 (les personnages 3D, js/render/chars3d.js) : le navigateur de ce test n'a pas de vraie carte graphique, donc le
# jeu y garde le dessin d'avant. Contre la v2.7, les 94 images doivent être identiques : le filet de sécurité est
# exactement l'ancien dessin, et three.js (qui a son propre petit générateur pour ses identifiants) ne change pas le
# hasard visuel du jeu.
# Lance : python3 tools/tests/compare_frames.py /chemin/vers/l/ancienne/version
#         (le dossier qui contient l'ancien index.html, par exemple le zip de la phase précédente décompressé)
# Variable CHROME=/chemin/vers/chrome pour utiliser un autre navigateur.
# Les deux versions reçoivent la même graine, le même hasard visuel et une horloge figée. Seul le canvas est
# comparé (pas les messages HTML, qui ont des animations CSS). Le son est désactivé : son horloge est réelle.
# Joueur qui revient (soleil.onboard = 3, une partie déjà jouée) : pas de premiers pas ni de tutoriel de 1re course.
# Le SDK Poki est coupé (comme hors ligne) : le jeu passe en mode de secours.
import asyncio, hashlib, os, sys
from playwright.async_api import async_playwright

NEW = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
INIT = """
(() => { localStorage.setItem('soleil.onboard', '3'); localStorage.setItem('soleil.plays', '1');
  let s = 12345; Math.random = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  const T0 = 1763600000000; Date.now = () => T0; performance.now = () => 1000; window.requestAnimationFrame = () => 0;
  let c = 777; crypto.getRandomValues = a => { for (let i = 0; i < a.length; i++) a[i] = (c = (c * 69069 + 1) >>> 0); return a; };
  window.AudioContext = undefined; window.webkitAudioContext = undefined;   // pas de son : son horloge est réelle (la musique du boss tirerait du hasard visuel)
  window.BOT = () => { const S = Soleil, L = S.Levels, m = L.m;          // robot « bon joueur » du monde 1
    if (L.phase === 'intro' || L.phase === 'boss') L.press();
    if (m && L.phase === 'play') { const w = m.sun;
      S.pressing = !((w.state === 'chant' && (w.textKind === 'so' || w.textKind === 'trigger')) || w.state === 'turn' || w.state === 'look'); }
    else S.pressing = false;
    S.update(1 / 60); }; })();
"""
CANVAS = "document.querySelector('canvas').toDataURL('image/png')"
# L'état de la partie (rien de ce qui n'est que du dessin : ni tremblement, ni particules, ni angle des rayons)
STATE = """(() => { const S = Soleil, L = S.Levels, m = L && L.m, r = S.runner, w = S.watcher, f = x => Math.round((x || 0) * 1000) / 1000;
  return JSON.stringify({ st: S.state, ph: L && L.phase, z: f(r.z), v: f(r.v), toast: f(r.toast), statue: f(r.statue),
    w: [w.state, f(w.t), f(w.turnP), String(w.text || ''), w.textKind || ''], t: m ? f(m.t) : 0, res: m && m.result ? (m.result.why || 'fin') : null,
    rv: m ? m.rivals.map(q => [q.state, f(q.z), f(q.v)]) : [] }); })()"""
SIZES = [(390, 844), (844, 390)]                   # portrait et paysage
ENDLESS_Z = [0, 140, 260, 410, 560, 720, 900]      # course infinie : boue, verglas, descente selon la distance
LEVELS = ['w1-1', 'w1-3', 'w1-5', 'w1-7', 'w1-8']  # monde 1, boss compris
# Différences voulues depuis la v2.2 : le niveau 1 est un départ en douceur avec un tutoriel dessiné (main ou touche Espace)
EXPECTED = ('w1-1 ',)
# v2.5 : contre la v2.4, TOUTES les images des niveaux changent, et c'est voulu : plus de « SO » (le chant et son rythme),
# demi-tours plus longs, le « ding » dès le monde 1 et, à partir du niveau 3, le coucher du soleil (le ciel et le soleil
# bougent, la barre « jusqu'à la nuit »). Seules les images de la course infinie (sans chant à l'écran) doivent rester
# identiques. Pour la suite, comparer avec la v2.5.
EXPECTED_V25 = ('w1-1 ', 'w1-3 ', 'w1-5 ', 'w1-7 ', 'w1-8 ')
# Depuis la v2.4 (daltoniens) : les images où « SOLEIL ! » ou un mot piège est à l'écran ont l'étoile « POW » ou le mot rayé.
# Vérifié : en retirant ces deux dessins (js/render/hud.js, drawBurst / drawStrike), les 94 images sont identiques à la v2.2.
EXPECTED_CHANT = ('w1-3 image 320', 'w1-3 image 1600', 'w1-8 image 320')
FRAMES = [20, 150, 320, 520, 760, 1000, 1300, 1600]
# v3.6 (la direction artistique de la cour) : un seul style pour le décor 3D, donc l'arbre 3D de la course infinie (et de
# l'écran d'accueil) est le nouvel arbre (godot/assets/models/cour.glb). Contre une version d'avant la v3.6, les images
# de la course infinie changent, et c'est voulu, À CONDITION qu'elles redeviennent identiques sans les images 3D (le
# test le vérifie : il redessine chaque image de la course infinie sans elles, dans les deux versions).

async def frames(b, root, w, h):
    ctx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, locale='fr-FR')
    await ctx.add_init_script(INIT); page = await ctx.new_page()
    await ctx.route('**/poki-sdk.js', lambda r: r.fulfill(status=200, content_type='application/javascript', body='window.PokiSDKfailed = true;'))
    await page.goto('file://' + root + '/index.html'); await page.wait_for_timeout(300)
    await page.wait_for_function("!Soleil.booting")                  # v2.2 : le titre pendant l'initialisation du SDK
    out = []
    for z in ENDLESS_Z:
        await page.evaluate(f"""(() => {{ const S = Soleil; S.seedF = 0.37; if (S.state !== 'play') document.getElementById('freeBtn').click();
          S.runner.z = {z}; S.runner.v = 0; S.render(); }})()""")
        h = hashlib.md5((await page.evaluate(CANVAS)).encode()).hexdigest()
        await page.evaluate("(() => { const S = Soleil, ds = S.decorSprite; S.decorSprite = () => false; S.render(); S.decorSprite = ds; })()")   # v3.6 : sans les images 3D
        h2 = hashlib.md5((await page.evaluate(CANVAS)).encode()).hexdigest()
        await page.evaluate("Soleil.render()")
        out.append((f'course infinie {z} m', h, await page.evaluate(STATE), h2))
    for lv in LEVELS:
        await page.evaluate(f"Soleil.WorldMap.open(); Soleil.Levels.open('{lv}', false)")
        done = 0
        for f in FRAMES:
            await page.evaluate(f"(() => {{ for (let i = 0; i < {f - done}; i++) BOT(); Soleil.render(); }})()"); done = f
            out.append((f'{lv} image {f}', hashlib.md5((await page.evaluate(CANVAS)).encode()).hexdigest(), await page.evaluate(STATE), None))
    await ctx.close()
    return out

async def main():
    if len(sys.argv) < 2 or not os.path.isfile(os.path.join(sys.argv[1], 'index.html')):
        print(__doc__ or 'Usage : python3 tools/tests/compare_frames.py /chemin/vers/l/ancienne/version'); sys.exit(2)
    old = os.path.abspath(sys.argv[1])
    pre27 = not os.path.isfile(os.path.join(old, 'js', 'render', 'sprites.js'))   # l'ancienne version est d'avant les graphismes v2.7
    pre36 = 'treeT' not in open(os.path.join(old, 'js', 'render', 'decor-data.js'), encoding='utf-8').read() if os.path.isfile(os.path.join(old, 'js', 'render', 'decor-data.js')) else False
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--disable-gpu'])
        same = tot = wanted = 0
        sameState = 0
        for (w, h) in SIZES:
            a, c = await frames(b, old, w, h), await frames(b, NEW, w, h)
            for (name, h1, s1, n1), (_, h2, s2, n2) in zip(a, c):
                tot += 1; same += h1 == h2; sameState += s1 == s2
                if s1 != s2: print(f'  ❌ {w}×{h} {name} : l\'ÉTAT DU JEU est différent\n      avant {s1}\n      après {s2}')
                if h1 != h2 and pre27: wanted += 1                  # v2.7 : les graphismes, partout (voulu)
                elif h1 != h2 and (name.startswith(EXPECTED) or name.startswith(EXPECTED_V25) or name in EXPECTED_CHANT): wanted += 1; print(f'  ✳️  {w}×{h} {name} : différent (voulu)')
                elif h1 != h2 and pre36 and n1 and n1 == n2: wanted += 1; print(f'  ✳️  {w}×{h} {name} : différent (voulu : l’arbre 3D de la v3.6 ; identique sans les images 3D)')
                elif h1 != h2: print(f'  ❌ {w}×{h} {name} : différent')
        bad = tot - same - wanted
        why = 'v2.7 : les graphismes (ombrage, reflets, lumière du soir, effets de Kenney)' if pre27 else 'niveaux : v2.5, plus de « SO » et coucher du soleil' + (' ; v3.6 : la cour et l’arbre 3D' if pre36 else '')
        extra = f', {wanted} différence{"s" if wanted > 1 else ""} voulue{"s" if wanted > 1 else ""} ({why})' if wanted else ''
        print(f'BILAN : {same}/{tot} images identiques{extra}, {bad} différence{"s" if bad > 1 else ""} non voulue{"s" if bad > 1 else ""}')
        print(f'ÉTAT DU JEU : {sameState}/{tot} images avec exactement le même état de partie')
        await b.close()
        sys.exit(0 if bad == 0 and sameState == tot else 1)

asyncio.run(main())
