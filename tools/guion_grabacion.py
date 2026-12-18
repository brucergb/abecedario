r"""Escribe voz/guion.md: la lista de todo lo que hay que grabar si algún día se usan voces reales
(una persona en lugar de ElevenLabs), con el nombre de archivo de cada clip.

    .\.venv\Scripts\python.exe tools\guion_grabacion.py

Cada grabación va en audio/grabaciones/<clave>.mp3 y tiene prioridad sobre el TTS al correr
generar_audios.py. Los sonidos de letra (s_<letra>) no se graban: se arman con las sílabas.
"""
import json
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ / "tools"))
from generar_audios import VOZ_ANIMO, clips, slug  # noqa: E402

textos, _ = clips("eleven")
letras = json.loads((RAIZ / "data/letras.json").read_text(encoding="utf-8"))
frases = json.loads((RAIZ / "data/frases.json").read_text(encoding="utf-8"))
aprobados = {p.stem for p in (RAIZ / "voz/aprobados").glob("*.mp3")}


def legible(t: str) -> str:
    """Quita las marcas para la voz sintética (fonemas IPA) y deja lo que una persona debe decir."""
    return re.sub(r"<phoneme[^>]*>(.*?)</phoneme>", r"\1", t)


md = ["# Guion de grabación", "",
      "Generado por `tools/guion_grabacion.py` (no editar a mano). Graba cada línea en un archivo",
      "`audio/grabaciones/<clave>.mp3` y corre `tools/generar_audios.py`: las grabaciones tienen prioridad.",
      "", "Consejos: un lugar sin eco (un clóset con ropa funciona), el teléfono a un palmo de la boca,",
      "voz clara y alegre, y un silencio corto antes y después de cada clip (el generador lo recorta y",
      "nivela el volumen). Las frases con «…» llevan una pausa breve antes de la letra o la palabra.", "",
      "Marcas: ⚠ = la voz sintética batalló con este clip (conviene grabarlo primero).", ""]
for l in letras:
    i = l["id"]
    md += [f"## {l['may']} {l['min']}", "", "| Clave | Decir |", "|---|---|"]
    filas = [(f"n_{i}", l["nombre"])]
    filas += [(f"sil_{slug(s)}", s) for s in l["silabas"]]
    if l.get("fonema"):
        filas.append((f"fon_{i}", f"{l['fonema']} (el sonido sostenido)"))
    filas += [(k, legible(textos[k])) for k in textos if re.fullmatch(rf"(p|d|q|e)_{i}(_\d)?", k)]
    md += [f"| `{k}` | {t}{' ⚠' if k in aprobados else ''} |" for k, t in filas] + [""]
md += ["## Arma la palabra", "", "| Clave | Decir |", "|---|---|"]
md += [f"| `{k}` | {legible(t)} |" for k, t in textos.items() if k.startswith("w_")] + [""]
md += ["## Frases de ánimo", "", "Hoy las dice una voz tipo infantil (Kate); pueden grabarlas los niños o los papás.", "",
       "| Clave | Decir |", "|---|---|"]
md += [f"| `{k}` | {t} |" for k, t in frases.items() if k in VOZ_ANIMO] + [""]
md += ["## Instrucciones", "", "| Clave | Decir |", "|---|---|"]
md += [f"| `{k}` | {t} |" for k, t in frases.items() if k not in VOZ_ANIMO] + [""]
(RAIZ / "voz/guion.md").write_text("\n".join(md), encoding="utf-8")
print(f"voz/guion.md: {sum(1 for x in md if x.startswith('| `'))} clips")
