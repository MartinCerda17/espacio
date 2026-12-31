// Prepara los datos de posición de Espacio a partir de las consultas públicas de texto de JPL y VizieR.
//
//   node taller/efemerides.mjs            todo
//   node taller/efemerides.mjs lunas      solo un archivo (lunas, cuerpos, naves, encuentros,
//                                         asteroides, estrellas, planetas, rotacion, muestras)
//   node taller/efemerides.mjs naves bepicolombo      una sola nave
//
// Las respuestas crudas se guardan fuera del proyecto, en EFEMERIDES_CRUDO o en la carpeta temporal,
// para no volver a preguntar lo mismo. Todo queda en eclíptica J2000 y en tiempo TDB.
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const [pedida, SOLO] = process.argv.slice(2), pedidas = pedida ? [pedida] : [];
const DATOS = join(dirname(fileURLToPath(import.meta.url)), '..', 'datos');
const CRUDO = process.env.EFEMERIDES_CRUDO || join(tmpdir(), 'efemerides-crudo');
mkdirSync(CRUDO, { recursive: true });

const UA = 149597870.7, G = Math.PI / 180, J2000 = 2451545;
const HOY = 2461404.5;              // 30 de diciembre de 2026: lo posterior es pronóstico
const FIN = 2473459.5;              // 1 de enero de 2060
const INICIO = 2442413.5;           // 1 de enero de 1975

// ───────────── Consultas ─────────────

const espera = ms => new Promise(r => setTimeout(r, ms));
let ultima = 0;

// Una consulta a la vez, con pausa y tope de tiempo. JPL pide no hacerlas simultáneas.
async function pide(base, campos) {
  const url = base + '?' + new URLSearchParams(campos);
  const archivo = join(CRUDO, createHash('sha1').update(url).digest('hex').slice(0, 16) + '.txt');
  if (existsSync(archivo)) return readFileSync(archivo, 'utf8');
  for (let intento = 1; ; intento++) {
    await espera(Math.max(0, ultima + 1200 - Date.now()));
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(120000) });
      const texto = await r.text();
      ultima = Date.now();
      if (r.status >= 500) throw new Error('respuesta ' + r.status);
      if (r.ok) writeFileSync(archivo, texto);
      return texto;
    } catch (e) {
      ultima = Date.now();
      if (intento === 4) throw new Error(`${e.message} en ${url}`);
      await espera(5000 * intento);
    }
  }
}

const horizons = campos => pide('https://ssd.jpl.nasa.gov/api/horizons.api', {
  format: 'text', OBJ_DATA: 'NO', MAKE_EPHEM: 'YES', REF_PLANE: 'ECLIPTIC', CSV_FORMAT: 'YES', ...campos,
});

function filas(texto, que) {
  const a = texto.indexOf('$$SOE'), b = texto.indexOf('$$EOE');
  if (a < 0) throw new Error(`Horizons no dio datos de ${que}: ${texto.trim().split('\n').slice(-6).join(' ').slice(0, 400)}`);
  return texto.slice(a + 5, b).trim().split('\n').map(l => l.split(',').map(s => s.trim()));
}

// Vectores [jd, x, y, z, vx, vy, vz] en ua y ua/día. `n` es en cuántas partes iguales se corta el lapso.
async function vectores(cuerpo, centro, desde, hasta, n) {
  const t = await horizons({
    COMMAND: `'${cuerpo}'`, CENTER: `'500@${centro}'`, EPHEM_TYPE: 'VECTORS', OUT_UNITS: 'AU-D', VEC_TABLE: '2',
    START_TIME: `'JD${desde}'`, STOP_TIME: `'JD${hasta}'`, STEP_SIZE: `'${n}'`,
  });
  return filas(t, cuerpo).map(c => [c[0], ...c.slice(2, 8)].map(Number));
}

async function enFechas(cuerpo, centro, fechas) {
  const t = await horizons({
    COMMAND: `'${cuerpo}'`, CENTER: `'500@${centro}'`, EPHEM_TYPE: 'VECTORS', OUT_UNITS: 'AU-D', VEC_TABLE: '2',
    TLIST: fechas.map(f => `'${f}'`).join(' '), TLIST_TYPE: 'JD',
  });
  return filas(t, cuerpo).map(c => [c[0], ...c.slice(2, 8)].map(Number));
}

// ───────────── Matemáticas ─────────────

const punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const largo = a => Math.hypot(a[0], a[1], a[2]);
const unidad = a => { const l = largo(a); return [a[0] / l, a[1] / l, a[2] / l]; };
const grados180 = x => ((x + 180) % 360 + 360) % 360 - 180;
const grados360 = x => ((x % 360) + 360) % 360;
const redondea = (x, d) => { const r = Number(x.toFixed(d)); return r === 0 ? 0 : r; };

function guarda(nombre, dato) {
  const texto = typeof dato === 'string' ? dato : JSON.stringify(dato);
  JSON.parse(texto);
  writeFileSync(join(DATOS, nombre), texto + '\n');
  console.log(`  datos/${nombre}: ${(texto.length / 1000).toFixed(1)} kB`);
}

// Un renglón por cuerpo: pesa casi lo mismo y se puede leer y comparar en git.
const porRenglon = o => '{\n' + Object.entries(o).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(',\n') + '\n}';

// ───────────── 1. Lunas ─────────────

const PLANETAS = { mercurio: 199, venus: 299, tierra: 399, marte: 499, jupiter: 599, saturno: 699, urano: 799, neptuno: 899 };
const LUNAS = {
  fobos: ['marte', 401], deimos: ['marte', 402],
  io: ['jupiter', 501], europa: ['jupiter', 502], ganimedes: ['jupiter', 503], calisto: ['jupiter', 504],
  mimas: ['saturno', 601], encelado: ['saturno', 602], tetis: ['saturno', 603], dione: ['saturno', 604],
  rea: ['saturno', 605], titan: ['saturno', 606], japeto: ['saturno', 608],
  miranda: ['urano', 705], ariel: ['urano', 701], umbriel: ['urano', 702], titania: ['urano', 703], oberon: ['urano', 704],
  triton: ['neptuno', 801], caronte: ['pluton', 901],
};
const CENTRO = { ...PLANETAS, pluton: 999, sol: 10 };
const EPOCA = 2461041.5;            // 1 de enero de 2026

function excentrica(M, e) {
  let E = M + e * Math.sin(M);
  for (let k = 0; k < 6; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  return E;
}

// Dirección de la luna vista desde su planeta. p = [e, i, nodo, peri, m, n, pn, pp] en grados y días.
function direccion(p, dt) {
  const e = Math.abs(p[0]), E = excentrica((p[4] + p[5] * dt) * G, e);
  const v = Math.atan2(Math.sqrt(1 - e * e) * Math.sin(E), Math.cos(E) - e);
  const u = v + (p[3] + p[7] * dt) * G, o = (p[2] + p[6] * dt) * G, i = p[1] * G;
  const cu = Math.cos(u), su = Math.sin(u), co = Math.cos(o), so = Math.sin(o), ci = Math.cos(i), si = Math.sin(i);
  return [co * cu - so * su * ci, so * cu + co * su * ci, su * si];
}

// Resuelve A x = b (sistema chico) por eliminación con pivote.
function resuelve(A, b) {
  const n = b.length, M = A.map((f, k) => [...f, b[k]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) if (r !== c) {
      const f = M[r][c] / M[c][c];
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  return M.map((f, k) => f[n] / f[k]);
}

// Mínimos cuadrados de Levenberg-Marquardt con derivadas numéricas.
function ajusta(modelo, p, pasos, datos, vueltas = 60) {
  const residuo = q => datos.flatMap(d => { const u = modelo(q, d.dt); return [0, 1, 2].map(k => (d.u[k] - u[k]) * d.w); });
  const suma = r => r.reduce((s, x) => s + x * x, 0);
  let r = residuo(p), s = suma(r), lam = 1e-3;
  for (let v = 0; v < vueltas; v++) {
    const J = p.map((_, k) => { const q = [...p]; q[k] += pasos[k]; const rq = residuo(q); return rq.map((x, m) => (r[m] - x) / pasos[k]); });
    const A = J.map(a => J.map(b => { let t = 0; for (let m = 0; m < a.length; m++) t += a[m] * b[m]; return t; }));
    const g = J.map(a => { let t = 0; for (let m = 0; m < a.length; m++) t += a[m] * r[m]; return t; });
    let mejora = false;
    for (let k = 0; k < 8 && !mejora; k++) {
      const d = resuelve(A.map((f, a) => f.map((x, b) => a === b ? x * (1 + lam) + 1e-30 : x)), g);
      const q = p.map((x, m) => x + d[m]), rq = residuo(q), sq = suma(rq);
      if (sq < s) { mejora = (s - sq) / s > 1e-9; p = q; r = rq; s = sq; lam /= 5; if (!mejora) return p; } else lam *= 6;
    }
    if (!mejora) break;
  }
  return p;
}

const angulo = (a, b) => Math.atan2(largo(cruz(a, b)), punto(a, b)) / G;

// Corrección opcional para las lunas cuyo plano se mece o que se adelantan y atrasan durante décadas.
// Cada término [campo, amplitud°, periodo en días, jd] suma amplitud · sen(2π (jd - jd0) / periodo) a ese campo.
const CAMPO = { i: 1, nodo: 2, peri: 3, m: 4 };
function conOscilacion(p, osc, dt) {
  const q = [...p];
  for (const [campo, amp, per, jd] of osc) q[CAMPO[campo]] += amp * Math.sin(2 * Math.PI * (dt + EPOCA - jd) / per);
  return q;
}

// La onda que mejor sigue una serie [dt, valor]: prueba periodos de 200 días a `tope` años.
function onda(serie, tope) {
  let mejor = null;
  for (let per = 200; per < tope * 365.25; per *= 1.004) {
    const w = 2 * Math.PI / per;
    let ss = 0, cc = 0, sc = 0, ys = 0, yc = 0;
    for (const [t, y] of serie) { const s = Math.sin(w * t), c = Math.cos(w * t); ss += s * s; cc += c * c; sc += s * c; ys += y * s; yc += y * c; }
    const det = ss * cc - sc * sc, a = (ys * cc - yc * sc) / det, b = (yc * ss - ys * sc) / det;
    let r = 0; for (const [t, y] of serie) r += (y - a * Math.sin(w * t) - b * Math.cos(w * t)) ** 2;
    if (!mejor || r < mejor.r) mejor = { r, amp: Math.hypot(a, b), per, jd: EPOCA - Math.atan2(b, a) / w };
  }
  return mejor;
}

function oscilaciones(p, filas, datos) {
  // Primero el plano (inclinación y nodo salen directo de r × v) y luego el avance sobre la órbita.
  const plano = filas.map(f => { const h = unidad(cruz(f.slice(1, 4), f.slice(4, 7))), dt = f[0] - EPOCA; return [dt, Math.acos(h[2]) / G - p[1], grados180(Math.atan2(h[0], -h[1]) / G - p[2] - p[6] * dt)]; });
  let osc = [];
  for (const [campo, k] of [['i', 1], ['nodo', 2]]) { const o = onda(plano.map(f => [f[0], f[k]]), 100); osc.push([campo, o.amp, o.per, o.jd]); }
  const ci = Math.cos(p[1] * G);
  osc.push(['peri', -osc[1][1] * ci, osc[1][2], osc[1][3]]);
  for (let vuelta = 0; vuelta < 2; vuelta++) {
    const atraso = datos.map(d => {
      const q = conOscilacion(p, osc, d.dt), u = direccion(q, d.dt), v = direccion([...q.slice(0, 4), q[4] + 0.01, ...q.slice(5)], d.dt);
      const t = unidad([v[0] - u[0], v[1] - u[1], v[2] - u[2]]);
      return [d.dt, Math.atan2(punto(d.u, t), punto(d.u, u)) / G];
    });
    const o = onda(atraso, 900); osc.push(['m', o.amp, o.per, o.jd]);
  }
  // Se afinan todos juntos.
  const arma = q => osc.map((o, k) => [o[0], q[k * 3], q[k * 3 + 1], q[k * 3 + 2]]);
  const q = ajusta((x, dt) => direccion(conOscilacion(p, arma(x), dt), dt), osc.flatMap(o => o.slice(1)), osc.flatMap(() => [1e-3, 1e-1, 1e-1]), datos, 80);
  return arma(q).filter(o => Math.abs(o[1]) > 0.05).map(o => [o[0], redondea(o[1], 3), redondea(o[2], 1), redondea(o[3], 1)]);
}

async function lunas() {
  console.log('Lunas: error angular visto desde el planeta (máximo y típico), en 1,202 fechas que no entraron al ajuste');
  const sale = {};
  for (const [id, [de, num]] of Object.entries(LUNAS)) {
    const c = CENTRO[de];
    const corta = await vectores(num, c, EPOCA - 50, EPOCA + 50, 2000);
    // Con un solo paso parejo, una vuelta exacta entre muestras se confunde con órbita alargada.
    // Se mezclan tres pasos distintos para ajustar, y un cuarto, que no participa, para medir.
    const larga = [];
    for (const partes of [701, 821, 953]) larga.push(...await vectores(num, c, INICIO, FIN, partes));
    larga.sort((a, b) => a[0] - b[0]);
    const aparte = await vectores(num, c, INICIO, FIN, 1201);
    const osc = corta[1000], h = unidad(cruz(osc.slice(1, 4), osc.slice(4, 7)));
    // Ejes sobre el plano medio de la órbita, para contar vueltas sin perder ninguna.
    const normal = unidad(larga.map(f => unidad(cruz(f.slice(1, 4), f.slice(4, 7)))).reduce((s, x) => [s[0] + x[0], s[1] + x[1], s[2] + x[2]], [0, 0, 0]));
    const nodoEje = unidad(cruz([0, 0, 1], normal)), otro = cruz(normal, nodoEje);
    const lon = f => Math.atan2(punto(f.slice(1, 4), otro), punto(f.slice(1, 4), nodoEje)) / G;
    const recta = (x, y) => { // y = a + b x
      const n = x.length, mx = x.reduce((s, v) => s + v, 0) / n, my = y.reduce((s, v) => s + v, 0) / n;
      let a = 0, b = 0; for (let k = 0; k < n; k++) { a += (x[k] - mx) * (y[k] - my); b += (x[k] - mx) ** 2; }
      return [my - a / b * mx, a / b];
    };
    let acum = lon(corta[0]);
    const lc = corta.map((f, k) => k ? acum += grados180(lon(f) - lon(corta[k - 1])) : acum);
    let [L0, n] = recta(corta.map(f => f[0] - EPOCA), lc);
    // Se afina el movimiento medio alejándose poco a poco de la época.
    const orden = larga.map(f => [f[0] - EPOCA, lon(f)]).sort((a, b) => Math.abs(a[0]) - Math.abs(b[0]));
    const vistos = [[], []];
    let antes = [0, 0];
    for (const [dt, l] of orden) {
      const lado = dt < 0 ? 0 : 1, d = antes[lado] + grados180(l - L0 - n * dt - antes[lado]);
      antes[lado] = d; vistos[0].push(dt); vistos[1].push(L0 + n * dt + d);
    }
    [L0, n] = recta(vistos[0], vistos[1]);
    const inc = Math.acos(normal[2]) / G, nodo = Math.atan2(nodoEje[1], nodoEje[0]) / G;
    // Excentricidad y giro del pericentro: se busca la frecuencia que mejor explica el adelanto y el atraso.
    const dl = vistos[0].map((dt, k) => [dt, vistos[1][k] - L0 - n * dt]);
    let mejor = [0, 0, 0, 0];
    for (let w = -1.5; w <= 1.5; w += 0.00005) {
      let a = 0, b = 0;
      for (let k = 0; k < dl.length; k += 3) { const f = (L0 + (n - w) * dl[k][0]) * G; a += dl[k][1] * Math.sin(f); b += dl[k][1] * Math.cos(f); }
      const p = Math.hypot(a, b); if (p > mejor[0]) mejor = [p, w, a, b];
    }
    const e0 = Math.min(0.2, mejor[0] * 2 / (dl.length / 3) * G / 2), varpi = Math.atan2(-mejor[3], mejor[2]) / G;
    const prepara = fs => fs.map(f => ({ dt: f[0] - EPOCA, u: unidad(f.slice(1, 4)), w: f[0] > J2000 && f[0] < 2466154.5 ? 1 : 0.5 }));
    const datos = prepara(larga), control = prepara(aparte);
    const pasos = [1e-5, 1e-3, 1e-3, 1e-3, 1e-3, 1e-8, 1e-8, 1e-8];
    const mide = (p, osc) => {
      const err = control.map(d => angulo(d.u, direccion(osc ? conOscilacion(p, osc, d.dt) : p, d.dt)));
      const cerca = err.filter((_, k) => control[k].w === 1);
      return { max: Math.max(...err), max2040: Math.max(...cerca), rms: Math.sqrt(err.reduce((s, x) => s + x * x, 0) / err.length), rms2040: Math.sqrt(cerca.reduce((s, x) => s + x * x, 0) / cerca.length) };
    };
    // Dos puntos de partida: con el pericentro girando y quieto. Se queda el de menor error.
    const pruebas = [[e0, varpi, mejor[1]], [0.001, 0, 0], [0.02, varpi, 1]].map(([e, w, pp]) =>
      ajusta(direccion, [e, inc, nodo, w, L0 - w, n - pp, 0, pp], pasos, datos));
    const p = pruebas.filter(q => Math.abs(q[0]) < 0.06).sort((a, b) => mide(a).rms - mide(b).rms)[0];
    if (p[0] < 0) { p[0] = -p[0]; p[3] += 180; p[4] -= 180; }
    // En una órbita casi redonda el pericentro no significa nada: se deja quieto.
    if (p[0] < 1e-4) { p[0] = 0; p[5] += p[7]; p[7] = 0; }
    const rm = larga.reduce((s, f) => s + largo(f.slice(1, 4)), 0) / larga.length;
    const o = { de, jd: EPOCA, a: redondea(rm * UA / (1 + p[0] ** 2 / 2), 0), e: redondea(p[0], 5), i: redondea(p[1], 3), nodo: redondea(grados360(p[2]), 3), peri: redondea(grados360(p[3]), 3), m: redondea(grados360(p[4]), 3), n: redondea(p[5], 7) };
    if (Math.abs(p[6]) > 1e-7) o.pn = redondea(p[6], 7);
    if (Math.abs(p[7]) > 1e-7) o.pp = redondea(p[7], 7);
    sale[id] = o;
    const fijos = [o.e, o.i, o.nodo, o.peri, o.m, o.n, o.pn || 0, o.pp || 0];
    const di = (m, que) => console.log(`  ${id.padEnd(10)} 1975-2060: ${m.max.toFixed(2)}° (${m.rms.toFixed(2)}°)   2000-2040: ${m.max2040.toFixed(2)}° (${m.rms2040.toFixed(2)}°)${que}`);
    const m = mide(fijos);
    di(m, '');
    if (m.max2040 > 1) {
      o.osc = oscilaciones(fijos, larga, datos);
      di(mide(fijos, o.osc), '  con osc');
    }
  }
  guarda('lunas.json', porRenglon(sale));
}

// ───────────── 3. Naves ─────────────

// Posición entre dos nodos [jd, x, y, z, vx, vy, vz] con un cúbico de Hermite.
function hermite(a, b, t) {
  const h = b[0] - a[0], s = (t - a[0]) / h, s2 = s * s, s3 = s2 * s;
  const h00 = 2 * s3 - 3 * s2 + 1, h10 = (s3 - 2 * s2 + s) * h, h01 = 3 * s2 - 2 * s3, h11 = (s3 - s2) * h;
  return [1, 2, 3].map(k => h00 * a[k] + h10 * a[k + 3] + h01 * b[k] + h11 * b[k + 3]);
}
const separa = (p, f) => Math.hypot(p[0] - f[1], p[1] - f[2], p[2] - f[3]);
const cifras = (x, n) => Number(x.toPrecision(n));

// Se queda con los menos nodos posibles: cada tramo se alarga hasta donde el error lo permite.
// El error se mide contra todas las muestras y con los números ya redondeados, tal como se guardan.
function comprime(muestras, tope, redondeo) {
  const f = muestras.map(redondeo);
  const peor = (i, j, salto) => {
    let m = 0;
    for (let k = i + 1; k < j; k += salto) m = Math.max(m, separa(hermite(f[i], f[j], muestras[k][0]), muestras[k]) / tope(muestras[k]));
    return m;
  };
  const cabe = (i, j) => peor(i, j, Math.max(1, Math.floor((j - i) / 40))) <= 1;
  const elegidos = [0], fin = f.length - 1;
  while (elegidos.at(-1) < fin) {
    const i = elegidos.at(-1);
    let bien = i + 1, paso = 1;
    while (bien + paso <= fin && cabe(i, bien + paso)) { bien += paso; paso *= 2; }
    let mal = Math.min(fin + 1, bien + paso);
    while (mal - bien > 1) { const medio = (mal + bien) >> 1; if (cabe(i, medio)) bien = medio; else mal = medio; }
    while (bien > i + 1 && peor(i, bien, 1) > 1) bien -= Math.max(1, (bien - i) >> 5);
    elegidos.push(bien);
  }
  // Error final, en la misma unidad que `tope`: 1 es el límite.
  let error = 0;
  for (let k = 1; k < elegidos.length; k++) error = Math.max(error, peor(elegidos[k - 1], elegidos[k], 1));
  return { nodos: elegidos.map(k => f[k]), error };
}

const aTramo = (c, nodos) => ({ c, t: nodos.map(n => n[0]), p: nodos.flatMap(n => n.slice(1, 4)), v: nodos.flatMap(n => n.slice(4, 7)) });
const lejos = f => largo(f.slice(1, 4));

// Alrededor del Sol: 5 decimales de ua (1,500 km). Cerca de un planeta: cifras según la distancia.
const redSol = f => [redondea(f[0], 4), ...f.slice(1, 4).map(x => redondea(x, 5)), ...f.slice(4, 7).map(x => redondea(x, 6))];
const redCerca = (fina = 1e-3) => f => {
  const dp = Math.ceil(-Math.log10(lejos(f) * fina)), dv = Math.ceil(-Math.log10(largo(f.slice(4, 7)) * fina));
  return [redondea(f[0], 4), ...f.slice(1, 4).map(x => redondea(x, dp)), ...f.slice(4, 7).map(x => redondea(x, dv))];
};
const topeSol = f => lejos(f) < 5 ? 0.0005 : 0.002;
const topeCerca = parte => f => parte * lejos(f);

const NAVES = {
  'voyager-1': [-31], 'voyager-2': [-32], 'pioneer-10': [-23], 'pioneer-11': [-24], 'new-horizons': [-98],
  parker: [-96, 0.1], 'solar-orbiter': [-144], juno: [-61], juice: [-28], 'europa-clipper': [-159], bepicolombo: [-121],
  lucy: [-49], psyche: [-255], hera: [-91], 'osiris-apex': [-64], hayabusa2: [-37], cassini: [-82],
  rosetta: [-226], galileo: [-77], dart: [-135],
};
// Horizons sigue dando posiciones después de que estas naves se posaron, se quemaron o chocaron. Aquí se acaba su viaje.
const FINAL = { rosetta: 2457661.945, galileo: 2452904.29, dart: 2459849.469 };
// Cuerpos chicos a los que llegó una nave: ahí basta con saber desde cuándo está junto a ellos.
const DESTINOS = {
  rosetta: [['67p', 'DES=67P;CAP<2016;']], 'osiris-apex': [['bennu', '101955;'], ['apophis', '99942;']],
  hayabusa2: [['ryugu', '162173;']], hera: [['didimo', '65803;']], psyche: [['psique', '16;']],
};
const RADIO = { mercurio: 0.02, venus: 0.02, tierra: 0.02, marte: 0.02, jupiter: 0.35, saturno: 0.4, urano: 0.4, neptuno: 0.5, pluton: 0.05 };

const MESES = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const jdDe = (a, m, d, h = 0, mi = 0, s = 0) => Date.UTC(a, m - 1, d, h, mi) / 864e5 + s / 86400 + 2440587.5;

// Horizons solo dice qué fechas cubre una nave cuando se le pide de más.
async function cobertura(cod, centro = 10) {
  const limite = async (desde, hasta, palabra) => {
    const t = await horizons({ COMMAND: `'${cod}'`, CENTER: `'500@${centro}'`, EPHEM_TYPE: 'VECTORS', VEC_TABLE: '1', START_TIME: `'JD${desde}'`, STOP_TIME: `'JD${hasta}'`, STEP_SIZE: "'2'" });
    const m = t.match(new RegExp(palabra + ' A\\.D\\. (\\d+)-(\\w+)-(\\d+) (\\d+):(\\d+):([\\d.]+)'));
    return m ? jdDe(+m[1], MESES.indexOf(m[2].toUpperCase()) + 1, +m[3], +m[4], +m[5], +m[6]) : null;
  };
  const a = await limite(2433282.5, FIN, 'prior to');
  const desde = a ? Math.ceil((a + 0.0007) * 1000) / 1000 : 2433282.5;
  const b = await limite(desde, FIN, 'after');
  if (b) return [desde, Math.floor((b - 0.0007) * 1000) / 1000];
  const hay = async hasta => (await horizons({ COMMAND: `'${cod}'`, CENTER: `'500@${centro}'`, EPHEM_TYPE: 'VECTORS', VEC_TABLE: '1', TLIST: `'${hasta}'`, TLIST_TYPE: 'JD' })).includes('$$SOE');
  if (await hay(FIN)) return [desde, FIN];
  // A veces no dice hasta cuándo; se busca partiendo el lapso a la mitad.
  let si = desde, no = FIN;
  while (no - si > 0.002) { const m = redondea((si + no) / 2, 4); if (await hay(m)) si = m; else no = m; }
  return [desde, Math.floor(si * 1000) / 1000];
}

// Posiciones diarias de los planetas respecto al Sol, para reconocer los sobrevuelos.
async function planetasDiarios() {
  const desde = 2441317.5, s = {};
  for (const id of ['mercurio', 'venus', 'tierra', 'marte', 'jupiter', 'saturno', 'urano', 'neptuno', 'pluton'])
    s[id] = await vectores(CENTRO[id], 10, desde, FIN, FIN - desde);
  return { desde, s };
}

// Lapsos en que la nave estuvo a menos de `radio` de un cuerpo, con su punto más cercano.
function visitas(nave, cuerpo, radio) {
  const v = [];
  let actual = null;
  for (const f of nave) {
    const c = cuerpo(f[0]);
    const d = c ? separa(c.slice(1, 4), f) : Infinity;
    if (d < radio) {
      if (!actual) v.push(actual = { de: f[0], a: f[0], cerca: f[0], d });
      actual.a = f[0];
      if (d < actual.d) { actual.d = d; actual.cerca = f[0]; }
      actual.serie = (actual.serie || []); actual.serie.push([f[0], d]);
    } else actual = null;
  }
  return v;
}

// Elementos de la órbita de una nave alrededor de un planeta, con el mismo formato que las lunas (a en km).
async function vuelta(cod, centro, jd) {
  const t = await horizons({ COMMAND: `'${cod}'`, CENTER: `'500@${centro}'`, EPHEM_TYPE: 'ELEMENTS', OUT_UNITS: 'KM-D', TLIST: `'${jd}'`, TLIST_TYPE: 'JD' });
  const c = filas(t, cod)[0].map(Number);
  return { jd, a: redondea(c[11], 0), e: redondea(c[2], 5), i: redondea(c[4], 3), nodo: redondea(c[5], 3), peri: redondea(c[6], 3), m: redondea(c[9], 3), n: redondea(c[8], 6) };
}

// Las que no salieron del vecindario de la Tierra: [código, paso de las muestras, error como parte de la distancia, ¿pasó por la Luna?]
const VECINAS = { jwst: [-170, 0.25, 0.005], 'artemis-2': [-1024, 0.002, 0.003, 1], 'apolo-11-s-ivb': [-399110, 0.002, 0.003, 1] };

async function naves() {
  console.log('Naves: nodos, error máximo y sobrevuelos');
  const planetas = await planetasDiarios();
  // Con una sola nave pedida, las demás se quedan como están.
  const sale = SOLO ? JSON.parse(readFileSync(join(DATOS, 'naves.json'), 'utf8')) : {}, toca = ([id]) => !SOLO || id === SOLO;
  for (const [id, [cod, paso = 0.5]] of Object.entries(NAVES).filter(toca)) {
    const [desde, cubre] = await cobertura(cod), hasta = FINAL[id] || cubre;
    // Muestras parejas, alineadas con las 0 h de cada día, más los dos extremos.
    const a = Math.ceil(desde - 0.5) + 0.5, b = Math.floor(hasta - 0.5) + 0.5;
    const sol = [...await vectores(cod, 10, desde, a, 8), ...(await vectores(cod, 10, a, b, Math.round((b - a) / paso))).slice(1)];
    const diaria = sol.filter(f => f[0] % 1 === 0.5);
    const tramos = [], en = [], notas = [];
    let corte = hasta;
    for (const [pl, serie] of Object.entries(planetas.s)) {
      for (const v of visitas(diaria, jd => serie[jd - planetas.desde], RADIO[pl])) {
        // Si se quedó más de 100 días y no volvió a salir, entró en órbita: el viaje alrededor del Sol acaba ahí.
        const orbita = v.a - v.de > 100 && v.a > b - 2 && pl !== 'tierra';
        let centro = v.cerca;
        if (orbita) { // primer mínimo local
          const s = v.serie, tope = pl === 'mercurio' ? 1e-4 : Infinity; // BepiColombo da varias vueltas de lejos antes de quedarse
          let k = 1; while (k < s.length - 1 && !(s[k][1] < tope && s[k][1] < s[k - 1][1] && s[k][1] <= s[k + 1][1])) k++;
          centro = s[k][0];
        }
        if (v.d > 0.006 && RADIO[pl] === 0.02) continue; // pasó de largo, no fue una visita
        const t0 = Math.max(desde, centro - (orbita && pl === 'mercurio' ? 7.5 : 5)), // a Mercurio se le guarda también la llegada
           t1 = Math.min(hasta, centro + 5);
        if (t1 - t0 < 0.05) continue;
        const cerca = await vectores(cod, CENTRO[pl], redondea(t0, 3), redondea(t1, 3), Math.round((t1 - t0) / 0.002));
        const min = cerca.reduce((m, f) => lejos(f) < lejos(m) ? f : m);
        const { nodos, error } = comprime(cerca, topeCerca(0.005), redCerca());
        tramos.push(aTramo(pl, nodos));
        notas.push(`${pl} ${min[0].toFixed(2)} a ${Math.round(lejos(min) * UA)} km${orbita ? ' (órbita)' : ''}: ${nodos.length} nodos, ${(error * 0.5).toFixed(2)} %`);
        if (orbita) {
          // Ya en órbita se guarda una sola vuelta representativa: la de hoy, si la nave sigue ahí, o la de media misión.
          corte = min[0];
          const jd = Math.round(HOY > corte + 30 && HOY < hasta ? HOY : (corte + hasta) / 2) + 0.5;
          en.push({ c: pl, de: redondea(min[0], 2), a: redondea(hasta, 2), orb: await vuelta(cod, CENTRO[pl], jd) });
        }
      }
    }
    for (const [cual, cmd] of DESTINOS[id] || []) {
      const ref = new Map((await vectores(cmd, 10, a, Math.min(b, FIN), Math.min(b, FIN) - a)).map(f => [f[0], f]));
      for (const v of visitas(diaria, jd => ref.get(jd), 2e-4)) if (v.a - v.de > 10 || v.a > b - 2)
        { en.push({ c: cual, de: v.de, a: v.a > b - 2 ? redondea(hasta, 2) : v.a }); notas.push(`junto a ${cual} de ${v.de} a ${v.a}, mínimo ${Math.round(v.d * UA)} km`); }
    }
    const { nodos, error } = comprime(sol.filter(f => f[0] <= Math.max(corte + 1, desde + 1)), topeSol, redSol);
    tramos.push(aTramo('sol', nodos));
    sale[id] = { h: cod, tramos, ...(en.length ? { en } : {}) };
    console.log(`  ${id}: ${desde} a ${hasta}, ${nodos.length} nodos, error ${(error * 100).toFixed(0)} % del tope, ${(JSON.stringify(sale[id]).length / 1000).toFixed(1)} kB`);
    for (const n of notas) console.log('      ' + n);
  }
  for (const [id, [cod, paso, parte, luna]] of Object.entries(VECINAS).filter(toca)) {
    const [desde, hasta] = await cobertura(cod, 399), tramos = [], n0 = Math.round((Math.min(desde + 5, hasta) - desde) / 0.002 - 0.5);
    const medio = redondea(desde + n0 * 0.002, 3), partes = Math.floor((hasta - medio) / paso);
    const m = await vectores(cod, 399, desde, medio, n0);
    if (partes > 0) m.push(...(await vectores(cod, 399, medio, redondea(medio + partes * paso, 3), partes)).slice(1));
    let nota = '';
    if (luna) {
      const l = await vectores(cod, 301, desde, m.at(-1)[0], Math.round((m.at(-1)[0] - desde) / 0.002)), min = l.reduce((x, f) => lejos(f) < lejos(x) ? f : x);
      const { nodos, error } = comprime(l.filter(f => Math.abs(f[0] - min[0]) < 1.2), topeCerca(0.005), redCerca());
      tramos.push(aTramo('luna', nodos));
      nota = `; Luna a ${Math.round(lejos(min) * UA)} km el ${min[0].toFixed(3)}, ${nodos.length} nodos, ${(error * 0.5).toFixed(2)} %`;
    }
    const { nodos, error } = comprime(m, topeCerca(parte), redCerca(parte / 5));
    tramos.push(aTramo('tierra', nodos));
    sale[id] = { h: cod, tramos };
    console.log(`  ${id}: ${desde} a ${m.at(-1)[0]}, ${nodos.length} nodos, ${(error * parte * 100).toFixed(2)} % de la distancia, ${(JSON.stringify(sale[id]).length / 1000).toFixed(1)} kB${nota}`);
  }
  guarda('naves.json', porRenglon(sale));
}

// ───────────── 4. Encuentros ─────────────

// [cuerpo en Horizons, centro, desde, hasta]
const ENCUENTROS = {
  'apophis-2029': ['99942;', 'tierra', 2462234.5, 2462246.5],
  '3i-atlas-marte': ['DES=C/2025 N1;', 'marte', 2460946.5, 2460962.5],
  '2024-yr4-2024': ['DES=2024 YR4;', 'tierra', 2460664.5, 2460674.5],
  '2024-yr4-2032': ['DES=2024 YR4;', 'tierra', 2463583.5, 2463593.5],
  '2026-tp128': ['DES=2026 TP128;', 'tierra', 2461326.5, 2461331.5],
  '2026-pc6': ['DES=2026 PC6;', 'tierra', 2461262.5, 2461267.5],
  '2026-jh2': ['DES=2026 JH2;', 'tierra', 2461175.5, 2461181.5],
  '1997-nc1': ['152637;', 'tierra', 2461212.5, 2461224.5],
};
const FRAGMENTOS = 'ABCDEFGHKLNRSW';

async function encuentros() {
  console.log('Encuentros: distancia mínima y error');
  const sale = {};
  const pon = async (id, cmd, c, de, a, radio = 0) => {
    let m = await vectores(cmd, CENTRO[c], de, a, Math.round((a - de) / 0.002));
    // Si choca, la trayectoria acaba en la superficie.
    const golpe = radio ? m.findIndex(f => lejos(f) * UA < radio) : -1;
    if (golpe > 0) m = m.slice(0, golpe + 1);
    const min = m.reduce((x, f) => lejos(f) < lejos(x) ? f : x);
    const { nodos, error } = comprime(m, topeCerca(0.002), redCerca(4e-4));
    sale[id] = aTramo(c, nodos);
    console.log(`  ${id}: ${Math.round(lejos(min) * UA)} km el ${min[0].toFixed(3)}, ${nodos.length} nodos, ${(error * 0.2).toFixed(2)} % de la distancia`);
  };
  for (const [id, [cmd, c, de, a]] of Object.entries(ENCUENTROS)) await pon(id, cmd, c, de, a);
  // El cometa que chocó con Júpiter venía roto en una fila de pedazos.
  for (const l of FRAGMENTOS) await pon(l === 'G' ? 'shoemaker-levy-9' : 'shoemaker-levy-9-' + l.toLowerCase(), `DES=1993 F2-${l};`, 'jupiter', 2449544.5, (await cobertura(`DES=1993 F2-${l};`))[1], 71492);
  guarda('encuentros.json', porRenglon(sale));
}

// ───────────── 2. Cometas, asteroides y planetas enanos ─────────────

// id: [búsqueda en SBDB, nombre, tipo, regresa]
const CUERPOS = {
  halley: ['1P', 'Halley', 'cometa', 1], encke: ['2P', 'Encke', 'cometa', 1], '67p': ['67P', 'Churiúmov-Guerasimenko', 'cometa', 1],
  'swift-tuttle': ['109P', 'Swift-Tuttle', 'cometa', 1], 'tempel-tuttle': ['55P', 'Tempel-Tuttle', 'cometa', 1], 'tempel-2': ['10P', 'Tempel 2', 'cometa', 1],
  'hale-bopp': ['C/1995 O1', 'Hale-Bopp', 'cometa'], neowise: ['C/2020 F3', 'NEOWISE', 'cometa'], tsuchinshan: ['C/2023 A3', 'Tsuchinshan-ATLAS', 'cometa'],
  lemmon: ['C/2025 A6', 'Lemmon', 'cometa'], wierzchos: ['C/2024 E1', 'Wierzchoś', 'cometa'], 'panstarrs-r3': ['C/2025 R3', 'PANSTARRS', 'cometa'], maps: ['C/2026 A1', 'MAPS', 'cometa'],
  schaumasse: ['24P', 'Schaumasse', 'cometa', 1],
  'shoemaker-levy-9': ['1993 F2-G', 'Shoemaker-Levy 9', 'cometa'],
  oumuamua: ['1I', 'ʻOumuamua', 'interestelar'], borisov: ['2I', 'Borísov', 'interestelar'], '3i-atlas': ['3I', '3I/ATLAS', 'interestelar'],
  ceres: ['1', 'Ceres', 'enano'], palas: ['2', 'Palas', 'asteroide'], 'juno-ast': ['3', 'Juno', 'asteroide'], vesta: ['4', 'Vesta', 'asteroide'], higia: ['10', 'Higía', 'asteroide'],
  psique: ['16', 'Psique', 'asteroide'], eros: ['433', 'Eros', 'asteroide'], apophis: ['99942', 'Apophis', 'asteroide'], bennu: ['101955', 'Bennu', 'asteroide'],
  ryugu: ['162173', 'Ryugu', 'asteroide'], didimo: ['65803', 'Dídimo', 'asteroide'], faeton: ['3200', 'Faetón', 'asteroide'], itokawa: ['25143', 'Itokawa', 'asteroide'],
  pluton: ['134340', 'Plutón', 'enano'], eris: ['136199', 'Eris', 'enano'], haumea: ['136108', 'Haumea', 'enano'], makemake: ['136472', 'Makemake', 'enano'],
  sedna: ['90377', 'Sedna', 'asteroide'], quaoar: ['50000', 'Quaoar', 'asteroide'],
  // Los que pasan cerca en encuentros.json, para saber dónde están el resto del año.
  '2024-yr4': ['2024 YR4', '2024 YR4', 'asteroide'], '2026-tp128': ['2026 TP128', '2026 TP128', 'asteroide'], '2026-pc6': ['2026 PC6', '2026 PC6', 'asteroide'],
  '2026-jh2': ['2026 JH2', '2026 JH2', 'asteroide'], '1997-nc1': ['152637', '1997 NC1', 'asteroide'],
};

async function sbdb(busca) {
  const r = JSON.parse(await pide('https://ssd-api.jpl.nasa.gov/sbdb.api', { sstr: busca, 'full-prec': 'true', 'phys-par': 'true' }));
  if (!r.object) throw new Error('SBDB no reconoce ' + busca);
  return r;
}

// Elementos osculadores alrededor del Sol en las fechas pedidas.
async function elementos(cmd, fechas) {
  const t = await horizons({
    COMMAND: `'${cmd}'`, CENTER: "'500@10'", EPHEM_TYPE: 'ELEMENTS', OUT_UNITS: 'AU-D', TP_TYPE: 'ABSOLUTE',
    TLIST: fechas.map(f => `'${f}'`).join(' '), TLIST_TYPE: 'JD',
  });
  return filas(t, cmd).map(c => ({ epoca: +c[0], e: +c[2], q: +c[3], i: +c[4], nodo: +c[5], peri: +c[6], tp: +c[7], n: +c[8] }));
}

const K = 0.01720209895;            // constante de Gauss: la raíz de la masa del Sol en ua y días

// Posición en una cónica con variables universales: la misma cuenta sirve para elipse, parábola e hipérbola.
function conica({ e, q, i, nodo, peri, tp }, jd) {
  const mu = K * K, beta = mu * (1 - e) / q;
  let dt = jd - tp;
  if (e < 1) { const per = 2 * Math.PI * mu / beta ** 1.5; dt -= per * Math.round(dt / per); }
  const g = s => { // funciones G de Stumpff
    const z = beta * s * s;
    if (Math.abs(z) < 1e-3) return [1 - z / 2 + z * z / 24, s * (1 - z / 6 + z * z / 120), s * s * (0.5 - z / 24 + z * z / 720), s ** 3 * (1 / 6 - z / 120 + z * z / 5040)];
    const w = Math.sqrt(Math.abs(beta)), x = w * s;
    const [c, n] = beta > 0 ? [Math.cos(x), Math.sin(x)] : [Math.cosh(x), Math.sinh(x)];
    return [c, n / w, (1 - c) / beta, (s - n / w) / beta];
  };
  // t(s) siempre crece: se encierra la raíz y se afina con Newton.
  let lo = 0, hi = 1; const T = Math.abs(dt), tiempo = s => { const x = g(s); return q * x[1] + mu * x[3]; };
  while (tiempo(hi) < T) { lo = hi; hi *= 2; }
  let s = (lo + hi) / 2;
  for (let k = 0; k < 60; k++) {
    const x = g(s), err = q * x[1] + mu * x[3] - T;
    if (err > 0) hi = s; else lo = s;
    let n = s - err / (q * x[0] + mu * x[2]);
    if (!(n > lo && n < hi)) n = (lo + hi) / 2;
    if (Math.abs(n - s) < 1e-13 * (1 + s)) break;
    s = n;
  }
  const x = g(s), X = q - mu * x[2], Y = Math.sign(dt) * Math.sqrt(mu * q * (1 + e)) * x[1];
  const cw = Math.cos(peri * G), sw = Math.sin(peri * G), co = Math.cos(nodo * G), so = Math.sin(nodo * G), ci = Math.cos(i * G), si = Math.sin(i * G);
  return [X * (co * cw - so * sw * ci) - Y * (co * sw + so * cw * ci), X * (so * cw + co * sw * ci) + Y * (co * cw * ci - so * sw), X * sw * si + Y * cw * si];
}

const guardaOrbita = o => ({ e: redondea(o.e, 7), q: redondea(o.q, 7), i: redondea(o.i, 5), nodo: redondea(grados360(o.nodo), 5), peri: redondea(grados360(o.peri), 5), tp: redondea(o.tp, 4), epoca: redondea(o.epoca, 2) });
const comoLista = (desde, o) => { const g = guardaOrbita(o); return [redondea(desde, 1), g.tp, g.e, g.q, g.i, g.nodo, g.peri]; };
const queOrbita = (c, jd) => {
  const o = (c.orbitas || []).filter(x => x[0] <= jd).at(-1) || c.orbitas?.[0];
  return o ? { tp: o[1], e: o[2], q: o[3], i: o[4], nodo: o[5], peri: o[6] } : c;
};

// Horizons guarda una solución por cada vez que un cometa regresó. Se usa la de la época más cercana a la fecha.
async function solucion(cometa, jd) {
  const t = await horizons({ COMMAND: `'DES=${cometa};'`, MAKE_EPHEM: 'NO', OBJ_DATA: 'YES' });
  const todas = [...t.matchAll(/^\s+(9\d{7})\s+(-?\d+)\s/gm)].map(m => [m[1], +m[2]]);
  if (!todas.length) return `DES=${cometa};`;
  const a = 2000 + (jd - J2000) / 365.25;
  return todas.reduce((x, y) => Math.abs(y[1] - a) <= Math.abs(x[1] - a) ? y : x)[0] + ';';
}

// A estos algo les cambia el camino: la Tierra al pasar cerca, o el gas que suelta ʻOumuamua. Llevan una órbita
// para antes y otra para después: [código, día del cambio, época de la primera, época de la segunda].
const CAMBIAN = {
  apophis: ['99942;', 2462240.4, 2461041.5, 2462441.5], '2026-tp128': ['DES=2026 TP128;', 2461329.1, 2461300.5, 2461404.5], '2026-pc6': ['DES=2026 PC6;', 2461264.5, 2461200.5, 2461404.5],
  '2026-jh2': ['DES=2026 JH2;', 2461179.4, 2461100.5, 2461404.5], '1997-nc1': ['152637;', 2461218.5, 2461150.5, 2461404.5], oumuamua: ['DES=1I;', 2458050.5, 2458006, 2458120.5],
};
const dobles = async id => { const [cmd, dia, a, b] = CAMBIAN[id], [antes] = await elementos(cmd, [a]), [despues] = await elementos(cmd, [b]); return [antes, [comoLista(INICIO, antes), comoLista(dia, despues)]]; };
// Solo las órbitas dobles, sin volver a pedir todo lo demás.
async function cambios() {
  const c = JSON.parse(readFileSync(join(DATOS, 'cuerpos.json'), 'utf8'));
  for (const id of Object.keys(CAMBIAN)) { const [base, orbitas] = await dobles(id); Object.assign(c[id], guardaOrbita(base), { orbitas }); console.log(' ', id, JSON.stringify(orbitas)); }
  guarda('cuerpos.json', porRenglon(c));
}

async function cuerpos() {
  console.log('Cuerpos: error de la cónica contra Horizons');
  const sale = {};
  for (const [id, [busca, n, tipo, regresa]] of Object.entries(CUERPOS)) {
    const s = await sbdb(busca), el = Object.fromEntries(s.orbit.elements.map(x => [x.name, +x.value])), fis = Object.fromEntries((s.phys_par || []).map(x => [x.name, x.value]));
    const des = s.object.prefix && !/^\d/.test(s.object.des) ? `${s.object.prefix}/${s.object.des}` : s.object.des;
    const cmd = /^[CDPA]\/|^\d{4} /.test(des) || /^\d+[PI]$/.test(s.object.des) ? `DES=${s.object.des};` : `${s.object.des};`;
    let base = { e: el.e, q: el.q, i: el.i, nodo: el.om, peri: el.w, tp: el.tp, epoca: +s.orbit.epoch };
    const c = { n, des, tipo };
    let pasos, orbitas;
    if (tipo !== 'asteroide' && tipo !== 'enano' && id !== 'shoemaker-levy-9') {
      // Un cometa se ve cerca del Sol: se usa la órbita de esos días, no la de cuando estaba lejos.
      const en = regresa ? j => solucion(des, j) : () => cmd;
      const enPaso = async tp => { let o; for (let k = 0; k < 3; k++) { [o] = await elementos(await en(tp), [redondea(o ? o.tp : tp, 1)]); if (Math.abs(o.tp - o.epoca) < 1) break; } return o; };
      if (regresa) {
        const per = 360 / (K * (1 - base.e) ** 1.5 / base.q ** 1.5 / G), lista = [];
        // Se camina de paso en paso, hacia atrás y hacia adelante, entre 1900 y 2100.
        for (const lado of [-1, 1]) {
          let o = lado < 0 ? await enPaso(base.tp) : lista[0];
          if (lado < 0) lista.push(o);
          for (;;) {
            const p = 360 / (K * (1 - o.e) ** 1.5 / o.q ** 1.5 / G), jd = o.tp + lado * p;
            if (jd < 2415020.5 - 400 || jd > 2488069.5 + 400) break;
            let s;
            try { s = await enPaso(jd); } catch (e) { console.log(`    ${id}: sin datos cerca de ${Math.round(jd)} (${e.message.slice(-160)})`); break; }
            if (Math.abs(s.tp - o.tp) < p / 2) break;
            o = s; lista.push(o);
          }
        }
        lista.sort((a, b) => a.tp - b.tp);
        const dentro = lista.filter(o => o.tp > 2415020.5 && o.tp < 2488069.5);
        pasos = dentro.map(o => redondea(o.tp, 2));
        orbitas = dentro.map((o, k) => comoLista(k ? (o.tp + dentro[k - 1].tp) / 2 : o.tp - per / 2, o));
        base = dentro.filter(o => o.tp < HOY + 365).at(-1) || dentro[0];
      } else base = await enPaso(base.tp);
    }
    // Si la ficha de SBDB es de hace años (Bennu, 2011), se pide la órbita de hoy.
    if (/asteroide|enano/.test(tipo) && Math.abs(base.epoca - HOY) > 730) [base] = await elementos(cmd, [2461200.5]);
    if (CAMBIAN[id]) [base, orbitas] = await dobles(id);
    Object.assign(c, guardaOrbita(base), { km: fis.diameter ? +fis.diameter : null, H: fis.H ? +fis.H : null, rot: fis.rot_per ? +fis.rot_per : null });
    // Brillo total del cometa con todo y cabellera: M1 + 5 log(distancia) + K1 log(distancia al Sol).
    if (fis.M1) { c.M1 = +fis.M1; c.K1 = +(fis.K1 || 10); }
    if (pasos) c.pasos = pasos;
    if (orbitas) c.orbitas = orbitas;
    sale[id] = c;
    // Qué tanto se aparta de Horizons, alrededor del perihelio y a lo largo de los años.
    const mide = async (fechas, modo) => {
      let peor = 0, lista = [];
      for (const j of fechas) {
        let v; try { [v] = await enFechas(regresa ? await solucion(des, c.tp) : cmd, 10, [j]); } catch { continue; }
        const p = modo(j), d = separa(p, v), g = angulo(p, v.slice(1, 4));
        lista.push(`${Math.round((j - J2000) / 365.25 + 2000)}: ${d.toFixed(4)} ua, ${g.toFixed(2)}°`); peor = Math.max(peor, d);
      }
      return lista.join(' | ');
    };
    const fechas = c.tipo === 'cometa' || c.tipo === 'interestelar' ? [c.tp - 150, c.tp + 150] : [2433282.5, 2447892.5, 2461404.5, 2469807.5];
    console.log(`  ${id} (${des}) q ${c.q} e ${c.e} tp ${c.tp} · ${await mide(fechas.map(x => redondea(x, 1)), j => conica(queOrbita(c, j), j))}`);
  }
  guarda('cuerpos.json', porRenglon(sale));
}

// ───────────── 5. Nube de asteroides ─────────────

async function lista(campos) {
  const r = JSON.parse(await pide('https://ssd-api.jpl.nasa.gov/sbdb_query.api', { fields: 'spkid,full_name,epoch,e,a,i,om,w,ma,H', 'full-prec': 'true', sort: 'H', ...campos }));
  if (!r.data) throw new Error('sbdb_query: ' + JSON.stringify(r).slice(0, 300));
  return r.data.map(f => { const [spkid, nombre, epoca, e, a, i, om, w, ma, H] = f; return { spkid, nombre: nombre.trim(), epoca: +epoca, e: +e, a: +a, i: +i, om: +om, w: +w, ma: +ma, H: +H }; });
}

async function asteroides() {
  console.log('Asteroides');
  // Los que ya tienen ficha propia no se repiten en la nube.
  const conFicha = new Set();
  for (const [busca] of Object.values(CUERPOS)) conFicha.add((await sbdb(busca)).object.spkid);
  // Solo los que tienen brillo medido. Los transneptunianos muy lejanos se quedan fuera: con ellos, el rango de `a`
  // sería tan ancho que en 16 bits se borrarían los huecos del cinturón.
  const conBrillo = JSON.stringify({ AND: ['H|DF'] }), cota = JSON.stringify({ AND: ['H|DF', 'a|LT|90'] });
  const pedidos = {
    cinturon: [5000, { 'sb-class': 'IMB,MBA,OMB', 'sb-kind': 'a', 'sb-cdata': conBrillo }],
    troyanos: [900, { 'sb-class': 'TJN', 'sb-kind': 'a', 'sb-cdata': conBrillo }],
    kuiper: [1200, { 'sb-class': 'TNO', 'sb-kind': 'a', 'sb-cdata': cota }],
    cercanos: [500, { 'sb-group': 'neo', 'sb-kind': 'a', 'sb-cdata': conBrillo }],
  };
  const todos = [], grupos = {};
  for (const [g, [cuantos, campos]] of Object.entries(pedidos)) {
    const r = (await lista({ ...campos, limit: String(cuantos + 40) })).filter(x => !conFicha.has(x.spkid)).slice(0, cuantos);
    // Las épocas casi siempre coinciden; la anomalía media de las demás se lleva a la fecha común.
    grupos[g] = [todos.length, todos.length + r.length];
    todos.push(...r);
    console.log(`  ${g}: ${r.length}, H de ${r[0].H} (${r[0].nombre}) a ${r.at(-1).H}`);
  }
  const cuenta = {}; for (const x of todos) cuenta[x.epoca] = (cuenta[x.epoca] || 0) + 1;
  const comun = +Object.entries(cuenta).sort((a, b) => b[1] - a[1])[0][0];
  const valores = todos.map(x => [x.a, x.e, x.i, grados360(x.om), grados360(x.w), grados360(x.ma + K / x.a ** 1.5 / G * (comun - x.epoca))]);
  const rangos = [0, 1, 2].map(k => [redondea(Math.min(...valores.map(v => v[k])) - 5e-4, 3), redondea(Math.max(...valores.map(v => v[k])) + 5e-4, 3)]).concat([[0, 360], [0, 360], [0, 360]]);
  const u = Buffer.alloc(valores.length * 12);
  valores.forEach((v, k) => v.forEach((x, m) => u.writeUInt16LE(Math.max(0, Math.min(65535, Math.round((x - rangos[m][0]) / (rangos[m][1] - rangos[m][0]) * 65535))), k * 12 + m * 2)));
  console.log(`  época común ${comun} (${cuenta[comun]} de ${todos.length} ya venían en ella); la más vieja, ${Math.min(...todos.map(x => x.epoca))}`);
  guarda('asteroides.json', { n: todos.length, campos: 'a,e,i,nodo,peri,m', epoca: comun, rangos, grupos, b64: u.toString('base64') });
}

// ───────────── 6. Estrellas ─────────────

const NOMBRES = {
  32349: 'Sirio', 30438: 'Canopo', 71683: 'Alfa Centauri', 69673: 'Arturo', 91262: 'Vega', 24608: 'Capella', 24436: 'Rigel', 37279: 'Proción', 7588: 'Achernar', 27989: 'Betelgeuse',
  68702: 'Hadar', 97649: 'Altair', 60718: 'Ácrux', 21421: 'Aldebarán', 80763: 'Antares', 65474: 'Espiga', 37826: 'Pólux', 113368: 'Fomalhaut', 102098: 'Deneb', 62434: 'Mimosa',
  49669: 'Régulo', 33579: 'Adhara', 36850: 'Cástor', 61084: 'Gacrux', 85927: 'Shaula', 25336: 'Bellatrix', 25428: 'Elnath', 26311: 'Alnilam', 26727: 'Alnitak', 25930: 'Mintaka',
  27366: 'Saiph', 62956: 'Alioth', 54061: 'Dubhe', 53910: 'Merak', 67301: 'Alkaid', 65378: 'Mizar', 11767: 'Polar', 46390: 'Alfard', 57632: 'Denébola', 14576: 'Algol',
  9884: 'Hamal', 95947: 'Albireo', 17702: 'Alcíone (Pléyades)',
};

// El archivo HEASARC de la NASA guarda una copia del catálogo Hipparcos y contesta en VOTable binario.
async function hipparcos(campos, donde) {
  const x = await pide('https://heasarc.gsfc.nasa.gov/xamin/vo/tap/sync', { REQUEST: 'doQuery', LANG: 'ADQL', MAXREC: 20000, QUERY: `SELECT ${campos.join(',')} FROM hipparcos WHERE ${donde}` });
  const tipos = [...x.matchAll(/<FIELD[^>]*>/g)].map(([f]) => [/ name="([^"]+)"/.exec(f)[1], /datatype="([^"]+)"/.exec(f)[1], /arraysize="([^"]+)"/.exec(f)?.[1]]);
  const d = Buffer.from(/<STREAM[^>]*>([^<]*)</.exec(x)[1].replace(/\s/g, ''), 'base64'), sale = [];
  for (let k = 0; k < d.length;) {
    const r = {};
    for (const [n, t, largo] of tipos) {
      if (t === 'char') { const m = largo === '*' ? d.readUInt32BE(k) : +(largo ?? 1); if (largo === '*') k += 4; r[n] = d.toString('latin1', k, k + m).trim(); k += m; }
      else { const [lee, m] = { double: ['readDoubleBE', 8], float: ['readFloatBE', 4], int: ['readInt32BE', 4], short: ['readInt16BE', 2], long: ['readBigInt64BE', 8] }[t]; r[n] = Number(d[lee](k)); k += m; }
    }
    sale.push(r);
  }
  return sale;
}

async function estrellas() {
  console.log('Estrellas');
  const crudas = await hipparcos(['hip_number', 'ra', 'dec', 'vmag', 'bv_color'], 'vmag < 6.3');
  const e = crudas.filter(c => Number.isFinite(c.ra) && Number.isFinite(c.vmag)).map(c => ({ hip: +c.hip_number, ra: c.ra, dec: c.dec, v: redondea(c.vmag, 2), bv: Number.isFinite(c.bv_color) ? c.bv_color : 0.6 })).sort((a, b) => a.v - b.v);
  const u = Buffer.alloc(e.length * 8), corta = x => Math.max(0, Math.min(65535, Math.round(x)));
  e.forEach((s, k) => [s.ra * 65535 / 360, (s.dec + 90) * 65535 / 180, s.v * 1000 + 2000, (s.bv + 0.5) * 10000].forEach((x, m) => u.writeUInt16LE(corta(x), k * 8 + m * 2)));
  const nombres = Object.entries(NOMBRES).map(([hip, n]) => { const s = e.find(x => x.hip === +hip); if (!s) console.log('  falta', n); return s && { ...s, n }; }).filter(Boolean).sort((a, b) => a.v - b.v);
  console.log(`  ${crudas.length} renglones, ${e.length} con posición, ${crudas.filter(c => !Number.isFinite(c.bv_color)).length} sin color; de ${e[0].v} a ${e.at(-1).v}`);
  console.log('  ' + nombres.map(s => `${s.n} ${s.v}`).join(', '));
  // Las vecinas del Sol que dibuja la sala, para comprobar dónde las pone src/lugares.js.
  const cerca = await hipparcos(['hip_number', 'ra', 'dec', 'vmag', 'parallax'], 'hip_number IN (70890, 71683, 87937, 32349)');
  for (const c of cerca) console.log(`  HIP ${c.hip_number}: ${redondea(c.ra, 4)} ${redondea(c.dec, 4)}, ${redondea(3261.56 / c.parallax, 2)} años luz`);
  guarda('estrellas.json', { n: e.length, nombres: nombres.map(s => [redondea(s.ra, 2), redondea(s.dec, 2), s.n]), b64: u.toString('base64') });
}

// ───────────── 7. Planetas para comprobar ─────────────

async function planetas() {
  console.log('Planetas de prueba');
  // Dos eclipses totales de Sol (11 de julio de 1991 y 12 de agosto de 2026), en TDB, y fechas sueltas.
  const fechas = [jdDe(1900, 1, 1), jdDe(1925, 6, 15), jdDe(1950, 1, 1), jdDe(1969, 7, 20), jdDe(1986, 2, 9), jdDe(1991, 7, 11, 19, 6, 58.184), jdDe(2000, 1, 1, 12), jdDe(2012, 6, 6), jdDe(2026, 8, 12, 17, 46, 69.184), jdDe(2026, 12, 30), jdDe(2050, 3, 20), jdDe(2099, 12, 31)].map(x => redondea(x, 6));
  const sale = {};
  for (const [id, num] of Object.entries(PLANETAS)) sale[id] = (await enFechas(num, 10, fechas)).map(f => [f[0], ...f.slice(1, 4).map(x => redondea(x, 7))]);
  sale.luna = (await enFechas(301, 399, fechas)).map(f => [f[0], ...f.slice(1, 4).map(x => redondea(x, 9))]);
  guarda('planetas-prueba.json', porRenglon(sale));
}

// ───────────── 8. Rotación ─────────────

// Informe del grupo de trabajo de la IAU (WGCCRE 2015), tablas 1, 2 y 3:
// B. A. Archinal y otros (2018), Celestial Mechanics and Dynamical Astronomy 130:22, doi.org/10.1007/s10569-017-9805-5
// La Luna sale del informe anterior (2009, tabla 2), porque el de 2015 ya no la incluye, y va sin sus vaivenes de 18.6 años.
// La Tierra tampoco viene: se usa el ángulo de rotación del IERS (Conventions 2010, ecuación 5.15).
//
// [ra, por siglo, dec, por siglo, W, por día, términos lentos]. Cada término lento es [ángulo, por siglo, sen en ra, cos en dec, sen en W].
// Solo van los que tardan más de 30 años en dar una vuelta; los rápidos se dejan fuera porque aquí el giro es una recta.
const J4 = [355.80, 1191.3], J5 = [119.90, 262.1], J6 = [229.80, 64.3], S5 = [316.45, 506.2], S6 = [345.20, -1016.3], N = [357.85, 52.316], N7 = 177.85;
const ROTACION = {
  sol: [286.13, 0, 63.87, 0, 84.176, 14.1844],
  mercurio: [281.0103, -0.0328, 61.4155, -0.0049, 329.5988, 6.1385108],
  venus: [272.76, 0, 67.16, 0, 160.20, -1.4813688],
  marte: [317.269202, -0.10927547, 54.432516, -0.05827105, 176.049863, 350.891982443297, [[79.398797, 0.5042615, 0.419057, 0, 0], [166.325722, 0.5042615, 0, 1.591274, 0], [95.391654, 0.5042615, 0, 0, 0.584542]]],
  jupiter: [268.056595, -0.006499, 64.495303, 0.002413, 284.95, 870.536],
  saturno: [40.589, -0.036, 83.537, -0.004, 38.90, 810.7939024],
  urano: [257.311, 0, -15.175, 0, 203.81, -501.1600928],
  neptuno: [299.36, 0, 43.46, 0, 249.978, 541.1397757, [[...N, 0.70, -0.51, -0.48]]],
  pluton: [132.993, 0, -6.163, 0, 302.695, 56.3625225],
  ceres: [291.418, 0, 66.764, 0, 170.650, 952.1532],
  luna: [269.9949, 0.0031, 66.5392, 0.0130, 38.3213, 13.17635815],
  fobos: [317.67071657, -0.10844326, 52.88627266, -0.06134706, 34.9964842535, 1128.84475928, [], 12.72192797],
  deimos: [316.65705808, -0.10518014, 53.50992033, -0.05979094, 79.39932954, 285.16188899, [[121.46893664, 660.22803474, 3.09217726, 1.83936004, -2.73954829], [231.05028581, 660.9912354, 0.22980637, 0.1432532, -0.39968606]]],
  io: [268.05, -0.009, 64.50, 0.003, 200.39, 203.4889538, [[...J4, 0.024, 0.011, -0.022]]],
  europa: [268.08, -0.009, 64.51, 0.003, 36.022, 101.3747235, [[...J4, 1.086, 0.468, -0.980], [...J5, 0.060, 0.026, -0.054], [...J6, 0.015, 0.007, -0.014]]],
  ganimedes: [268.20, -0.009, 64.57, 0.003, 44.064, 50.3176081, [[...J4, -0.037, -0.016, 0.033], [...J5, 0.431, 0.186, -0.389], [...J6, 0.091, 0.039, -0.082]]],
  calisto: [268.72, -0.009, 64.83, 0.003, 259.51, 21.5710715, [[...J5, -0.068, -0.029, 0.061], [...J6, 0.590, 0.254, -0.533]]],
  mimas: [40.66, -0.036, 83.52, -0.004, 333.46, 381.994555, [[...S5, 0, 0, -44.85]]],
  encelado: [40.66, -0.036, 83.52, -0.004, 6.32, 262.7318996],
  tetis: [40.66, -0.036, 83.52, -0.004, 8.95, 190.6979085, [[...S5, 0, 0, 2.23]]],
  dione: [40.66, -0.036, 83.52, -0.004, 357.6, 131.5349316],
  rea: [40.38, -0.036, 83.55, -0.004, 235.16, 79.6900478, [[...S6, 3.10, -0.35, -3.08]]],
  titan: [39.4827, 0, 83.4279, 0, 186.5855, 22.5769768],
  japeto: [318.16, -3.949, 75.03, -1.143, 355.2, 4.5379572],
  miranda: [257.43, 0, -15.08, 0, 30.70, -254.6906892],
  ariel: [257.43, 0, -15.10, 0, 156.22, -142.8356681, [[304.01, -51.94, 0.29, 0.28, 0.08]]],
  umbriel: [257.43, 0, -15.10, 0, 108.05, -86.8688923, [[308.71, -93.17, 0.21, 0.2, 0.06]]],
  titania: [257.43, 0, -15.10, 0, 77.74, -41.3514316, [[340.82, -75.32, 0.29, 0.28, 0.08]]],
  oberon: [257.43, 0, -15.10, 0, 6.77, -26.7394932, [[259.14, -504.81, 0.16, 0.16, 0.04]]],
  triton: [299.36, 0, 41.17, 0, 296.53, -61.2572637, [[-32.35, 22.55, 22.25], [-6.28, 2.10, 6.73], [-2.08, 0.55, 2.05], [-0.74, 0.16, 0.74], [-0.28, 0.05, 0.28], [-0.11, 0.02, 0.11], [-0.07, 0.01, 0.05], [-0.02, 0, 0.02], [-0.01, 0, 0.01]].map((c, k) => [N7 * (k + 1), N[1] * (k + 1), ...c])],
  caronte: [132.993, 0, -6.163, 0, 122.695, 56.3625225],
};

function rotacion() {
  console.log('Rotación');
  const sale = {}, d0 = EPOCA - J2000;
  for (const [id, [ra, rat, dec, dect, w0, w1, lentos = [], cuad = 0]] of Object.entries(ROTACION)) {
    // Todo se evalúa el 1 de enero de 2026: el polo queda fijo ahí y W es la recta tangente en esa fecha.
    const T = d0 / 36525, W = x => lentos.reduce((s, [a, b, , , c]) => s + c * Math.sin((a + b * x) * G), cuad * x * x);
    const ritmo = w1 + (W(T + 0.001) - W(T - 0.001)) / 0.002 / 36525;
    sale[id] = {
      ra: redondea(grados360(ra + rat * T + lentos.reduce((s, [a, b, c]) => s + c * Math.sin((a + b * T) * G), 0)), 3),
      dec: redondea(dec + dect * T + lentos.reduce((s, [a, b, , c]) => s + c * Math.cos((a + b * T) * G), 0), 3),
      w1: redondea(ritmo, 7),
    };
    sale[id].w0 = redondea(grados360(w0 + w1 * d0 + W(T) - sale[id].w1 * d0), 3);
  }
  // Tierra: ángulo de rotación del IERS, con 69.184 s entre el tiempo de las efemérides y el de los relojes, y el polo de 2026.
  const T = d0 / 36525, w1 = 360 * 1.00273781191135448, ra = -0.641 * T;
  sale.tierra = { ra: redondea(grados360(ra), 3), dec: redondea(90 - 0.557 * T, 3), w0: redondea(grados360(360 * 0.7790572732640 - w1 * 69.184 / 86400 - 90 - ra), 3), w1: redondea(w1, 7) };
  // Comprobación: las lunas le dan siempre la misma cara a su planeta, así que el planeta debe quedar cerca de su meridiano cero.
  if (existsSync(join(DATOS, 'lunas.json'))) {
    const L = JSON.parse(readFileSync(join(DATOS, 'lunas.json'), 'utf8')), e = 23.4392911 * G;
    const aEcl = (r, d) => { const x = Math.cos(d * G) * Math.cos(r * G), y = Math.cos(d * G) * Math.sin(r * G), z = Math.sin(d * G); return [x, y * Math.cos(e) + z * Math.sin(e), z * Math.cos(e) - y * Math.sin(e)]; };
    const renglones = [];
    for (const [id, l] of Object.entries(L)) {
      const r = sale[id], z = aEcl(r.ra, r.dec), n = aEcl(r.ra + 90, 0), m = cruz(z, n), lon = [];
      for (let jd = 2451545; jd < 2466155; jd += 61.7) {
        const dt = jd - l.jd, fijos = [l.e, l.i, l.nodo, l.peri, l.m, l.n, l.pn || 0, l.pp || 0], u = direccion(l.osc ? conOscilacion(fijos, l.osc, dt) : fijos, dt).map(x => -x);
        lon.push(grados180(Math.atan2(punto(u, m), punto(u, n)) / G - r.w0 - r.w1 * (jd - J2000)));
      }
      renglones.push(`${id} ${Math.min(...lon).toFixed(1)}…${Math.max(...lon).toFixed(1)}`);
    }
    console.log('  longitud del planeta visto desde cada luna, 2000-2040 (debe rondar 0°): ' + renglones.join(', '));
  }
  guarda('rotacion.json', porRenglon(sale));
}

// ───────────── Muestras para la prueba ─────────────

// Pide a Horizons posiciones en fechas que no son nodos y las escribe dentro de pruebas/efemerides.mjs.
async function muestras() {
  const m = { lunas: [], cuerpos: [], naves: [], encuentros: [], nube: [] };
  const corto = (v, d = 7) => v.slice(1, 4).map(x => cifras(x, d));
  const lee = n => JSON.parse(readFileSync(join(DATOS, n), 'utf8'));
  for (const [id, [de, num]] of Object.entries(LUNAS))
    for (const v of await enFechas(num, CENTRO[de], [2447000.3, 2464000.7])) m.lunas.push([id, v[0], ...corto(v)]);
  const C = lee('cuerpos.json');
  for (const [id, c] of Object.entries(C)) {
    if (id === 'shoemaker-levy-9') continue;
    const num = /^\d+$/.test(c.des), fechas = c.tipo === 'cometa' || c.tipo === 'interestelar' ? [c.tp - 60.3, c.tp + 90.7] : [HOY, HOY + 1000];
    const cmd = c.pasos ? await solucion(c.des, c.tp) : num ? `${c.des};` : `DES=${c.des.replace(/^[CDPA]\//, '')};`;
    for (const v of await enFechas(cmd, 10, fechas.map(x => redondea(x, 1)))) m.cuerpos.push([id, v[0], ...corto(v)]);
  }
  const N = lee('naves.json');
  for (const [id, n] of Object.entries(N)) for (const [k, t] of n.tramos.entries()) {
    // A 37 % y 81 % de cada tramo alrededor del Sol, y cerca del punto más próximo en los sobrevuelos.
    const a = t.t[0], b = t.t.at(-1), min = t.t.reduce((x, _, j) => Math.hypot(...t.p.slice(j * 3, j * 3 + 3)) < Math.hypot(...t.p.slice(x * 3, x * 3 + 3)) ? j : x, 0);
    const fechas = t.c === 'sol' || id === 'jwst' ? [a + (b - a) * 0.37, a + (b - a) * 0.81] : [Math.min(b - 0.1, t.t[min] + 0.073)];
    for (const v of await enFechas(n.h, CENTRO[t.c] || 301, fechas.map(x => redondea(x, 3)))) m.naves.push([id, k, v[0], ...corto(v)]);
  }
  for (const [id, [cmd, c]] of Object.entries(ENCUENTROS)) {
    const t = lee('encuentros.json')[id], [v] = await enFechas(cmd, CENTRO[c], [redondea(t.t[0] + (t.t.at(-1) - t.t[0]) * 0.47, 3)]);
    m.encuentros.push([id, v[0], ...corto(v)]);
  }
  // De la nube: el más brillante de cada grupo (Vesta tiene ficha propia, así que en el cinturón es otro).
  const A = lee('asteroides.json');
  for (const [g, des] of [['troyanos', '624'], ['cercanos', '1036']]) for (const v of await enFechas(des + ';', 10, [A.epoca, HOY])) m.nube.push([A.grupos[g][0], v[0], ...corto(v)]);
  const prueba = join(DATOS, '..', 'pruebas', 'efemerides.mjs'), texto = readFileSync(prueba, 'utf8');
  const bloque = Object.entries(m).map(([k, v]) => `  ${k}: [\n${v.map(x => '    ' + JSON.stringify(x)).join(',\n')},\n  ],`).join('\n');
  writeFileSync(prueba, texto.replace(/(\/\/ <muestras>\n)[^]*(\/\/ <\/muestras>)/, (_, a, b) => `${a}const MUESTRAS = {\n${bloque}\n};\n${b}`));
  console.log('Muestras:', Object.entries(m).map(([k, v]) => `${k} ${v.length}`).join(', '));
}

// ───────────── Reparto ─────────────

const TAREAS = { lunas, cuerpos, cambios, naves, encuentros, asteroides, estrellas, planetas, rotacion, muestras };
for (const t of pedidas.length ? pedidas : Object.keys(TAREAS)) await TAREAS[t]();
