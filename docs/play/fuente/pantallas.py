r"""Captura pantallas reales de la app para la ficha de Play (1080x1920, teléfono) con Edge sin ventana.
Sirve el repo en http://127.0.0.1:8793, crea un perfil de ejemplo ("Leo") con avance y stickers, y
guarda las capturas en docs/play/fuente/img/. Después, capturas.py les pone marco y título.
    .\.venv\Scripts\python.exe docs\play\fuente\pantallas.py
"""
import functools
import http.server
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

RAIZ = Path(__file__).resolve().parents[3]
SALIDA = Path(__file__).parent / "img"
PUERTO = 8793


class Silencioso(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def servir():
    manejador = functools.partial(Silencioso, directory=str(RAIZ))
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", PUERTO), manejador)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


# Perfil de ejemplo: 3 colecciones casi completas, estrellas y letras con distinto avance.
SEMBRAR = """async () => {
  const { COLECCIONES } = await import("./js/logica.js");
  const stickers = COLECCIONES.slice(0, 3).flatMap((c, i) => c.stickers.slice(0, [12, 9, 5][i]).map((s) => s.id ?? s));
  const stats = { a: { ok: 9, mal: 1 }, e: { ok: 8, mal: 1 }, i: { ok: 6, mal: 2 }, o: { ok: 7, mal: 1 }, u: { ok: 3, mal: 3 },
                  m: { ok: 5, mal: 1 }, p: { ok: 2, mal: 4 }, s: { ok: 4, mal: 2 } };
  const p = { id: "leo", nombre: "Leo", avatar: "1F981", estrellas: 268, stickers, stats,
              activas: JSON.parse(localStorage.getItem("abc.perfiles") || "[]")[0]?.activas, modo: "ambas" };
  localStorage.setItem("abc.perfiles", JSON.stringify([p]));
  localStorage.setItem("abc.actual", "leo");
}"""


def main(ancho=360, alto=640, escala=3, carpeta=SALIDA) -> None:
    carpeta.mkdir(parents=True, exist_ok=True)
    srv = servir()
    url = f"http://127.0.0.1:{PUERTO}/"
    with sync_playwright() as pw:
        nav = pw.chromium.launch(channel="msedge")
        ctx = nav.new_context(viewport={"width": ancho, "height": alto}, device_scale_factor=escala, is_mobile=True,
                              has_touch=True, service_workers="block", locale="es-MX")
        pag = ctx.new_page()
        pag.goto(url)
        pag.wait_for_load_state("networkidle")
        # crear un perfil por la interfaz (para tener activas válidas) y luego reemplazarlo por el de ejemplo
        if pag.locator("input").count():
            pag.fill("input", "Leo")
            pag.click("text=Guardar")
            pag.wait_for_timeout(500)
        pag.evaluate(SEMBRAR)

        def foto(nombre, ruta, preparar=None, espera=900):
            pag.goto(url + "#/" + ruta)
            pag.reload()
            pag.wait_for_timeout(espera)
            if preparar:
                preparar()
            pag.screenshot(path=str(carpeta / f"{nombre}.png"))
            print("  ", nombre)

        foto("menu", "menu")
        foto("letra", "letra/m")
        foto("abc", "abc")
        foto("donde", "juego/donde", espera=1500)
        foto("trazar", "juego/trazar/a", espera=1500)
        foto("album", "album")
        foto("papas", "papas")
        nav.close()
    srv.shutdown()
    srv.server_close()


if __name__ == "__main__":
    main()
