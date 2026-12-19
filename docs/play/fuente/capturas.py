r"""Arma los gráficos de la ficha de Play a partir de las pantallas de img/ (ver pantallas.py):
capturas 1080x1920 con título, imagen destacada 1024x500 e ícono 512x512. Usa Edge sin ventana.
    .\.venv\Scripts\python.exe docs\play\fuente\pantallas.py
    .\.venv\Scripts\python.exe docs\play\fuente\capturas.py
"""
from pathlib import Path

from playwright.sync_api import sync_playwright

AQUI = Path(__file__).resolve().parent
RAIZ = AQUI.parents[2]
PLAY = AQUI.parent
FUENTE = (RAIZ / "fonts/andika-700.woff2").as_uri()
CSS = f"""@font-face {{ font-family: Andika; font-weight: 700; src: url({FUENTE}); }}
html, body {{ margin: 0; overflow: hidden; font-family: Andika, sans-serif; font-weight: 700; }}
.cap {{ width: 1080px; height: 1920px; background: linear-gradient(165deg, #6c4ce0 0%, #8a6cf0 55%, #b49cff 100%);
       color: #fff; position: relative; }}
.cap .t {{ padding: 96px 80px 0; height: 400px; box-sizing: border-box; text-align: center; }}
.cap h1 {{ font-size: 84px; line-height: 1.08; margin: 0; }}
.cap h1 b {{ color: #ffd23f; }}
.cap p {{ font-size: 42px; line-height: 1.3; margin: 26px 0 0; opacity: .95; }}
.cap .tel {{ position: absolute; left: 130px; right: 130px; top: 430px; height: 1460px; border-radius: 64px;
            background: #f6f1ff; overflow: hidden; box-shadow: 0 30px 80px rgba(30, 10, 90, .45); border: 14px solid #2b1d66; }}
.cap .tel img {{ width: 100%; display: block; }}
.dest {{ width: 1024px; height: 500px; background: linear-gradient(120deg, #6c4ce0, #9b7df5); color: #fff;
        display: flex; align-items: center; gap: 56px; padding: 0 70px; box-sizing: border-box; }}
.dest .aa {{ width: 300px; height: 300px; border-radius: 70px; background: #fff; color: #6c4ce0; display: grid;
            place-items: center; font-size: 190px; padding-bottom: 20px; box-sizing: border-box; flex: none;
            box-shadow: 0 20px 50px rgba(30, 10, 90, .35); }}
.dest .aa b {{ color: #e0a800; }}
.dest h1 {{ font-size: 96px; margin: 0; line-height: 1; }}
.dest p {{ font-size: 40px; margin: 22px 0 0; line-height: 1.25; }}
"""
CAPTURAS = {
    "01-letras": ("Aprende las letras <b>jugando</b>", "27 letras, su sonido y una palabra para cada una.", "menu"),
    "02-sonido": ("Cada letra con su <b>sonido</b>", "Nombre, sílabas y palabra con voz clara en español de México.", "letra"),
    "03-juegos": ("<b>8 juegos</b> para practicar", "¿Dónde está?, memorama, sílabas, arma la palabra y más.", "donde"),
    "04-trazo": ("Pinta la letra con el <b>trazo</b> correcto", "Flechas y números muestran por dónde empezar.", "trazar"),
    "05-stickers": ("Gana <b>stickers</b> y llena el álbum", "Un sobre sorpresa al terminar cada actividad.", "album"),
    "06-papas": ("Tú eliges las <b>letras</b>", "Zona de papás: avance por letra, sin anuncios ni internet.", "papas"),
}


def pagina(html: str) -> str:
    return f'<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><style>{CSS}</style></head><body>{html}</body></html>'


def main() -> None:
    (PLAY / "capturas").mkdir(exist_ok=True)
    tmp = AQUI / "_tmp.html"
    with sync_playwright() as pw:
        nav = pw.chromium.launch(channel="msedge")

        def render(html: str, ancho: int, alto: int, salida: Path) -> None:
            pag = nav.new_page(viewport={"width": ancho, "height": alto})
            tmp.write_text(pagina(html), encoding="utf-8")
            pag.goto(tmp.as_uri())
            pag.evaluate("document.fonts.ready")
            pag.wait_for_timeout(200)
            pag.screenshot(path=str(salida))
            pag.close()
            print("  ", salida.relative_to(RAIZ))

        for nombre, (titulo, sub, img) in CAPTURAS.items():
            src = (AQUI / "img" / f"{img}.png").as_uri()
            render(f'<div class="cap"><div class="t"><h1>{titulo}</h1><p>{sub}</p></div>'
                   f'<div class="tel"><img src="{src}"></div></div>', 1080, 1920, PLAY / "capturas" / f"{nombre}.png")
        render('<div class="dest"><div class="aa"><span>A<b>a</b></span></div><div><h1>Abecedario</h1>'
               '<p>Letras, sonidos y juegos<br>para aprender a leer.</p></div></div>', 1024, 500, PLAY / "destacada-1024x500.png")
        nav.close()
    tmp.unlink(missing_ok=True)
    # Ícono de la ficha: el mismo de Android (cuadrado completo; Play le pone las esquinas).
    from shutil import copyfile
    copyfile(RAIZ / "assets/icon-only.png", PLAY / "_icono-1024.png")


if __name__ == "__main__":
    main()
