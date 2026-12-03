r"""Genera los audios de la app y los guarda como MP3 en audio/.

Motores:
  edge  (por defecto) voces neuronales de Microsoft vía edge-tts (es-MX-DaliaNeural).
        Requiere internet solo al generar; los MP3 quedan guardados en el repo.
  piper TTS 100% local (es_MX-claude-high). Calidad menor en palabras sueltas.

Uso (PowerShell, desde la raíz del repo):
    .\.venv\Scripts\python.exe tools\generar_audios.py              # solo los que falten
    .\.venv\Scripts\python.exe tools\generar_audios.py --force      # regenerar todos
    .\.venv\Scripts\python.exe tools\generar_audios.py --solo p_a n_b
    .\.venv\Scripts\python.exe tools\generar_audios.py --motor piper --salida muestras\piper

Grabaciones propias: un MP3 en audio/grabaciones/<clave>.mp3 tiene prioridad sobre el TTS.
La lista de claves sale con --listar.
"""
import argparse
import asyncio
import json
import shutil
import subprocess
import sys
import tempfile
import unicodedata
import wave
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
FILTRO = ("silenceremove=start_periods=1:start_threshold=-50dB,"
          "areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse,"
          "adelay=60,apad=pad_dur=0.1,loudnorm=I=-16:TP=-1.5")


def slug(texto: str) -> str:
    texto = texto.replace("ñ", "ny").replace("Ñ", "NY")
    return unicodedata.normalize("NFKD", texto).encode("ascii", "ignore").decode().lower()


def acentuar(silaba: str) -> str:
    """'ba' -> 'bá'. Sin acento, el TTS a veces deletrea la sílaba ('cu' -> 'ce u')."""
    for n in range(len(silaba) - 1, -1, -1):
        if silaba[n] in "aeiou":
            return silaba[:n] + "áéíóú"["aeiou".index(silaba[n])] + silaba[n + 1:]
    return silaba


def clips() ->tuple[dict[str, str], dict[str, list[str]]]:
    """({clave: texto}, {clave: [claves a unir]}). Debe coincidir con js/app.js."""
    letras = json.loads((RAIZ / "data/letras.json").read_text(encoding="utf-8"))
    frases = json.loads((RAIZ / "data/frases.json").read_text(encoding="utf-8"))
    out: dict[str, str] = {}
    unidos: dict[str, list[str]] = {}
    for l in letras:
        tts = l.get("tts", {})
        palabra = tts.get("palabra", l["palabra"])
        nombre = tts.get("nombre", l["nombre"])  # "beh": sin nada dice "bi" y con acento ("bé") la deletrea
        i = l["id"]
        out[f"n_{i}"] = nombre
        for s in l["silabas"]:
            # lo que viene en "tts" va tal cual; si no, se acentúa ("ñé" se deletrea, por eso "ñeh")
            out[f"sil_{slug(s)}"] = tts[s] if s in tts else acentuar(s)
        if l.get("sonidoTexto"):
            out[f"s_{i}"] = l["sonidoTexto"]
        elif l["silabas"]:
            unidos[f"s_{i}"] = [f"sil_{slug(s)}" for s in l["silabas"]]
        else:
            unidos[f"s_{i}"] = [f"n_{i}"]
        out[f"p_{i}"] = palabra
        out[f"d_{i}"] = f"{nombre} de {palabra}."
        out[f"q_{i}"] = f"¿Dónde está la {nombre}?"
        if l.get("inicio", True):
            out[f"e_{i}"] = f"¿Con qué letra empieza {palabra}?"
    # juego "Arma la palabra": la palabra completa (las sílabas ya existen)
    for pal in json.loads((RAIZ / "data/palabras.json").read_text(encoding="utf-8")):
        out[f"w_{slug(pal['palabra'])}"] = pal.get("tts", pal["palabra"])  # "¡Cama!": sin signos se oye "gama"
    out.update(frases)
    return out, unidos


def a_mp3(origen: Path, destino: Path) -> None:
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(origen), "-af", FILTRO,
                    "-ac", "1", "-ar", "24000", "-b:a", "64k", str(destino)], check=True)


def unir(partes: list[Path], destino: Path, pausa: float = 0.45) -> None:
    args, filtro = [], ""
    for n, p in enumerate(partes):
        args += ["-i", str(p)]
        filtro += f"[{n}]apad=pad_dur={pausa}[a{n}];"
    filtro += "".join(f"[a{n}]" for n in range(len(partes))) + f"concat=n={len(partes)}:v=0:a=1"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *args, "-filter_complex", filtro,
                    "-ac", "1", "-ar", "24000", "-b:a", "64k", str(destino)], check=True)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--motor", choices=["edge", "piper"], default="edge")
    ap.add_argument("--voz", help="edge: es-MX-DaliaNeural · piper: es_MX-claude-high")
    ap.add_argument("--salida", default="audio")
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--solo", nargs="*", help="generar solo estas claves")
    ap.add_argument("--listar", action="store_true", help="mostrar claves y textos")
    a = ap.parse_args()

    textos, unidos = clips()
    if a.listar:
        for k, t in textos.items():
            print(f"{k:12} {t}")
        for k, partes in unidos.items():
            print(f"{k:12} = {' + '.join(partes)}")
        return

    salida = RAIZ / a.salida
    salida.mkdir(parents=True, exist_ok=True)
    grabaciones = RAIZ / "audio/grabaciones"

    if a.motor == "piper":
        from piper import PiperVoice, SynthesisConfig
        voz = PiperVoice.load(str(RAIZ / f"tools/voces/{a.voz or 'es_MX-claude-high'}.onnx"))
        cfg = SynthesisConfig(length_scale=1.15)

        def sintetiza(texto: str, ruta: Path) -> Path:
            ruta = ruta.with_suffix(".wav")
            with wave.open(str(ruta), "wb") as wf:
                voz.synthesize_wav(texto, wf, syn_config=cfg)
            return ruta
    else:
        import edge_tts
        nombre_voz = a.voz or "es-MX-DaliaNeural"

        def sintetiza(texto: str, ruta: Path) -> Path:
            ruta = ruta.with_suffix(".src.mp3")
            for intento in range(3):
                try:
                    asyncio.run(edge_tts.Communicate(texto, nombre_voz, rate="-10%").save(str(ruta)))
                    return ruta
                except Exception:
                    if intento == 2:
                        raise

    todos = [k for k in (*textos, *unidos) if not a.solo or k in a.solo]
    total, hechos = len(todos), 0
    with tempfile.TemporaryDirectory() as tmp:
        for n, clave in enumerate(todos, 1):
            destino = salida / f"{clave}.mp3"
            propia = grabaciones / f"{clave}.mp3"
            if propia.exists():
                shutil.copyfile(propia, destino)
            elif clave in unidos:
                # se rehace siempre: depende de los clips que lo forman
                unir([salida / f"{p}.mp3" for p in unidos[clave]], destino)
            elif a.force or not destino.exists():
                a_mp3(sintetiza(textos[clave], Path(tmp) / clave), destino)
                hechos += 1
            if n % 20 == 0 or n == total:
                print(f"[{n * 100 // total:3d}%] {n}/{total}", flush=True)
    print(f"Listo: {hechos} sintetizados con {a.motor}.")


if __name__ == "__main__":
    sys.exit(main())
