// Los sucesos, de principio a fin: arrancan, pasan por su fecha, lo que se vino a ver se ve, y al salir el tiempo vuelve a hoy.
//   node pruebas/sucesos.mjs 0/4            una cuarta parte, en computadora
//   node pruebas/sucesos.mjs celular        todos, en celular y con movimiento reducido
//   node pruebas/sucesos.mjs apophis-2029   uno solo · VER=1 enseña las cuentas · FOTOS=carpeta guarda el momento clave
import fs from 'node:fs'
import { abre, assert, deSrc, dice, espera } from './base.mjs'
const args = process.argv.slice(2), movil = args.includes('celular'), parte = args.find((a) => /^\d+\/\d+$/.test(a))?.split('/').map(Number), solo = args.filter((a) => a !== 'celular' && !/^\d+\/\d+$/.test(a))
const { PUESTAS } = await deSrc("export { PUESTAS } from './puestas.js'"), TODOS = JSON.parse(fs.readFileSync('datos/sucesos.json'))
const L = TODOS.filter((s, i) => (solo.length ? solo.includes(s.id) : !parte || i % parte[1] === parte[0]))
// La fecha sale de los datos y se lee aquí aparte. Sin hora, es el mediodía de ese día. El impacto de Chicxulub no tiene fecha: se ve la Tierra de hoy.
const dia = (t) => { const m = Date.parse(/T/.test(t) ? t.replace('Z', ':00Z') : t + 'T12:00:00Z'); return m / 864e5 + 2440587.5 }
// Lo que además debe verse a la vez, cuando el suceso trata justo de eso.
const JUNTOS = { 'venus-jupiter-junio': ['venus', 'jupiter'], 'desfile-planetas-febrero': ['mercurio', 'venus', 'saturno'], 'hayabusa2-torifune': ['hayabusa2', 'torifune'], 'halley-1910': ['halley', 'tierra'], 'halley-1986': ['sol'], 'halley-2061': ['sol'], 'hale-bopp-1997': ['sol'], 'cometa-r3-panstarrs': ['sol'] }
// Lo que está más lejos del Sol también debe verse más lejos.
const LEJOS = { 'voyager-1-dia-luz': ['voyager-1', ['neptuno', 'eris', 'new-horizons', 'pioneer-10']] }
const caso = (s) => { const p = PUESTAS[s.id] ?? {}, g = p.bolido ?? p.choque, fijo = /^\d{4}-/.test(s.fecha); return { id: s.id, tipo: s.tipo, mira: s.mira, juntos: JUNTOS[s.id] ?? [], lejos: LEJOS[s.id], tormenta: !!p.nubes?.some((x) => x.hacia), j: fijo ? dia(s.fecha) : dia(p.j), fijo, momento: p.j ? dia(p.j) : dia(s.fecha), golpe: g && !g.alSol ? { en: g.en ?? 'tierra', la: g.la, lo: g.lo } : null } }

// Corre dentro de la página. Adelanta el reloj cuadro por cuadro y apunta qué se ve en cada uno.
async function mira(c) {
  const { E, V, donde } = espacio, { S } = E, G = Math.PI / 180, largo = (a) => Math.hypot(...a), menos = (a, b) => a.map((x, k) => x - b[k])
  const gl = document.getElementById('lienzo').getContext('webgl2'), caja = document.getElementById('ficha'), r0 = () => new Promise((r) => setTimeout(r, 0))
  espacio.ve('suceso/' + c.id); if (V.id !== c.id) return { nada: true }
  // La parte libre de la pantalla: lo que no cubren la cabecera, los botones, el reloj ni la ficha. Antes de medir, se da por terminado todo lo que se desliza.
  await r0(); for (const a of document.getAnimations()) try { a.finish() } catch { /* las que no acaban */ }
  const ocupa = ['#marca', '#nav', '#ajustes', '#cuando', '#mando', '#riel', '#reloj', '#ficha'].map((q) => document.querySelector(q)).filter((e) => e && !e.hidden && e.offsetWidth && getComputedStyle(e).visibility !== 'hidden').map((e) => e.getBoundingClientRect())
  const dentro = (q, m = 5) => q && q.x > 8 && q.x < innerWidth - 8 && q.y > 8 && q.y < innerHeight - 8 && !ocupa.some((z) => q.x > z.left - m && q.x < z.right + m && q.y > z.top - m && q.y < z.bottom + m) && q.x > m - 5 && q.x < innerWidth - m + 5
  const luz = (x, y, r) => { const n = Math.max(3, Math.min(60, Math.round(r * E.dpr))), W = 2 * n, b = new Uint8Array(W * W * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(Math.round(x * E.dpr) - n, E.tam[1] - Math.round(y * E.dpr) - n, W, W, gl.RGBA, gl.UNSIGNED_BYTE, b); let m = 0, claros = 0, a = [], o = 0, no = 0; for (let k = 0; k < W * W; k++) { const v = b[k * 4] * 0.3 + b[k * 4 + 1] * 0.59 + b[k * 4 + 2] * 0.11, l = largo([k % W - n + 0.5, Math.floor(k / W) - n + 0.5]) / E.dpr; m = Math.max(m, v); if (v > 26) claros++; if (l < 2.2) a.push(v); else if (l > 8 && l < 11) { o += v; no++ } } return [Math.round(m), claros / (W * W), Math.round(Math.max(Math.max(...a) - o / no, o / no - Math.min(...a))), Math.min(...a) / (o / no)] }
  const falta = () => {
    const f = [], m = S.mirador, quiere = new Set(S.activas); if (m) { if (typeof m.a === 'string') quiere.add(m.a) } else quiere.add(S.foco)
    if (c.mira !== m?.en && !(c.mira === 'sol' && S.activas.size)) quiere.add(c.mira); if (c.tipo === 'eclipse' && m && c.mira !== 'luna') quiere.add('luna'); for (const id of c.juntos) quiere.add(id)
    const det = {}
    for (const id of quiere) {
      const o = (S.L ?? []).find((x) => x.b.id === id); if (!o) { f.push(id + ' no está en la escena'); continue }
      const q = E.proyecta(o.p), rp = o.radio / o.d / E.pxAng / E.dpr
      if (!q) { f.push(id + ' queda detrás de la cámara'); continue }
      if (!dentro(q)) { f.push(`${id} ${q.x < 0 || q.y < 0 || q.x > innerWidth || q.y > innerHeight ? 'fuera de la pantalla' : 'tapado por un panel'} (${Math.round(q.x)}, ${Math.round(q.y)})`); continue }
      const tapa = S.L.find((x) => x !== o && x.d < o.d - o.radio && x.radio / x.d > 1.5 * o.radio / o.d && ((a) => largo([a[1] * o.r[2] - a[2] * o.r[1], a[2] * o.r[0] - a[0] * o.r[2], a[0] * o.r[1] - a[1] * o.r[0]]) / o.d)(x.r.map((v) => v / x.d)) < x.radio / x.d && x.r.reduce((s, v, k) => s + v * o.r[k], 0) > 0)
      if (tapa && !(c.tipo === 'eclipse')) { f.push(`${id} detrás de ${tapa.b.id}`); continue }
      const punto = rp < 5, [max, parte, salta, oscuro] = luz(q.x, q.y, punto ? 11 : Math.max(11, rp * 0.8)); det[id] = `${Math.round(q.x)},${Math.round(q.y)} r${rp.toFixed(1)} luz ${max}/${parte.toFixed(2)}${punto ? ' salta ' + salta : ''}`
      // Un punto se distingue si brilla distinto que lo que tiene alrededor.
      if (c.tipo === 'alineación' && c.mira === 'sol' && id !== 'sol') { if (oscuro > 0.5) f.push(`${id} debe verse negro frente al Sol y tiene el ${Math.round(oscuro * 100)} % de su brillo`) }
      else if (punto && salta < 14) f.push(`${id} no se distingue de lo que lo rodea (${salta} de 255)`)
      else if (max < 40 && c.golpe?.en === id) { /* de noche importa el destello, que se mide abajo */ }
      else if (max < 40) f.push(`${id} no se distingue del fondo (luz ${max} de 255)`); else if (rp > 40 && parte < 0.12) f.push(`${id} casi todo oscuro (${Math.round(parte * 100)} % con luz)`)
    }
    if (c.lejos) { const s = E.proyecta([0, 0, 0]), a = (id) => { const q = E.proyecta(donde(id, S.j)); return q && s ? Math.hypot(q.x - s.x, q.y - s.y) : 0 }, yo = a(c.lejos[0]); for (const id of c.lejos[1]) if (a(id) > yo) f.push(`${c.lejos[0]} se ve más cerca del Sol que ${id} (${Math.round(yo)} y ${Math.round(a(id))} px)`) }
    // En un tránsito y en un eclipse, ningún nombre se escribe encima de lo que se está viendo.
    if (m?.fijo) for (const b of document.querySelectorAll('#rotulos .ve')) { const z = b.getBoundingClientRect(); for (const id of quiere) { const o = S.L?.find((x) => x.b.id === id), q = o && E.proyecta(o.p); if (q && o.radio / o.d / E.pxAng / E.dpr < 12 && q.x > z.left - 1 && q.x < z.right + 1 && q.y > z.top - 1 && q.y < z.bottom + 1) f.push(`el nombre «${b.textContent}» tapa a ${id}`) } }
    if (c.golpe && !m) { const { en, la, lo } = c.golpe, M = E.ejes(en, S.j), v = [Math.cos(la * G) * Math.cos(lo * G), Math.cos(la * G) * Math.sin(lo * G), Math.sin(la * G)], n = [0, 1, 2].map((k) => M[0][k] * v[0] + M[1][k] * v[1] + M[2][k] * v[2]), p = donde(en, S.j).map((x, k) => x + n[k] * espacio.TODOS[en].radio), d = menos(E.cam.p, p), q = E.proyecta(p); det.golpe = q ? `${Math.round(q.x)},${Math.round(q.y)}` : 'atrás'; if (n.reduce((s, x, k) => s + x * d[k], 0) / largo(d) < 0.12) f.push('el golpe cae del otro lado del mundo'); else if (!dentro(q, 36)) f.push(`el golpe queda pegado a la orilla (${det.golpe})`); else { const [b] = luz(q.x, q.y, 60); if (b < 90) f.push(`el golpe no se ve (luz ${b} de 255)`) } }
    return { f, det }
  }
  // Cada vez que la fecha salta empieza otro acto. En cada uno se guarda el cuadro más cercano al momento del suceso.
  const actos = []; let n = 0, antes = null, error = 1e9, tapado = 0, foco = null, conT = 0, deT = 0, ultimo = null, brinco = 0
  while (!V.fin && n < 2600) {
    reloj.da(1, 50); n++; if (n % 250 === 0) await r0()
    if (V.saltando || S.velo > 0.4 || !V.id) continue
    if (!c.fijo || Math.abs(S.j - c.j) < error) error = c.fijo ? Math.abs(S.j - c.j) : 0
    const clave = S.mirador ? 'suelo' + S.mirador.a : S.foco, d = Math.abs(S.j - c.momento)
    if (antes === null || S.j < antes - 1e-9 || clave !== foco) actos.push({ de: S.j, d: 1e9 }); antes = S.j; foco = clave
    if (S.mirador) tapado = Math.max(tapado, S.tapado ?? 0)
    // Una tormenta va hacia la Tierra: la Tierra tiene que estar en pantalla mientras viaja.
    if (c.tormenta && S.foco === 'sol' && !E.vuelo && E.cam.d > 1) { deT++; if (dentro(E.proyecta(donde('tierra', S.j)))) conT++ }
    // En un tránsito el planeta cruza derecho: no brinca de un lado al otro.
    if (c.tipo === 'alineación' && c.mira === 'sol' && S.mirador) { const q = E.proyecta(donde(S.activas.values().next().value, S.j)); if (q && ultimo && V.avance > 0.02) brinco = Math.max(brinco, Math.hypot(q.x - ultimo.x, q.y - ultimo.y)); ultimo = q }
    const a = actos.at(-1); if (d < a.d - 1e-9 || (a.f?.length && d < a.d + 0.01 * Math.abs(S.j - a.de))) { const r = falta(); if (d < a.d - 1e-9 || !r.f.length) Object.assign(a, r, { j: S.j, avance: V.avance }); a.d = Math.min(a.d, d) }
  }
  // Cuenta el acto que pasa por el momento del suceso; si pasan dos, el que mejor lo enseña.
  const cerca = Math.min(...actos.map((a) => a.d)), sirven = actos.filter((a) => a.f && a.d < 1 && a.d < cerca * 2 + 0.02).reverse().sort((a, b) => a.f.length - b.f.length)
  return { n, error, conT: deT ? conT / deT : 1, brinco, fin: V.fin, tapado, actos: V.actos, mejor: sirven[0] ?? null, tramos: actos.length, titulo: caja.querySelector('h2')?.textContent, remoto: document.getElementById('fechaT').textContent }
}
const quejas = [], tarde = []; let peor = 0, vistos = 0
const s = await abre('', movil ? { w: 390, h: 844, movil: true, q: '?nivel=0', quieto: true, prisa: 0 } : { w: 1366, h: 768, q: '?nivel=0', prisa: 0 }), { p, di, errores, cierra, haz } = s
try {
  for (const x of L) {
    const c = caso(x), r = await di(mira, c), mal = [], di2 = (t) => mal.push(t)
    if (r.nada) { quejas.push(`${x.id}: no arranca`); continue }
    if (!r.fin) di2('no termina')
    if (!(r.error < 1)) di2(`no llega a su fecha: le faltan ${r.error.toFixed(1)} días`)
    if (r.titulo !== x.titulo) di2(`la ficha dice «${r.titulo}»`)
    if (x.tipo === 'eclipse' && x.mira === 'tierra' && !(r.tapado > (/anular/.test(x.id) ? 0.85 : 0.99))) di2(`la Luna solo tapa el ${(r.tapado * 100).toFixed(1)} % del Sol`)
    if (r.conT < 0.7) di2(`la Tierra solo se ve el ${Math.round(r.conT * 100)} % del tiempo en que la tormenta viaja hacia ella`)
    if (r.brinco > 40) di2(`el planeta brinca ${Math.round(r.brinco)} px de un cuadro a otro`)
    if (!r.mejor) di2('ningún acto pasa por su momento'); else for (const f of r.mejor.f) di2(f)
    peor = Math.max(peor, r.error); vistos++
    if (process.env.VER) console.log(x.id.padEnd(28), `${r.n} cuadros · ${r.actos} actos · error ${r.error.toFixed(3)} d ·`, r.mejor ? `al ${Math.round(r.mejor.avance * 100)} %` : '', JSON.stringify(r.mejor?.det ?? {}), r.tapado ? 'tapa ' + r.tapado.toFixed(3) : '')
    if (process.env.FOTOS && r.mejor) {
      // Se vuelve a ver hasta el mejor momento y ahí se toma la foto.
      await di(async (id, u) => { espacio.V.repite(); for (let n = 0; n < 2600 && !(espacio.V.avance >= u - 1e-6 && !espacio.V.saltando); n++) reloj.da(1, 50) }, x.id, r.mejor.avance); await espera(260); await di(() => reloj.da(1, 50)); await espera(60); await p.screenshot({ path: `${process.env.FOTOS}/${movil ? 'cel-' : ''}${x.id}.jpg`, type: 'jpeg', quality: 78 })
    }
    // Al cerrar el suceso, el tiempo regresa a este momento y sigue corriendo.
    await haz('cierra'); const vuelve = await di(() => { reloj.da(160, 40); const { S } = espacio.E; return [S.j - (Date.now() / 864e5 + 2440587.5), S.anda, espacio.V.id ?? null, S.dibujos?.length ?? 0, S.nubes.length, !!S.mirador] })
    if (Math.abs(vuelve[0]) > 0.02 || !vuelve[1]) tarde.push(x.id)
    if (vuelve[2] || vuelve[3] || vuelve[4] || vuelve[5]) di2('al salir quedó algo encendido: ' + JSON.stringify(vuelve))
    if (mal.length) quejas.push(`${x.id}: ${mal.join(' · ')}`)
  }
  if (tarde.length) quejas.push(`Al salir, el tiempo no vuelve a hoy (${tarde.length} de ${L.length}): ${tarde.slice(0, 4).join(', ')}${tarde.length > 4 ? '…' : ''}`)
  assert.deepEqual(errores, [])
} finally { await cierra() }
dice(quejas, `${vistos} sucesos ${movil ? 'en celular' : 'en computadora'}; el que pasa más lejos de su fecha, a ${(peor * 24).toFixed(1)} horas`)
