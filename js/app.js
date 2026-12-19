import { dibujarGlifo, medirGlifo, capaTrazos, animarTrazos } from "./trazos.js";
import {
  COLECCIONES, ESTRELLAS_POR_STICKER, azar, barajar, slug, esVocal, crearPerfil, migrarPerfil, letrasActivas, casoDe,
  alternarActiva, anotar as anotarEn, elegirLetra as elegirEntre, distractores as distractoresDe, dominada, avanceLetra,
  indiceMarca, sobresPendientes, estrellasHaciaSobre, coleccionActual, darSticker as darStickerA, vistaColeccion,
  secuenciaOrden, conSilabas, rondaSilabas, audioSilaba, elegirPalabra, registrarPalabra, medirPintura, veredictoPintura,
  trazosPintados, partesRuta, pantallaSegura, esNueva as esNuevaDesde,
} from "./logica.js";

// Abecedario didáctico — PWA estática sin dependencias.
// Rutas por hash: #/ perfiles · #/menu · #/abc · #/letra/<id> · #/juego/<tipo>[/<id>] · #/album · #/papas

const AVATARES = ["1F981", "1F43C", "1F984", "1F996", "1F98A", "1F430", "1F42F", "1F428"];

const JUEGOS = {
  donde:   { nombre: "¿Dónde está?",      icono: "1F442", rondas: 8 },
  parejas: { nombre: "Mayúscula y minúscula", icono: "1F9E9", rondas: 4 },
  empieza: { nombre: "¿Con qué empieza?",  icono: "1F5BC", rondas: 8 },
  trazar:  { nombre: "Pinta la letra",     icono: "270F",  rondas: 4 },
  memo:    { nombre: "Memorama",           icono: "1F0CF", rondas: 1 },
  orden:   { nombre: "En orden",           icono: "1F522", rondas: 4 },
  silabas: { nombre: "Sílabas",            icono: "1F5E3", rondas: 8 },
  armar:   { nombre: "Arma la palabra",    icono: "1F9F1", rondas: 6 },
};

let LETRAS = [];
let TRAZOS = {};
let PALABRAS = []; // juego "Arma la palabra" (data/palabras.json)
let SONIDOS = {}; // efectos de sonido por letra (data/sonidos.json → audio/fx_<id>.mp3)
let CAMBIOS = []; // versiones y novedades (data/cambios.json); la primera es la versión actual
let POR_ID = {};

// ---------------------------------------------------------------- utilidades
const $ = (s, el = document) => el.querySelector(s);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function h(tag, attrs = {}, ...hijos) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "class") el.className = v;
    else if (k === "html") el.innerHTML = v;
    else if (k === "style") el.style.cssText = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of hijos.flat()) if (c != null && c !== false) el.append(c.nodeType ? c : String(c));
  return el;
}
const img = (code, cls) => h("img", { src: `img/${code}.svg`, alt: "", class: cls, draggable: "false" });
const claseLetra = (l) => (esVocal(l) ? "v" : "c");
const spanLetra = (l, caso) => h("span", { class: claseLetra(l) }, caso === "may" ? l.may : l.min);

// ---------------------------------------------------------------- audio
// Se usa Web Audio (los MP3 se decodifican una vez y se reproducen desde memoria): con <audio>
// algunos teléfonos (Infinix/MediaTek) distorsionaban a ratos y daban un clic al repetir un sonido.
// Si el navegador no tiene Web Audio, se usa <audio>.
const Ctx = window.AudioContext || window.webkitAudioContext;
const actx = Ctx ? new Ctx() : null;
const audio = actx ? null : new Audio();
const buffers = new Map();
const cargar = (clave) => {
  if (!buffers.has(clave)) {
    const p = fetch(`audio/${clave}.mp3`).then((r) => { if (!r.ok) throw r.status; return r.arrayBuffer(); })
      .then((b) => new Promise((ok, mal) => actx.decodeAudioData(b, ok, mal)));
    p.catch(() => buffers.delete(clave));
    buffers.set(clave, p);
  }
  return buffers.get(clave);
};
let pendiente = null, fuente = null;
function play(clave) {
  callar();
  return new Promise((res) => {
    pendiente = res;
    const fin = (ok) => { if (pendiente === res) { pendiente = null; fuente = null; res(ok); } };
    if (!actx) {
      audio.onended = () => fin(true);
      audio.onerror = () => fin(false);
      audio.src = `audio/${clave}.mp3`;
      audio.play().catch(() => fin(false));
      return;
    }
    // sin un toque previo el navegador no deja sonar: se da por fallido (como hacía <audio>)
    const listo = actx.state === "running" ? null
      : Promise.race([actx.resume().catch(() => {}), sleep(300)]);
    Promise.all([cargar(clave), listo]).then(([buf]) => {
      if (pendiente !== res) return; // ya se pidió otro sonido
      if (actx.state !== "running") return fin(false);
      const s = actx.createBufferSource();
      s.buffer = buf; s.connect(actx.destination);
      s.onended = () => fin(true);
      fuente = s; s.start();
    }, () => fin(false));
  });
}
// Las frases d_, q_ y e_ tienen 4 variantes (q_m, q_m_2, q_m_3, q_m_4) para que no suene siempre igual.
const variante = (clave) => clave + azar(["", "_2", "_3", "_4"]);
// "be, de ballena" + el sonido de la ballena (si hay y está activado en la zona de papás).
// En la pantalla de la letra es siempre la misma frase ("{letra}, de {palabra}"): para aprender
// conviene que no cambie; las variantes son para los juegos.
const decirPalabra = (l) => {
  const d = "d_" + l.id;
  return SONIDOS[l.id] && perfil()?.efectos !== false ? playSeq([d, "fx_" + l.id], 250) : play(d);
};
async function playSeq(claves, pausa = 120) {
  for (const c of claves) { if (!(await play(c))) return false; await sleep(pausa); }
  return true;
}
// iOS/Android solo dejan reproducir audio después de un toque: cada toque "despierta" el audio
// (el sistema lo suspende al mandar la app a segundo plano).
document.addEventListener("pointerdown", () => {
  if (actx) { if (actx.state !== "running") actx.resume().catch(() => {}); return; }
  if (pendiente || !audio.paused) return;
  audio.muted = true; audio.src = "audio/bien1.mp3";
  audio.play().then(() => { if (audio.muted) { audio.pause(); audio.muted = false; } }).catch(() => {});
}, { capture: true });
function callar() {
  if (fuente) { fuente.onended = null; try { fuente.stop(); } catch { /* ya estaba detenida */ } fuente = null; }
  if (audio) { audio.pause(); audio.muted = false; }
  if (pendiente) { const p = pendiente; pendiente = null; p(false); }
}
const bien = () => play(azar(["bien1", "bien2", "bien3", "bien4", "bien5"]));
const mal = () => play(azar(["mal1", "mal2"]));

// ---------------------------------------------------------------- perfiles
const K_PERFILES = "abc.perfiles", K_ACTUAL = "abc.actual";
let perfiles = JSON.parse(localStorage.getItem(K_PERFILES) || "[]");
const guardar = () => localStorage.setItem(K_PERFILES, JSON.stringify(perfiles));
const perfil = () => perfiles.find((p) => p.id === localStorage.getItem(K_ACTUAL));
function nuevoPerfil(nombre, avatar) {
  const p = crearPerfil(nombre, avatar, LETRAS);
  perfiles.push(p); guardar();
  return p;
}
const activas = () => letrasActivas(perfil(), LETRAS);
const caso = () => casoDe(perfil().modo);

function anotar(l, ok) {
  anotarEn(perfil(), l.id, ok);
  guardar();
}
// Elige una letra dando más peso a las que se equivoca y menos a las que ya domina.
let ultima = null;
const elegirLetra = (pool) => (ultima = elegirEntre(pool, perfil().stats, ultima));
const distractores = (n, excluir, pool = activas()) => distractoresDe(n, excluir, pool, LETRAS);

// ---------------------------------------------------------------- navegación
let gen = 0; // cambia con cada pantalla: el código async viejo se detiene solo
let alEntrar = null; // audio a reproducir cuando cargue la siguiente pantalla
const ir = (ruta, decir = null) => {
  alEntrar = decir;
  if (location.hash === "#/" + ruta) void render(); else location.hash = "#/" + ruta;
};
window.addEventListener("hashchange", render);

function barra({ volver = "menu", centro = null, derecha = null } = {}) {
  const p = perfil();
  return h("header", { class: "barra" },
    volver !== null && h("button", { class: "ico", "aria-label": "Volver", onclick: () => ir(volver) },
      img(volver === "menu" ? "1F3E0" : "2B05")),
    h("div", { class: "esp" }, centro),
    derecha,
    p && contador(p));
}
function mantener(el, ms, fn, pista) {
  let t, t0 = 0;
  const fin = () => { clearTimeout(t); el.classList.remove("cargando"); };
  el.addEventListener("pointerdown", (e) => { e.preventDefault(); t0 = Date.now(); el.classList.add("cargando"); t = setTimeout(() => { t0 = 0; fin(); fn(); }, ms); });
  // toque corto: avisa que hay que mantenerlo presionado
  el.addEventListener("pointerup", () => { if (pista && t0 && Date.now() - t0 < ms) globo(el, pista); t0 = 0; });
  ["pointerup", "pointerleave", "pointercancel"].forEach((e) => el.addEventListener(e, fin));
  el.addEventListener("contextmenu", (e) => e.preventDefault());
  return el;
}

function globo(el, texto) {
  document.querySelector(".globo")?.remove();
  const r = el.getBoundingClientRect();
  const g = h("div", { class: "globo", style: `top:${r.bottom + 8}px; right:${Math.max(8, innerWidth - r.right)}px` }, texto);
  document.body.append(g);
  setTimeout(() => g.remove(), 3000);
}

async function render() {
  gen++;
  callar();
  document.querySelectorAll(".popup,.hoja,.confeti,.estrella-vuela,.globo").forEach((e) => e.remove());
  const [ruta = "", arg, arg2] = partesRuta(location.hash);
  const app = $("#app");
  app.replaceChildren();
  if (!perfil() && ruta !== "") return ir("");
  const vistas = { "": vistaPerfiles, menu: vistaMenu, abc: vistaAbc, letra: vistaLetra, juego: vistaJuego, album: vistaAlbum, papas: vistaPapas };
  (vistas[ruta] || vistaMenu)(app, arg, arg2);
  if (alEntrar) { void play(alEntrar); alEntrar = null; }
  aplicarSiSeguro();
}

// ---------------------------------------------------------------- vistas
function titulo() {
  // cada letra con su color de vocal/consonante, calculado para no equivocarse
  return h("h1", { class: "titulo" }, [..."Abc abecedario"].map((ch) =>
    ch === " " ? " " : h("span", { class: /[aeiou]/i.test(ch) ? "v" : "c" }, ch)));
}

function vistaPerfiles(app) {
  const lista = h("div", { class: "perfiles" },
    perfiles.map((p) => h("button", { class: "perfil", onclick: () => { localStorage.setItem(K_ACTUAL, p.id); ir("menu", "hola"); } },
      img(p.avatar), p.nombre, h("small", {}, img("2B50"), p.estrellas))),
    h("button", { class: "perfil nuevo", onclick: () => formPerfil(app) }, img("2795"), "Agregar"));
  app.append(titulo(), perfiles.length ? lista : formPerfil(app, true),
    versionApp() && h("p", { class: "nota version-app" }, `Versión ${versionApp()}`));
}

function formPerfil(app, devolver = false, editar = null) {
  let avatar = editar?.avatar || AVATARES[perfiles.length % AVATARES.length];
  const input = h("input", { type: "text", maxlength: 20, placeholder: "Nombre", value: editar?.nombre || "", autocomplete: "off" });
  const avs = h("div", { class: "avatares" }, AVATARES.map((a) => h("button", {
    class: a === avatar ? "sel" : "", onclick: (e) => {
      avatar = a; avs.querySelectorAll("button").forEach((b) => b.classList.remove("sel")); e.currentTarget.classList.add("sel");
    } }, img(a))));
  const form = h("div", { class: "form" },
    h("label", {}, editar ? "Editar perfil" : "Nuevo perfil (lo llena un adulto)"), input, h("label", {}, "Elige un dibujo"), avs,
    h("button", { class: "boton prim", onclick: () => {
      const nombre = input.value.trim();
      if (!nombre) { input.focus(); return; }
      if (editar) { editar.nombre = nombre; editar.avatar = avatar; guardar(); ir("papas"); return; }
      const p = nuevoPerfil(nombre, avatar);
      localStorage.setItem(K_ACTUAL, p.id);
      ir("menu", "hola");
    } }, img("2705"), "Guardar"),
    !devolver && h("button", { class: "boton", onclick: render }, "Cancelar"));
  if (devolver) return form;
  app.replaceChildren(titulo(), form);
  input.focus();
}

function vistaMenu(app) {
  const p = perfil();
  const ajustes = mantener(h("button", { class: "ico", "aria-label": "Papás (mantener presionado)", title: "Papás: mantén presionado" }, img("2699")),
    1500, () => ir("papas"), "Papás: mantén presionado el engrane");
  app.append(
    h("header", { class: "barra" },
      h("button", { class: "ico", "aria-label": "Cambiar de perfil", onclick: () => ir("") }, img(p.avatar)),
      h("span", { class: "nombre-perfil" }, p.nombre), h("div", { class: "esp" }),
      h("button", { class: "ico", "aria-label": "Álbum", onclick: () => ir("album") }, img("1F3C6")),
      ajustes,
      contador(p)),
    h("div", { class: "menu" },
      h("button", { class: "mosaico grande", onclick: () => { ir("abc", "i_abc"); } }, img("1F524"), "Abecedario"),
      Object.entries(JUEGOS).map(([k, j]) => h("button", { class: "mosaico", onclick: () => ir("juego/" + k) }, img(j.icono), j.nombre))));
}

function vistaAbc(app) {
  const p = perfil();
  app.append(barra(), h("div", { class: "cuadricula" }, LETRAS.map((l) => {
    return h("button", { class: "ficha" + (p.activas.includes(l.id) ? "" : " off"), "aria-label": l.nombre, onclick: () => ir("letra/" + l.id) },
      h("span", { class: claseLetra(l) }, l.may, l.min),
      dominada(p.stats[l.id]) && img("2B50", "est"));
  })));
}

function palabraMarcada(l) {
  const w = l.palabra, i = indiceMarca(l);
  if (i < 0) return w;
  return [w.slice(0, i), h("span", { class: "marca " + claseLetra(l) }, w[i]), w.slice(i + 1)];
}

function vistaLetra(app, id) {
  const l = POR_ID[id] || LETRAS[0];
  const idx = LETRAS.indexOf(l);
  const ant = LETRAS[(idx + LETRAS.length - 1) % LETRAS.length], sig = LETRAS[(idx + 1) % LETRAS.length];
  app.append(barra({ volver: "abc" }), h("div", { class: "letra-pant" },
    h("div", { class: "letra-fila" },
      h("button", { class: "flecha", "aria-label": "Anterior", onclick: () => ir("letra/" + ant.id) }, img("2B05")),
      h("button", { class: "letra-grande " + claseLetra(l), onclick: () => play("n_" + l.id) }, l.may, h("span", { class: "sep" }), l.min),
      h("button", { class: "flecha", "aria-label": "Siguiente", onclick: () => ir("letra/" + sig.id) }, img("27A1"))),
    h("button", { class: "dibujo", onclick: () => decirPalabra(l) }, img(l.img), h("span", {}, palabraMarcada(l))),
    h("div", { class: "acciones" },
      h("button", { class: "accion", onclick: () => play("n_" + l.id) }, img("1F50A"), "Nombre"),
      h("button", { class: "accion", onclick: () => play("s_" + l.id) }, img("1F5E3"), "Sonido"),
      l.fonema && h("button", { class: "accion", onclick: () => play("fon_" + l.id) }, img("1F444"), "Fonema"),
      h("button", { class: "accion", onclick: () => decirPalabra(l) }, img(l.img), "Palabra"),
      h("button", { class: "accion", onclick: () => ir("juego/trazar/" + l.id) }, img("270F"), "Pintar")),
    l.silabas.length > 0 && h("div", { class: "silabas" },
      l.silabas.map((s) => h("button", { class: claseLetra(l), onclick: () => play("sil_" + slug(s)) }, s))),
    l.nota && h("p", { class: "nota" }, l.nota)));
  void play("n_" + l.id);
}

function vistaAlbum(app) {
  const p = perfil();
  const tengo = new Set(p.stickers);
  const pend = sobresPendientes(p);
  const actual = coleccionActual(p);
  let aviso;
  if (pend) {
    aviso = h("div", { class: "aviso-sobre" }, img("1F381", "sacude"),
      h("span", {}, pend > 1 ? `¡Tienes ${pend} sobres sorpresa!` : "¡Tienes un sobre sorpresa!",
        h("small", {}, "Termina un juego para abrirlo.")));
  } else if (actual) {
    const llevo = estrellasHaciaSobre(p.estrellas);
    aviso = h("div", { class: "aviso-sobre" }, img("2B50"),
      h("span", {}, `Próximo sobre: ${llevo} de ${ESTRELLAS_POR_STICKER}`,
        h("div", { class: "barrita" }, h("i", { style: `width:${llevo * 100 / ESTRELLAS_POR_STICKER}%` }))));
  } else {
    aviso = h("div", { class: "aviso-sobre" }, img("1F3C6"), h("span", {}, "¡Completaste todo el álbum!"));
  }
  const secciones = [];
  let porDescubrir = 0;
  for (const c of COLECCIONES) {
    const v = vistaColeccion(c, tengo, actual);
    if (!v) { porDescubrir++; continue; }
    const { n, completa } = v;
    secciones.push(h("section", { class: "coleccion" + (completa ? " completa" : "") },
      h("h2", {}, completa && img("1F3C6"), c.nombre, h("small", {}, `${n} de ${c.stickers.length}`)),
      h("div", { class: "album" },
        v.visibles.map((s) => h("div", { class: tengo.has(s) ? "" : "bloq" }, img(s))),
        v.misterio && h("div", { class: "misterio" }, "?"))));
  }
  app.append(barra(), aviso, ...secciones);
  if (porDescubrir > 0) app.append(h("p", { class: "nota" }, porDescubrir > 1 ? `Hay ${porDescubrir} colecciones más por descubrir…` : "Hay una colección más por descubrir…"));
}

// ---------------------------------------------------------------- recompensas
// Cada ESTRELLAS_POR_STICKER estrellas se gana un sobre sorpresa; se abre al TERMINAR una
// actividad (si saliera a media actividad, Said se saldría del juego para ir a verlo).
function contador(p) {
  return h("div", { class: "contador", id: "contador" }, img("2B50"), h("span", {}, p.estrellas),
    sobresPendientes(p) > 0 && img("1F381", "sobre-mini"));
}
function volarEstrella(desde) {
  const destino = $("#contador");
  if (!desde || !destino) return;
  const a = desde.getBoundingClientRect(), b = destino.getBoundingClientRect();
  const e = img("2B50", "estrella-vuela");
  document.body.append(e);
  e.animate([
    { left: a.left + a.width / 2 - 30 + "px", top: a.top + a.height / 2 - 30 + "px", transform: "scale(1.4)" },
    { left: b.left + "px", top: b.top + "px", transform: "scale(.6)" }],
  { duration: 700, easing: "ease-in", fill: "forwards" }).finished.then(() => e.remove());
}
function sumarEstrellas(n) {
  const p = perfil();
  p.estrellas += n;
  guardar();
  setTimeout(() => {
    const c = $("#contador");
    if (!c) return;
    $("span", c).textContent = p.estrellas;
    // ganó un sobre: aparece junto a las estrellas, sin interrumpir el juego
    if (sobresPendientes(p) > 0 && !$(".sobre-mini", c)) c.append(img("1F381", "sobre-mini nuevo"));
  }, 650);
}
function confeti(n = 40) {
  const colores = ["#e0364a", "#2364d2", "#2ba84a", "#ffb400", "#6c4ce0", "#ff6fb5"];
  for (let i = 0; i < n; i++) {
    const c = h("div", { class: "confeti", style: `left:${Math.random() * 100}vw;background:${azar(colores)};animation-duration:${1.6 + Math.random() * 1.6}s;animation-delay:${Math.random() * .5}s` });
    document.body.append(c);
    setTimeout(() => c.remove(), 4000);
  }
}
// Pantalla de "¡Terminaste!": abre uno por uno los sobres pendientes (hay que tocarlos).
async function abrirSobres() {
  const g = gen;
  const toque = (el) => new Promise((r) => el.addEventListener("click", r, { once: true }));
  // se cierra al tocarlo, o solo después de la voz y una pausa
  const mostrar = (el, voz, ms) => Promise.race([toque(el), play(voz).then(() => sleep(ms))]);
  while (g === gen && sobresPendientes(perfil()) > 0) {
    const sobre = img("1F381", "sacude");
    const pop = h("div", { class: "popup" }, h("div", { class: "sobre" }, sobre, "¡Sobre sorpresa!", h("small", {}, "Tócalo para abrirlo")));
    document.body.append(pop);
    void play("sobre");
    await toque(pop);
    if (g !== gen) return;
    callar();
    sobre.className = "abriendo";
    await sleep(350);
    if (g !== gen) return;
    const { code, completa } = darSticker();
    pop.replaceChildren(h("div", {}, img(code), "¡Sticker nuevo!"));
    confeti();
    await mostrar(pop, "sticker", 2500);
    callar();
    pop.remove();
    if (completa && g === gen) {
      const pop2 = h("div", { class: "popup" }, h("div", {}, img("1F3C6"), "¡Completaste la colección!", h("small", {}, completa.nombre)));
      document.body.append(pop2);
      confeti(90);
      await mostrar(pop2, "coleccion", 3000);
      callar();
      pop2.remove();
    }
  }
  $("#contador .sobre-mini")?.remove();
}
function darSticker() {
  const r = darStickerA(perfil());
  guardar();
  return r;
}

// ---------------------------------------------------------------- motor de juegos
async function vistaJuego(app, tipo, param) {
  const def = JUEGOS[tipo];
  if (!def) return ir("menu");
  const g = gen;
  const vivo = () => g === gen;
  const rondas = tipo === "trazar" && param ? 2 : def.rondas;
  const prog = h("div", { class: "progreso" }, Array.from({ length: rondas }, () => h("span")));
  let repetir = null;
  const bocina = h("button", { class: "ico", "aria-label": "Repetir", onclick: () => repetir?.() }, img("1F50A"));
  const area = h("div", { class: "juego" });
  app.append(barra({ volver: param ? "letra/" + param : "menu", centro: prog, derecha: bocina }), area);

  let ronda = 0, estrellasPartida = 0;
  const ctx = {
    area, vivo, param,
    get ronda() { return ronda; },
    repetir(fn) { repetir = fn; },
    // Respuesta correcta: marca, celebra, y si `terminaRonda` pasa a la siguiente.
    async acierto(el, l, terminaRonda = true) {
      if (l) anotar(l, true);
      el?.classList.add("ok");
      if (terminaRonda) {
        volarEstrella(el);
        prog.children[ronda - 1]?.classList.add("hecha");
      }
      await bien();
      if (!vivo()) return;
      if (terminaRonda) await terminar(def.rondas === 1 ? 3 : 1);
    },
    async error(el, l) {
      if (l) anotar(l, false);
      el?.classList.remove("mal"); void el?.offsetWidth; el?.classList.add("mal");
      await mal();
      if (vivo()) repetir?.();
    },
  };
  async function terminar(n) {
    estrellasPartida += n;
    sumarEstrellas(n);
    if (vivo()) await siguiente();
  }
  async function siguiente() {
    if (ronda >= rondas) return fin();
    ronda++;
    area.replaceChildren();
    await RONDAS[tipo](ctx);
  }
  async function fin() {
    area.replaceChildren(h("div", { class: "fin" },
      img("1F3C6", "trofeo"), h("h2", {}, "¡Terminaste!"),
      h("div", { class: "contador" }, img("2B50"), "+" + estrellasPartida),
      h("div", { class: "acciones" },
        h("button", { class: "boton prim", onclick: render }, img("1F504"), "Otra vez"),
        h("button", { class: "boton", onclick: () => ir(param ? "abc" : "menu") }, img(param ? "1F524" : "1F3E0"), "Salir"))));
    repetir = null;
    confeti();
    await play("fin");
    if (vivo()) await abrirSobres();
  }
  await play("i_" + tipo);
  if (vivo()) await siguiente();
}

// Botón grande de letra con su color de vocal/consonante.
const botonLetra = (l, c, onclick, extra = "") =>
  h("button", { class: "opcion " + extra, "aria-label": l.nombre, onclick }, spanLetra(l, c));

const RONDAS = {
  // Escucha el nombre y toca la letra.
  async donde(ctx) {
    const pool = activas();
    const t = elegirLetra(pool), c = caso();
    const opciones = barajar([t, ...distractores(pool.length <= 5 ? 2 : 3, [t])]);
    let listo = false;
    ctx.area.append(h("div", { class: "opciones" }, opciones.map((l) =>
      botonLetra(l, c, (e) => {
        if (listo) return;
        if (l === t) { listo = true; ctx.acierto(e.currentTarget, t); } else ctx.error(e.currentTarget, t);
      }))));
    const q = variante("q_" + t.id); // la misma frase si pide repetir
    ctx.repetir(() => play(q));
    await play(q);
  },

  // Une cada mayúscula con su minúscula (tocar una y luego la otra).
  async parejas(ctx) {
    const pool = activas();
    const letras = [elegirLetra(pool)];
    letras.push(...distractores(3, letras));
    let sel = null, hechas = 0;
    const col = (c) => barajar(letras).map((l) => {
      const b = botonLetra(l, c, () => {
        if (b.classList.contains("hecha")) return;
        void play("n_" + l.id);
        if (!sel || sel.c === c) {
          sel?.b.classList.remove("sel");
          sel = { b, l, c }; b.classList.add("sel");
          return;
        }
        const otro = sel; sel = null; otro.b.classList.remove("sel");
        if (otro.l === l) {
          [b, otro.b].forEach((x) => x.classList.add("hecha", "ok"));
          hechas++;
          ctx.acierto(b, l, hechas === letras.length);
        } else ctx.error(b, otro.l);
      });
      return b;
    });
    const izq = col("may"), der = col("min");
    ctx.area.append(h("div", { class: "parejas" }, izq.flatMap((b, i) => [b, der[i]])));
    ctx.repetir(() => play("i_parejas"));
  },

  // Mira el dibujo y elige la letra con la que empieza.
  async empieza(ctx) {
    const pool = activas().filter((l) => l.inicio !== false);
    const t = elegirLetra(pool.length ? pool : LETRAS.filter((l) => l.inicio !== false)), c = caso();
    const opciones = barajar([t, ...distractores(2, [t], activas().filter((l) => l.inicio !== false))]);
    const palabra = h("span", { class: "palabra" });
    const e_ = variante("e_" + t.id);
    let listo = false;
    ctx.area.append(
      h("button", { class: "tarjeta-dibujo", onclick: () => play(e_) }, img(t.img), palabra),
      h("div", { class: "opciones" }, opciones.map((l) => botonLetra(l, c, async (e) => {
        if (listo) return;
        if (l !== t) return ctx.error(e.currentTarget, t);
        listo = true;
        const b = e.currentTarget;
        palabra.replaceChildren(...[palabraMarcada(t)].flat());
        b.classList.add("ok");
        await play(variante("d_" + t.id));
        if (ctx.vivo()) ctx.acierto(b, t);
      }))));
    ctx.repetir(() => play(e_));
    await play(e_);
  },

  // Pinta encima de la letra con el dedo; se valida cuánto de la letra quedó cubierto.
  async trazar(ctx) {
    const l = ctx.param ? POR_ID[ctx.param] : elegirLetra(activas());
    const c = ctx.param ? (ctx.ronda === 1 ? "may" : "min") : caso();
    const glifo = c === "may" ? l.may : l.min;
    await document.fonts.load("700 100px Andika");
    const caja = h("div", { class: "trazo" });
    const guia = h("canvas"), pintura = h("canvas");
    caja.append(guia, pintura);
    let completo = false, verComo = async () => {};
    const borrar = () => { if (!completo) pintura.getContext("2d").clearRect(0, 0, pintura.width, pintura.height); };
    ctx.area.append(caja, h("div", { class: "herramientas" },
      h("button", { class: "boton", onclick: () => void verComo() }, img("1F440"), "Ver cómo"),
      h("button", { class: "boton", onclick: borrar }, img("1F9FD"), "Borrar"),
      h("button", { class: "boton", onclick: () => play("n_" + l.id) }, img("1F50A"), l.nombre)));

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.round(caja.clientWidth * dpr);
    for (const cv of [guia, pintura]) { cv.width = W; cv.height = W; }
    const dibujarLetra = (g, color, contorno = 0) => dibujarGlifo(g, glifo, W, color, contorno);
    const color = esVocal(l) ? "#e0364a" : "#2364d2";
    dibujarLetra(guia.getContext("2d"), "#ebe5f8");
    // flechas de orden de trazo (encima de la pintura, sin bloquear el dedo)
    const flechas = TRAZOS[glifo] ? capaTrazos(TRAZOS[glifo], medirGlifo(guia.getContext("2d"), glifo, W), W) : null;
    if (flechas) caja.append(flechas);
    let demo = null;
    verComo = async () => {
      if (!flechas || completo || demo) return;
      demo = animarTrazos(flechas, () => ctx.vivo() && !completo);
      await demo; demo = null;
    };
    // máscaras: la letra exacta (para cobertura) y una versión engordada (tolerancia para lo que se sale)
    const mascara = (contorno) => {
      const cv = h("canvas"); cv.width = W; cv.height = W;
      const g = cv.getContext("2d", { willReadFrequently: true });
      dibujarLetra(g, "#000", contorno);
      return g.getImageData(0, 0, W, W).data;
    };
    const exacta = mascara(0), ancha = mascara(W * 0.09);
    // cada trazo de la guía debe estar pintado (no basta con cubrir casi toda la letra)
    const muestras = flechas ? [...flechas.querySelectorAll(".trazo-linea")].map((p) => {
      const L = Number.parseFloat(p.dataset.largo), n = Math.max(1, Math.round(L / (W * 0.04)));
      return Array.from({ length: n + 1 }, (_, k) => p.getPointAtLength(L * k / n));
    }) : [];

    const g = pintura.getContext("2d", { willReadFrequently: true });
    g.lineCap = "round"; g.lineJoin = "round"; g.lineWidth = W * 0.065; g.strokeStyle = color;
    let previo = null, avisoFuera = 0;
    const punto = (e) => { const r = pintura.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * W / r.height]; };
    pintura.addEventListener("pointerdown", (e) => { if (completo) return; pintura.setPointerCapture(e.pointerId); previo = punto(e); g.beginPath(); g.arc(...previo, g.lineWidth / 2, 0, 7); g.fillStyle = color; g.fill(); });
    pintura.addEventListener("pointermove", (e) => {
      if (!previo || completo) return;
      const p = punto(e);
      g.beginPath(); g.moveTo(...previo); g.lineTo(...p); g.stroke();
      previo = p;
    });
    const soltar = async () => {
      if (!previo || completo) return;
      previo = null;
      const d = g.getImageData(0, 0, W, W).data;
      const veredicto = veredictoPintura(medirPintura(d, exacta, ancha));
      if (veredicto === "fuera") {
        if (Date.now() - avisoFuera > 5000) { avisoFuera = Date.now(); void play("trazo_fuera"); }
        return;
      }
      if (veredicto === "cubierta" && trazosPintados(muestras, d, W)) {
        completo = true;
        flechas?.remove();
        g.clearRect(0, 0, W, W);
        dibujarLetra(g, color);
        await play("n_" + l.id);
        if (ctx.vivo()) ctx.acierto(caja, l);
      }
    };
    pintura.addEventListener("pointerup", soltar);
    pintura.addEventListener("pointercancel", soltar);
    ctx.repetir(() => play("n_" + l.id));
    await play("n_" + l.id);
    if (ctx.vivo()) void verComo();
  },

  // Memorama: parejas mayúscula-minúscula boca abajo.
  async memo(ctx) {
    const n = Math.min(6, Math.max(3, activas().length));
    const letras = [elegirLetra(activas())];
    letras.push(...distractores(n - 1, letras));
    const cartas = barajar(letras.flatMap((l) => [{ l, c: "may" }, { l, c: "min" }]));
    let abiertas = [], bloqueo = false, hechas = 0;
    const grid = h("div", { class: "memo", style: `--cols:${cartas.length > 8 ? 4 : 3}` }, cartas.map((k) => {
      const b = h("button", { class: "carta", "aria-label": "carta", onclick: async () => {
        if (bloqueo || b.classList.contains("vuelta") || b.classList.contains("hecha")) return;
        b.classList.add("vuelta");
        abiertas.push({ b, ...k });
        void play("n_" + k.l.id);
        if (abiertas.length < 2) return;
        const [x, y] = abiertas; abiertas = [];
        if (x.l === y.l) {
          x.b.classList.add("hecha"); y.b.classList.add("hecha");
          hechas++;
          anotar(x.l, true);
          await sleep(500);
          if (!ctx.vivo()) return;
          if (hechas === letras.length) ctx.acierto(grid, null); else void bien();
        } else {
          bloqueo = true;
          await sleep(1100);
          x.b.classList.remove("vuelta"); y.b.classList.remove("vuelta");
          bloqueo = false;
        }
      } }, spanLetra(k.l, k.c));
      return b;
    }));
    ctx.area.append(grid);
    ctx.repetir(() => play("i_memo"));
  },

  // Toca las letras en orden alfabético.
  async orden(ctx) {
    const act = activas();
    const seq = secuenciaOrden(act, LETRAS);
    const c = caso();
    let paso = 0;
    const slots = seq.map(() => h("div", { class: "slot" }));
    ctx.area.append(h("div", { class: "orden-slots" }, slots),
      h("div", { class: "opciones orden-fichas" }, barajar(seq).map((l) => botonLetra(l, c, (e) => {
        const b = e.currentTarget;
        if (b.classList.contains("usada")) return;
        if (l !== seq[paso]) return ctx.error(b, seq[paso]);
        b.classList.add("usada");
        slots[paso].classList.add("lleno");
        slots[paso].append(spanLetra(l, c));
        paso++;
        if (paso === seq.length) ctx.acierto(slots.at(-1), l);
        else { anotar(l, true); void play("n_" + l.id); }
      }))));
    ctx.repetir(() => playSeq(seq.slice(0, paso + 1).map((l) => "n_" + l.id)));
  },

  // Escucha una sílaba y elige cuál es.
  async silabas(ctx) {
    let pool = activas().filter(conSilabas);
    if (!pool.length) pool = LETRAS.filter(conSilabas);
    const l = elegirLetra(pool);
    const { t, opciones } = rondaSilabas(l);
    const may = perfil().modo === "may";
    let listo = false;
    ctx.area.append(h("div", { class: "opciones" }, opciones.map((s) =>
      h("button", { class: "opcion sil", onclick: async (e) => {
        if (listo) return;
        const b = e.currentTarget;
        if (s !== t) { void play("sil_" + slug(s)); await sleep(700); return ctx.vivo() && ctx.error(b, l); }
        listo = true;
        ctx.acierto(b, l);
      } }, h("span", { class: claseLetra(l) }, may ? s.toUpperCase() : s)))));
    ctx.repetir(() => play("sil_" + slug(t)));
    await play("sil_" + slug(t));
  },
};

// ---------------------------------------------------------------- arma la palabra
let ultimaPalabra = null;

RONDAS.armar = async function (ctx) {
  const p = perfil();
  p.armar ||= { nivel: 2, seguidas: 0 };
  const { w, relleno } = elegirPalabra(p, PALABRAS, ultimaPalabra);
  ultimaPalabra = w;
  const may = p.modo === "may";
  const txt = (s) => (may ? s.toUpperCase() : s);
  const color = (s) => (/^[aeiouáéíóú]/.test(s) ? "v" : "c");
  const decir = () => play("w_" + slug(w.palabra));
  const casillas = h("div", { class: "casillas" }, w.silabas.map(() => h("span", { class: "casilla" })));
  let sig = 0, errores = 0, listo = false;
  const fichas = barajar([...w.silabas, ...relleno]).map((s) => {
    const b = h("button", { class: "opcion sil ficha-sil", onclick: async () => {
      if (listo || b.classList.contains("usada")) return;
      if (slug(s) !== slug(w.silabas[sig])) {
        errores++;
        if (errores >= 2) pista();
        return ctx.error(b);
      }
      b.classList.add("usada");
      fichas.forEach((f) => f.classList.remove("pista"));
      const casilla = casillas.children[sig];
      casilla.replaceChildren(h("span", { class: color(w.silabas[sig]) }, txt(w.silabas[sig])));
      casilla.classList.add("llena");
      sig++;
      if (sig < w.silabas.length) return play(audioSilaba(s));
      listo = true;
      registrarPalabra(p.armar, errores);
      guardar();
      await play(audioSilaba(s));
      await sleep(250);
      if (!ctx.vivo()) return;
      await decir();
      if (ctx.vivo()) ctx.acierto(casillas, null);
    } }, h("span", { class: color(s) }, txt(s)));
    b.dataset.silaba = slug(s);
    return b;
  });
  // después de 2 errores brilla la sílaba que sigue
  const pista = () => fichas.find((f) => !f.classList.contains("usada") && f.dataset.silaba === slug(w.silabas[sig]))?.classList.add("pista");
  ctx.area.append(
    h("button", { class: "tarjeta-dibujo", onclick: decir }, img(w.img)),
    casillas,
    h("div", { class: "opciones" }, fichas));
  ctx.repetir(decir);
  await decir();
};

// ---------------------------------------------------------------- papás
function vistaPapas(app) {
  const p = perfil();
  if (!p) return ir("");
  const chips = h("div", { class: "chips" });
  const pintarChips = () => chips.replaceChildren(...LETRAS.map((l) => h("button", {
    class: p.activas.includes(l.id) ? "on" : "",
    onclick: () => {
      p.activas = alternarActiva(p.activas, l.id, LETRAS);
      guardar(); pintarChips();
    } }, spanLetra(l, "may"))));
  pintarChips();
  const preset = (txt, ids) => h("button", { onclick: () => { p.activas = ids; guardar(); pintarChips(); } }, txt);
  const modos = { ambas: "Mayúsculas y minúsculas", may: "Solo mayúsculas", min: "Solo minúsculas" };
  const modo = h("div", { class: "chips peq" });
  const pintarModo = () => modo.replaceChildren(...Object.entries(modos).map(([k, v]) =>
    h("button", { class: p.modo === k ? "on" : "", onclick: () => { p.modo = k; guardar(); pintarModo(); } }, v)));
  pintarModo();
  const efectos = h("div", { class: "chips peq" });
  const pintarEfectos = () => efectos.replaceChildren(...[[true, "Con efectos"], [false, "Sin efectos"]].map(([v, t]) =>
    h("button", { class: (p.efectos !== false) === v ? "on" : "", onclick: () => { p.efectos = v; guardar(); pintarEfectos(); } }, t)));
  pintarEfectos();
  const stats = LETRAS.map((l) => {
    const { clase, texto } = avanceLetra(p.stats[l.id]);
    return h("div", { class: clase }, spanLetra(l, "may"), spanLetra(l, "min"), h("small", {}, texto));
  });
  app.append(barra({ centro: CAMBIOS.length ? botonVersion() : null }), h("div", { class: "papas" },
    h("section", {}, h("h2", {}, `Letras que practica ${p.nombre}`),
      h("p", {}, "Los juegos solo usan las letras marcadas. Para empezar conviene ir de pocas en pocas (p. ej. vocales) e ir agregando."),
      h("div", { class: "chips peq" },
        preset("Vocales", ["a", "e", "i", "o", "u"]),
        preset("Vocales + M P L S", ["a", "e", "i", "o", "u", "m", "p", "l", "s"]),
        preset("A–M", LETRAS.slice(0, 13).map((l) => l.id)),
        preset("Todas", LETRAS.map((l) => l.id))),
      chips),
    h("section", {}, h("h2", {}, "Cómo se muestran las letras"), modo),
    h("section", {}, h("h2", {}, "Efectos de sonido"),
      h("p", {}, "Después de la palabra suena el animal o cosa (la ballena, los dados…)."), efectos),
    h("section", {}, h("h2", {}, "Avance por letra"),
      h("p", {}, "Verde: la domina · amarillo: va bien · rojo: le cuesta (los juegos se la preguntan más)."),
      h("div", { class: "stats" }, stats)),
    h("section", {}, h("h2", {}, "Perfil"),
      h("div", { class: "acciones", style: "justify-content:flex-start" },
        h("button", { class: "boton", onclick: () => formPerfil(app, false, p) }, img(p.avatar), "Editar"),
        h("button", { class: "boton", onclick: () => { if (confirm(`¿Borrar el avance y las estrellas de ${p.nombre}?`)) { Object.assign(p, { estrellas: 0, stickers: [], stats: {} }); guardar(); void render(); } } }, img("1F504"), "Reiniciar avance"),
        h("button", { class: "boton peligro", onclick: () => { if (confirm(`¿Eliminar el perfil de ${p.nombre}?`)) { perfiles = perfiles.filter((x) => x !== p); guardar(); localStorage.removeItem(K_ACTUAL); ir(""); } } }, img("1F5D1"), "Eliminar"))),
    acercaDe()));
}

// Privacidad y créditos (OpenMoji, CC BY-SA, pide atribución dentro de la app). Los enlaces se abren
// en el navegador; en la app de Android, Capacitor los manda fuera porque no son de la app.
const POLITICA = "https://brucers.dev/abecedario/privacidad/";
function acercaDe() {
  const a = (url, texto) => h("a", { href: url, target: "_blank", rel: "noopener" }, texto);
  return h("section", { class: "acerca" }, h("h2", {}, "Acerca de"),
    h("p", {}, "El avance se guarda solo en este dispositivo. La app no tiene cuentas, anuncios ni rastreo, y no envía datos a ningún lado. ",
      a(POLITICA, "Política de privacidad"), "."),
    h("ul", {},
      h("li", {}, "Voz: ", a("https://elevenlabs.io", "ElevenLabs"), " (voces Marlene y Kate)."),
      h("li", {}, "Dibujos: ", a("https://openmoji.org", "OpenMoji"), ", licencia ", a("https://creativecommons.org/licenses/by-sa/4.0/deed.es", "CC BY-SA 4.0"), "."),
      h("li", {}, "Letra: Andika de SIL International, ", a("https://openfontlicense.org", "SIL Open Font License"), "."),
      h("li", {}, "Efectos de sonido: Freesound y Wikimedia Commons, dominio público (CC0).")),
    h("p", {}, "Hecho por ", a("https://brucers.dev", "brucers.dev"), " · ", a("mailto:hola@brucers.dev", "hola@brucers.dev")));
}

// ---------------------------------------------------------------- actualizaciones
// El service worker baja la versión nueva en segundo plano (solo lo que cambió) y se activa solo;
// aquí la página se recarga hasta estar en una pantalla segura (perfiles, menú, zona de papás),
// nunca a media actividad. Se busca versión nueva al abrir, al volver a la app y cada 30 min.
const K_VISTA = "abc.versionVista";
const versionApp = () => CAMBIOS[0]?.version || "";
// Dentro de la app de Android (Capacitor) los archivos vienen en el APK y las versiones llegan por
// Play: no hay service worker ni botón de actualizar.
const NATIVA = !!globalThis.Capacitor?.isNativePlatform?.();
// Botón "atrás" de Android: hace lo mismo que la flecha o la casita de la barra de arriba. En el menú y
// con un aviso abierto no hace nada, para que el niño no se salga de la app por accidente; la hoja de
// la versión se cierra. Sin este listener Android cerraría la app al primer "atrás".
if (NATIVA) globalThis.Capacitor.Plugins.App?.addListener("backButton", () => {
  const hoja = document.querySelector(".hoja");
  if (hoja) return hoja.remove();
  if (document.querySelector(".popup")) return;
  document.querySelector('.barra [aria-label="Volver"]')?.click();
});
const act = { reg: null, estado: "", pct: null, lista: false, recargando: false };
const TEXTO_ACT = {
  buscando: () => "Buscando…",
  bajando: () => `Descargando la versión nueva…${act.pct != null ? ` ${act.pct}%` : ""}`,
  lista: () => "Versión nueva lista: se aplica al volver al menú.",
  aldia: () => "Ya tienes la versión más nueva.",
  error: () => "No se pudo revisar (¿hay internet?).",
};
function pintarAct() {
  const el = $("#act-estado");
  if (el) el.textContent = TEXTO_ACT[act.estado]?.() || "";
}
function aplicarSiSeguro() {
  if (act.lista && !act.recargando && pantallaSegura(location.hash)) { act.recargando = true; location.reload(); }
}
async function buscarActualizacion() {
  if (!act.reg) return;
  act.estado = "buscando"; act.pct = null; pintarAct();
  try {
    await act.reg.update();
    if (!act.reg.installing && !act.reg.waiting && !act.lista) act.estado = "aldia";
  } catch { act.estado = "error"; }
  pintarAct();
}
function iniciarActualizaciones() {
  if (NATIVA || !("serviceWorker" in navigator) || location.protocol === "file:") return;
  const sw = navigator.serviceWorker;
  // La primera vez que un service worker toma el control (instalación inicial) no hace falta recargar;
  // las versiones siguientes sí se aplican, aunque la app siga abierta desde la instalación.
  let controlaba = !!sw.controller;
  sw.addEventListener("controllerchange", () => {
    if (!controlaba) { controlaba = true; act.estado = ""; pintarAct(); return; }
    act.lista = true; act.estado = "lista"; pintarAct(); aplicarSiSeguro();
  });
  sw.addEventListener("message", (e) => {
    if (e.data?.tipo !== "progreso" || !act.reg?.installing) return;
    act.estado = "bajando"; act.pct = Math.round(100 * e.data.hechos / e.data.total); pintarAct();
  });
  sw.register("sw.js").then((reg) => {
    act.reg = reg;
    if (reg.installing) act.estado = "bajando";
    reg.addEventListener("updatefound", () => { act.estado = "bajando"; act.pct = null; pintarAct(); });
    pintarAct();
  }).catch(() => {});
  const revisar = () => act.reg?.update().catch(() => {});
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") revisar(); });
  setInterval(() => { if (document.visibilityState === "visible") revisar(); }, 30 * 60 * 1000);
}

// En la zona de papás, arriba al centro: "Versión 1.0" (con un punto si hay novedades sin ver).
// Al tocarlo se abre la hoja con la actualización manual y el registro de cambios.
const visto = () => localStorage.getItem(K_VISTA);
// la primera vez no se marca nada como nuevo; después, lo que salió desde la última vez que se abrió
const esNueva = (c) => esNuevaDesde(c, visto());
function botonVersion() {
  return h("button", { class: "version-pill", onclick: abrirVersion },
    `Versión ${versionApp()}`, CAMBIOS.some(esNueva) && h("span", { class: "punto", "aria-label": "Hay novedades" }));
}
function abrirVersion() {
  const nuevas = new Set(CAMBIOS.filter(esNueva));
  localStorage.setItem(K_VISTA, versionApp());
  document.querySelector(".version-pill .punto")?.remove();
  const entrada = (c) => h("li", { class: nuevas.has(c) ? "nuevo" : "" },
    h("b", {}, c.version, nuevas.has(c) && h("span", { class: "etiqueta" }, "¡Nuevo!")), ` · ${c.fecha}`,
    h("ul", {}, c.cambios.map((x) => h("li", {}, x))));
  const recientes = CAMBIOS.filter((c, i) => i < 2 || nuevas.has(c));
  const viejas = CAMBIOS.slice(recientes.length);
  const cerrar = () => hoja.remove();
  const hoja = h("div", { class: "hoja", onclick: (e) => { if (e.target === hoja) cerrar(); } },
    h("div", { class: "hoja-caja" },
      h("div", { class: "hoja-cab" }, h("h2", {}, `Versión ${versionApp()}`),
        h("button", { class: "ico", "aria-label": "Cerrar", onclick: cerrar }, img("274C"))),
      !NATIVA && h("div", { class: "acciones", style: "justify-content:flex-start;align-items:center" },
        h("button", { class: "boton", onclick: buscarActualizacion }, img("1F504"), "Buscar actualización"),
        h("span", { id: "act-estado", class: "estado" }, TEXTO_ACT[act.estado]?.() || "")),
      h("h3", {}, "Novedades"),
      h("ul", { class: "novedades" }, recientes.map(entrada)),
      viejas.length > 0 && h("details", {}, h("summary", {}, "Versiones anteriores"),
        h("ul", { class: "novedades" }, viejas.map(entrada)))));
  document.body.append(hoja);
}

// ---------------------------------------------------------------- arranque
void (async function iniciar() {
  LETRAS = await (await fetch("data/letras.json")).json();
  POR_ID = Object.fromEntries(LETRAS.map((l) => [l.id, l]));
  TRAZOS = await (await fetch("data/trazos.json")).json().catch(() => ({}));
  SONIDOS = await (await fetch("data/sonidos.json")).json().catch(() => ({}));
  PALABRAS = await (await fetch("data/palabras.json")).json().catch(() => []);
  // perfiles creados antes de que existieran letras nuevas
  perfiles.forEach((p) => migrarPerfil(p, POR_ID));
  await document.fonts.load("700 1em Andika").catch(() => {});
  CAMBIOS = await (await fetch("data/cambios.json")).json().catch(() => []);
  void render();
  iniciarActualizaciones();
})();
