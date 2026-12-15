# Abecedario

Abecedario didáctico para niños de ~4 a 6 años (hecho para Said, 5 años). Es una PWA estática sin
dependencias: funciona en el teléfono y en la computadora con pantalla táctil o mouse, se puede
instalar como app y, después de la primera visita, funciona **sin internet**.

## Qué tiene

- **Abecedario**: las 27 letras (A–Z + Ñ) con mayúscula y minúscula. Cada letra tiene su **nombre**
  en español de México ("be", "ve", "doble u", "i griega"), su **sonido** (sílabas
  ma-me-mi-mo-mu) y una **palabra con dibujo** (eme de manzana). Las vocales van en rojo y las
  consonantes en azul, como en la escuela. B y V se llaman solo "be" y "ve" (no "be grande" /
  "ve chica") para que no se confundan con mayúscula y minúscula.
- **Efectos de sonido**: al tocar el dibujo (o "Palabra") dice "be de ballena" y luego suena la
  ballena; la vaca muge, el dado rueda, el taxi pita… Se apagan en la zona de papás.
- **8 juegos**, todos con instrucciones habladas (no hace falta saber leer):
  1. **¿Dónde está?**: escucha el nombre y toca la letra.
  2. **Mayúscula y minúscula**: une cada pareja (A con a).
  3. **¿Con qué empieza?**: ve el dibujo y elige su letra inicial. Excluye H, Ñ y X porque no se
     distinguen de oído al inicio de la palabra.
  4. **Pinta la letra**: la pinta con el dedo; se acepta cuando **pasó por cada trazo** (los de la
     guía) y cubre buena parte de la letra sin salirse mucho. El pincel es más delgado que la letra.
     Muestra el **orden del trazo**: un número verde donde empieza cada trazo y flechas punteadas
     con la dirección. Al empezar se anima trazo por trazo; el botón **"Ver cómo"** lo repite.
     Si se entró desde una letra, al terminar **"Salir"** regresa al abecedario para elegir otra.
  5. **Memorama**: parejas de mayúscula y minúscula.
  6. **En orden**: toca las letras en orden alfabético.
  7. **Sílabas**: escucha "ma" y elige entre ma / me / mi.
  8. **Arma la palabra**: ve el dibujo, escucha "gato" y toca las sílabas en orden (ga + to); hay
     2 sílabas de más para despistar. Si se equivoca 2 veces, brilla la sílaba que sigue. Empieza
     con palabras de 2 sílabas (mamá, casa, luna…); después de **5 seguidas sin error** también
     salen de 3 (zapato, pelota, conejo…). Solo usa palabras con las letras activas en la zona de
     papás (si no alcanzan, las que tengan menos letras nuevas).
- **Recompensas**: una estrella por ronda; cada 10 estrellas se gana un **sobre sorpresa** (aparece junto a las
  estrellas) que se abre al **terminar** la actividad, nunca a media ronda: si saliera en medio, Said dejaba el juego
  para ir a ver su sticker. Si se sale sin terminar, el sobre espera a la siguiente actividad terminada.
  Álbum (botón del trofeo): 72 stickers en 6 colecciones (`COLECCIONES` en `js/app.js`) que se llenan en orden.
  Solo se ven las colecciones empezadas; las siluetas de lo que falta aparecen cuando quedan 3 o menos, y la
  siguiente colección es sorpresa. Los sobres pendientes no se guardan aparte: son
  `estrellas / 10 − stickers que tiene`. Para agregar stickers, añade otra colección **al final** (los perfiles
  guardan los códigos) y baja los SVG de OpenMoji a `img/`.
- **Perfiles** por niño, con su avatar, estrellas y avance. Los juegos preguntan más las letras en
  las que se equivoca.
- **Zona de papás**: en el menú, **mantén presionado el engrane ~1.5 s** (con un toque corto solo
  sale un aviso; así los niños no entran por accidente). Ahí se elige qué letras
  practica (botones rápidos: Vocales, Vocales + M P L S, A–M, Todas), si se muestran mayúsculas,
  minúsculas o ambas, y se ve el avance por letra (verde la domina, amarillo va bien, rojo le
  cuesta). También se edita, reinicia o elimina el perfil. Arriba al centro está la **versión**
  de la app (con un punto rojo si hay novedades sin ver); al tocarla se abren las **novedades**
  (lo nuevo desde la última vez se marca "¡Nuevo!") y el botón **Buscar actualización**.
  Historial completo en [`CHANGELOG.md`](CHANGELOG.md).

El avance se guarda en el navegador de cada dispositivo (`localStorage`); no hay servidor ni cuentas.

## Estructura

```
index.html, css/, js/app.js   la app (sin build, sin frameworks)
data/letras.json              letras, nombres, sílabas, palabra e imagen de cada una
data/frases.json              frases habladas (felicitaciones, instrucciones)
data/trazos.json              orden y dirección de los trazos de cada letra (ver abajo)
data/sonidos.json             de dónde salió cada efecto de sonido (audio/fx_<letra>.mp3)
data/palabras.json            palabras del juego "Arma la palabra" (sílabas e imagen)
data/cambios.json             versiones y novedades (la primera es la versión actual)
CHANGELOG.md                  se genera de data/cambios.json (no editar a mano)
audio/*.mp3                   voz pregenerada (≈2.4 MB)
img/*.svg                     dibujos OpenMoji · fonts/  Andika
sw.js, precache.json          service worker (offline y actualizaciones) · manifest.webmanifest, icons/
tools/                        scripts para regenerar audio, íconos y la lista offline
```

## Voz

Los audios se generan **una vez** y quedan como MP3 en el repo, así que la app no depende de
ningún servicio para hablar.

- **Por defecto: Microsoft Dalia (es-MX)** vía [`edge-tts`](https://github.com/rany2/edge-tts). Solo
  necesita internet al generar los audios. Se eligió comparando con Whisper
  (large-v3): Piper (`es_MX-claude-high` y `es_MX-ald-medium`) se come la primera consonante de
  las palabras sueltas ("pa"→"la", "perro"→"rero") y Kokoro no tiene acento mexicano.
- Las sílabas se mandan al TTS con acento ("bá", "cú"); sin él, la voz a veces las deletrea
  ("cu" → "ce u"). Excepciones en el campo `tts` de `data/letras.json` (van tal cual, sin
  acentuar). Con algunas sílabas el acento hace que la voz las **deletree** ("bé" → "be, e"; "ñé"
  → "eñe, e"); para esas se usa una **h al final** ("beh", "bih", "doh", "noh", "nuh", "puh",
  "yeh", "ñeh"), que suena como una sola sílaba. "be" sin nada sonaba "bi" (como en inglés).
  Cómo detectarlas: las deletreadas duran ~0.7 s y las normales ~0.5 s (`ffprobe` sobre
  `audio/sil_*.mp3`); para saber si la vocal es e o i se mide el primer formante (F1 ≈ 450 Hz es
  /e/, ≈ 300 Hz es /i/). El "sonido" de cada letra se arma uniendo las sílabas sueltas con pausas.
  Otros arreglos elegidos de oído: Q se nombra "cú" ("cu" sonaba "si yu", como en inglés); "po"
  → "poh"; "yo"/"yu" sin acento ("yó" se deletreaba "i, o"); "yi" → "yiy"; "we"/"wi" → "gwe"/"gwi"
  ("güé" sonaba "gue" y "hué"/"uí" sonaba "ue"/"ui"). Para probar variantes conviene armar una
  página con botones y escucharlas en el teléfono: Whisper no distingue bien sílabas sueltas.
  Ojo: Dalia no siempre devuelve exactamente el mismo audio; si una quedó bien, no la regeneres
  con `--force` sin volver a escucharla. La G tiene 7 sílabas (ga, gue, gui, go, gu, ge, gi): ge/gi suenan
  igual que je/ji (es el mismo audio). La X no tiene sílabas a propósito (al inicio suena
  distinto en cada palabra: xilófono, Xochimilco).
- La app reproduce con **Web Audio** (cada MP3 se decodifica una vez y queda en memoria), no con
  `<audio>`: en el Infinix (MediaTek con DTS) el `<audio>` distorsionaba a ratos y daba un clic al
  repetir un sonido. Si el navegador no tiene Web Audio, usa `<audio>`.
- Piper queda como alternativa 100% local: `--motor piper` (hay que bajar la voz; ver abajo).

### Regenerar o cambiar audios (PowerShell, desde `C:\Repo\abecedario`)

```powershell
py -3.14 -m venv .venv
.\.venv\Scripts\python.exe -m pip install edge-tts piper-tts playwright
.\.venv\Scripts\python.exe tools\generar_audios.py            # genera solo los que faltan
.\.venv\Scripts\python.exe tools\generar_audios.py --force    # regenera todos
.\.venv\Scripts\python.exe tools\generar_audios.py --solo p_m d_m e_m   # solo algunos
.\.venv\Scripts\python.exe tools\generar_audios.py --listar   # ver todas las claves y textos
.\.venv\Scripts\python.exe tools\precache.py                  # SIEMPRE al final (ver "Publicar")
```

Para **agregar una palabra** a "Arma la palabra": agrégala a `data/palabras.json` (con sus
sílabas y el código OpenMoji del dibujo, y baja el SVG a `img/`) y corre `generar_audios.py`: crea
`w_<palabra>.mp3`. Si la voz la dice mal, pon en `"tts"` cómo debe leerla (p. ej. "cama" se oía
"gama"; con `"tts": "¡Cama!"` se oye bien). Las sílabas usan los audios `sil_` que ya existen.

Claves: `w_<palabra>` palabra del juego de armar · `n_<letra>` nombre · `s_<letra>` sonido · `p_` palabra · `d_` "eme de manzana" ·
`q_` "¿Dónde está la…?" · `e_` "¿Con qué letra empieza…?" · `sil_<sílaba>` · frases por nombre.
La Ñ usa el id `nn` (sílabas `sil_nya`, `sil_nye`, …).

Para **cambiar una palabra** (p. ej. M de "mono" en lugar de "manzana"): edita `data/letras.json`
(`palabra` e `img` con el código del emoji de [OpenMoji](https://openmoji.org/)), baja el SVG a
`img/` y regenera `p_m d_m e_m`.

### Grabar tu voz (o la de su mamá)

Copia un MP3 a `audio/grabaciones/<clave>.mp3` (p. ej. `audio/grabaciones/d_m.mp3` diciendo "eme de
manzana") y corre `generar_audios.py`: las grabaciones tienen prioridad sobre el TTS. Ojo: si el
repo es público, las grabaciones también lo serán.

Para Piper: `.\.venv\Scripts\python.exe -m piper.download_voices --download-dir tools\voces es_MX-claude-high`.

## Efectos de sonido

Salen de [Freesound](https://freesound.org) y [Wikimedia Commons](https://commons.wikimedia.org)
(el elefante), **solo con licencia CC0** (dominio público): el repo es público, así que no se pueden usar sonidos de YouTube u otros con derechos. El autor y enlace de
cada uno quedan en `data/sonidos.json`. Para cambiarlos (PowerShell, desde `C:\Repo\abecedario`):

```powershell
.\.venv\Scripts\python.exe tools\sonidos.py buscar               # 4 candidatos por palabra en muestras\sonidos\
.\.venv\Scripts\python.exe tools\sonidos.py buscar elefante      # solo una palabra
```

1. Abre <http://localhost:8791/tools/sonidos.html>, escucha y elige (el botón morado reproduce
   "be de ballena" + el sonido, como en la app). Copia el texto de abajo.
2. `.\.venv\Scripts\python.exe tools\sonidos.py elegir "abeja=4 ballena=4 uvas=sol:3 elefante=0"`
   (`0` = sin sonido; `sol:3` = el candidato 3 de otra palabra).
3. `tools\precache.py`.

Las búsquedas (en inglés) están en `BUSQUEDAS` dentro de `tools/sonidos.py`. Cada efecto se recorta
a la ventana de ~2.5 s con más energía, con fundido, y se **nivela**: todos quedan con la misma
sonoridad momentánea máxima (−17 LUFS, `NIVEL` en el script; la voz anda en −15), con un limitador
para que no saturen. Se usa la sonoridad momentánea (ventanas de 400 ms) porque la integrada no
funciona con sonidos cortos como un ladrido. Para volver a nivelar los ya elegidos:
`.\.venv\Scripts\python.exe tools\sonidos.py nivelar` (necesita los originales en `muestras\sonidos\`). Koala usa
ronquidos (no hay grabaciones libres de koalas) y jirafa un "boing" (casi no hacen ruido).
El elefante se eligió aparte (Commons): en Freesound no había uno CC0 que no sonara áspero.
Si algún día se usa uno CC BY, hay que poner el crédito al autor en el README y en la zona de papás.

## Orden de los trazos

`data/trazos.json` tiene, por letra, la lista de trazos en orden. Cada trazo es un path SVG
(solo `M`, `L`, `Q`, `C` absolutos) en coordenadas relativas a la caja de la letra: `0 0` es la
esquina superior izquierda y `1 1` la inferior derecha. Reglas que se siguieron (letra script
de primaria): las líneas verticales van de arriba a abajo y las horizontales de izquierda a
derecha; los círculos empiezan arriba a la derecha y giran en contra del reloj; en a, d, g y q
primero va el círculo y luego el palito; los puntos de i, j y las tildes van al final.

Para revisar o ajustar, abre <http://localhost:8791/tools/trazos.html> (con `?grid=1` sale la
cuadrícula de la caja; con `?solo=ABab` solo esas letras).

## Probar en local

```powershell
.\.venv\Scripts\python.exe -m http.server 8791 --bind 127.0.0.1
```

Abrir <http://localhost:8791>. Los puertos 8080, 8765 y 8766 ya los usan otras cosas en esta PC.

## Publicar en GitHub Pages

1. Si el cambio lo van a notar los papás, agrega una entrada **al inicio** de `data/cambios.json`
   con la versión siguiente (1.0 → 1.1), la fecha y las novedades en lenguaje sencillo.
2. Corre `tools\precache.py`: actualiza `precache.json` (lista de archivos con su hash), la
   versión en `sw.js` y `CHANGELOG.md`. Si no lo corres, los teléfonos no se enteran del cambio.
3. Antes del commit, revisa el lint: `npm run lint` (la primera vez, `npm ci`).
4. Commit y push a `main`. El CI (`.github/workflows/ci.yml`) revisa JS, HTML, `tools/` y que
   `precache.py` esté al día, y **solo si todo pasa** publica en Pages. Se publican solo los archivos
   de la app (sin `tools/`, `muestras/` ni la configuración de lint).
5. Queda en `https://brucergb.github.io/abecedario/` (atajo: `https://brucers.dev/abecedario`).
6. Opcional, Sonar (Git Bash): `bash C:/Repo/ci-plantillas/tools/sonar-publico.sh abecedario`.

Pages está configurado para publicar desde Actions (Settings → Pages → *GitHub Actions*), no desde la
rama: un push que no pasa el CI no llega a los teléfonos.

### Cómo llegan las actualizaciones a los teléfonos

No hay que hacer nada: la app busca versión nueva al abrirse, cada vez que vuelve al frente y
cada 30 min. La baja en segundo plano y se aplica (recarga la página) cuando el niño está en el
menú o en la pantalla de perfiles, nunca a media actividad. En la zona de papás, tocando la versión
(arriba al centro), se puede forzar con **Buscar actualización**.

Detalles (`sw.js`):
- Solo se bajan los archivos cuyo hash cambió; los demás se copian de la versión anterior. Un
  cambio de un par de audios pesa unos KB, no los 4 MB de toda la app.
- Se piden con `?v=<hash>` y `cache: "no-store"`: GitHub Pages deja que el navegador guarde cada
  archivo 10 min, y sin esto la versión nueva podía quedar con archivos viejos.
- Si la descarga se corta (cerraron la app, sin señal), la siguiente vez sigue donde se quedó, y
  mientras tanto se queda la versión anterior completa.
- Al terminar, la versión nueva se activa sola (`skipWaiting`) y la app espera una pantalla segura
  para recargar. Se probó dejarla "en espera" y activarla con un mensaje desde la app, pero en
  Chrome a veces `skipWaiting()` se quedaba colgado y la versión nueva nunca entraba.

Para revisar qué versión tiene un teléfono: zona de papás, o el texto pequeño "Versión X" en la
pantalla de perfiles.

### Instalar en el teléfono (Infinix, Chrome)

1. Abre la URL en Chrome y espera unos segundos a que se descargue todo (~3.3 MB).
2. Menú ⋮ → **Agregar a la pantalla principal** → **Instalar**.
3. Ábrela una vez con internet; después funciona sin conexión (también en la iglesia).

En la PC, Edge/Chrome muestran un ícono de "Instalar app" en la barra de direcciones.

## CI/CD

Copia de las plantillas de [ci-plantillas](https://github.com/brucergb/ci-plantillas) (privado; un repo
público no puede llamarlas):

- **web**: ESLint (`eslint.config.mjs`, reglas recomendadas) y html-validate (`.htmlvalidate.json`). Las
  versiones están fijadas en `package-lock.json`; la app no usa npm, son solo herramientas.
- **python**: ruff 0.17.7 en `tools/` y la comprobación de `precache.py`: si se te olvidó correrlo, falla.
  El hash de los archivos de texto se calcula con fin de línea LF, como los publica Pages, para que dé lo
  mismo en Windows y en el CI.
- **pruebas**:
  - `npm run cobertura`: pruebas de `js/logica.js` con `node:test`, sin dependencias. Es la lógica
    pura que `app.js` usa (avance, estrellas, sobres y álbum, elegir letras y palabras, validar la letra
    pintada, versiones). También revisa que cada letra y palabra tenga sus audios, dibujo y trazos.
    Falla con menos de 80 % de cobertura.
  - `npm run humo`: abre la app en Chrome sin ventana (`playwright-core` con el Chrome instalado, que
    los runners de GitHub ya traen). Crea un perfil y recorre el abecedario, una letra, los 8 juegos, el
    álbum y la zona de papás. Después la recarga **sin internet** para comprobar el service worker. Falla
    con cualquier error de JavaScript o archivo que falte (p. ej. si se te olvidó `precache.py`).
  - Lógica nueva: va en `js/logica.js` con su prueba en `tests/logica.test.mjs`. La interfaz se queda en
    `app.js`.
- **seguridad**: Trivy (dependencias de npm, secretos, malas configuraciones).
- **publicar**: GitHub Pages, solo desde `main` y solo si lo anterior pasa.
- **SonarQube**: a mano desde el OMV (ver paso 6 de *Publicar*); el runner de casa no atiende repos públicos.
  `sonar-publico` corre antes `npm run cobertura` en un contenedor de Node. Sonar exige cobertura solo a
  `js/logica.js`: la interfaz la cubre la prueba de humo, que no mide cobertura.

Pruebas en local (PowerShell o Bash): `npm ci`, luego `npm test` (o `npm run cobertura`) y `npm run humo`.

## Créditos y licencias

- Dibujos: [OpenMoji](https://openmoji.org/), CC BY-SA 4.0.
- Fuente: [Andika](https://software.sil.org/andika/) de SIL, OFL 1.1: diseñada para quienes
  aprenden a leer (la "a" y la "g" de un solo trazo).
- Voz: Microsoft Azure Neural TTS (Dalia, es-MX) generada con edge-tts.
- Efectos de sonido: Freesound y Wikimedia Commons, CC0 (autores en `data/sonidos.json`).

## Pendientes

Prioridad: 🔺 urgente · ⏫ alta · 🔼 media · 🔽 baja · ⏬ cuando se pueda

Hecho: flechas de orden de trazo en "Pinta la letra"; correcciones de Adri (ñe/ño, "be" que
sonaba "bi", nombres sin grande/chica, Salir → abecedario, pincel más delgado y validación por
trazo, aviso del engrane); efectos de sonido de las 27 palabras (nivelados);
juego "Arma la palabra"; audio con Web Audio (distorsión en Infinix); Q, po, yi, yo, yu, we, wi; G con ge/gi
(además de gue/gui, como la C con ce/ci); actualizaciones automáticas, versión y novedades (1.0); novedades en una hoja
que se abre tocando la versión (1.1); sobres sorpresa al terminar y álbum de 72 stickers en colecciones (1.2).


- [ ] ⏫ Escuchar en el teléfono el resto de las sílabas (ya revisadas: po, Q, W, Y); grabar con voz propia las que aún suenen raro
- [ ] 🔼 Probar con Said y ajustar tamaños, velocidad de la voz y palabras que no conozca
- [ ] 🔼 Revisar con Said/maestra que el orden de trazo coincida con el que enseñan en su escuela (ajustar `data/trazos.json`)
- [ ] 🔽 Pinta la letra: validar también el orden y la dirección (hoy valida que pase por cada trazo, en cualquier orden)
- [ ] ⏫ Probar voces de ElevenLabs (muestras lado a lado con Dalia) antes de publicar en Play Store
- [ ] 🔽 Grabar las palabras con la voz de papá/mamá
- [ ] ⏬ Letra cursiva (la que enseñan en algunas primarias de México)
