// Lógica pura del abecedario: sin DOM, audio ni localStorage, para probarla con node:test
// (tests/logica.test.mjs). app.js la usa y se encarga de la pantalla y de guardar.
// Las funciones con azar reciben `rnd` (por defecto Math.random) para que las pruebas sean exactas.

export const VOCALES = new Set(["a", "e", "i", "o", "u"]);
// Álbum: stickers por colecciones (dibujos de OpenMoji en img/). Se llenan en orden: la siguiente
// colección se descubre al completar la actual. Solo se agregan al final (los perfiles guardan los códigos).
export const COLECCIONES = [
  { nombre: "Animales", stickers: ["1F98B", "1F42C", "1F427", "1F98A", "1F419", "1F41E", "1F981", "1F43C", "1F418", "1F992", "1F422", "1F433"] },
  { nombre: "Dinosaurios y fantasía", stickers: ["1F996", "1F995", "1F984", "1F409", "1F432", "1F40A", "1F98E", "1F40D", "1F47E", "1F916", "1F47D", "1F9DA"] },
  { nombre: "Vehículos", stickers: ["1F681", "1F692", "1F697", "1F68C", "1F693", "1F691", "1F69C", "1F682", "2708", "26F5", "1F6B2", "1F3CE"] },
  { nombre: "Espacio y cielo", stickers: ["1F680", "1F6F8", "1F308", "1F31F", "1F319", "2600", "1FA90", "1F30D", "2604", "1F320", "1F9D1-200D-1F680", "1F52D"] },
  { nombre: "Comida", stickers: ["1F369", "1F355", "1F354", "1F366", "1F36D", "1F382", "1F36A", "1F353", "1F349", "1F34C", "1F32E", "1F9C1"] },
  { nombre: "Juegos y música", stickers: ["26BD", "1F3B8", "1F3A8", "1F3C6", "1F3C0", "26BE", "1F941", "1F3BA", "1FA81", "1F3A0", "1F388", "1F9F8"] },
];
export const STICKERS = COLECCIONES.flatMap((c) => c.stickers);
export const ESTRELLAS_POR_STICKER = 10;
export const SILUETAS_AL_FALTAR = 3; // las siluetas de una colección aparecen cuando le faltan estas o menos
export const SEGUIDAS_PARA_SUBIR = 5; // palabras armadas sin error para pasar a 3 sílabas

// ---------------------------------------------------------------- utilidades
export const azar = (arr, rnd = Math.random) => arr[Math.floor(rnd() * arr.length)];
export function barajar(arr, rnd = Math.random) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
// "Ñu" → "nyu", "camión" → "camion": nombres de los archivos de audio.
export const slug = (s) => s.replace(/ñ/g, "ny").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
export const esVocal = (l) => VOCALES.has(l.id);

// ---------------------------------------------------------------- perfiles
export function crearPerfil(nombre, avatar, letras, id = Date.now().toString(36)) {
  return { id, nombre, avatar, estrellas: 0, stickers: [], stats: {}, activas: letras.map((l) => l.id), modo: "ambas" };
}
// Perfiles guardados antes de que existieran letras nuevas, o con letras que ya no existen.
export function migrarPerfil(p, porId) {
  p.activas = (p.activas || []).filter((id) => porId[id]);
  p.modo ||= "ambas";
  return p;
}
// Letras con las que juega el perfil; si no marcó ninguna, todas.
export function letrasActivas(p, letras) {
  const a = letras.filter((l) => p.activas.includes(l.id));
  return a.length ? a : letras;
}
export const casoDe = (modo, rnd = Math.random) => (modo === "ambas" ? azar(["may", "min"], rnd) : modo);
// Marca o desmarca una letra en la zona de papás, conservando el orden del abecedario.
export function alternarActiva(activas, id, letras) {
  const orden = (x) => letras.findIndex((l) => l.id === x);
  const nuevas = activas.includes(id) ? activas.filter((x) => x !== id) : [...activas, id];
  return nuevas.sort((a, b) => orden(a) - orden(b));
}

export function anotar(p, id, ok) {
  const s = (p.stats[id] ||= { ok: 0, mal: 0 });
  if (ok) s.ok++; else s.mal++;
}
// Peso al elegir una letra: más a las que se equivoca, menos a las que ya domina (nunca menos de 0.4).
const SIN_DATOS = Object.freeze({ ok: 0, mal: 0 });
export const pesoLetra = (s = SIN_DATOS) => Math.max(0.4, 1 + s.mal * 1.5 - s.ok * 0.25);
// No repite la letra anterior (si hay de dónde escoger).
export function elegirLetra(pool, stats, ultima = null, rnd = Math.random) {
  const candidatos = pool.length > 1 ? pool.filter((l) => l !== ultima) : pool;
  const pesos = candidatos.map((l) => pesoLetra(stats[l.id]));
  let r = rnd() * pesos.reduce((a, b) => a + b, 0);
  for (let i = 0; i < candidatos.length; i++) { r -= pesos[i]; if (r <= 0) return candidatos[i]; }
  return candidatos.at(-1);
}
// Opciones incorrectas: de las letras activas, o de todas si no alcanzan.
export function distractores(n, excluir, pool, letras, rnd = Math.random) {
  const base = pool.length - excluir.length >= n ? pool : letras;
  return barajar(base.filter((l) => !excluir.includes(l)), rnd).slice(0, n);
}
// Estrella en la cuadrícula del abecedario.
export const dominada = (s) => !!s && s.ok >= 5 && s.ok > s.mal * 3;
// Avance por letra en la zona de papás.
export function avanceLetra(s = SIN_DATOS) {
  const tot = s.ok + s.mal;
  if (!tot) return { clase: "", texto: "sin datos" };
  const pct = Math.round(100 * s.ok / tot);
  let clase = "dificil";
  if (pct >= 85 && s.ok >= 5) clase = "bien";
  else if (pct >= 60) clase = "regular";
  return { clase, texto: `${pct}% · ${s.ok}✓ ${s.mal}✗` };
}
// Posición de la letra dentro de su palabra ("ballena" → la b), para resaltarla; -1 si no aparece.
export const indiceMarca = (l) => l.palabra.toLowerCase().indexOf(l.min);

// ---------------------------------------------------------------- recompensas
// Cada ESTRELLAS_POR_STICKER estrellas se gana un sobre sorpresa. Los sobres pendientes no se
// guardan: son los stickers merecidos menos los que ya tiene.
export const sobresPendientes = (p) =>
  Math.max(0, Math.min(STICKERS.length, Math.floor(p.estrellas / ESTRELLAS_POR_STICKER)) - p.stickers.length);
export const estrellasHaciaSobre = (estrellas) => estrellas % ESTRELLAS_POR_STICKER;
// La colección que se está llenando: la primera empezada e incompleta; si no hay, la siguiente nueva.
export function coleccionActual(p) {
  const tiene = (c) => c.stickers.filter((s) => p.stickers.includes(s)).length;
  return COLECCIONES.find((c) => tiene(c) > 0 && tiene(c) < c.stickers.length)
    ?? COLECCIONES.find((c) => tiene(c) === 0) ?? null;
}
// Da un sticker de la colección actual; `completa` es la colección si con él se llenó.
export function darSticker(p, rnd = Math.random) {
  const c = coleccionActual(p);
  if (!c) return null;
  const faltan = c.stickers.filter((s) => !p.stickers.includes(s));
  const code = azar(faltan, rnd);
  p.stickers.push(code);
  return { code, completa: faltan.length === 1 ? c : null };
}
// Qué se ve de una colección en el álbum. null: todavía no se descubre (no se muestra).
export function vistaColeccion(c, tengo, actual) {
  const n = c.stickers.filter((s) => tengo.has(s)).length;
  if (!n && c !== actual) return null;
  // las siluetas de lo que falta solo aparecen cuando ya casi se completa
  const siluetas = c.stickers.length - n <= SILUETAS_AL_FALTAR;
  return {
    n, completa: n === c.stickers.length, siluetas,
    visibles: c.stickers.filter((s) => tengo.has(s) || siluetas),
    misterio: c === actual && !siluetas,
  };
}

// ---------------------------------------------------------------- juegos
// "En orden": con pocas letras activas, esas (hasta 5); si no, 4 seguidas del abecedario.
export function secuenciaOrden(activas, letras, rnd = Math.random) {
  if (activas.length <= 6) return activas.slice(0, 5);
  const i = Math.floor(rnd() * (letras.length - 3));
  return letras.slice(i, i + 4);
}
// "Sílabas": la H no suena ("ha, he, hi" no se distinguen de las vocales solas).
export const conSilabas = (l) => l.silabas.length >= 2 && l.id !== "h";
export function rondaSilabas(l, rnd = Math.random) {
  const t = azar(l.silabas, rnd);
  return { t, opciones: barajar([t, ...barajar(l.silabas.filter((s) => s !== t), rnd).slice(0, 2)], rnd) };
}
// Audio de una sílaba: las vocales solas usan el nombre de la vocal ("o" de oso).
export const audioSilaba = (s) => { const k = slug(s); return "aeiou".includes(k) ? "n_" + k : "sil_" + k; };
// "Arma la palabra": elige palabra y 2 sílabas de relleno.
export function elegirPalabra(p, palabras, ultima = null, rnd = Math.random) {
  const nivel = p.armar.nivel;
  // en nivel 3, la mitad de las veces sale una de 3 sílabas
  const largo = nivel >= 3 && rnd() < 0.5 ? 3 : 2;
  const candidatas = palabras.filter((w) => w.silabas.length === largo);
  // solo palabras con letras que el niño tiene activas; si no alcanzan, las que menos letras nuevas tengan
  const act = new Set(p.activas);
  const nuevas = (w) => new Set([...slug(w.palabra)].filter((c) => !act.has(c))).size;
  let pool = candidatas.filter((w) => nuevas(w) === 0);
  if (pool.length < 4) pool = [...candidatas].sort((a, b) => nuevas(a) - nuevas(b)).slice(0, 6);
  const sinRepetir = pool.filter((x) => x !== ultima);
  const w = azar(sinRepetir.length ? sinRepetir : pool, rnd);
  // sílabas de relleno: de otras palabras del mismo grupo, distintas a las de la palabra
  const usadas = new Set(w.silabas.map(slug));
  const otras = [...new Set([...pool, ...candidatas].flatMap((x) => x.silabas.map(slug)))].filter((s) => !usadas.has(s) && s.length > 1);
  return { w, relleno: barajar(otras, rnd).slice(0, 2) };
}
// Al terminar una palabra: racha sin errores y nivel (sube a 3 sílabas, nunca baja).
export function registrarPalabra(armar, errores) {
  armar.seguidas = errores ? 0 : armar.seguidas + 1;
  if (armar.seguidas >= SEGUIDAS_PARA_SUBIR && armar.nivel < 3) armar.nivel = 3;
  return armar;
}

// ---------------------------------------------------------------- pintar la letra
// Compara la pintura con las máscaras de la letra (canal alfa, RGBA), muestreando 1 de cada 4 píxeles.
export function medirPintura(d, exacta, ancha) {
  let enLetra = 0, cubierto = 0, pintado = 0, fuera = 0;
  for (let i = 3; i < d.length; i += 16) {
    const p = d[i] > 0;
    if (exacta[i] > 128) { enLetra++; if (p) cubierto++; }
    if (p) { pintado++; if (ancha[i] < 128) fuera++; }
  }
  return { enLetra, pintado, cobertura: enLetra ? cubierto / enLetra : 0, salida: pintado ? fuera / pintado : 0 };
}
// "fuera": se está saliendo mucho de la letra · "cubierta": ya cubrió lo suficiente · "falta".
export function veredictoPintura({ enLetra, pintado, cobertura, salida }) {
  if (salida > 0.35 && pintado > enLetra * 0.15) return "fuera";
  return cobertura >= 0.6 ? "cubierta" : "falta";
}
// Cada trazo de la guía debe estar pintado en al menos 3/4 de sus puntos (no basta con cubrir casi toda la letra).
export function trazosPintados(muestras, d, W) {
  const r = Math.round(W * 0.05);
  const pintado = (x, y) => {
    for (let dy = -r; dy <= r; dy += 4) for (let dx = -r; dx <= r; dx += 4) {
      const px = Math.round(x + dx), py = Math.round(y + dy);
      if (px >= 0 && py >= 0 && px < W && py < W && d[(py * W + px) * 4 + 3] > 0) return true;
    }
    return false;
  };
  return muestras.every((pts) => pts.filter((q) => pintado(q.x, q.y)).length >= pts.length * 0.75);
}

// ---------------------------------------------------------------- rutas y versiones
// "#/juego/trazar/b" → ["juego", "trazar", "b"]
export const partesRuta = (hash) => hash.replace(/^#\/?/, "").split("/");
// Pantallas donde se puede recargar para aplicar una versión nueva (nunca a media actividad).
export const pantallaSegura = (hash) => ["", "menu", "papas"].includes(partesRuta(hash)[0]);
const numVersion = (v) => (v || "0").split(".").map(Number);
// > 0 si a es más nueva que b ("1.10" > "1.9").
export function compararVersiones(a, b) {
  const [x, y] = [numVersion(a), numVersion(b)];
  return x[0] - y[0] || (x[1] || 0) - (y[1] || 0);
}
// La primera vez (sin versión vista) no se marca nada como nuevo.
export const esNueva = (c, visto) => !!visto && compararVersiones(c.version, visto) > 0;
