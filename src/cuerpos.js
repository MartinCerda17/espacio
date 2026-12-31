// La lista de todo lo que existe en la escena y dónde está en cada fecha.
import LUNAS from '../datos/lunas.json'
import CUERPOS from '../datos/cuerpos.json'
import VUELOS from '../datos/naves.json'
import ENCUENTROS from '../datos/encuentros.json'
import ROTA from '../datos/rotacion.json'
import { ASPECTO, NOMBRE, ROCAS } from './aspecto.js'
import { FORMA } from './mallas.js'
import { J2000, RAD, UA, deltaT, ejes as marco, elementos, enConica, enCurva, enElipse, giroLuna, giroTierra, largo, luna, orientacion, planeta } from './orbitas.js'
// El nombre corto con que JPL guarda cada vuelo, y el que usa la sala.
const ALIAS = { parker: 'parker-solar-probe', jwst: 'james-webb' }, NAVES = Object.fromEntries(Object.entries(VUELOS).map(([k, v]) => [ALIAS[k] ?? k, v]))
export const PLANETAS = ['mercurio', 'venus', 'tierra', 'marte', 'jupiter', 'saturno', 'urano', 'neptuno']
export const DE = { tierra: ['luna'] }
export const TODOS = {}
const suma = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], resta = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const pon = (id, o) => (TODOS[id] = { id, nombre: NOMBRE[id] ?? id, clase: 'mundo', ...ASPECTO[id], ...o, radio: (o.r ?? ASPECTO[id]?.r ?? 1) / UA })

pon('sol', { clase: 'sol', donde: () => [0, 0, 0] })
for (const id of PLANETAS) pon(id, { clase: 'planeta', donde: (j) => planeta(id, j) })
// La última vuelta de la Luna, para dibujar su órbita. Los puntos fijos se guardan; solo cambia el de ahora.
let vueltaK, vueltaP = []
const PASO = 27.3217 / 120
pon('luna', { clase: 'luna', madre: 'tierra', rel: luna, semieje: 384400 / UA, vuelta1(j) { const k = Math.floor(j / PASO); if (k !== vueltaK) { const de = vueltaK && Math.abs(k - vueltaK) < 120 ? vueltaP : null, n = de ? k - vueltaK : 0; vueltaP = Array.from({ length: 121 }, (_, i) => de?.[i + n] ?? luna((k - 120 + i) * PASO)); vueltaK = k } return [...vueltaP, luna(j)] } })
// Los cometas que regresan llevan una órbita para cada paso por el Sol, y los asteroides que la Tierra desvía, una para antes y otra para después.
const orbitaEn = (c, j) => { const l = (c.juegos ??= c.orbitas ? c.orbitas.map(([desde, tp, e, q, i, nodo, peri]) => ({ desde, tp, e, q, i, nodo, peri })) : [c]); let o = l[0]; for (const x of l) if (x.desde <= j) o = x; return o }
for (const [clave, c] of Object.entries(CUERPOS)) {
  // Este cometa giraba alrededor de Júpiter: su órbita alrededor del Sol no dice nada.
  if (clave === 'shoemaker-levy-9') continue
  // Hay una sonda y un asteroide que se llaman Juno.
  const id = { 'juno-ast': 'juno-asteroide', tsuchinshan: 'tsuchinshan-atlas', '2026-jh2': 'asteroide-2026-jh2', '2026-tp128': 'asteroide-2026-tp128' }[clave] ?? clave, es = Object.entries(ENCUENTROS).filter(([k]) => k === clave || k.startsWith(clave + '-')).map(([, v]) => v)
  const conica = (j) => enConica(orbitaEn(c, j), j)
  const donde = (j) => {
    const e = es.find((x) => j >= x.t[0] && j <= x.t.at(-1)); if (!e) return conica(j)
    // Cerca de un planeta la elipse ya no alcanza: se usa la trayectoria de JPL, y se entra a ella poco a poco.
    const p = e.c === 'sol' ? enCurva(e, j) : suma(planeta(e.c, j), enCurva(e, j)), n = e.t.at(-1) - e.t[0], k = Math.min(1, (j - e.t[0]) / (n * 0.12), (e.t.at(-1) - j) / (n * 0.12))
    if (k >= 1) return p
    const q = conica(j); return q.map((v, i) => v + (p[i] - v) * k * k * (3 - 2 * k))
  }
  const base = c.tipo === 'enano' && ASPECTO[id] ? {} : ASPECTO[id] ? {} : (ROCAS[id] ?? ROCAS[c.tipo] ?? ROCAS.asteroide)
  pon(id, { ...base, clase: c.tipo, nombre: NOMBRE[id] ?? c.n, r: ASPECTO[id]?.r ?? (c.km ?? 1) / 2, donde, c, vuelta: c.rot, semieje: c.e < 1 ? c.q / (1 - c.e) : null,
    // Qué tan grande se le ve la cola, según lo que brilla. A ʻOumuamua nunca se le vio una.
    fuerza: id === 'oumuamua' ? 0 : c.M1 === undefined ? 1 : Math.max(0.6, Math.min(1.35, 1.45 - (c.M1 - 4) * 0.055)),
    orbita: (j) => orbitaEn(c, j),
    enAngulo(nu, r, o = c) { const [P, Q] = (o.marco ??= marco(o.i, o.nodo, o.peri)), x = r * Math.cos(nu), y = r * Math.sin(nu); return [P[0] * x + Q[0] * y, P[1] * x + Q[1] * y, P[2] * x + Q[2] * y] } })
}
for (const [id, l] of Object.entries(LUNAS)) {
  const a = l.a / UA
  ;(DE[l.de] ??= []).push(id)
  const elem = (j) => {
    const d = j - l.jd, o = { a, e: l.e, i: l.i, nodo: l.nodo + (l.pn ?? 0) * d, peri: l.peri + (l.pp ?? 0) * d, m: l.m + l.n * d }
    // A algunas el plano se les mece durante años: cada término es [qué, cuántos grados, periodo, fecha].
    for (const [k, amp, per, t0] of l.osc ?? []) o[k] += amp * Math.sin((2 * Math.PI * (j - t0)) / per)
    return o
  }
  pon(id, { clase: 'luna', madre: l.de, semieje: a, elem, rel: (j) => enElipse(elem(j)) })
}
// Las que ya no existen dejan de verse el día en que terminaron.
const FIN = { dart: 2459849.4683, cassini: 2458011.9389, rosetta: 2457661.9438, galileo: 2452904.29 }
for (const [id, n] of Object.entries(NAVES)) {
  const libre = n.tramos.filter((t) => t.c === 'sol'), junto = n.tramos.filter((t) => t.c !== 'sol')
  const enSol = (j) => { const t = libre.find((x) => j >= x.t[0] && j <= x.t.at(-1)) ?? libre.reduce((a, b) => (!a || Math.min(Math.abs(j - b.t[0]), Math.abs(j - b.t.at(-1))) < Math.min(Math.abs(j - a.t[0]), Math.abs(j - a.t.at(-1))) ? b : a), null); return t && enCurva(t, j) }
  // Cuando ya llegó, se queda dando vueltas a su mundo.
  const queda = (n.en ?? []).filter((x) => TODOS[x.c]), a0 = [...id].reduce((s, c) => s + c.charCodeAt(0), 0)
  const donde = (j, sitio) => {
    const o = queda.find((x) => j >= x.de && j <= x.a)
    if (o) { const c = sitio(o.c, j), R = TODOS[o.c].radio, w = (j / 9 + a0) * 2 * Math.PI; if (!o.orb) return suma(c, [6 * R * Math.cos(w), 6 * R * Math.sin(w) * 0.5, 6 * R * Math.sin(w) * 0.86]); return suma(c, enElipse({ ...o.orb, a: o.orb.a / UA, m: o.orb.m + o.orb.n * (j - o.orb.jd) })) }
    const t = junto.find((x) => j >= x.t[0] && j <= x.t.at(-1))
    if (!t) return enSol(j) ?? suma(sitio(junto[0].c, j), enCurva(junto[0], j))
    const p = suma(sitio(t.c, j), enCurva(t, j)), q = libre.length ? enSol(j) : null, n = t.t.at(-1) - t.t[0], k = q ? Math.min(1, (j - t.t[0]) / Math.min(n * 0.15, 0.4), (t.t.at(-1) - j) / Math.min(n * 0.15, 0.4)) : 1
    return k >= 1 ? p : q.map((v, i) => v + (p[i] - v) * k * k * (3 - 2 * k))
  }
  const [modelo, mira = 'tierra', extra, grande = 1, vista] = FORMA[id] ?? ['sonda']
  pon(id, { clase: 'nave', vista, nombre: n.n ?? id, r: 0.004, tono: '#cfe6ff', modelo: extra ? id : modelo, mira, grande, donde, desde: Math.min(...n.tramos.map((t) => t.t[0])), hasta: FIN[id] ?? Math.max(...n.tramos.map((t) => t.t.at(-1)), ...queda.map((x) => x.a)), tramos: n.tramos, junto: (j) => (queda.find((x) => j >= x.de && j <= x.a) ?? junto.find((x) => j >= x.t[0] && j <= x.t.at(-1)))?.c })
}

// El asteroide que Hayabusa2 visitó de pasada. Solo se dibuja ese día: pasó a unos 750 m de su centro y a 5 km por segundo.
{ const T0 = 2461226.8958333 + 69.2 / 86400, rumbo = [0.62, -0.74, 0.26]
  pon('torifune', { ...ROCAS.asteroide, clase: 'asteroide', nombre: 'Torifune', r: 0.27, desde: T0 - 0.6, hasta: T0 + 0.6, vuelta: 5.02, fuerza: 0, donde: (j, sitio) => { const p = sitio('hayabusa2', j), x = ((j - T0) * 86400 * 5.2) / UA; return [p[0] + rumbo[0] * x, p[1] + rumbo[1] * x, p[2] + rumbo[2] * x + 0.75 / UA] } }) }

// Estas no traen trayectoria: se dibujan en una órbita con su altura e inclinación verdaderas, pero el punto exacto es de ejemplo.
const VUELTAS = { iss: ['tierra', 420, 51.6, 92.9, '1998-11-20'], hubble: ['tierra', 485, 28.5, 94.3, '1990-04-24'], mro: ['marte', 285, 92.7, 111.7, '2006-03-10'] }
for (const [id, [m, alto, inc, min2, desde]] of Object.entries(VUELTAS)) {
  const a = (ASPECTO[m].r + alto) / UA, polo = m === 'tierra' ? [0, -0.39777716, 0.91748206] : orientacion(ROTA[m], J2000)[2], l = Math.hypot(polo[0], polo[1]) || 1, X = [-polo[1] / l, polo[0] / l, 0], Y = [polo[1] * X[2] - polo[2] * X[1], polo[2] * X[0] - polo[0] * X[2], polo[0] * X[1] - polo[1] * X[0]]
  pon(id, { clase: 'nave', r: 0.004, tono: '#cfe6ff', modelo: id, mira: FORMA[id]?.[1] ?? 'tierra', grande: FORMA[id]?.[3] ?? 1, madre: m, ejemplo: true, baja: min2, fase: 0, desde: 2440587.5 + Date.parse(desde) / 864e5, hasta: Infinity, tramos: [], semieje: a,
    // Como el punto exacto es de ejemplo, al llegar se escoge uno donde ya amaneció: de noche no se vería nada.
    amanece(j) { const sol = uno(sitio(m, j + deltaT(j)).map((v) => -v)); let mejor = 9; for (let k = 0; k < 36; k++) { const f = this.fase; this.fase = (k * Math.PI) / 18; const p = uno(this.rel(j)), q = uno(this.rel(j + 1e-3)), h = p[0] * sol[0] + p[1] * sol[1] + p[2] * sol[2], h2 = q[0] * sol[0] + q[1] * sol[1] + q[2] * sol[2], e = Math.abs(h - 0.42) + (h2 > h ? 0 : 1); if (e < mejor) mejor = e; else this.fase = f } fecha = NaN },
    rel: (j) => { const t = ((j - J2000) * 1440 / min2) * 2 * Math.PI + TODOS[id].fase, u = [Math.cos(t), Math.sin(t) * Math.cos(inc * RAD), Math.sin(t) * Math.sin(inc * RAD)]; return [0, 1, 2].map((k) => a * (X[k] * u[0] + Y[k] * u[1] + polo[k] * u[2])) } })
}
pon('soho', { clase: 'nave', r: 0.004, tono: '#cfe6ff', modelo: 'soho', mira: 'sol', grande: 1, madre: 'tierra', ejemplo: true, desde: 2450053.5, hasta: Infinity, tramos: [], semieje: 0.01, rel: (j) => planeta('tierra', j).map((v) => -v * 0.01) })

// El cometa MAPS se deshizo al rozar el Sol, el 4 de abril de 2026.
if (TODOS.maps) TODOS.maps.hasta = 2461135.5

const uno = (v) => { const l = largo(v) || 1; return v.map((x) => x / l) }
// Posiciones de una fecha, sin calcular dos veces la misma.
let fecha = NaN, sabe = new Map()
// Se le pide la hora de todos los días (UT); por dentro usa la de los planetas, que va un minuto y pico adelante.
export const donde = (id, j) => sitio(id, j + deltaT(j))
function sitio(id, j) {
  if (j !== fecha) { fecha = j; sabe = new Map() }
  let p = sabe.get(id)
  if (!p) { const b = TODOS[id]; p = b.madre ? suma(sitio(b.madre, j), b.rel(j)) : b.donde(j, sitio); sabe.set(id, p) }
  return p
}
export { suma, resta }
// Hacia dónde está girado. Lo que no tiene ficha de rotación gira despacio alrededor de un eje inventado.
export function ejes(id, j) {
  if (id === 'tierra') return giroTierra(j)
  if (id === 'luna') return giroLuna(j)
  const r = ROTA[id]
  if (r) return orientacion(r, j)
  const h = TODOS[id].vuelta ?? 9, s = [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 7)
  return orientacion({ ra: (s * 7) % 360, dec: 35 + (s % 50), w0: s, w1: (360 * 24) / h }, j)
}
export const tieneGiro = (id) => !!ROTA[id]
export { elementos, largo, J2000, ENCUENTROS, CUERPOS, NAVES }
