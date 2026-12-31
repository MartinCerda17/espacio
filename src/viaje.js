// «Ver suceso»: viaja a la fecha, acomoda la cámara y deja que el tiempo corra por actos.
import SUCESOS from '../datos/sucesos.json'
import { TODOS, donde, ejes, resta } from './cuerpos.js'
import { efecto, rumboDe, sombraEn } from './efectos.js'
import { ecliptica, jd, largo } from './orbitas.js'
import { PUESTAS } from './puestas.js'
const { abs, sign, min, max, atan2, asin, sqrt, PI, exp } = Math
const suave = (t) => { t = max(0, min(1, t)); return t * t * (3 - 2 * t) }
const fechaDe = (t) => jd(Date.parse(/T/.test(t) ? t.replace('Z', ':00Z') : t + 'T12:00:00Z'))
export { SUCESOS }
export const suceso = (id) => SUCESOS.find((s) => s.id === id)
export const fechaSuceso = (id) => fechaDe(PUESTAS[id]?.j ?? suceso(id).fecha)

// En qué latitud y longitud queda justo arriba una dirección.
function alLado(en, v, j) { const M = ejes(en, j), l = largo(v), q = M.map((e) => (e[0] * v[0] + e[1] * v[1] + e[2] * v[2]) / l); return { la: asin(q[2]) * 180 / PI, lo: atan2(q[1], q[0]) * 180 / PI } }
// El lugar de la Tierra donde la Luna queda mejor centrada frente al Sol. Se busca a pasos cada vez más cortos.
function centro(j) {
  const M = ejes('tierra', j), T = donde('tierra', j), L = donde('luna', j), R = TODOS.tierra.radio * 1.0002
  const lejos = (la, lo) => { const G = PI / 180, p = [Math.cos(la * G) * Math.cos(lo * G), Math.cos(la * G) * Math.sin(lo * G), Math.sin(la * G)], n = [0, 1, 2].map((k) => M[0][k] * p[0] + M[1][k] * p[1] + M[2][k] * p[2]), o = [0, 1, 2].map((k) => T[k] + n[k] * R), a = resta(L, o), b = resta([0, 0, 0], o), x = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], alto = (n[0] * b[0] + n[1] * b[1] + n[2] * b[2]) / largo(b); return largo(x) / largo(a) / largo(b) + (alto < 0.03 ? (0.03 - alto) * 0.1 : 0) }
  let c = sombraEn(j) ?? alLado('tierra', resta([0, 0, 0], T), j), m = lejos(c.la, c.lo)
  for (let d = 16; d > 0.002; d /= 2) for (let k = 0; k < 24; k++) { let mejor = null; for (const [x, y] of [[d, 0], [-d, 0], [0, d], [0, -d], [d, d], [-d, -d], [d, -d], [-d, d]]) { const la = max(-89.9, min(89.9, c.la + x)), lo = c.lo + y, v = lejos(la, lo); if (v < m) { m = v; mejor = { la, lo } } } if (!mejor) break; c = mejor }
  return c
}

// Una nave o una roca que pasa junto a un mundo: se mira de frente al plano de su trayectoria, del lado con más luz, y a la distancia en que cabe el paso completo.
function pase({ en, id, de, a, k }, j0, cabe) {
  const rel = (j) => resta(donde(id, j), donde(en, j)), p0 = rel(j0), m = largo(p0), R = TODOS[en].radio, tope = m * (k ?? (m < 5 * R ? 3.6 : m < 20 * R ? 2.5 : 2))
  if (de === undefined) { let h = 1 / 86400; while (largo(rel(j0 + h)) < tope && h < 400) h *= 1.15; a = h * 24; de = -a }
  const L = Array.from({ length: 121 }, (_, q) => rel(j0 + (de + ((a - de) * q) / 120) / 24)), n = [0, 0, 0], sol = donde(en, j0).map((x) => -x), ls = largo(sol) || 1
  for (let q = 1; q < 121; q++) { const x = L[q - 1], y = L[q]; n[0] += x[1] * y[2] - x[2] * y[1]; n[1] += x[2] * y[0] - x[0] * y[2]; n[2] += x[0] * y[1] - x[1] * y[0] }
  const ln = largo(n) || 1, cara = n[0] * sol[0] + n[1] * sol[1] + n[2] * sol[2] < 0 ? -1 : 1, v = [0, 1, 2].map((q) => (n[q] / ln) * cara * 0.82 + (sol[q] / ls) * 0.5)
  const lejos = Math.max(...L.map(largo), R * 1.6)
  return { acto: { foco: en, d: Math.max(lejos / cabe(), R * 3.1), rumbo: v, de, a, p: 1.3, dura: 17 }, ruta: ['ruta', { en, id, L, de: j0 + de / 24, a: j0 + a / 24 }] }
}

// Las formas que se repiten se arman aquí, para no escribirlas en cada suceso.
function arma(id, cabe) {
  const p = PUESTAS[id] ?? {}, s = suceso(id), j0 = fechaSuceso(id), o = { activas: [], efectos: [], nubes: [], ...p, id, j0 }
  if (p.bolido) { const { en = 'tierra', ...b } = p.bolido; o.efectos = [['bolido', { en, ...b, t: 0 }]]; 
    // Si cae de noche, la cámara se corre hacia el lado del Sol para que se alcance a ver la orilla iluminada.
    const luz = ((alLado(en, donde(en, j0).map((x) => -x), j0).lo - b.lo + 540) % 360) - 180, noche = abs(luz) > 88, chico = innerWidth < innerHeight * 0.8
    o.actos = [{ foco: en, r: noche ? 2.9 : 2.25, sobre: [b.la - 4, b.lo + (noche ? sign(luz) * (chico ? 9 : 22) : chico ? 3 : 7)], limpio: true, tenue: abs(luz) > 110 ? 0.05 : 0, de: -0.07, a: 0.30, dura: 13, p: 1.25 }]; o.nota = p.nota ?? 'El trazo, el destello y la onda se dibujan mucho más grandes que los verdaderos, para que se vean desde aquí.' }
  if (p.choque) { const { en, r = 2.7, alSol, ...b } = p.choque; if (alSol) { const c = alLado(en, resta([0, 0, 0], donde(en, j0)), j0); b.la = c.la * 0.4 + 12; b.lo = c.lo - 26 } o.efectos = [['choque', { en, ...b, t: 0 }]]; o.actos = [{ foco: en, r, sobre: [b.la + 9, b.lo + 16], limpio: true, de: -0.10, a: (b.dura / 60) * 2.6, dura: 15, p: 1.3 }] }
  if (p.pase) { o.activas = [p.pase.id]; o.actos = [{ pase: p.pase }] }
  if (p.eclipse) {
    const c = centro(j0)
    o.actos = [{ foco: 'tierra', r: 3.3, sobre: [c.la * 0.8, c.lo + 8], de: -2.6, a: 2.6, dura: 15, p: 1.15 }, { suelo: { en: 'tierra', ...c, a: 'sol', fov: 1.7, fijo: true }, de: -1.15, a: 1.15, dura: 20, p: 2.6 }]
    o.nota = 'Primero, la sombra de la Luna sobre la Tierra. Después, el Sol visto desde el centro de la sombra. Nunca mires un eclipse de Sol sin lentes especiales.'
  }
  if (p.luna) { o.actos = [{ suelo: { en: 'tierra', la: p.suelo[0], lo: p.suelo[1], a: 'luna', fov: 1.5, fijo: true }, de: -2.1, a: 1.9, dura: 22, p: 1.2 }, { foco: 'luna', r: 5, desde: 'tierra', limpio: true, de: 0, a: 1.6, p: 1, dura: 9 }]; o.nota = 'La Luna vista desde la Ciudad de México.' }
  if (p.transito) { o.actos = [{ suelo: { en: 'tierra', la: p.suelo[0], lo: p.suelo[1], a: 'sol', fov: max(0.86, (0.6 * innerHeight) / innerWidth), fijo: true, filtro: true }, de: -3.5, a: 3.5, dura: 20, p: 1 }]; o.activas = [p.transito]; o.nota = 'El Sol visto por un telescopio con filtro especial. El planeta es el punto negro' + (p.transito === 'mercurio' ? ', apenas más grande que en la realidad. El aro ayuda a encontrarlo.' : '.') }
  if (p.luego) o.actos = [...(o.actos ?? []), ...p.luego]
  if (o.actos?.some((a) => a.pase)) o.actos = o.actos.map((a) => { if (!a.pase) return a; const x = pase(a.pase, j0, cabe); o.efectos = [...o.efectos, x.ruta]; return { ...x.acto, ...a } })
  o.actos ??= [{ foco: TODOS[s.mira] ? s.mira : 'sol', de: -6, a: 6, dura: 14 }]
  return o
}

export function viaje(E, { cambia, llega }) {
  const { S } = E; let P = null, molde = null, n = 0, t = 0, salto = null, quieto = false, esperaVuelo = false
  const V = { get id() { return P?.id }, get nota() { return P?.nota }, get remoto() { return P?.remoto }, get avance() { if (!P) return 0; const T = P.actos.reduce((a, x) => a + x.dura, 0); return min(1, (P.actos.slice(0, n).reduce((a, x) => a + x.dura, 0) + t) / T) }, get fin() { return !!P && n >= P.actos.length }, get pausa() { return quieto }, get saltando() { return !!salto }, get destino() { return salto?.a }, get j0() { return P?.j0 },
    ve, sal, sigue(si) { quieto = !si; S.quieta = quieto }, para() { if (!salto) return; salto = null; cambia?.() }, repite() { if (P) arranca(P, true) }, pone, get clave() { return P?.clave }, get actos() { return P?.actos.length ?? 0 }, brinca(k, u) { n = k; empieza(true); esperaVuelo = false; t = u * P.actos[k].dura }, antes, ir, desde }
  // El tiempo no salta de golpe: los planetas corren un momento y se detienen en la fecha.
  function ir(j, luego, corto) {
    // Una fecha que no existe, como el 31 de febrero de una dirección mal escrita, no mueve nada.
    if (!isFinite(j)) return
    const d = j - S.j; S.anda = false
    if (E.calma || abs(d) < 1e-4) { E.pon(j); return luego?.() }
    salto = { de: S.j, a: j, t: 0, dur: corto ? 0.9 : abs(d) < 3 ? 1.1 : 2.4, luego }
  }
  function jEn(a, u) { const x = u * (a.a - a.de) + a.de, p = a.p ?? 1.5; if (a.de >= 0 || a.a <= 0 || p === 1) return P.j0 + x / 24; const z = u * 2 - 1; return P.j0 + ((z < 0 ? a.de : a.a) * abs(z) ** p) / 24 }
  // Qué tanto cabe del centro a la orilla más cercana de lo que queda libre, por cada unidad de distancia.
  const cabe = () => { const [W, H] = E.tam.map((x) => x / E.dpr), f = document.querySelector('#ficha')?.getBoundingClientRect(), ancho = W / H < 0.8 ? 0.94 * W : W - (f?.width || 380) - 90, alto = W / H < 0.8 ? H * 0.42 : H - 230; return (Math.tan((42 * PI) / 360) * (W / H < 0.8 ? 1.0 : 1) * min(ancho, alto)) / H }
  function ve(id, otra) { arranca(arma(id, cabe), otra) }
  // Un viaje que no es un suceso: lo usan los experimentos.
  // Si el reloj todavía va de regreso a hoy, el experimento empieza en hoy y no a medio camino.
  function pone(o, clave) { arranca({ activas: [], efectos: [], nubes: [], j0: (salto?.a ?? S.j) + 30 / 1440, ...o, id: clave, clave }, false) }
  function arranca(p, otra) {
    sal(true); P = p; n = 0; t = 0; quieto = S.quieta = false; molde = p
    S.activas = new Set(p.activas); S.pin = null; S.apaga = p.apaga && Object.fromEntries(Object.entries(p.apaga).map(([k, v]) => [k, v.map((x) => p.j0 + x / 24)]))
    const fs = p.efectos.map(([k, o]) => efecto([k, { ...o, j0: p.j0 + (o.t ?? 0) / 24 }])); S.dibujos = fs
    const j1 = jEn(p.actos[0], 0); cambia?.()
    if (otra || p.quieta) { E.pon(j1); empieza(!!otra) }
    else {
      // Si hay que cambiar mucho de fecha, primero se aleja: girar años junto a un planeta marea.
      const lejos = abs(j1 - S.j) > 3 && !S.mirador && E.cam.id !== 'sol'
      if (lejos && !E.calma) { E.vuela('sol', { d: 5.2, al: 0.7, dur: 1.5 }); esperaVuelo = false }
      if (S.mirador) { S.mirador = null }
      ir(j1, () => empieza(false))
    }
  }
  // Las nubes del Sol apuntan a donde estará la Tierra cuando lleguen.
  function nubes(p) { S.nubes = p.nubes.map((x) => { const j = p.j0 + x.t / 24, q = donde('tierra', x.hacia ? p.j0 : j); return { j, az: atan2(q[1], q[0]) + (x.gira ?? 0), v: x.v, k: x.k, ancho: 0.66 } }) }
  function empieza(rapido) {
    const a = P.actos[n]; t = 0; esperaVuelo = true
    if (n === 0) nubes(P)
    S.fuerteViento = a.viento ?? 1; S.limpio = !!a.limpio; S.remoto = !!P.remoto; S.pin = a.pin ?? P.pin
    if (n === 0) S.golpe = null
    // De noche se deja una luz tenue, como de Luna, para que se distingan las costas.
    if (a.tenue || S.luna) S.relleno = S.luna = a.tenue ?? 0
    if (a.suelo) {
      const { a: hacia, az, h, fov: f0, desde, ...m } = a.suelo, fov = a.suelo.hasta && innerWidth < innerHeight ? f0 * 1.22 : f0, pone = () => { S.mirador = { ...m, fov: desde ?? fov, fovM: fov, a: typeof hacia === 'string' || Array.isArray(hacia) ? hacia : hacia ? ecliptica(hacia.ra, hacia.dec) : null, az: ((az ?? 0) * PI) / 180, h: ((h ?? 0) * PI) / 180, zoom: desde ? 1 : 0 }; S.foco = typeof hacia === 'string' ? hacia : hacia?.[0] ?? m.en; esperaVuelo = false; llega?.(P, n); cambia?.() }
      return velo(pone)
    }
    const va = () => {
      S.mirador = null; const b = TODOS[a.foco], o = { d: a.d ?? (b.clase === 'nave' ? (a.r ?? 1) * E.comoda(a.foco) : (a.r ?? 4.6) * b.radio), az: a.az, al: a.al, dur: a.dur }
      if (a.sobre || a.desde || a.rumbo) { const v = a.rumbo ? a.rumbo : a.sobre ? rumboDe(a.foco, a.sobre[0], a.sobre[1], P.j0 + (a.ja ?? 0) / 24) : resta(donde(a.desde, P.j0), donde(a.foco, P.j0)), l = largo(v); o.al = asin(v[2] / l); o.az = atan2(v[1], v[0]) - E.base(a.foco) }
      // En pantalla vertical cabe menos a los lados: esas puestas se ven de más lejos.
      if (a.alto && innerWidth / innerHeight < 0.8) Object.assign(o, a.alto)
      // Una tormenta que viene a la Tierra se mira desde donde también se ve la Tierra.
      if (a.foco === 'sol' && !a.r && a.az === undefined && P.nubes.some((x) => x.hacia)) { const q = donde('tierra', P.j0); o.az = atan2(q[1], q[0]) + PI + 0.3; if (innerWidth / innerHeight < 0.8) o.d = max(o.d, 3.1) }
      // Las llamaradas salen del lado que se está viendo.
      if (a.foco === 'sol' && a.r) { const az = o.az ?? E.cam.az, d = [Math.cos(o.al) * Math.cos(az + 0.35), Math.cos(o.al) * Math.sin(az + 0.35), Math.sin(o.al) + 0.16], M = E.ejes('sol', P.j0), l = largo(d); S.donde = M.map((e) => (e[0] * d[0] + e[1] * d[1] + e[2] * d[2]) / l); o.az = az }
      E.vuela(a.foco, { ...o, dur: rapido ? 0.7 : a.dur, luego() { esperaVuelo = false; llega?.(P, n) } }); cambia?.()
    }
    if (S.mirador || (n > 0 && !E.calma && a.foco !== E.cam.id && P.actos[n - 1].suelo)) velo(va); else va()
  }
  // Entre el espacio y el suelo, un parpadeo lento a negro.
  let telon = null
  function velo(f) { telon = { t: 0, f } }
  function sal(calla) { if (!P && !salto) return; S.quieta = false; S.golpe = null; P = null; salto = null; telon = null; S.velo = 0; S.dibujos = []; S.nubes = []; S.activas = new Set(); S.pin = null; S.apaga = null; S.estallido = 0; S.aurora = undefined; S.fuerteViento = 1; S.limpio = S.remoto = false; S.corona = 1; if (S.luna) S.relleno = S.luna = 0; if (S.mirador && !S.mirador.libre) { S.mirador = null; S.foco = E.cam.id } if (!calla) cambia?.() }
  function desde() { return P?.actos[n]?.suelo }
  // Se llama antes de cada cuadro.
  function antes(dt) {
    if (telon) { telon.t += dt; const u = telon.t / 0.45; if (telon.f && u >= 1) { telon.f(); telon.f = null } S.velo = u < 1 ? suave(u) : 1 - suave(u - 1.15); if (u > 2.15) { telon = null; S.velo = 0 } E.toca(1) }
    if (salto) {
      salto.t += dt / salto.dur; const u = min(1, salto.t), d = salto.a - salto.de, tope = 420
      // De muy lejos en el tiempo, solo se ven correr los últimos meses.
      if (abs(d) <= tope) S.j = salto.de + d * suave(u)
      else { const m = tope / 2, s = sign(d); S.j = u < 0.5 ? salto.de + s * m * 2 * u * u * 2 : salto.a - s * m * 2 * (1 - u) * (1 - u) * 2 }
      E.toca(1); if (u >= 1) { const f = salto.luego; S.j = salto.a; salto = null; f?.() } return
    }
    if (!P || n >= P.actos.length) return
    const a = P.actos[n]
    if (S.mirador?.zoom && S.mirador.fovM === undefined) S.mirador.fovM = a.suelo.fov
    if (!quieto) { S.tv = (S.tv ?? 0) + dt; E.toca(0.5); if (!(esperaVuelo && E.vuelo && E.vuelo.s < 0.55)) t += dt }
    // La vista recorre el cielo de un punto a otro sin que nadie la mueva.
    if (a.suelo?.hasta && S.mirador && !quieto) { const u = suave((t / a.dura - 0.36) / 0.4), G = PI / 180, [z, h] = a.suelo.hasta; S.mirador.az = (a.suelo.az + (z - a.suelo.az) * u) * G; S.mirador.h = (a.suelo.h + (h - a.suelo.h) * u) * G }
    S.j = jEn(a, min(1, t / a.dura))
    if (t >= a.dura) { n++; if (n < P.actos.length) empieza(); else { S.anda = false; cambia?.() } }
  }
  return V
}
