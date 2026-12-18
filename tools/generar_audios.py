r"""Genera los audios de la app y los guarda como MP3 en audio/.

Motores:
  eleven ElevenLabs (plan Starter, licencia comercial). Dos voces: Marlene (adulta) para letras,
         sílabas, palabras e instrucciones, y Kate (tipo infantil) para las frases de ánimo
         (VOZ_ANIMO). Necesita ELEVENLABS_API_KEY en .env. Ajustes de pronunciación propios en el
         campo "tts_eleven" de data/letras.json (los de "tts" son para Dalia).
  edge   voces neuronales de Microsoft vía edge-tts (es-MX-DaliaNeural). Era la voz hasta la 1.2.
  piper  TTS 100% local (es_MX-claude-high). Calidad menor en palabras sueltas.

Uso (PowerShell, desde la raíz del repo):
    .\.venv\Scripts\python.exe tools\generar_audios.py --motor eleven --salida muestras\eleven\completo
    .\.venv\Scripts\python.exe tools\generar_audios.py              # solo los que falten
    .\.venv\Scripts\python.exe tools\generar_audios.py --force      # regenerar todos
    .\.venv\Scripts\python.exe tools\generar_audios.py --solo p_a n_b
    .\.venv\Scripts\python.exe tools\generar_audios.py --motor piper --salida muestras\piper

Grabaciones propias: un MP3 en audio/grabaciones/<clave>.mp3 tiene prioridad sobre el TTS.
Con --motor eleven, después van los clips aprobados a oído en voz/aprobados/<clave>.mp3.
La lista de claves sale con --listar.
"""
import argparse
import asyncio
import concurrent.futures as cf
import json
import shutil
import subprocess
import tempfile
import time
import unicodedata
import urllib.request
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


# ElevenLabs: voces de la biblioteca (mexicanas) y modelo
ELEVEN_MODELO = "eleven_v4"
ELEVEN_VOZ = "JYyJjNPfmNJdaby8LdZs"        # Marlene: melódica y clara
ELEVEN_VOZ_ANIMO = "U9tZtg3uJtVgXPkvosWR"  # Kate: juguetona, tipo infantil
VOZ_ANIMO = {"hola", "bien1", "bien2", "bien3", "bien4", "bien5", "mal1", "mal2", "estrella",
             "sticker", "sobre", "coleccion", "fin"}


def clips(motor: str = "edge") -> tuple[dict[str, str], dict[str, list[str]]]:
    """({clave: texto}, {clave: [claves a unir]}). Debe coincidir con js/app.js."""
    letras = json.loads((RAIZ / "data/letras.json").read_text(encoding="utf-8"))
    frases = json.loads((RAIZ / "data/frases.json").read_text(encoding="utf-8"))
    out: dict[str, str] = {}
    unidos: dict[str, list[str]] = {}
    for l in letras:
        # cada motor tiene sus propios trucos de pronunciación
        tts = l.get("tts_eleven", {}) if motor == "eleven" else l.get("tts", {})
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
        out[f"p_{i}"] = tts.get("p", palabra)
        # 4 variantes de cada frase (la app elige una al azar): q_m, q_m_2, q_m_3, q_m_4.
        # Los "..." hacen la pausa antes de la letra o la palabra.
        N, P = nombre[0].upper() + nombre[1:], palabra[0].upper() + palabra[1:]
        frases_letra = {
            "d": [f"{N}, de {palabra}.", f"{N}, como en... {palabra}.", f"La {nombre}... de {palabra}.", f"¡{N}! De {palabra}."],
            "q": [f"¿Dónde está la... {nombre}?", f"¿Puedes encontrar la... {nombre}?", f"Busca la... {nombre}.", f"Toca la... {nombre}."],
            "e": [f"¿Con qué letra empieza... {palabra}?", f"{P}... ¿con qué letra empieza?",
                  f"Escucha: {palabra}. ¿Con qué letra empieza?", f"¿Qué letra suena al principio de... {palabra}?"],
        }
        for tipo, textos in frases_letra.items():
            if tipo == "e" and not l.get("inicio", True):
                continue
            for n, t in enumerate(textos, 1):
                # "tts_eleven": {"q_3": "..."} cambia solo esa variante de esa letra
                out[f"{tipo}_{i}" + (f"_{n}" if n > 1 else "")] = tts.get(f"{tipo}_{n}", t)
        if l.get("fonema"):  # sonido sostenido de la letra ("Sssss..."): botón "Fonema"
            out[f"fon_{i}"] = l["fonema"]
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
    ap.add_argument("--motor", choices=["eleven", "edge", "piper"], default="edge")
    ap.add_argument("--voz", help="edge: es-MX-DaliaNeural · piper: es_MX-claude-high")
    ap.add_argument("--salida", default="audio")
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--solo", nargs="*", help="generar solo estas claves")
    ap.add_argument("--listar", action="store_true", help="mostrar claves y textos")
    a = ap.parse_args()

    textos, unidos = clips(a.motor)
    if a.listar:
        for k, t in textos.items():
            print(f"{k:12} {t}")
        for k, partes in unidos.items():
            print(f"{k:12} = {' + '.join(partes)}")
        return

    salida = RAIZ / a.salida
    salida.mkdir(parents=True, exist_ok=True)
    grabaciones = RAIZ / "audio/grabaciones"
    # clips de ElevenLabs elegidos a oído (la voz no sale igual dos veces): se copian tal cual
    aprobados = RAIZ / "voz/aprobados" if a.motor == "eleven" else None
    paralelo = 1

    if a.motor == "piper":
        from piper import PiperVoice, SynthesisConfig
        voz = PiperVoice.load(str(RAIZ / f"tools/voces/{a.voz or 'es_MX-claude-high'}.onnx"))
        cfg = SynthesisConfig(length_scale=1.15)

        def sintetiza(clave: str, texto: str, ruta: Path) -> Path:
            ruta = ruta.with_suffix(".wav")
            with wave.open(str(ruta), "wb") as wf:
                voz.synthesize_wav(texto, wf, syn_config=cfg)
            return ruta
    elif a.motor == "eleven":
        env = RAIZ / ".env"
        llave = dict(l.split("=", 1) for l in env.read_text().split() if "=" in l)["ELEVENLABS_API_KEY"]
        paralelo = 3  # el plan Starter permite 3 peticiones simultáneas

        def sintetiza(clave: str, texto: str, ruta: Path) -> Path:
            ruta = ruta.with_suffix(".src.mp3")
            voz = ELEVEN_VOZ_ANIMO if clave in VOZ_ANIMO else (a.voz or ELEVEN_VOZ)
            cuerpo = json.dumps({"text": texto, "model_id": ELEVEN_MODELO, "language_code": "es"}).encode()
            req = urllib.request.Request(
                f"https://api.elevenlabs.io/v1/text-to-speech/{voz}?output_format=mp3_44100_128", cuerpo,
                {"xi-api-key": llave, "Content-Type": "application/json", "User-Agent": "abecedario-tts/1.0"})
            for intento in range(3):
                try:
                    with urllib.request.urlopen(req, timeout=90) as r:
                        ruta.write_bytes(r.read())
                    return ruta
                except urllib.error.HTTPError as e:
                    if e.code not in (429, 500, 502, 503) or intento == 2:
                        raise RuntimeError(f"{clave}: {e.code} {e.read()[:200]!r}")
                    time.sleep(3 * (intento + 1))
    else:
        import edge_tts
        nombre_voz = a.voz or "es-MX-DaliaNeural"

        def sintetiza(clave: str, texto: str, ruta: Path) -> Path:
            ruta = ruta.with_suffix(".src.mp3")
            for intento in range(3):
                try:
                    asyncio.run(edge_tts.Communicate(texto, nombre_voz, rate="-10%").save(str(ruta)))
                    return ruta
                except Exception:
                    if intento == 2:
                        raise

    todos = [k for k in (*textos, *unidos) if not a.solo or k in a.solo]
    simples = [k for k in todos if k in textos]
    total, n = len(todos), 0

    def avance():
        nonlocal n
        n += 1
        if n % 20 == 0 or n == total:
            print(f"[{n * 100 // total:3d}%] {n}/{total}", flush=True)

    with tempfile.TemporaryDirectory() as tmp:
        def uno(clave: str) -> bool:
            destino = salida / f"{clave}.mp3"
            propia = grabaciones / f"{clave}.mp3"
            if not propia.exists() and aprobados:
                propia = aprobados / f"{clave}.mp3"
            if propia.exists():
                shutil.copyfile(propia, destino)
                return False
            if a.force or not destino.exists():
                a_mp3(sintetiza(clave, textos[clave], Path(tmp) / clave), destino)
                return True
            return False

        # 1) clips sueltos (en paralelo si el motor lo permite)
        with cf.ThreadPoolExecutor(paralelo) as ex:
            hechos = 0
            for hizo in ex.map(uno, simples):
                hechos += hizo
                avance()
        # 2) los que se arman uniendo otros (se rehacen siempre: dependen de sus partes)
        for clave in todos:
            if clave in unidos:
                propia = grabaciones / f"{clave}.mp3"
                destino = salida / f"{clave}.mp3"
                if propia.exists():
                    shutil.copyfile(propia, destino)
                else:
                    unir([salida / f"{p}.mp3" for p in unidos[clave]], destino)
                avance()
    print(f"Listo: {hechos} sintetizados con {a.motor}.")


if __name__ == "__main__":
    main()
