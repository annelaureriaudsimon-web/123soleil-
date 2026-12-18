# tools/stats/measure.py — Le tableau de statistiques du jeu (v3.1) : les mêmes mesures, toujours de la même façon,
# pour comparer avant / après une modification. Elles portent sur le build Poki (dist/poki), le fichier envoyé à Poki.
# Lance d'abord : node tools/build-poki.js   puis : python3 tools/stats/measure.py   (≈ 3 min ; écrit dist/stats.json)
#   CHROME=/chemin/vers/chrome    le navigateur (sinon celui de Playwright)
#   LIGHTHOUSE=/chemin/vers/cli   Lighthouse (sinon « npx lighthouse ») ; LIGHTHOUSE=non pour sauter cette partie
# Le vrai SDK de Poki ne marche que sur Poki : ici, le faux SDK des tests (tools/tests/fake_poki_sdk.js) le remplace,
# comme dans test_poki.py. Les mesures du « téléphone moyen » imitent celles de PageSpeed Insights : processeur ralenti 4×,
# réseau 4G lente (150 ms d'aller-retour, 1,6 Mbit/s).
import asyncio, gzip, http.server, json, os, shutil, statistics, subprocess, sys, tempfile, threading
from playwright.async_api import async_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
BUILD = os.path.join(ROOT, 'dist', 'poki')
SDK = 'https://game-cdn.poki.com/scripts/v2/poki-sdk.js'
CHROME = os.environ.get('CHROME') or None
RUNS_LH, RUNS_READY, RUNS_FRAME = 3, 5, 3

def site_copy():
    """Copie du build avec le faux SDK à la place du vrai (même nom de fichier, servi par le serveur local)."""
    d = tempfile.mkdtemp(prefix='soleil-stats-')
    shutil.copytree(BUILD, d, dirs_exist_ok=True)
    p = os.path.join(d, 'index.html')
    html = open(p, encoding='utf8').read()
    assert SDK in html, 'le build ne charge pas le SDK Poki'
    open(p, 'w', encoding='utf8').write(html.replace(SDK, 'poki-sdk.js'))
    shutil.copy(os.path.join(ROOT, 'tools', 'tests', 'fake_poki_sdk.js'), os.path.join(d, 'poki-sdk.js'))
    return d

def serve(d):
    """Petit serveur local qui compresse (gzip) comme le ferait le serveur de Poki."""
    class H(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *a, **k): super().__init__(*a, directory=d, **k)
        def log_message(self, *a): pass
        def do_GET(self):
            path = self.translate_path(self.path)
            if not os.path.isfile(path): return super().do_GET()
            body = open(path, 'rb').read()
            zipped = 'gzip' in (self.headers.get('Accept-Encoding') or '')
            if zipped: body = gzip.compress(body, 9)
            self.send_response(200)
            self.send_header('Content-Type', self.guess_type(path))
            if zipped: self.send_header('Content-Encoding', 'gzip')
            self.send_header('Content-Length', str(len(body)))
            self.send_header('Cache-Control', 'max-age=31536000')
            self.end_headers(); self.wfile.write(body)
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, f'http://127.0.0.1:{srv.server_address[1]}/index.html'

def size():
    """Le poids téléchargé AU DÉMARRAGE (compressé, comme le sert Poki) ; v3.1 : la 3D (game3d.js) arrive après, à part."""
    kb = lambda n: round(n / 1024, 1)
    gz = lambda f: len(gzip.compress(open(os.path.join(BUILD, f), 'rb').read(), 9))
    first = ['index.html', 'game.js', 'style.css']
    later = [f for f in ['game3d.js'] if os.path.isfile(os.path.join(BUILD, f))]
    z = os.path.join(ROOT, 'dist', 'soleil-poki.zip')
    return {'brut_ko': kb(sum(os.path.getsize(os.path.join(BUILD, f)) for f in first)), 'compresse_ko': kb(sum(gz(f) for f in first)),
            'apres_demarrage_ko': kb(sum(gz(f) for f in later)), 'zip_ko': kb(os.path.getsize(z))}

def lighthouse(url):
    lh = os.environ.get('LIGHTHOUSE', '')
    if lh == 'non': return None
    cmd = ['node', lh] if lh else ['npx', '--yes', 'lighthouse']
    env = dict(os.environ, CHROME_PATH=CHROME or os.environ.get('CHROME_PATH', ''))
    runs = []
    for i in range(RUNS_LH):
        out = os.path.join(tempfile.gettempdir(), f'soleil-lh-{i}.json')
        subprocess.run(cmd + [url, '--quiet', '--output=json', f'--output-path={out}', '--locale=fr',
                              '--only-categories=performance,accessibility,best-practices,seo',
                              '--chrome-flags=--headless=new --no-sandbox --disable-gpu'], env=env, check=True, timeout=300)
        r = json.load(open(out))
        cat = {k: (None if v['score'] is None else round(v['score'] * 100)) for k, v in r['categories'].items()}
        a = r['audits']
        num = lambda k: (a[k].get('numericValue') if a.get(k) and a[k].get('score') is not None else None)
        bad = {k: sorted(x['id'] for x in v['auditRefs'] if x['weight'] > 0 and a[x['id']]['score'] is not None and a[x['id']]['score'] < 1)
               for k, v in r['categories'].items()}
        runs.append({'notes': cat, 'fcp_ms': num('first-contentful-paint'), 'lcp_ms': num('largest-contentful-paint'),
                     'tbt_ms': num('total-blocking-time'), 'si_ms': num('speed-index'), 'cls': num('cumulative-layout-shift'),
                     'a_corriger': bad, 'version': r['lighthouseVersion']})
    perf = lambda x: -1 if x['notes']['performance'] is None else x['notes']['performance']
    runs.sort(key=perf)
    best = runs[len(runs) // 2]                                  # la course du milieu (médiane de la performance)
    best['performance_des_3'] = [x['notes']['performance'] for x in runs]
    return best

async def ready_time(b, url):
    """Temps entre l'ouverture de la page et le moment où le jeu est prêt (gameLoadingFinished), 1re visite."""
    times, frames = [], []
    for _ in range(RUNS_READY):
        ctx = await b.new_context(viewport={'width': 412, 'height': 823}, device_scale_factor=1, locale='fr-FR', has_touch=True, is_mobile=True)
        await ctx.add_init_script("""(() => { let sdk; Object.defineProperty(window, 'PokiSDK', { configurable: true,
          get: () => sdk, set: v => { sdk = v; const f = v.gameLoadingFinished; v.gameLoadingFinished = function () { window.__readyAt = performance.now(); return f.apply(this, arguments); }; } });
          const raf = window.requestAnimationFrame; window.requestAnimationFrame = function (cb) { return raf.call(window, t => { if (!window.__frameAt && window.Soleil && Soleil.Poki && Soleil.Poki.loaded) window.__frameAt = performance.now(); cb(t); }); }; })()""")
        page = await ctx.new_page()
        cdp = await ctx.new_cdp_session(page)
        await cdp.send('Network.enable')
        await cdp.send('Network.emulateNetworkConditions', {'offline': False, 'latency': 150, 'downloadThroughput': 1.6 * 1024 * 1024 / 8, 'uploadThroughput': 750 * 1024 / 8})
        await cdp.send('Emulation.setCPUThrottlingRate', {'rate': 4})
        await page.goto(url, wait_until='domcontentloaded', timeout=60000)
        await page.wait_for_function('window.__readyAt && window.__frameAt', timeout=60000, polling=50)
        r = await page.evaluate('[window.__readyAt, window.__frameAt]')
        times.append(r[0] / 1000); frames.append(r[1] / 1000)
        await ctx.close()
    return {'pret_s': round(statistics.median(times), 2), 'premiere_image_s': round(statistics.median(frames), 2), 'essais_s': [round(t, 2) for t in times]}

BOT = open(os.path.join(ROOT, 'tools', 'tests', 'test_poki.py'), encoding='utf8').read().split('BOT = """', 1)[1].split('"""', 1)[0]

async def frame_time(b, url):
    """Temps de calcul d'une image (logique + dessin), au niveau 1-7 avec 5 rivaux, comme le test 10 de test_levels.py."""
    ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=1, locale='fr-FR')
    await ctx.add_init_script("localStorage.setItem('soleil.onboard', '3');")
    page = await ctx.new_page()
    await page.goto(url)
    await page.wait_for_function('window.Soleil && Soleil.Poki && Soleil.Poki.loaded', timeout=30000)
    await page.evaluate(BOT)
    runs = []
    for _ in range(RUNS_FRAME):
        await page.evaluate("Soleil.WorldMap.open(); Soleil.Levels.open('w1-7', false); LVBOT('good', 60 * 8)")
        runs.append(await page.evaluate("(() => { const t0 = performance.now(); for (let i = 0; i < 120; i++) { LVBOT('good', 1); Soleil.render(); } return (performance.now() - t0) / 120; })()"))
    await ctx.close()
    return {'image_ms': round(min(runs), 2), 'essais_ms': [round(x, 2) for x in runs]}

async def console_count(b, url):
    """Erreurs et avertissements dans la console : chargement, 1re partie (3 s de course), pause, carte du monde."""
    ctx = await b.new_context(viewport={'width': 412, 'height': 823}, locale='fr-FR')
    page = await ctx.new_page()
    msgs = []
    page.on('console', lambda m: msgs.append(f'{m.type}: {m.text[:120]}') if m.type in ('error', 'warning') else None)
    page.on('pageerror', lambda e: msgs.append(f'exception: {str(e)[:120]}'))
    await page.goto(url)
    await page.wait_for_function('window.Soleil && Soleil.Poki && Soleil.Poki.loaded', timeout=30000)
    await page.keyboard.down('Space'); await page.wait_for_timeout(3000); await page.keyboard.up('Space')
    await page.keyboard.press('Escape'); await page.wait_for_timeout(500); await page.keyboard.press('Escape')
    await page.wait_for_timeout(1500)
    await ctx.close()
    return {'messages': len(msgs), 'liste': msgs[:10]}

async def main():
    d = site_copy()
    srv, url = serve(d)
    res = {'version': open(os.path.join(ROOT, 'CHANGELOG.md'), encoding='utf8').read().split('## v', 1)[1].split()[0], 'poids': size()}
    print('Poids :', res['poids'])
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--disable-gpu', '--no-sandbox'])
        res['pret'] = await ready_time(b, url); print('Prêt à jouer :', res['pret'])
        res['image'] = await frame_time(b, url); print('Image :', res['image'])
        res['console'] = await console_count(b, url); print('Console :', res['console'])
        await b.close()
    res['lighthouse'] = lighthouse(url); print('Lighthouse :', json.dumps(res['lighthouse'], ensure_ascii=False))
    srv.shutdown(); shutil.rmtree(d, ignore_errors=True)
    out = os.path.join(ROOT, 'dist', 'stats.json')
    json.dump(res, open(out, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    print('→', out)

asyncio.run(main())
