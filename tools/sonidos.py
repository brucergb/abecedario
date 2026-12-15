"""Efectos de sonido de las palabras (ballena -> canto de ballena), tomados de Freesound con licencia CC0.

Pasos (PowerShell, desde C:\\Repo\\abecedario):
    .\\.venv\\Scripts\\python.exe tools\\sonidos.py buscar      # baja candidatos a muestras/sonidos/
    abrir http://localhost:8791/tools/sonidos.html               # escuchar y elegir; copia el texto
    .\\.venv\\Scripts\\python.exe tools\\sonidos.py elegir "ballena=2 casa=1 uvas=sol:3 elefante=0"
    .\\.venv\\Scripts\\python.exe tools\\precache.py

`elegir` copia el recorte elegido a audio/fx_<letra>.mp3 y escribe data/sonidos.json (créditos).
Solo se usan sonidos CC0 (dominio público): el repo es público y no hace falta dar crédito,
aunque igual se guarda autor y enlace.
"""
import html
import json
import re
import subprocess
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

import numpy as np

RAIZ = Path(__file__).resolve().parent.parent
MUESTRAS = RAIZ / "muestras/sonidos"
UA = {"User-Agent": "Mozilla/5.0 (abecedario sound picker)"}
POR_PALABRA = int(__import__("os").environ.get("POR_PALABRA", 4))
MAX_SEG = 2.6  # duración máxima del efecto

# palabra -> búsquedas en Freesound (en inglés hay muchos más resultados)
BUSQUEDAS = {
    "abeja": ["bee buzz"],
    "ballena": ["humpback whale song", "whale", "whale sound"],
    "casa": ["doorbell ding dong"],
    "dado": ["dice roll"],
    "elefante": ["cartoon elephant", "elephant trumpet", "elephant"],
    "fresa": ["bite crunch eating"],
    "gato": ["cat meow"],
    "helado": ["slurp"],
    "iglesia": ["church bells"],
    "jirafa": ["cartoon boing"],
    "koala": ["koala bellow", "cartoon snore"],
    "león": ["lion roar"],
    "manzana": ["apple bite crunch"],
    "nube": ["thunder rumble"],
    "piña": ["cartoon pop"],
    "oso": ["bear growl"],
    "perro": ["dog bark"],
    "queso": ["mouse squeak"],
    "rana": ["frog croak"],
    "sol": ["magic sparkle chime"],
    "tortuga": ["slide whistle"],
    "uvas": ["bubble pop"],
    "vaca": ["cow moo"],
    "waffle": ["toaster pop"],
    "taxi": ["car horn honk"],
    "yoyo": ["whoosh swish"],
    "zapato": ["squeaky shoes"],
}


def get(url: str) -> bytes:
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read()


def buscar_freesound(q: str) -> list[dict]:
    f = 'license:"Creative Commons 0" duration:[0.3 TO 30]'
    url = "https://freesound.org/search/?" + urllib.parse.urlencode({"q": q, "f": f, "s": "Num downloads desc"})
    texto = get(url).decode("utf-8", "replace")
    out = []
    for bloque in texto.split('class="bw-player"')[1:]:
        sid = re.search(r'data-sound-id="(\d+)"', bloque)
        mp3 = re.search(r'data-mp3="([^"]+)"', bloque)
        dur = re.search(r'data-duration="([\d.]+)"', bloque)
        tit = re.search(r'href="(/people/([^/]+)/sounds/\d+/)" title="([^"]*)"', bloque)
        if sid and mp3 and tit:
            out.append({"id": int(sid.group(1)), "mp3": mp3.group(1).replace("-lq.mp3", "-hq.mp3"),
                        "dur": float(dur.group(1)) if dur else 0, "titulo": html.unescape(tit.group(3)),
                        "autor": tit.group(2), "url": "https://freesound.org" + tit.group(1),
                        "licencia": "CC0"})
    return out


def decodificar(ruta: Path, sr: int = 24000) -> np.ndarray:
    b = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", str(ruta), "-f", "s16le", "-ac", "1",
                        "-ar", str(sr), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(b, np.int16).astype(np.float32) / 32768


NIVEL = -17.0  # sonoridad momentánea máxima (LUFS) de cada efecto; la voz anda en ~-15, un poco más fuerte


def sonoridad_max(ruta: Path) -> float:
    """Sonoridad momentánea máxima (ventana de 400 ms, EBU R128). A diferencia de la integrada,
    sirve también para sonidos muy cortos (un ladrido, un pop)."""
    r = subprocess.run(["ffmpeg", "-hide_banner", "-v", "verbose", "-i", str(ruta), "-af", "apad=pad_dur=0.5,ebur128",
                        "-f", "null", "-"], capture_output=True, text=True, encoding="utf-8", errors="replace",
                       check=False)
    ms = [float(m) for m in re.findall(r"M:\s*(-?[\d.]+)", r.stderr)]
    return max(ms) if ms else -70.0


def recortar(origen: Path, destino: Path, sr: int = 24000) -> float:
    """Toma la ventana de hasta MAX_SEG s con más energía, con fundido, y la deja al mismo volumen
    que las demás (NIVEL), con un limitador para que no sature."""
    x = decodificar(origen, sr)
    hop = sr // 50
    rms = np.sqrt(np.convolve(x ** 2, np.ones(hop) / hop, "same"))[::hop]
    n = min(len(rms), int(MAX_SEG * 50))
    acum = np.convolve(rms, np.ones(n), "valid")
    ini = int(np.argmax(acum))
    # empieza un poco antes del primer golpe fuerte dentro de la ventana
    umbral = rms[ini:ini + n].max() * 0.1
    while ini > 0 and rms[ini - 1] > umbral and (ini + n) - (ini - 1) <= n + 10:
        ini -= 1
    t0, dur = ini / 50, min(n / 50, len(x) / sr)
    filtro = (f"atrim=start={t0}:duration={dur},asetpts=PTS-STARTPTS,"
              "silenceremove=start_periods=1:start_threshold=-45dB,"
              "areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,"
              f"afade=t=in:d=0.02,afade=t=out:st={max(0, dur - 0.35)}:d=0.35")
    tmp = destino.with_suffix(".tmp.wav")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(origen), "-af", filtro,
                    "-ac", "1", "-ar", str(sr), str(tmp)], check=True)
    ganancia = NIVEL - sonoridad_max(tmp)
    # los golpes secos (dados, mordidas) pierden volumen en el limitador: se reintenta con más ganancia
    for _ in range(3):
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(tmp), "-af",
                        f"volume={ganancia:.2f}dB,alimiter=limit=0.8:level=false",
                        "-ac", "1", "-ar", str(sr), "-b:a", "64k", str(destino)], check=True)
        falta = NIVEL - sonoridad_max(destino)
        if falta < 0.7:
            break
        ganancia += falta
    tmp.unlink()
    return dur


def cmd_buscar(solo: list[str]) -> None:
    letras = json.loads((RAIZ / "data/letras.json").read_text(encoding="utf-8"))
    MUESTRAS.mkdir(parents=True, exist_ok=True)
    indice_ruta = MUESTRAS / "candidatos.json"
    indice = json.loads(indice_ruta.read_text(encoding="utf-8")) if indice_ruta.exists() else {}
    todas = [l for l in letras if not solo or l["palabra"] in solo]
    for k, l in enumerate(todas, 1):
        palabra = l["palabra"]
        listas = []
        for q in BUSQUEDAS[palabra]:
            listas.append(buscar_freesound(q)); time.sleep(1)
        # intercala los resultados de cada búsqueda (los más descargados primero)
        vistos, cands = set(), []
        for fila in range(30):
            for lista in listas:
                if fila < len(lista) and lista[fila]["id"] not in vistos and len(cands) < POR_PALABRA:
                    vistos.add(lista[fila]["id"]); cands.append(lista[fila])
        for i, c in enumerate(cands, 1):
            orig = MUESTRAS / f"orig_{l['id']}_{i}.mp3"
            if not orig.exists():
                orig.write_bytes(get(c["mp3"])); time.sleep(0.5)
            c["archivo"] = f"{l['id']}_{i}.mp3"
            c["recorte"] = recortar(orig, MUESTRAS / c["archivo"])
        indice[l["id"]] = {"palabra": palabra, "candidatos": cands}
        print(f"[{k * 100 // len(todas):3d}%] {palabra}: {len(cands)} candidatos", flush=True)
    indice_ruta.write_text(json.dumps(indice, ensure_ascii=False, indent=1), encoding="utf-8")


def cmd_elegir(texto: str) -> None:
    indice = json.loads((MUESTRAS / "candidatos.json").read_text(encoding="utf-8"))
    por_palabra = {v["palabra"]: (k, v) for k, v in indice.items()}
    ruta = RAIZ / "data/sonidos.json"
    creditos = json.loads(ruta.read_text(encoding="utf-8")) if ruta.exists() else {}
    for par in texto.split():
        palabra, n = par.split("=")
        lid, v = por_palabra[palabra]
        if n in ("0", "-"):
            creditos.pop(lid, None); (RAIZ / f"audio/fx_{lid}.mp3").unlink(missing_ok=True); continue
        if ":" in n:  # "uvas=sol:3" usa el candidato 3 de otra palabra
            otra, n = n.split(":")
            v = por_palabra[otra][1]
        c = v["candidatos"][int(n) - 1]
        (RAIZ / f"audio/fx_{lid}.mp3").write_bytes((MUESTRAS / c["archivo"]).read_bytes())
        creditos[lid] = {k: c[k] for k in ("titulo", "autor", "url", "licencia")}
        print(f"{palabra}: {c['titulo']} ({c['autor']})")
    ruta.write_text(json.dumps(dict(sorted(creditos.items())), ensure_ascii=False, indent=1), encoding="utf-8")


def cmd_nivelar() -> None:
    """Vuelve a recortar y nivelar los efectos elegidos (data/sonidos.json) desde sus originales."""
    indice = json.loads((MUESTRAS / "candidatos.json").read_text(encoding="utf-8"))
    elegidos = json.loads((RAIZ / "data/sonidos.json").read_text(encoding="utf-8"))
    por_url = {c["url"]: c for v in indice.values() for c in v["candidatos"] if c.get("url")}
    for lid, cred in elegidos.items():
        c = por_url[cred["url"]]
        orig = next(MUESTRAS.glob("orig_" + c["archivo"].rsplit(".", 1)[0] + ".*"))
        destino = RAIZ / f"audio/fx_{lid}.mp3"
        recortar(orig, destino)
        print(f"fx_{lid}: {sonoridad_max(destino):6.1f} LUFS  ({cred['titulo'][:40]})")


if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "buscar":
        cmd_buscar(sys.argv[2:])
    elif len(sys.argv) > 1 and sys.argv[1] == "nivelar":
        cmd_nivelar()
    elif len(sys.argv) > 2 and sys.argv[1] == "elegir":
        cmd_elegir(" ".join(sys.argv[2:]))
    else:
        print(__doc__)
