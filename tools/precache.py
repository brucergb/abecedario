r"""Prepara una publicación: genera precache.json (archivos que se guardan para usar la app sin
internet, cada uno con su hash), actualiza VERSION en sw.js para que los teléfonos descarguen la
versión nueva y escribe CHANGELOG.md a partir de data/cambios.json.

Correr después de cualquier cambio (PowerShell, desde la raíz del repo):
    .\.venv\Scripts\python.exe tools\precache.py

Antes de publicar algo que noten los papás, agrega una entrada al inicio de data/cambios.json
con el número de versión siguiente (1.0 → 1.1); la app muestra el primero como su versión.
"""
import hashlib
import json
import re
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
INCLUIR = ["index.html", "manifest.webmanifest", "css/*.css", "js/*.js", "data/*.json",
           "fonts/*.woff2", "img/*.svg", "icons/*.png", "audio/*.mp3"]


TEXTO = {".html", ".css", ".js", ".json", ".webmanifest", ".svg"}


def hash_de(b: bytes) -> str:
    return hashlib.sha256(b).hexdigest()[:12]


def contenido(p: Path) -> bytes:
    """Bytes del archivo tal como los publica GitHub Pages: los de texto con fin de línea LF, aunque en
    Windows git los deje con CRLF. Así el hash es el mismo en la PC y en el CI (que comprueba que se corrió)."""
    b = p.read_bytes()
    return b.replace(b"\r\n", b"\n") if p.suffix in TEXTO else b


archivos = sorted({p for patron in INCLUIR for p in RAIZ.glob(patron)})
hashes = {p.relative_to(RAIZ).as_posix(): hash_de(contenido(p)) for p in archivos}
hashes = {"./": hashes["index.html"], **hashes}  # la página de inicio se pide como "./"
version = hash_de(json.dumps(hashes, sort_keys=True).encode())[:10]

cambios = json.loads((RAIZ / "data/cambios.json").read_text(encoding="utf-8"))
app = cambios[0]["version"]

# el service worker baja solo los archivos cuyo hash cambió
(RAIZ / "precache.json").write_text(json.dumps({"version": version, "app": app, "archivos": hashes}, indent=0),
                                    encoding="utf-8")
sw = RAIZ / "sw.js"
sw.write_text(re.sub(r'const VERSION = ".*?";', f'const VERSION = "{version}";', sw.read_text(encoding="utf-8")),
              encoding="utf-8")

md = ["# Cambios", "", "Se genera solo desde `data/cambios.json` con `tools/precache.py` (no editar a mano).", ""]
for c in cambios:
    md += [f"## {c['version']} · {c['fecha']}", ""] + [f"- {x}" for x in c["cambios"]] + [""]
(RAIZ / "CHANGELOG.md").write_text("\n".join(md), encoding="utf-8")

tam = sum(p.stat().st_size for p in archivos) / 1e6
print(f"{len(hashes)} archivos ({tam:.1f} MB) · app {app} · versión {version}")
