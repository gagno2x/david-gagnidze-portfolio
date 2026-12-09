# Screenshot helper for design review (not part of the site build).
# Usage: python3 -I scripts/shoot.py <outdir> [path ...]
import sys, subprocess, time, os, json
from playwright.sync_api import sync_playwright

out = sys.argv[1]
paths = sys.argv[2:] or ['/', '/projects/gagnex-avatar-shop/', '/projects/lanternrow/', '/nope']
os.makedirs(out, exist_ok=True)
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
srv = subprocess.Popen(['node', 'scripts/dev.js'], cwd=root, env={**os.environ, 'PORT': '4317'}, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.5)
report = {}
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for name, vp in [('desktop', {'width': 1440, 'height': 900}), ('mobile', {'width': 390, 'height': 844})]:
            ctx = b.new_context(viewport=vp, device_scale_factor=1, reduced_motion='reduce')
            for path in paths:
                pg = ctx.new_page()
                errs = []
                pg.on('console', lambda m, e=errs: e.append(m.text) if m.type == 'error' else None)
                pg.on('pageerror', lambda x, e=errs: e.append(str(x)))
                pg.goto(f'http://localhost:4317{path}', wait_until='networkidle')
                pg.wait_for_timeout(300)
                slug = (path.strip('/').replace('/', '_') or 'home')
                pg.screenshot(path=f'{out}/{slug}-{name}-fold.png')
                pg.screenshot(path=f'{out}/{slug}-{name}-full.png', full_page=True)
                sw = pg.evaluate('document.documentElement.scrollWidth')
                report[f'{slug}-{name}'] = {'errors': errs, 'scrollWidth': sw, 'viewport': vp['width']}
                pg.close()
            ctx.close()
        b.close()
finally:
    srv.terminate()
print(json.dumps(report, indent=1))
