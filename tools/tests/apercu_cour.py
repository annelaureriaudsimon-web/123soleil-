# Aperçu « avant / après » de la cour (monde 1, niveau 1-3) aux 3 moments de l'aperçu : il reste 120, 90 et 62 m.
# v3.6 (la direction artistique de la cour). Une image par moment : en haut le paysage (1280×720), en bas le téléphone
# en hauteur (390×844), l'ancienne version à gauche, celle-ci à droite. Le hasard est fixé : les deux versions jouent la
# même partie (le robot « bon joueur » de test_poki.py, sans les particules).
# Lance : python3 tools/tests/apercu_cour.py <dossier de l'ancienne version> [dossier où écrire les images]
#         (le dossier qui contient l'ancien index.html : par exemple « git worktree add ../avant main »)
# Il faut Playwright, Pillow et Google Chrome (variable CHROME=/chemin/vers/chrome pour en prendre un autre).
import asyncio, base64, io, os, sys
from playwright.async_api import async_playwright
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
NEW = os.path.abspath(os.path.join(HERE, '..', '..'))
FAKE = open(os.path.join(HERE, 'fake_poki_sdk.js')).read()
BOT = open(os.path.join(HERE, 'test_poki.py'), encoding='utf8').read().split('BOT = """')[1].split('"""')[0]
ZS, LEN = [30, 60, 88], 150                         # le 1-3 fait 150 m : il reste 120, 90, 62 m

async def shots(b, root, w, h):
    ctx = await b.new_context(viewport={'width': w, 'height': h}, locale='fr-FR', device_scale_factor=1)
    await ctx.route('**/poki-sdk.js', lambda r: r.fulfill(status=200, content_type='application/javascript', body=FAKE))
    await ctx.add_init_script("window.__adMs = 0; localStorage.setItem('soleil.onboard', '3');"
                              "let s = 99; Math.random = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };")
    page = await ctx.new_page()
    await page.goto(f'file://{root}/index.html', wait_until='domcontentloaded')
    await page.wait_for_function("window.Soleil && Soleil.Poki && Soleil.Poki.loaded", timeout=8000, polling=50)
    await page.evaluate(BOT)
    await page.wait_for_function("Soleil.decorReady && Soleil.decorReady()", timeout=8000)
    await page.evaluate("Soleil.WorldMap.open(); Soleil.Levels.open('w1-3', false); LVBOT('none', 15); Soleil.Levels.press();")
    out = []
    for z in ZS:
        url = await page.evaluate("""(z) => { const S = Soleil; LVBOT('good', 60 * 90, () => S.runner.z >= z);
          S.particles.length = 0; for (let i = 0; i < 12; i++) S.render(); return document.querySelector('canvas').toDataURL('image/png'); }""", z)
        out.append(Image.open(io.BytesIO(base64.b64decode(url.split(',')[1]))).convert('RGB'))
    await ctx.close()
    return out

def label(im, text):
    d = ImageDraw.Draw(im)
    try: f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 26)
    except Exception: f = ImageFont.load_default()
    d.rectangle([0, 0, d.textlength(text, font=f) + 24, 40], fill=(30, 30, 40)); d.text((12, 6), text, fill=(255, 255, 255), font=f)

async def main():
    if len(sys.argv) < 2 or not os.path.isfile(os.path.join(sys.argv[1], 'index.html')):
        print('Usage : python3 tools/tests/apercu_cour.py <dossier de l’ancienne version> [dossier de sortie]'); sys.exit(2)
    old, dest = os.path.abspath(sys.argv[1]), (sys.argv[2] if len(sys.argv) > 2 else '.')
    os.makedirs(dest, exist_ok=True)
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--disable-gpu'])
        L = {k: await shots(b, r, 1280, 720) for k, r in (('avant', old), ('apres', NEW))}
        P = {k: await shots(b, r, 390, 844) for k, r in (('avant', old), ('apres', NEW))}
        await b.close()
    for i, z in enumerate(ZS):
        left = LEN - z
        la, lb = L['avant'][i], L['apres'][i]
        label(la, f'AVANT · {left} m'); label(lb, f'APRÈS · {left} m')
        pa, pb = [P[k][i].resize((int(390 * 0.82), int(844 * 0.82))) for k in ('avant', 'apres')]
        label(pa, 'AVANT'); label(pb, 'APRÈS')
        W, H = 1280 * 2 + 12, 720 + 12 + pa.height
        s = Image.new('RGB', (W, H), (24, 24, 30))
        s.paste(la, (0, 0)); s.paste(lb, (1292, 0))
        x0 = (W - (pa.width * 2 + 12)) // 2
        s.paste(pa, (x0, 732)); s.paste(pb, (x0 + pa.width + 12, 732))
        fn = os.path.join(dest, f'apercu_cour_{left}m.png'); s.save(fn); print(fn)

asyncio.run(main())
