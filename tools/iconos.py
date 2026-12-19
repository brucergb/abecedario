r"""Genera los íconos PNG de la PWA (icons/) dibujando "Aa" con la fuente Andika, y las fuentes de los
íconos de Android (assets/, de ahí los saca `npx @capacitor/assets generate --android`).
Usa Playwright con el Edge instalado en Windows (no descarga navegadores).
    .\.venv\Scripts\python.exe tools\iconos.py
"""
from pathlib import Path

from playwright.sync_api import sync_playwright

RAIZ = Path(__file__).resolve().parent.parent
HTML = """<html><head><style>
@font-face {{ font-family: Andika; font-weight: 700; src: url(fonts/andika-700.woff2); }}
html, body {{ margin: 0; background: transparent; }}
div {{ width: {s}px; height: {s}px; display: grid; place-items: center; background: {fondo};
      border-radius: {r}px; font: 700 {f}px Andika; color: #fff; line-height: 1; padding-bottom: {pb}px; box-sizing: border-box; }}
b {{ color: #ffd23f; }}
</style></head><body><div>A<b>a</b></div></body></html>"""

MORADO = "#6c4ce0"
# (archivo, tamaño, radio, escala de la letra, fondo). El primer plano del ícono adaptativo de Android
# va sin fondo y más chico: el sistema recorta en círculo o en otras formas (zona segura ~66 %).
ICONOS = [
    ("icons/icon-192", 192, 42, .55, MORADO), ("icons/icon-512", 512, 112, .55, MORADO),
    ("icons/icon-maskable-512", 512, 0, .42, MORADO),
    ("assets/icon-only", 1024, 0, .42, MORADO), ("assets/icon-foreground", 1024, 0, .34, "transparent"),
    ("assets/icon-background", 1024, 0, 0, MORADO),
]

(RAIZ / "icons").mkdir(exist_ok=True)
(RAIZ / "assets").mkdir(exist_ok=True)
with sync_playwright() as p:
    nav = p.chromium.launch(channel="msedge")
    for nombre, s, r, escala, fondo in ICONOS:
        pag = nav.new_page(viewport={"width": s, "height": s})
        tmp = RAIZ / "_icono.html"
        html = HTML.format(s=s, r=r, f=int(s * escala), pb=int(s * .06), fondo=fondo)
        if escala == 0:
            html = html.replace("A<b>a</b>", "")
        tmp.write_text(html, encoding="utf-8")
        pag.goto(tmp.as_uri())
        pag.evaluate("document.fonts.ready")
        pag.screenshot(path=str(RAIZ / f"{nombre}.png"), omit_background=True)
        tmp.unlink()
    nav.close()
print("íconos listos")
