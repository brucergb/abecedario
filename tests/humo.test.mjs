// Prueba de humo en un navegador real (Chrome sin ventana, con playwright-core): abre la app servida
// como en GitHub Pages, recorre perfiles, menú, abecedario, una letra, los 8 juegos, el álbum y la zona
// de papás, y revisa que funcione sin internet gracias al service worker. Falla con cualquier error
// de JavaScript o archivo que no exista.
// Correr: npm run humo   (usa el Chrome instalado; en los runners de GitHub ya viene)
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, normalize, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const RAIZ = fileURLToPath(new URL("../", import.meta.url));
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml", ".png": "image/png", ".mp3": "audio/mpeg",
  ".woff2": "font/woff2", ".ttf": "font/ttf", ".md": "text/markdown" };
const JUEGOS = ["donde", "parejas", "empieza", "trazar", "memo", "orden", "silabas", "armar"];

let servidor, base, navegador, pagina;
const errores = [];

before(async () => {
  servidor = createServer(async (req, res) => {
    const ruta = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/^[/\\]+/, "") || "index.html";
    try {
      const cuerpo = await readFile(join(RAIZ, ruta));
      res.writeHead(200, { "content-type": TIPOS[extname(ruta)] || "application/octet-stream" });
      res.end(cuerpo);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((ok) => servidor.listen(0, "127.0.0.1", ok));
  base = `http://127.0.0.1:${servidor.address().port}/`;
  navegador = await chromium.launch({ channel: "chrome", headless: true });
  const contexto = await navegador.newContext({ viewport: { width: 412, height: 915 }, hasTouch: true });
  pagina = await contexto.newPage();
  pagina.on("pageerror", (e) => errores.push(`error de JS: ${e.message}`));
  pagina.on("console", (m) => { if (m.type() === "error") errores.push(`consola: ${m.text()}`); });
  pagina.on("response", (r) => { if (r.status() >= 400) errores.push(`${r.status()} ${r.url()}`); });
});

after(async () => {
  await navegador?.close();
  servidor?.close();
});

const sinErrores = (paso) => assert.deepEqual(errores.splice(0), [], `errores en: ${paso}`);
const ir = async (hash) => {
  await pagina.evaluate((h) => { location.hash = h; }, hash);
  await pagina.waitForFunction((h) => location.hash === h, hash);
};

test("crear un perfil y llegar al menú", async () => {
  await pagina.goto(base);
  await pagina.fill(".form input", "Prueba");
  await pagina.click(".form .boton.prim");
  await pagina.waitForSelector(".menu .mosaico");
  assert.equal(await pagina.locator(".menu .mosaico").count(), 1 + JUEGOS.length);
  assert.equal(await pagina.textContent(".nombre-perfil"), "Prueba");
  sinErrores("perfil y menú");
});

test("abecedario y una letra", async () => {
  await pagina.click(".mosaico.grande");
  await pagina.waitForSelector(".cuadricula .ficha");
  assert.equal(await pagina.locator(".cuadricula .ficha").count(), 27);
  await pagina.click(".cuadricula .ficha >> nth=1");
  await pagina.waitForSelector(".letra-grande");
  assert.match(await pagina.textContent(".letra-grande"), /Bb/);
  assert.equal(await pagina.locator(".silabas button").count(), 5);
  await pagina.click(".flecha >> nth=1"); // siguiente letra
  await pagina.waitForFunction(() => location.hash === "#/letra/c");
  sinErrores("abecedario y letra");
});

for (const juego of JUEGOS) {
  test(`juego: ${juego}`, async () => {
    await ir(`#/juego/${juego}`);
    await pagina.waitForFunction(() => document.querySelector(".juego")?.children.length > 0, null, { timeout: 15000 });
    const botones = pagina.locator(".juego button.opcion, .juego button.carta, .juego canvas");
    assert.ok(await botones.count() > 0, "la ronda no tiene con qué jugar");
    await botones.first().click({ force: true }); // tocar algo no debe romper nada
    await pagina.waitForTimeout(300);
    sinErrores(juego);
  });
}

test("álbum y zona de papás", async () => {
  await ir("#/album");
  await pagina.waitForSelector(".aviso-sobre");
  await ir("#/papas");
  await pagina.waitForSelector(".papas .stats > div");
  assert.equal(await pagina.locator(".papas .stats > div").count(), 27);
  await pagina.click(".papas .chips.peq button >> text=Vocales");
  assert.equal(await pagina.locator(".papas .chips:not(.peq) button.on").count(), 5);
  sinErrores("álbum y papás");
});

test("funciona sin internet (service worker)", async () => {
  await pagina.evaluate(() => navigator.serviceWorker.ready);
  // la primera carga instala el service worker; desde la segunda, él atiende la página
  await pagina.reload();
  await pagina.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 60000 });
  await pagina.context().setOffline(true);
  try {
    await ir("#/");
    await pagina.reload();
    await pagina.waitForSelector(".perfiles .perfil", { timeout: 15000 });
    await pagina.click(".perfiles .perfil >> nth=0");
    await pagina.waitForSelector(".menu .mosaico");
    await ir("#/letra/m");
    await pagina.waitForSelector(".letra-grande");
  } finally {
    await pagina.context().setOffline(false);
  }
  sinErrores("sin internet");
});
