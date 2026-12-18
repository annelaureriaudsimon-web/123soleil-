# tools/music/render.py — v3.3 : « Soleil en récré », la musique du jeu, en MP3 pour l'écouter sans jouer.
# Joue la partition de js/audio/theme.js (la même que le jeu, avec le même synthé) dans Chrome sans écran, hors temps
# réel (OfflineAudioContext), puis en fait un MP3 au volume d'une musique normale (-16 LUFS ; dans le jeu, elle est bien
# plus bas, sous les bruitages : voir THEME_VOL dans js/audio/music.js). Pratique après avoir changé une note.
# Il faut Playwright (pip install playwright) et ffmpeg (avec libmp3lame). CHROME=/chemin/vers/chrome si besoin.
#   python3 tools/music/render.py        → dist/soleil_en_recre.mp3 : deux tours de suite (≈ 2 min 04), pour entendre la boucle
#   python3 tools/music/render.py 1      → un seul tour (≈ 62 s)
import asyncio, base64, os, subprocess, sys, tempfile
from playwright.async_api import async_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
OUT = os.path.join(ROOT, 'dist', 'soleil_en_recre.mp3')
SR = 44100

PAGE = """<!doctype html><meta charset="utf-8"><script>%s</script><script>
async function render(loops, sr) {
  const G = Soleil.Song, t0 = 0, len = G.STEPS * G.SIX;
  const ctx = new OfflineAudioContext(2, Math.ceil(sr * len * loops), sr);
  const p = G.make(ctx, ctx.destination);
  for (let i = 0; i < G.STEPS * loops; i++) p.step(i, t0 + i * G.SIX);
  const buf = await ctx.startRendering();
  const n = buf.length, L = buf.getChannelData(0), R = buf.getChannelData(1), out = new DataView(new ArrayBuffer(44 + n * 4));
  const w = (o, s) => { for (let i = 0; i < s.length; i++) out.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); out.setUint32(4, 36 + n * 4, true); w(8, 'WAVEfmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true);
  out.setUint16(22, 2, true); out.setUint32(24, sr, true); out.setUint32(28, sr * 4, true); out.setUint16(32, 4, true);
  out.setUint16(34, 16, true); w(36, 'data'); out.setUint32(40, n * 4, true);
  for (let i = 0; i < n; i++) {
    out.setInt16(44 + i * 4, Math.round(Math.max(-1, Math.min(1, L[i])) * 32767), true);
    out.setInt16(46 + i * 4, Math.round(Math.max(-1, Math.min(1, R[i])) * 32767), true);
  }
  const bytes = new Uint8Array(out.buffer); let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return { wav: btoa(s), len, title: G.title };
}
</script>"""

async def main():
    loops = int(sys.argv[1]) if len(sys.argv) > 1 else 2
    src = open(os.path.join(ROOT, 'js', 'audio', 'theme.js'), encoding='utf8').read()
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--no-sandbox'])
        page = await b.new_page()
        await page.set_content(PAGE % src)
        r = await page.evaluate(f'render({loops}, {SR})')
        await b.close()
    with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as f:
        f.write(base64.b64decode(r['wav'])); tmp = f.name
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', tmp, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11',
                    '-ar', str(SR), '-c:a', 'libmp3lame', '-b:a', '160k', '-metadata', 'title=' + r['title'], OUT], check=True)
    os.unlink(tmp)
    print(f"{os.path.relpath(OUT, ROOT)} : « {r['title']} », {loops} tour(s) de {r['len']:.1f} s, {os.path.getsize(OUT) / 1024:.0f} Ko")

asyncio.run(main())
