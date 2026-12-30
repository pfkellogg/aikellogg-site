"""smk37_installer.py SITE: SLOOP Pro's installer and editor (web/make_site.py --pro, GPL-3.0) into public/smk37-sloop,
with our warnings on top, our source link, and no offline copy (a test build must never be kept by a browser)."""
import re, shutil, sys
from pathlib import Path
src, out = Path(sys.argv[1]), Path(__file__).resolve().parent.parent / 'public/smk37-sloop'
shutil.rmtree(out, ignore_errors=True)
for d in ('firmware', 'webapp/installer', 'webapp/editor'): shutil.copytree(src / d, out / d)
for f in src.glob('webapp/icon-*.png'): shutil.copy(f, out / 'webapp')
SRC = 'https://github.com/pfkellogg/sloop-fm1/tree/smk37-big-screen'
BANNER = '''<div style="border:4px solid #ff4040;background:#300;color:#fff;padding:14px 18px;margin:16px 0;font-size:20px;line-height:1.45">
<b style="font-size:26px;color:#ffd21f">NOT FOR THE FM-1. SMK-37 only.</b><br>
<b>TEST BUILD, never tried on a real keyboard.</b> SLOOP Pro 2.8.5 with FM-1 Big Screen, changed by AIKellogg. It is not the official
SLOOP Pro. Use it at your own risk. <b>Back up your keyboard first.</b><br>
<a style="color:#ffd21f" href="/#/smk37">Read this first, and tell us if it worked</a></div>'''
for p in ('installer', 'editor'):
    f = out / f'webapp/{p}/index.html'; s = f.read_text()
    s, n = re.subn(r'if \("serviceWorker" in navigator[^\n]*\n\s*navigator\.serviceWorker\.register\("\.\./sw\.js"\)\.catch\(\(\) => \{\}\);', '', s); assert n == 1, (p, n)
    s, n = re.subn(r'<link rel="manifest" href="\.\./sloop\.webmanifest">', '<meta name="robots" content="noindex">', s); assert n == 1, (p, n)
    if p == 'installer':
        a = '<h1 data-t="h1"></h1>'; assert s.count(a) == 1; s = s.replace(a, BANNER + '\n  ' + a)
        a = '<a href="https://github.com/isod89/sloop-pro" target="_blank" rel="noopener">github.com/isod89/sloop-pro</a>'; assert s.count(a) == 1
        s = s.replace(a, a + f'<br>\n    This changed version, with its source code (GPL-3.0): <a href="{SRC}" target="_blank" rel="noopener">pfkellogg/sloop-fm1, branch smk37-big-screen</a>')
    f.write_text(s)
print('ok', sum(x.stat().st_size for x in out.rglob('*') if x.is_file()) // 1024, 'KB')
