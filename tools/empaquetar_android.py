"""Copia a www/ los archivos de la app (la lista de precache.json) para empaquetarla con Capacitor.

Uso (Bash o PowerShell, desde la raíz del repo):
    python tools/precache.py && python tools/empaquetar_android.py && npx cap sync android

Se usa la misma lista que el service worker, así que el APK lleva exactamente lo mismo que la PWA.
"""

import json
import shutil
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
DESTINO = RAIZ / "www"


def main() -> None:
    archivos = json.loads((RAIZ / "precache.json").read_text(encoding="utf-8"))["archivos"]
    if DESTINO.exists():
        shutil.rmtree(DESTINO)
    total = 0
    for ruta in archivos:
        origen = RAIZ / ("index.html" if ruta == "./" else ruta)
        final = DESTINO / origen.relative_to(RAIZ)
        final.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(origen, final)
        total += origen.stat().st_size
    print(f"www/: {len(archivos)} archivos ({total / 1e6:.1f} MB)")


if __name__ == "__main__":
    main()
