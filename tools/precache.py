r"""Genera precache.json (archivos que se guardan para usar la app sin internet) y
actualiza VERSION en sw.js con un hash del contenido, para que los teléfonos
descarguen la versión nueva.

Correr después de cualquier cambio (PowerShell, desde la raíz del repo):
    .\.venv\Scripts\python.exe tools\precache.py
"""
import hashlib
import json
import re
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
INCLUIR = ["index.html", "manifest.webmanifest", "css/*.css", "js/*.js", "data/*.json",
           "fonts/*.woff2", "img/*.svg", "icons/*.png", "audio/*.mp3"]

archivos = sorted({p for patron in INCLUIR for p in RAIZ.glob(patron)})
h = hashlib.sha256()
for p in archivos:
    h.update(p.relative_to(RAIZ).as_posix().encode())
    h.update(p.read_bytes())
version = h.hexdigest()[:10]

lista = ["./"] + [p.relative_to(RAIZ).as_posix() for p in archivos]
(RAIZ / "precache.json").write_text(json.dumps(lista, indent=0), encoding="utf-8")
sw = RAIZ / "sw.js"
sw.write_text(re.sub(r'const VERSION = ".*?";', f'const VERSION = "{version}";', sw.read_text(encoding="utf-8")), encoding="utf-8")
tam = sum(p.stat().st_size for p in archivos) / 1e6
print(f"{len(lista)} archivos ({tam:.1f} MB) · versión {version}")
