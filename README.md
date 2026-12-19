# Abecedario

Abecedario didáctico para niños de ~4 a 6 años (hecho para Said, 5 años). Es una PWA estática sin
dependencias: funciona en el teléfono y en la computadora con pantalla táctil o mouse, se puede
instalar como app y, después de la primera visita, funciona **sin internet**.

## Qué tiene

- **Abecedario**: las 27 letras (A–Z + Ñ) con mayúscula y minúscula. Cada letra tiene su **nombre**
  en español de México ("be", "uve", "doble u", "i griega"), su **sonido** (sílabas
  ma-me-mi-mo-mu) y una **palabra con dibujo** (eme de manzana). Las vocales van en rojo y las
  consonantes en azul, como en la escuela. La B se llama solo "be" (no "be grande") y la V
  "uve" (desde la 1.5; antes "ve"), para que no se confundan con mayúscula y minúscula ni entre sí.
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
audio/*.mp3                   voz pregenerada y efectos (≈10 MB)
voz/aprobados/                clips de ElevenLabs elegidos a oído (se copian tal cual)
voz/guion.md                  guion para grabar voces reales (se genera)
img/*.svg                     dibujos OpenMoji · fonts/  Andika
sw.js, precache.json          service worker (offline y actualizaciones) · manifest.webmanifest, icons/
tools/                        scripts para regenerar audio, íconos y la lista offline
capacitor.config.json, android/  app de Android (Capacitor); www/ es la copia que se empaqueta (no va en git)
assets/                       fuentes de los íconos de Android (las genera tools/iconos.py)
docs/play/                    ficha de Play: textos, gráficos y los scripts que los generan
```

## Voz

Los audios se generan **una vez** y quedan como MP3 en el repo, así que la app no depende de
ningún servicio para hablar.

- **Desde la 1.3: ElevenLabs** (modelo `eleven_v4`, plan Starter, que incluye licencia comercial para Play
  Store), con **dos voces mexicanas** de su biblioteca:
  - **Marlene** (adulta, melódica y clara): nombres, sílabas, fonemas, palabras e instrucciones.
    Para enseñar sonidos conviene una voz adulta: las aniñadas articulan menos.
  - **Kate** (tipo infantil, juguetona): frases de ánimo (`VOZ_ANIMO` en `tools/generar_audios.py`:
    hola, "¡Muy bien!", "Casi…", estrella, sticker, sobre, colección, "¡Terminaste!").
    No hay voces de niños mexicanos en la biblioteca.
- **Pausa antes de la letra o la palabra**: con puntos suspensivos ("¿Dónde está la... eme?"). El
  `<break time>` de SSML solo lo respeta `eleven_multilingual_v2`; v4 lo ignora.
- **4 variantes** de "eme, de manzana" (`d_`), "¿Dónde está la… eme?" (`q_`) y "¿Con qué letra
  empieza… manzana?" (`e_`): `q_m`, `q_m_2`, `q_m_3`, `q_m_4`. La app elige una al azar (y repite la
  misma si el niño pide repetir). Los textos están en `clips()` de `generar_audios.py`.
  En la pantalla de cada letra (dibujo y botón "Palabra") se usa siempre la primera (`d_m`, «Eme, de
  manzana»): para aprender conviene que no cambie.
- **Fonema** (sonido sostenido, método fonético) solo en F, L, R, S y Z (campo `fonema` de
  `data/letras.json`, clave `fon_<letra>`): en la pantalla de la letra aparece el botón "Fonema".
  M, N, Ñ, J e Y sonaban a "saboreo"/gemido con la voz sintética; las oclusivas (p, t, c, b, d, g) no se
  pueden sostener (para eso están las sílabas). La Z usa el mismo "sssss" de la S (en México suenan igual).
- **Pronunciación elegida a oído** (en el teléfono, con páginas de botones lado a lado; Whisper no
  distingue sílabas sueltas). Las sílabas van con acento ("pó", "cú": sin él sonaban en inglés). Ajustes
  por letra en el campo **`tts_eleven`** de `data/letras.json` (el campo `tts` es para Dalia):
  - texto distinto: `"nombre": "gé"`, `"hu": "u"`, `"wi": "güi"`, `"p": ...` (solo la palabra sola),
    o una variante concreta (`"q_3": "Busca la letra... a."`, `"d_4": "GE, de gato."`);
  - **fonema IPA** cuando nada más funcionó (ñ, pa, ti, je, "sol"):
    `<phoneme alphabet="ipa" ph="ɲa">ña</phoneme>`. Solo funciona en v4 (en v2 sale audio vacío).
  - recortes: "co" sale de "co... mer" (cortado en el primer silencio), y "a" y "o" de "A, como en... abeja" y
    "O, como en... oso" (`d_a_2`, `d_o_2`, cortadas antes de la pausa de la coma).
- **ElevenLabs no da el mismo audio dos veces**: los clips elegidos a oído se guardan tal cual en
  **`voz/aprobados/<clave>.mp3`** y el generador los copia en lugar de pedirlos otra vez. Los demás
  se escucharon y quedaron bien, así que **no regeneres con `--force`** sin volver a escuchar.
- Antes (1.0–1.2) la voz era Microsoft Dalia vía `edge-tts` (`--motor edge`). Para la tienda no
  servía: edge-tts usa el servicio de lectura de Edge sin ser una API oficial. Sus trucos (una "h"
  final: "beh", "poh"; "yiy"; "gwe") siguen en el campo `tts`. Piper (`--motor piper`, local) se
  descartó porque se come la primera consonante de las palabras sueltas.
- La app reproduce con **Web Audio** (cada MP3 se decodifica una vez y queda en memoria), no con
  `<audio>`: en el Infinix (MediaTek con DTS) el `<audio>` distorsionaba a ratos y daba un clic al
  repetir un sonido. Si el navegador no tiene Web Audio, usa `<audio>`.
- La G tiene 7 sílabas (ga, gue, gui, go, gu, ge, gi). La X no tiene sílabas a propósito (al
  inicio suena distinto en cada palabra: xilófono, Xochimilco).

### Configurar ElevenLabs (una vez)

1. En elevenlabs.io → **MCP y API → Claves de API → Crear clave**, con **Restringir clave**: "De texto
   a voz" = Acceso, "Voces" = Leído, "Modelos" = Acceso, "Usuario" = Acceso (para ver créditos), y un
   límite de créditos (se usó 30 000 por periodo). Dejar activa "Desactivación automática si se filtra".
2. Guardarla en `.env` en la raíz del repo (está en `.gitignore`): `ELEVENLABS_API_KEY=sk_...`
3. Todo el abecedario son ~9 300 caracteres (≈ 9 300 créditos de los 40 000 mensuales del plan Starter).

### Regenerar o cambiar audios (PowerShell, desde `C:\Repo\abecedario`)

```powershell
py -3.14 -m venv .venv
.\.venv\Scripts\python.exe -m pip install edge-tts piper-tts playwright
.\.venv\Scripts\python.exe tools\generar_audios.py --motor eleven            # genera solo los que faltan
.\.venv\Scripts\python.exe tools\generar_audios.py --motor eleven --solo d_m q_m_2   # solo algunos
.\.venv\Scripts\python.exe tools\generar_audios.py --motor eleven --salida muestras\prueba  # para escuchar antes
.\.venv\Scripts\python.exe tools\generar_audios.py --motor eleven --listar   # ver todas las claves y textos
.\.venv\Scripts\python.exe tools\guion_grabacion.py         # actualiza voz/guion.md
.\.venv\Scripts\python.exe tools\precache.py                  # SIEMPRE al final (ver "Publicar")
```

Para **agregar una palabra** a "Arma la palabra": agrégala a `data/palabras.json` (con sus
sílabas y el código OpenMoji del dibujo, y baja el SVG a `img/`) y corre `generar_audios.py`: crea
`w_<palabra>.mp3`. Si la voz la dice mal, pon en `"tts"` cómo debe leerla (p. ej. "cama" se oía
"gama"; con `"tts": "¡Cama!"` se oye bien). Las sílabas usan los audios `sil_` que ya existen.

Claves: `w_<palabra>` palabra del juego de armar · `n_<letra>` nombre · `s_<letra>` sonido · `p_` palabra · `d_` "eme de manzana" ·
`q_` "¿Dónde está la…?" · `e_` "¿Con qué letra empieza…?" (estas tres con variantes `_2`, `_3`, `_4`) ·
`fon_<letra>` fonema · `sil_<sílaba>` · frases por nombre.
La Ñ usa el id `nn` (sílabas `sil_nya`, `sil_nye`, …).

Para **cambiar una palabra** (p. ej. M de "mono" en lugar de "manzana"): edita `data/letras.json`
(`palabra` e `img` con el código del emoji de [OpenMoji](https://openmoji.org/)), baja el SVG a
`img/` y regenera `p_m` y las variantes de `d_m`, `q_m` y `e_m` (y escúchalas).

### Grabar voces reales (la de su mamá, un locutor…)

**`voz/guion.md`** tiene todo lo que hay que decir, clip por clip, con su clave y consejos para
grabar (los que la voz sintética batalló van marcados con ⚠). Lo genera `tools/guion_grabacion.py`.
Copia cada MP3 a `audio/grabaciones/<clave>.mp3` (p. ej. `audio/grabaciones/d_m.mp3` diciendo "Eme, de
manzana") y corre `generar_audios.py`: las grabaciones tienen prioridad sobre el TTS y los
aprobados, y se recortan y nivelan igual. Ojo: si el repo es público, las grabaciones también lo serán.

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

## App de Android (Play Store)

La app se va a **vender** en Google Play (cuenta personal «Brucers»). Decisiones del 2026-12-18:

1. **Capacitor**: empaqueta la misma PWA en un APK/AAB con todos los archivos adentro (funciona sin
   internet). No hay código aparte: `js/`, `css/`, `audio/`… son los mismos de la web.
2. **Gratis con desbloqueo único** (compra dentro de la app, detrás de la zona de papás): unas letras y
   un juego gratis para probar, y un pago único desbloquea todo. Sin anuncios ni suscripción.
3. **La web queda como demo** (las letras gratis y un enlace a Play); la app completa vivirá en un
   repositorio privado.
4. Países: **México y Latinoamérica**.
5. Orden: primero el APK y la prueba cerrada (12 testers × 14 días); en paralelo el trámite fiscal; el
   cobro se integra antes de producción.

Diferencias dentro de Android (`NATIVA` en `js/app.js`):
- no se registra el service worker y la hoja de la versión no tiene "Buscar actualización" (las
  versiones llegan por Play);
- el botón **atrás** de Android (plugin `@capacitor/app`) hace lo mismo que la flecha/casita de la barra;
  en el menú o con un aviso abierto no hace nada, para que el niño no se salga por accidente (sin el
  plugin, Android cerraba la app al primer "atrás");
- íconos oscuros en la barra de estado aunque el teléfono esté en modo oscuro
  (`"SystemBars": {"style": "LIGHT"}` en `capacitor.config.json`);
- **vertical fija en teléfonos** y libre en tabletas (lado corto ≥ 600 dp), en `MainActivity.java`: los
  juegos están pensados en vertical y en un teléfono girado los botones quedan apretados; en tableta
  horizontal hay espacio de sobra. La web no cambia (`manifest.webmanifest` sigue en `any`);
- **sin permiso de internet** (`tools:node="remove"` en `AndroidManifest.xml`): todo viene en el APK, y así
  la política de privacidad y la ficha de seguridad de datos pueden decir que la app no puede enviar nada.
  Los enlaces de "Acerca de" (privacidad, créditos) se abren en el navegador, que es otra app.

**Probar por dentro desde la PC:** el APK de depuración deja conectarse a su WebView. Con la app abierta:
`adb forward tcp:9333 localabstract:webview_devtools_remote_$(adb shell pidof dev.brucers.abecedario)`
y luego `chromium.connectOverCDP("http://localhost:9333")` de Playwright (o `chrome://inspect` en
Chrome). Las capturas por CDP se cuelgan: usar `adb exec-out screencap -p > captura.png`.

### Requisitos (una vez)

- Android Studio (trae el JDK en `C:\Program Files\Android\Android Studio\jbr`) y el SDK en
  `%LOCALAPPDATA%\Android\Sdk`.
- `android/local.properties` (no va en git) con la ruta del SDK:
  `sdk.dir=C\:\\Users\\LEGION\\AppData\\Local\\Android\\Sdk`.
- `npm install` (Capacitor 9 está en las devDependencies).

### Construir e instalar el APK de prueba (Bash, desde `C:\Repo\abecedario`)

```bash
.venv/Scripts/python.exe tools/precache.py          # lista de archivos (la misma del service worker)
.venv/Scripts/python.exe tools/empaquetar_android.py # copia esa lista a www/ (no va en git)
npx cap sync android                                 # copia www/ al proyecto de Android
export JAVA_HOME="/c/Program Files/Android/Android Studio/jbr"
(cd android && ./gradlew assembleDebug)
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

- Id de la app: `dev.brucers.abecedario` (no se puede cambiar después de publicar).
- Versión: en local sale de la primera entrada de `data/cambios.json` ("1.6" → `versionName` 1.6.0,
  `versionCode` 10600); en CI, de la etiqueta. La release local se firma con la llave de depuración
  (solo para probarla: `./gradlew assembleRelease` y `adb install -r app/build/outputs/apk/release/app-release.apk`).
  R8 está activo en la release: **probarla en el teléfono** antes de subirla.
- Íconos: `tools/iconos.py` genera también `assets/` (ícono adaptativo: "Aa" sin fondo + fondo morado);
  luego `npx @capacitor/assets generate --android --iconBackgroundColor '#6c4ce0' --splashBackgroundColor '#f6f1ff'`
  crea todas las densidades en `android/app/src/main/res/`.
- Guía general de Play Console (cuenta, formularios, capturas): `C:\Repo\ci-plantillas\docs\google-play.md`.

### Release firmada (CI)

1. Agrega la versión a `data/cambios.json`, corre `tools/precache.py`, haz commit y push.
2. `git tag v1.6.0 && git push origin v1.6.0` (la etiqueta = versión de `cambios.json` + ".0").
3. `.github/workflows/release.yml` (copia de la plantilla `android-release` de ci-plantillas: la plantilla es privada y un repo público no puede llamarla) arma `www/`, sincroniza
   Capacitor, compila y firma el APK y el AAB. **No crea GitHub Release** (la app es de pago y el repo
   es público): los deja 3 días como artefacto. Descárgalos con
   `gh run download $(gh run list -w Release -L 1 --json databaseId -q '.[0].databaseId')`.
4. La **primera** versión se sube a mano en Play Console; las siguientes se suben solas a la prueba
   cerrada (`alpha`) cuando exista el secreto `PLAY_SERVICE_ACCOUNT_JSON`.

- **Llave de subida** (*upload key*, RSA 4096, vence en 2056): solo en el OMV
  (`/root/firmas/abecedario-upload.p12` + `abecedario.env`, 600, en el respaldo nocturno) y en los
  secretos del repo (`omv/firma-android.sh abecedario` de ci-plantillas). Huella SHA-256:
  `9D:A6:41:51:A7:7E:50:0C:12:1A:03:55:F8:3D:A0:39:D8:A8:5E:19:8D:57:11:2B:48:01:9F:F8:97:A5:A8:76`.
  En Play es la llave de subida (Google firma con la suya), así que si se pierde se puede reemplazar.
- Si el repo cambia (paso a repo privado, decisión 3), vuelve a cargar los secretos en el repo nuevo.

### Estado en Play Console

App `dev.brucers.abecedario` creada el 2026-12-19 (gratis, es-419, categoría Educación, programa
Diseñado para familias: menores de 5 y 6-8). Formularios de contenido completos (sin anuncios, sin
datos recopilados, IARC para todas las edades). Prueba cerrada **Alpha** con la 1.6.0 (10600) en 17
países de habla hispana (México, Centroamérica, Sudamérica sin Brasil y República Dominicana) y
verificadores en la lista de correos "Probadores Abecedario" (los correos viven solo en Play Console,
no en este repo público). Comentarios de testers: hola@brucers.dev. Sitio web de la ficha:
https://brucers.dev (una página propia de la app queda para más adelante).

### Ficha de Play

Textos, respuestas de los formularios y lista de gráficos: [`docs/play/ficha.md`](docs/play/ficha.md).
Política de privacidad: https://brucers.dev/abecedario/privacidad/ (repo `brucers.dev`,
`public/abecedario/privacidad/`). En la app, la zona de papás tiene "Acerca de" con el enlace y los
créditos (OpenMoji, CC BY-SA, pide atribución).

### Antes de cobrar (requisitos fiscales y de Play)

- Cambiar la cuenta de Play a **comerciante** (desde el 2027-03-01 Play muestra teléfono y dirección:
  decidir si se usa oficina virtual o domicilio fiscal).
- Agregar en el SAT un régimen adicional (RESICO u otro; confirmarlo con un contador).
- Abrir la cuenta de comerciante de Play (RFC y CLABE); comisión del 15 %.
- App para niños → **política de Familias**: sin anuncios ni analíticas no certificadas, política de
  privacidad publicada, compras detrás de un control para adultos.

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
- Voz: [ElevenLabs](https://elevenlabs.io) (voces Marlene y Kate de su biblioteca), generada con el plan
  Starter, que permite uso comercial.
- Efectos de sonido: Freesound y Wikimedia Commons, CC0 (autores en `data/sonidos.json`).

## Pendientes

Prioridad: 🔺 urgente · ⏫ alta · 🔼 media · 🔽 baja · ⏬ cuando se pueda

Hecho: flechas de orden de trazo en "Pinta la letra"; correcciones de Adri (ñe/ño, "be" que
sonaba "bi", nombres sin grande/chica, Salir → abecedario, pincel más delgado y validación por
trazo, aviso del engrane); efectos de sonido de las 27 palabras (nivelados);
juego "Arma la palabra"; audio con Web Audio (distorsión en Infinix); Q, po, yi, yo, yu, we, wi; G con ge/gi
(además de gue/gui, como la C con ce/ci); actualizaciones automáticas, versión y novedades (1.0); novedades en una hoja
que se abre tocando la versión (1.1); sobres sorpresa al terminar y álbum de 72 stickers en colecciones (1.2); voz nueva con ElevenLabs
(Marlene + Kate), pausa antes de la letra, 4 variantes de cada frase y fonemas de F, L, R, S y Z (1.3); la «a» recortada (1.4);
la V como «uve» y frase fija en la pantalla de cada letra (1.5); proyecto de Android con Capacitor (botón atrás,
vertical en teléfonos, sin permiso de internet; audios, ícono y rotación revisados en el Infinix), llave de firma y release por CI, "Acerca de" con créditos y privacidad, barra que
cabe en teléfonos angostos, gráficos y textos de la ficha de Play (1.6).


- [ ] 🔼 Probar con Said y ajustar tamaños, velocidad de la voz y palabras que no conozca
- [ ] 🔼 Revisar con Said/maestra que el orden de trazo coincida con el que enseñan en su escuela (ajustar `data/trazos.json`)
- [ ] 🔽 Pinta la letra: validar también el orden y la dirección (hoy valida que pase por cada trazo, en cualquier orden)
- [ ] 🔼 Confirmar en el Infinix que la app queda en vertical al girarlo, y en una tableta que sí gira
- [ ] ⏫ Play Store, fase 2: esperar la aprobación de la prueba cerrada (enviada el 2026-12-19), mandar el enlace de participación a los testers y cumplir 12 inscritos × 14 días; luego pedir acceso a producción
- [ ] 🔼 Agregar a la lista "Probadores Abecedario" los correos que faltan (Janis y los que lleguen)
- [ ] 🔽 Pedir "Aprobado por profesores" (Contenido de la app → Público objetivo) después de la fase 3
- [ ] ⏫ Trámite fiscal en paralelo: régimen adicional en el SAT, cuenta de comerciante en Play, pasar la cuenta a comerciante
- [ ] 🔼 Play Store, fase 3: desbloqueo único con Play Billing (letras y juego gratis, compra en la zona de papás) antes de producción
- [ ] 🔼 Separar la web como demo (letras gratis + enlace a Play) y pasar la app completa a un repositorio privado
- [ ] 🔽 Fonemas de M, N, Ñ, J e Y con voz real (la sintética suena a saboreo/gemido); ver `voz/guion.md`
- [ ] 🔽 Grabar las palabras con la voz de papá/mamá (guion en `voz/guion.md`)
- [ ] ⏬ Letra cursiva (la que enseñan en algunas primarias de México)
