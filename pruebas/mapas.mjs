// Los mapas de los mundos: están todos, dicen de dónde salieron y cada lugar con nombre cae donde debe en la foto.
import fs from 'node:fs'
import { abre, assert, deSrc, dice, espera } from './base.mjs'
const { MAPAS, LUGARES } = await deSrc("export { MAPAS } from './mapas.js';export { LUGARES } from './lugares.js'"), quejas = [], exige = (ok, que) => { if (!ok) quejas.push(que) }
const hay = fs.readdirSync('docs/mapas').map((f) => f.replace('.js', '')).sort(); assert.deepEqual(hay, Object.keys(MAPAS).sort(), 'los mapas de docs no son los de src/mapas.js')
const lista = JSON.parse(fs.readFileSync('taller/mapas.json')); for (const id of hay) { const x = lista.filter((y) => y.id === id); exige(x.length && x.every((y) => /^https:/.test(y.pagina) && y.licencia), `${id}: falta su origen o su licencia en taller/mapas.json`); exige(x.some((y) => y.pagina === MAPAS[id].fuente[1]), `${id}: la ficha enlaza otra página que la lista de origen`) }
const s = await abre('', { w: 900, h: 640, q: '?nivel=1', quieto: true })
try {
  // Qué se debe ver en cada lugar, comparado con lo que tiene alrededor. Si el mapa se corre o se voltea, esto lo nota.
  const ve = { 'Cráter Tycho': 'claro', 'Mar de las Crisis': 'oscuro', 'Mar de la Serenidad': 'oscuro', 'Cráter Copérnico': 'claro', 'Syrtis Major': 'oscuro', 'Gran Mancha Roja': 'rojo', 'Planicie Sputnik': 'claro', 'Región Belton': 'oscuro', 'Volcán Loki': 'oscuro', 'Volcán Pele': 'rojo', 'Cráter Pwyll': 'claro', 'Cráter Occator': 'claro', 'Región Galileo': 'oscuro', 'Cuenca Valhalla': 'claro' }
  const lee = await s.di(async ({ MAPAS, L }) => {
    const r = {}, faltan = [], rayas = []
    for (const id in MAPAS) {
      await new Promise((ok, no) => { const t = document.createElement('script'); t.src = `mapas/${id}.js`; t.onload = ok; t.onerror = no; document.head.append(t) }).catch(() => faltan.push(id)); const d = globalThis.MAPAS?.[id]; if (!d) { faltan.push(id); continue }
      const i = new Image(); i.src = d.color; await i.decode(); const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d'); x.drawImage(i, 0, 0, 1024, 512); const D = x.getImageData(0, 0, 1024, 512).data
      const fila = Array.from({ length: 512 }, (_, y) => { let s = 0; for (let w = 0; w < 1024; w += 4) s += D[(y * 1024 + w) * 4 + 1]; return s / 256 }); for (let y = 2; y < 510; y++) if (fila[y] < 0.55 * Math.min(fila[y - 2], fila[y + 2])) rayas.push(id + ' ' + y)
      const zona = (la, lo, de, a) => { const u = ((lo + 180 + (MAPAS[id].al ?? 0)) / 360) * 1024, v = ((90 - la) / 180) * 512, q = [0, 0, 0, 0], k = 1 / Math.max(0.2, Math.cos((la * Math.PI) / 180)); for (let y = -a; y <= a; y++) for (let w = -Math.ceil(a * k); w <= a * k; w++) { const l = Math.hypot(y, w / k); if (l < de || l > a) continue; const p = (Math.max(0, Math.min(511, Math.round(v + y))) * 1024 + ((Math.round(u + w) % 1024) + 1024) % 1024) * 4; for (let m = 0; m < 3; m++) q[m] += D[p + m]; q[3]++ } return q.slice(0, 3).map((m) => m / q[3]) }
      for (const [w, la, lo, n, tam] of L) if (w === id) r[n] = [zona(la, lo, 0, tam), zona(la, lo, tam * 2.2, tam * 4.5)]
    }
    return { r, faltan, rayas }
  }, { MAPAS, L: LUGARES.filter((l) => ve[l[3]]).map((l) => [...l.slice(0, 4), { 'Volcán Loki': 7, 'Región Belton': 17, 'Cráter Occator': 2, 'Cráter Copérnico': 3, 'Cráter Tycho': 3, 'Cráter Pwyll': 5, 'Volcán Pele': 38, 'Planicie Sputnik': 14, 'Región Galileo': 26, 'Mar de la Serenidad': 13 }[l[3]] ?? 10]) })
  assert.deepEqual(lee.faltan, [], 'no abren'); const luz = (c) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11
  // Ningún mapa trae un renglón negro de lado a lado.
  exige(!lee.rayas.length, 'renglones negros en ' + lee.rayas)
  for (const n in ve) { const x = lee.r[n]; if (!x) { quejas.push('no se midió ' + n); continue } const [a, b] = x, d = luz(a) - luz(b), rojo = a[0] / a[2] / (b[0] / b[2]); if (process.env.VER) console.log(n, ve[n], d.toFixed(1), rojo.toFixed(2)); exige(ve[n] === 'claro' ? d > 4 : ve[n] === 'oscuro' ? d < -4 : rojo > 1.15, `${n} debería verse ${ve[n]} y no se nota (brillo ${d.toFixed(1)}, rojo ${rojo.toFixed(2)}): el mapa está corrido`) }
  // En la sala: al visitar un mundo llega su foto, y su ficha dice de dónde es.
  for (const id of ['luna', 'jupiter', 'pluton']) { await s.haz('foco:' + id); await s.p.waitForFunction((id) => espacio.E.lista(id), { timeout: 9000 }, id).catch(() => quejas.push(`${id}: su mapa no llega`)); exige((await s.di(() => document.getElementById('ficha').innerHTML)).includes(MAPAS[id].fuente[1]), `${id}: la ficha no dice de dónde es su mapa`) }
  // La bruma de Titán se quita y se pone.
  const titan = () => s.di(async () => { await new Promise((r) => setTimeout(r, 900)); const { E } = espacio, gl = document.getElementById('lienzo').getContext('webgl2'); reloj.da(3, 40); const q = E.proyecta(espacio.donde('titan', E.S.j)), n = 60, b = new Uint8Array(n * n * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(Math.round(q.x * E.dpr) - n / 2, Math.round(E.tam[1] - q.y * E.dpr) - n / 2, n, n, gl.RGBA, gl.UNSIGNED_BYTE, b); let m = 0, v = 0; for (let k = 0; k < n * n; k++) m += b[k * 4 + 1]; m /= n * n; for (let k = 0; k < n * n; k++) v += Math.abs(b[k * 4 + 1] - m); return v / (n * n) })
  await s.haz('foco:titan'); const con = await titan(); await s.haz('bruma'); const sin = await titan(); exige(/Poner la bruma/.test(await s.di(() => document.getElementById('ficha').innerText)), 'el botón de Titán no cambia'); await s.haz('bruma'); await espera(200); const otra = await titan(); exige(sin > con * 1.6 && Math.abs(otra - con) < con * 0.5 + 1, `quitar la bruma de Titán no enseña el suelo (${con.toFixed(1)} → ${sin.toFixed(1)} → ${otra.toFixed(1)})`)
  assert.deepEqual(s.errores, [])
} finally { await s.cierra() }
// Si el mapa no llega, el mundo se queda con su dibujo y la sala sigue.
const f = await abre('', { w: 900, h: 640, q: '?nivel=0', quieto: true })
try {
  await f.di(() => { const a = document.head.append.bind(document.head); globalThis.fallas = 0; document.head.append = (n) => { if (/mapas\/(marte|titan)/.test(n.src ?? '')) { fallas++; n.src = 'mapas/no-existe.js' } a(n) } })
  await f.haz('foco:marte'); await f.p.waitForFunction(() => espacio.E.lista('marte'), { timeout: 12000 }).catch(() => quejas.push('sin su mapa, Marte se queda borroso'))
  exige((await f.di(() => fallas)) >= 2, 'el mapa de Marte no se volvió a pedir'); exige(/no llegó/.test(await f.di(() => document.getElementById('ficha').innerText)), 'sin su mapa, la ficha de Marte dice que está hecho con fotos')
  await f.haz('foco:titan'); await f.haz('bruma'); await f.p.waitForFunction(() => espacio.E.S.capas.bruma, { timeout: 12000 }).catch(() => quejas.push('sin su mapa, Titán se queda sin bruma')); exige(/Quitar la bruma/.test(await f.di(() => document.getElementById('ficha').innerText)), 'sin su mapa, el botón de Titán no regresa')
} finally { await f.cierra() }
dice(quejas, `${hay.length} mapas con su origen y 14 lugares donde deben; Titán con y sin bruma, y Marte sin su mapa`)
