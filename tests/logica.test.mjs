// Pruebas de la lógica pura (js/logica.js) y de que los datos tengan sus audios y dibujos.
// Correr: npm test   (con cobertura: npm run cobertura)
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import * as L from "../js/logica.js";

const raiz = new URL("../", import.meta.url);
const leer = (ruta) => JSON.parse(readFileSync(new URL(ruta, raiz), "utf-8"));
const existe = (ruta) => existsSync(new URL(ruta, raiz));
const LETRAS = leer("data/letras.json");
const PALABRAS = leer("data/palabras.json");
const SONIDOS = leer("data/sonidos.json");
const TRAZOS = leer("data/trazos.json");
const POR_ID = Object.fromEntries(LETRAS.map((l) => [l.id, l]));
const letra = (id) => POR_ID[id];

// Azar controlado: devuelve los valores en orden (y vuelve a empezar).
const fijo = (...vals) => { let i = 0; return () => vals[i++ % vals.length]; };
const perfil = (extra = {}) => ({ ...L.crearPerfil("Said", "1F981", LETRAS, "x"), ...extra });

describe("utilidades", () => {
  test("azar toma el elemento según el número al azar", () => {
    assert.equal(L.azar(["a", "b", "c"], fijo(0)), "a");
    assert.equal(L.azar(["a", "b", "c"], fijo(0.99)), "c");
  });
  test("barajar no pierde ni repite elementos y no cambia el original", () => {
    const orig = [1, 2, 3, 4, 5];
    const b = L.barajar(orig, fijo(0.3, 0.8, 0.1, 0.6));
    assert.deepEqual([...b].sort((x, y) => x - y), orig);
    assert.deepEqual(orig, [1, 2, 3, 4, 5]);
    assert.deepEqual(L.barajar(orig, fijo(0.999)), orig); // j = i siempre: queda igual
  });
  test("slug quita acentos y cambia la ñ", () => {
    assert.equal(L.slug("ñu"), "nyu");
    assert.equal(L.slug("camión"), "camion");
    assert.equal(L.slug("PÁ"), "pa");
  });
  test("esVocal", () => {
    assert.ok(L.esVocal(letra("a")));
    assert.ok(!L.esVocal(letra("b")));
  });
});

describe("perfiles", () => {
  test("un perfil nuevo empieza en cero, con todas las letras y ambos casos", () => {
    const p = L.crearPerfil("Said", "1F981", LETRAS, "abc");
    assert.deepEqual(p, { id: "abc", nombre: "Said", avatar: "1F981", estrellas: 0, stickers: [], stats: {},
      activas: LETRAS.map((l) => l.id), modo: "ambas" });
    assert.match(L.crearPerfil("A", "x", []).id, /^[0-9a-z]+$/);
  });
  test("migrarPerfil quita letras que ya no existen y pone el modo", () => {
    assert.deepEqual(L.migrarPerfil({ activas: ["a", "zz", "b"] }, POR_ID), { activas: ["a", "b"], modo: "ambas" });
    assert.deepEqual(L.migrarPerfil({ modo: "may" }, POR_ID), { activas: [], modo: "may" });
  });
  test("letrasActivas: las marcadas, o todas si no hay ninguna", () => {
    assert.deepEqual(L.letrasActivas(perfil({ activas: ["e", "a"] }), LETRAS).map((l) => l.id), ["a", "e"]);
    assert.equal(L.letrasActivas(perfil({ activas: [] }), LETRAS), LETRAS);
  });
  test("casoDe respeta el modo y en 'ambas' elige al azar", () => {
    assert.equal(L.casoDe("may"), "may");
    assert.equal(L.casoDe("min"), "min");
    assert.equal(L.casoDe("ambas", fijo(0)), "may");
    assert.equal(L.casoDe("ambas", fijo(0.9)), "min");
  });
  test("alternarActiva quita o agrega conservando el orden del abecedario", () => {
    assert.deepEqual(L.alternarActiva(["a", "e"], "c", LETRAS), ["a", "c", "e"]);
    assert.deepEqual(L.alternarActiva(["a", "c", "e"], "c", LETRAS), ["a", "e"]);
    assert.deepEqual(L.alternarActiva(["o"], "ñ", LETRAS), ["ñ", "o"]);
  });
  test("anotar suma aciertos y errores por letra", () => {
    const p = perfil();
    L.anotar(p, "a", true); L.anotar(p, "a", true); L.anotar(p, "a", false);
    assert.deepEqual(p.stats.a, { ok: 2, mal: 1 });
  });
});

describe("elegir letras", () => {
  test("pesoLetra: más peso con errores, menos al dominarla, mínimo 0.4", () => {
    assert.equal(L.pesoLetra(), 1);
    assert.equal(L.pesoLetra({ ok: 0, mal: 2 }), 4);
    assert.equal(L.pesoLetra({ ok: 2, mal: 0 }), 0.5);
    assert.equal(L.pesoLetra({ ok: 40, mal: 0 }), 0.4);
  });
  test("elegirLetra no repite la anterior y prefiere la que le cuesta", () => {
    const pool = ["a", "e", "i"].map(letra);
    const stats = { i: { ok: 0, mal: 4 } }; // pesos 1, 1, 7
    assert.equal(L.elegirLetra(pool, stats, null, fijo(0.05)), letra("a"));
    assert.equal(L.elegirLetra(pool, stats, null, fijo(0.5)), letra("i"));
    assert.equal(L.elegirLetra(pool, stats, letra("i"), fijo(0.99)), letra("e")); // sin la anterior
    assert.equal(L.elegirLetra([letra("a")], {}, letra("a"), fijo(0.5)), letra("a")); // solo hay una
    assert.equal(L.elegirLetra(pool, {}, null, fijo(1)), letra("i")); // redondeo: la última
  });
  test("distractores no incluye la respuesta y usa todas si no alcanzan", () => {
    const vocales = ["a", "e", "i", "o", "u"].map(letra);
    const d = L.distractores(3, [letra("a")], vocales, LETRAS, fijo(0.4));
    assert.equal(d.length, 3);
    assert.ok(d.every((l) => vocales.includes(l) && l !== letra("a")));
    const pocas = L.distractores(3, [letra("a")], [letra("a"), letra("e")], LETRAS, fijo(0.4));
    assert.equal(pocas.length, 3);
    assert.ok(!pocas.includes(letra("a")));
  });
  test("dominada: al menos 5 aciertos y más del triple que errores", () => {
    assert.equal(L.dominada(undefined), false);
    assert.equal(L.dominada({ ok: 5, mal: 1 }), true);
    assert.equal(L.dominada({ ok: 4, mal: 0 }), false);
    assert.equal(L.dominada({ ok: 6, mal: 2 }), false);
  });
  test("avanceLetra para la zona de papás", () => {
    assert.deepEqual(L.avanceLetra(), { clase: "", texto: "sin datos" });
    assert.deepEqual(L.avanceLetra({ ok: 9, mal: 1 }), { clase: "bien", texto: "90% · 9✓ 1✗" });
    assert.equal(L.avanceLetra({ ok: 4, mal: 0 }).clase, "regular"); // 100 % pero pocas veces
    assert.equal(L.avanceLetra({ ok: 3, mal: 2 }).clase, "regular");
    assert.equal(L.avanceLetra({ ok: 1, mal: 3 }).clase, "dificil");
  });
  test("indiceMarca encuentra la letra en su palabra", () => {
    assert.equal(L.indiceMarca(letra("b")), 0);
    assert.equal(L.indiceMarca({ palabra: "Kiwi", min: "k" }), 0);
    assert.equal(L.indiceMarca({ palabra: "taxi", min: "x" }), 2);
    assert.equal(L.indiceMarca({ palabra: "sol", min: "z" }), -1);
  });
});

describe("recompensas", () => {
  test("un sobre cada 10 estrellas, menos los stickers que ya tiene", () => {
    assert.equal(L.sobresPendientes(perfil({ estrellas: 9 })), 0);
    assert.equal(L.sobresPendientes(perfil({ estrellas: 25 })), 2);
    assert.equal(L.sobresPendientes(perfil({ estrellas: 25, stickers: ["1F98B", "1F42C"] })), 0);
    assert.equal(L.sobresPendientes(perfil({ estrellas: 99999, stickers: [] })), L.STICKERS.length); // tope
    assert.equal(L.estrellasHaciaSobre(37), 7);
  });
  test("la colección actual es la empezada; luego la siguiente; al final ninguna", () => {
    assert.equal(L.coleccionActual(perfil()), L.COLECCIONES[0]);
    const anim = L.COLECCIONES[0].stickers;
    assert.equal(L.coleccionActual(perfil({ stickers: [...anim] })), L.COLECCIONES[1]);
    assert.equal(L.coleccionActual(perfil({ stickers: [...anim, L.COLECCIONES[2].stickers[0]] })), L.COLECCIONES[2]);
    assert.equal(L.coleccionActual(perfil({ stickers: [...L.STICKERS] })), null);
  });
  test("darSticker llena la colección y avisa al completarla", () => {
    const p = perfil({ estrellas: 1000 });
    const anim = L.COLECCIONES[0].stickers;
    const vistos = [];
    for (let i = 0; i < anim.length; i++) {
      const r = L.darSticker(p, fijo(0.5));
      vistos.push(r.code);
      assert.equal(r.completa, i === anim.length - 1 ? L.COLECCIONES[0] : null);
    }
    assert.deepEqual([...vistos].sort(), [...anim].sort()); // sin repetir
    assert.ok(L.COLECCIONES[1].stickers.includes(L.darSticker(p, fijo(0)).code));
    assert.equal(L.darSticker(perfil({ stickers: [...L.STICKERS] })), null);
  });
  test("vistaColeccion: oculta, con misterio o con siluetas al final", () => {
    const [c0, c1] = L.COLECCIONES;
    assert.equal(L.vistaColeccion(c1, new Set(), c0), null); // aún no se descubre
    const vacia = L.vistaColeccion(c0, new Set(), c0);
    assert.deepEqual(vacia, { n: 0, completa: false, siluetas: false, visibles: [], misterio: true });
    const casi = new Set(c0.stickers.slice(0, -3));
    const v = L.vistaColeccion(c0, casi, c0);
    assert.equal(v.siluetas, true);
    assert.equal(v.misterio, false);
    assert.equal(v.visibles.length, c0.stickers.length);
    const llena = L.vistaColeccion(c0, new Set(c0.stickers), c1);
    assert.equal(llena.completa, true);
  });
});

describe("juegos", () => {
  test("secuenciaOrden: las activas si son pocas; si no, 4 seguidas", () => {
    const voc = ["a", "e", "i", "o", "u"].map(letra);
    assert.deepEqual(L.secuenciaOrden(voc, LETRAS), voc);
    assert.equal(L.secuenciaOrden([...voc, letra("b")], LETRAS).length, 5);
    assert.deepEqual(L.secuenciaOrden(LETRAS, LETRAS, fijo(0)), LETRAS.slice(0, 4));
    const fin = L.secuenciaOrden(LETRAS, LETRAS, fijo(0.999));
    assert.deepEqual(fin, LETRAS.slice(-4));
  });
  test("sílabas: la H no entra y las opciones incluyen la correcta", () => {
    assert.equal(L.conSilabas(letra("h")), false);
    assert.equal(L.conSilabas(letra("b")), true);
    assert.equal(L.conSilabas(letra("a")), false);
    const { t, opciones } = L.rondaSilabas(letra("m"), fijo(0.2, 0.7, 0.4));
    assert.equal(opciones.length, 3);
    assert.ok(opciones.includes(t));
    assert.equal(new Set(opciones).size, 3);
  });
  test("audioSilaba: vocal sola usa el nombre de la vocal", () => {
    assert.equal(L.audioSilaba("o"), "n_o");
    assert.equal(L.audioSilaba("Á"), "n_a");
    assert.equal(L.audioSilaba("ña"), "sil_nya");
  });
  test("elegirPalabra usa letras activas, no repite y da 2 sílabas de relleno distintas", () => {
    const p = perfil({ armar: { nivel: 2, seguidas: 0 } });
    const { w, relleno } = L.elegirPalabra(p, PALABRAS, null, fijo(0.3));
    assert.equal(w.silabas.length, 2);
    assert.equal(relleno.length, 2);
    assert.ok(relleno.every((s) => !w.silabas.map(L.slug).includes(s)));
    const otra = L.elegirPalabra(p, PALABRAS, w, fijo(0.3)).w;
    assert.notEqual(otra, w);
  });
  test("elegirPalabra con pocas letras activas toma las más cercanas", () => {
    const p = perfil({ activas: ["m", "a"], armar: { nivel: 2, seguidas: 0 } });
    const { w } = L.elegirPalabra(p, PALABRAS, null, fijo(0));
    const nuevas = new Set([...L.slug(w.palabra)].filter((c) => !"ma".includes(c))).size;
    assert.ok(nuevas <= 1, `${w.palabra} tiene ${nuevas} letras nuevas`);
  });
  test("elegirPalabra en nivel 3 a veces da palabras de 3 sílabas", () => {
    const p = perfil({ armar: { nivel: 3, seguidas: 0 } });
    assert.equal(L.elegirPalabra(p, PALABRAS, null, fijo(0.1)).w.silabas.length, 3);
    assert.equal(L.elegirPalabra(p, PALABRAS, null, fijo(0.9)).w.silabas.length, 2);
  });
  test("registrarPalabra: 5 seguidas sin error suben a 3 sílabas; un error reinicia la racha", () => {
    const a = { nivel: 2, seguidas: 0 };
    for (let i = 0; i < 4; i++) L.registrarPalabra(a, 0);
    assert.deepEqual(a, { nivel: 2, seguidas: 4 });
    L.registrarPalabra(a, 1);
    assert.deepEqual(a, { nivel: 2, seguidas: 0 });
    for (let i = 0; i < 5; i++) L.registrarPalabra(a, 0);
    assert.deepEqual(a, { nivel: 3, seguidas: 5 });
    L.registrarPalabra(a, 2);
    assert.equal(a.nivel, 3); // nunca baja
  });
});

describe("pintar la letra", () => {
  // Lienzo de W×W píxeles RGBA; `en(x, y)` decide qué píxeles tienen alfa.
  const W = 40;
  const lienzo = (en) => {
    const d = new Uint8ClampedArray(W * W * 4);
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) if (en(x, y)) d[(y * W + x) * 4 + 3] = 255;
    return d;
  };
  const letraM = lienzo((x) => x >= 10 && x < 20); // una barra vertical
  const anchaM = lienzo((x) => x >= 6 && x < 24);

  test("cubrir la letra completa", () => {
    const m = L.medirPintura(letraM, letraM, anchaM);
    assert.equal(m.cobertura, 1);
    assert.equal(m.salida, 0);
    assert.equal(L.veredictoPintura(m), "cubierta");
  });
  test("pintar poco", () => {
    const m = L.medirPintura(lienzo((x, y) => x >= 10 && x < 20 && y < 10), letraM, anchaM);
    assert.ok(m.cobertura < 0.6);
    assert.equal(L.veredictoPintura(m), "falta");
  });
  test("salirse mucho de la letra", () => {
    const m = L.medirPintura(lienzo((x) => x >= 26), letraM, anchaM);
    assert.equal(m.salida, 1);
    assert.equal(L.veredictoPintura(m), "fuera");
  });
  test("salirse un poquito no cuenta como fuera", () => {
    assert.equal(L.veredictoPintura({ enLetra: 100, pintado: 10, cobertura: 0.1, salida: 0.9 }), "falta");
  });
  test("lienzo vacío", () => {
    const m = L.medirPintura(lienzo(() => false), lienzo(() => false), anchaM);
    assert.deepEqual(m, { enLetra: 0, pintado: 0, cobertura: 0, salida: 0 });
  });
  test("cada trazo debe quedar pintado en 3/4 de sus puntos", () => {
    const vertical = Array.from({ length: 9 }, (_, k) => ({ x: 15, y: 2 + k * 4.5 }));
    const horizontal = Array.from({ length: 9 }, (_, k) => ({ x: 2 + k * 4.5, y: 20 }));
    assert.equal(L.trazosPintados([vertical], letraM, W), true);
    assert.equal(L.trazosPintados([vertical, horizontal], letraM, W), false);
    assert.equal(L.trazosPintados([[{ x: -50, y: -50 }]], letraM, W), false); // fuera del lienzo
    assert.equal(L.trazosPintados([], letraM, W), true);
  });
});

describe("rutas y versiones", () => {
  test("partesRuta", () => {
    assert.deepEqual(L.partesRuta("#/juego/trazar/b"), ["juego", "trazar", "b"]);
    assert.deepEqual(L.partesRuta(""), [""]);
    assert.deepEqual(L.partesRuta("#menu"), ["menu"]);
  });
  test("solo se recarga en perfiles, menú o zona de papás", () => {
    for (const h of ["", "#/", "#/menu", "#/papas"]) assert.ok(L.pantallaSegura(h), h);
    for (const h of ["#/juego/donde", "#/letra/b", "#/album", "#/abc"]) assert.ok(!L.pantallaSegura(h), h);
  });
  test("compararVersiones entiende 1.10 > 1.9", () => {
    assert.ok(L.compararVersiones("1.10", "1.9") > 0);
    assert.ok(L.compararVersiones("2.0", "1.12") > 0);
    assert.ok(L.compararVersiones("1.2", "1.2") === 0);
    assert.ok(L.compararVersiones("1", "1.1") < 0);
    assert.ok(L.compararVersiones(undefined, "0.1") < 0);
  });
  test("esNueva: la primera vez nada es nuevo", () => {
    assert.equal(L.esNueva({ version: "1.5" }, null), false);
    assert.equal(L.esNueva({ version: "1.5" }, "1.4"), true);
    assert.equal(L.esNueva({ version: "1.4" }, "1.4"), false);
  });
});

describe("datos: cada letra y palabra tiene sus audios y dibujos", () => {
  const audio = (clave) => existe(`audio/${clave}.mp3`);
  const faltan = (claves) => claves.filter((c) => !audio(c));

  test("letras: nombre, sonido, palabra, pregunta, inicio, efecto, sílabas y dibujo", () => {
    const f = LETRAS.flatMap((l) => faltan([
      `n_${l.id}`, `s_${l.id}`, `d_${l.id}`, `q_${l.id}`,
      ...(l.inicio === false ? [] : [`e_${l.id}`]),
      ...(SONIDOS[l.id] ? [`fx_${l.id}`] : []),
      ...l.silabas.map((s) => `sil_${L.slug(s)}`),
    ]).concat(existe(`img/${l.img}.svg`) ? [] : [`img/${l.img}.svg`]));
    assert.deepEqual(f, []);
  });
  test("palabras: audio de la palabra, de cada sílaba y dibujo", () => {
    const f = PALABRAS.flatMap((w) => faltan([`w_${L.slug(w.palabra)}`, ...w.silabas.map(L.audioSilaba)])
      .concat(existe(`img/${w.img}.svg`) ? [] : [`img/${w.img}.svg`]));
    assert.deepEqual(f, []);
    assert.ok(PALABRAS.some((w) => w.silabas.length === 3), "hacen falta palabras de 3 sílabas para el nivel 3");
  });
  test("cada palabra se forma con sus sílabas", () => {
    for (const w of PALABRAS) assert.equal(w.silabas.join(""), w.palabra, w.palabra);
  });
  test("stickers: sin repetir y con dibujo", () => {
    assert.equal(new Set(L.STICKERS).size, L.STICKERS.length);
    assert.deepEqual(L.STICKERS.filter((s) => !existe(`img/${s}.svg`)), []);
  });
  test("cada mayúscula y minúscula tiene sus trazos", () => {
    const sin = LETRAS.flatMap((l) => [l.may, l.min]).filter((g) => !TRAZOS[g]);
    assert.deepEqual(sin, []);
  });
  test("audios de la app (aciertos, juegos, sobres)", () => {
    assert.deepEqual(faltan(["hola", "fin", "sobre", "sticker", "coleccion", "trazo_fuera", "i_abc",
      "bien1", "bien2", "bien3", "bien4", "bien5", "mal1", "mal2",
      ...["donde", "parejas", "empieza", "trazar", "memo", "orden", "silabas", "armar"].map((j) => "i_" + j)]), []);
  });
});
