r"""Genera los íconos PNG de la PWA (icons/) dibujando "Aa" con la fuente Andika.
Usa Playwright con el Edge instalado en Windows (no descarga navegadores).
    .\.venv\Scripts\python.exe tools\iconos.py
"""
from pathlib import Path

from playwright.sync_api import sync_playwright

RAIZ = Path(__file__).resolve().parent.parent
HTML = """<html><head><style>
@font-face {{ font-family: Andika; font-weight: 700; src: url(fonts/andika-700.woff2); }}
html, body {{ margin: 0; background: transparent; }}
div {{ width: {s}px; height: {s}px; display: grid; place-items: center; background: #6c4ce0;
      border-radius: {r}px; font: 700 {f}px Andika; color: #fff; line-height: 1; padding-bottom: {pb}px; box-sizing: border-box; }}
b {{ color: #ffd23f; }}
</style></head><body><div>A<b>a</b></div></body></html>"""

(RAIZ / "icons").mkdir(exist_ok=True)
with sync_playwright() as p:
    nav = p.chromium.launch(channel="msedge")
    for nombre, s, r, escala in [("icon-192", 192, 42, .55), ("icon-512", 512, 112, .55), ("icon-maskable-512", 512, 0, .42)]:
        pag = nav.new_page(viewport={"width": s, "height": s})
        tmp = RAIZ / "_icono.html"
        tmp.write_text(HTML.format(s=s, r=r, f=int(s * escala), pb=int(s * .06)), encoding="utf-8")
        pag.goto(tmp.as_uri())
        pag.evaluate("document.fonts.ready")
        pag.screenshot(path=str(RAIZ / f"icons/{nombre}.png"), omit_background=True)
        tmp.unlink()
    nav.close()
print("íconos listos")
