// Guías de orden de trazo para "Pinta la letra".
// Cada trazo en data/trazos.json es un path SVG con comandos absolutos M, L, Q, C en coordenadas
// normalizadas a la caja de la letra (0,0 = esquina superior izquierda; 1,1 = inferior derecha).

const NS = "http://www.w3.org/2000/svg";
export const TAM_GLIFO = 0.78; // tamaño de la letra respecto al lienzo

function fuente(W) { return `700 ${W * TAM_GLIFO}px Andika`; }

// Caja real de la letra (en px del lienzo) tal como la dibuja dibujarGlifo.
export function medirGlifo(g2d, glifo, W) {
  g2d.font = fuente(W);
  g2d.textAlign = "center"; g2d.textBaseline = "alphabetic";
  const m = g2d.measureText(glifo);
  const y = W / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
  const x0 = W / 2 - m.actualBoundingBoxLeft, x1 = W / 2 + m.actualBoundingBoxRight;
  const y0 = y - m.actualBoundingBoxAscent, y1 = y + m.actualBoundingBoxDescent;
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0, base: y };
}

export function dibujarGlifo(g2d, glifo, W, color, contorno = 0) {
  const { base } = medirGlifo(g2d, glifo, W);
  g2d.fillStyle = color; g2d.fillText(glifo, W / 2, base);
  if (contorno) { g2d.lineWidth = contorno; g2d.lineJoin = "round"; g2d.strokeStyle = color; g2d.strokeText(glifo, W / 2, base); }
}

// Convierte un path normalizado a px.
function aPx(d, caja) {
  let eje = 0;
  return d.replace(/-?\d*\.?\d+/g, (n) => {
    const v = Number.parseFloat(n);
    const r = eje % 2 === 0 ? caja.x0 + v * caja.w : caja.y0 + v * caja.h;
    eje++;
    return r.toFixed(1);
  });
}

const el = (tag, attrs) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
};

// Capa SVG con cada trazo: línea punteada, flecha al final y número en el inicio.
export function capaTrazos(trazos, caja, W) {
  const svg = el("svg", { viewBox: `0 0 ${W} ${W}`, class: "guia-trazos" });
  const grosor = W * 0.012, radio = W * 0.034, flecha = W * 0.035;
  const capas = { lineas: el("g", {}), flechas: el("g", {}), numeros: el("g", {}) };
  Object.values(capas).forEach((g) => svg.append(g));
  document.body.append(svg); // getPointAtLength necesita que el SVG esté en el documento
  const puestos = [];
  trazos.forEach((d, i) => {
    const path = el("path", { d: aPx(d, caja), fill: "none", stroke: "#ff8a00", "stroke-width": grosor,
      "stroke-linecap": "round", "stroke-linejoin": "round", "stroke-dasharray": `${grosor * 0.1} ${grosor * 2.2}`, class: "trazo-linea" });
    capas.lineas.append(path);
    const L = path.getTotalLength();
    const fin = path.getPointAtLength(L), antes = path.getPointAtLength(Math.max(0, L - flecha));
    const ang = Math.atan2(fin.y - antes.y, fin.x - antes.x);
    const punta = (a, r) => `${fin.x + Math.cos(a) * r},${fin.y + Math.sin(a) * r}`;
    if (L > W * 0.03) capas.flechas.append(el("polygon", {
      points: [punta(ang, flecha * 0.6), punta(ang + 2.5, flecha), punta(ang - 2.5, flecha)].join(" "), fill: "#ff8a00" }));
    // si otro número ya está en ese lugar (trazos que empiezan juntos), recorre éste sobre su trazo
    let ini = path.getPointAtLength(0);
    const choca = (p) => puestos.some((q) => Math.hypot(p.x - q.x, p.y - q.y) < radio * 2.1);
    for (let s = 0; choca(ini) && s < L; s += radio * 0.3) ini = path.getPointAtLength(s);
    puestos.push(ini);
    capas.numeros.append(el("circle", { cx: ini.x, cy: ini.y, r: radio, fill: "#2ba84a", stroke: "#fff", "stroke-width": grosor * 0.8 }));
    const t = el("text", { x: ini.x, y: ini.y + radio * 0.38, "text-anchor": "middle", "font-size": radio * 1.15,
      "font-family": "Andika, sans-serif", "font-weight": 700, fill: "#fff" });
    t.textContent = i + 1;
    capas.numeros.append(t);
    path.dataset.largo = L;
  });
  svg.remove();
  return svg;
}

// Animación: dibuja cada trazo en orden con un punto que lo recorre.
export async function animarTrazos(svg, vivo = () => true) {
  const lineas = [...svg.querySelectorAll(".trazo-linea")];
  const W = svg.viewBox.baseVal.width;
  for (const p of lineas) {
    if (!vivo()) return;
    const L = Number.parseFloat(p.dataset.largo);
    const tinta = p.cloneNode();
    tinta.removeAttribute("stroke-dasharray");
    tinta.setAttribute("stroke-width", W * 0.03);
    tinta.setAttribute("stroke", "rgba(255,138,0,.55)");
    tinta.style.strokeDasharray = `${L} ${L}`;
    tinta.classList.add("trazo-demo");
    p.after(tinta);
    const punto = el("circle", { r: W * 0.03, fill: "#ff8a00", class: "trazo-demo" });
    svg.append(punto);
    const dur = Math.max(500, L / W * 1600);
    const t0 = performance.now();
    await new Promise((res) => {
      const paso = (t) => {
        const k = Math.min(1, (t - t0) / dur);
        tinta.style.strokeDashoffset = L * (1 - k);
        const q = p.getPointAtLength(L * k);
        punto.setAttribute("cx", q.x); punto.setAttribute("cy", q.y);
        if (k < 1 && vivo()) requestAnimationFrame(paso); else res();
      };
      requestAnimationFrame(paso);
    });
    punto.remove();
    await new Promise((r) => setTimeout(r, 250));
  }
  await new Promise((r) => setTimeout(r, 400));
  svg.querySelectorAll(".trazo-demo").forEach((e) => e.remove());
}
