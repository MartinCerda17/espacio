// La escena: qué se dibuja, con qué cámara y en qué orden.
import * as F from './pinceles.js'
import { TODO, abreGL } from './gl.js'
import { ASPECTO, aro, lineal, punto, tira } from './aspecto.js'
import { MAPAS } from './mapas.js'
import { DE, PLANETAS, TODOS, donde, ejes, elementos, largo, resta, suma } from './cuerpos.js'
import { UA, ecliptica, kepler } from './orbitas.js'
import { galaxia } from './galaxia.js'
import { hecha as mallaDe, lejania } from './mallas.js'
import { ritmo } from './vivo/ritmo.js'
const { PI, sin, cos, sqrt, abs, max, min, exp, log, hypot, atan2, asin, acos, floor, tan, asinh, cosh, tanh, sinh } = Math, RAD = PI / 180
const punt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], uno = (a) => { const l = largo(a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }, por = (a, k) => [a[0] * k, a[1] * k, a[2] * k]
// Estas dan muchas vueltas casi por el mismo camino: solo se ve lo de estos días, o las líneas se suman en una franja blanca.
const REPITE = { 'parker-solar-probe': 70, 'solar-orbiter': 130, bepicolombo: 130, 'europa-clipper': 500, juice: 500 }
const suave = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }, mezcla = (a, b, t) => a + (b - a) * t
export const LEJOS = 1.3e10, AL = 63241.077 // ua en un año luz
export const RG = 50000 * AL // radio del disco de la galaxia
TODOS.galaxia = { id: 'galaxia', nombre: 'Vía Láctea', clase: 'galaxia', radio: RG, donde: () => CENTRO_GALAXIA }
const NG = ecliptica(192.85948, 27.12825), CG = ecliptica(266.41683, -29.00781)
const gx = uno(resta(CG, por(NG, punt(CG, NG)))), GAL = [gx, cruz(NG, gx), NG]
export const CENTRO_GALAXIA = por(gx, 26700 * AL)
// La galaxia se ve mejor desde su polo norte, un poco de lado.
const vg = uno(suma(NG, por(suma(gx, por(cruz(NG, gx), -0.9)), 0.36))), VISTA_G = [atan2(vg[1], vg[0]), asin(vg[2])]
export const enGalaxia = (x, y) => [0, 1, 2].map((k) => CENTRO_GALAXIA[k] + (GAL[0][k] * x + GAL[1][k] * y) * (RG / 15.33))

// 0 celular sencillo · 1 celular o tableta · 2 computadora
const CALIDAD = [{ mapa: 256, cielo: 384, polvo: 0.45, estrellas: 0.45, galaxia: 14000, pr: 1.5 }, { mapa: 512, cielo: 640, polvo: 0.8, estrellas: 0.8, galaxia: 26000, pr: 1.75 }, { mapa: 1024, cielo: 1024, polvo: 1, estrellas: 1, galaxia: 60000, pr: 2 }]

// Qué tanto brilla cada planeta a simple vista desde aquí, comparado con los demás.
const AVISTA = { venus: 2.2, jupiter: 1.7, marte: 0.9, saturno: 0.9, mercurio: 0.8, urano: 0.12, neptuno: 0.03 }
export async function escena(lienzo, { nivel = 2, quieto = false, datos, al }) {
  const g = abreGL(lienzo)
  if (!g) return null
  const { gl } = g, q = CALIDAD[nivel], P = {}
  // Los programas se preparan todos a la vez y sin detener la página.
  const N = nivel ? 256 : 128
  const hechos = {
    fondo: [TODO, F.FONDO_F], mundo: [F.CUADRO, F.MUNDO], sol: [F.CUADRO, F.SOL], orbita: [F.ORBITA_V.replace('NN.', N + '.'), F.ORBITA_F], hilo: [F.HILO_V, F.HILO_F], polvo: [F.POLVO_V, F.POLVO_F], estrella: [F.ESTRELLA_V, F.ESTRELLA_F],
    punto: [F.PUNTO_V, F.PUNTO_F], destello: [F.PUNTO_V, F.DESTELLO_F], viento: [F.VIENTO_V, F.VIENTO_F], burbuja: [F.CUADRO, F.BURBUJA_F], cola: [F.COLA_V, F.COLA_F], galaxia: [F.GALAXIA_V, F.GALAXIA_F], malla: [F.MALLA_V, F.MALLA_F],
    baja: [TODO, F.BAJA_F], sube: [TODO, F.SUBE_F], final: [TODO, F.FINAL_F], cielo: [TODO, F.CIELO], roca: [TODO, F.ROCA], gas: [TODO, F.GAS], foto: [TODO, F.FOTO], nubes: [TODO, F.NUBES], disco: [TODO, F.DISCO_F], plano: [F.PLANO_V, F.PLANO_F], copia: [TODO, F.COPIA_F], sombra: [F.SOMBRA_V, F.SOMBRA_F], suelo: [TODO, F.SUELO_F],
  }
  for (const k in hechos) P[k] = g.programa(...hechos[k])

  // ---------- cámara ----------
  const S = { j: datos.j, jg: datos.j, v: 1, anda: true, t: 0, foco: 'sol', luz: 1, capas: { orbitas: true, nombres: true, viento: true, cinturon: true, naves: true, burbuja: true, figuras: true, bruma: true }, visto: {}, nubes: [], velo: 0, activas: new Set() }
  const cam = { id: 'sol', d: 34, az: -1.1, al: 0.42, dM: 34, azM: -1.1, alM: 0.42, va: 0, vl: 0, giro: 0, rol: 0, rolM: 0, p: [0, 0, 0], F: [0, 0, 1], R: [1, 0, 0], U: [0, 1, 0], fov: 42 }
  let vuelo = null, W = 1, H = 1, dpr = 1, telas = null, vista = new Float32Array(9), lente = [1, 1], pant = [1, 1], pxAng = 1e-3, cuadros = 0
  // Cuánto se corre el centro de la vista, en pixeles de la página, para que una ficha abierta no tape el mundo.
  const estorbo = [0, 0], quiereE = [0, 0], corre2 = [0, 0], marco = () => gl.viewport(0, 0, W, H)
  // La cámara guarda el ángulo respecto al Sol: así un mundo no se queda a oscuras aunque pasen los años.
  const base = (id) => { if (id === 'sol' || id === 'galaxia') return 0; const p = donde(id, S.j); return atan2(-p[1], -p[0]) }
  // Lo que da vueltas pegado a un planeta lleva otro marco: arriba es hacia afuera del planeta, y adelante, hacia donde avanza.
  const marcoDe = (id) => {
    const b = TODOS[id]; if (!b.baja) { const a = base(id), c = cos(a), s = sin(a); return [[c, s, 0], [-s, c, 0], [0, 0, 1]] }
    const Z = uno(b.rel(S.j)), v = resta(b.rel(S.j + 1e-4), b.rel(S.j - 1e-4)), X = uno(resta(v, por(Z, punt(v, Z)))); return [X, cruz(Z, X), Z]
  }
  const rumbo = (id, az, al) => { const M = marcoDe(id), x = cos(al) * cos(az), y = cos(al) * sin(az), z = sin(al); return [0, 1, 2].map((k) => M[0][k] * x + M[1][k] * y + M[2][k] * z) }
  // Al alejarse mucho de un mundo, la mirada regresa poco a poco al Sol.
  const mira = (id, d) => { if (id === 'sol') return [0, 0, 0]; if (id === 'galaxia') return CENTRO_GALAXIA; const p = donde(id, S.j), l = largo(p); return por(p, 1 - suave(1.1, 5, d / l)) }
  const minimo = (id) => { const b = TODOS[id]; if (id === 'galaxia') return RG * 0.12; return b.clase === 'nave' ? comoda(id) * 0.24 : id === 'sol' ? b.radio * 1.5 : b.radio * (b.mesa ? 2.4 : 1.22) }

  // Desde dónde conviene llegar. A los mundos con anillos, un poco por encima de ellos y del lado iluminado.
  function llegada(id) {
    if (TODOS[id].baja) return { az: PI - 0.62, al: 0.42 }
    if (TODOS[id].vista) return { az: TODOS[id].vista[0], al: TODOS[id].vista[1] }
    if (TODOS[id].anillo?.tipo !== 'saturno') return { az: 0.98, al: TODOS[id].clase === 'nave' ? 0.32 : 0.2 }
    const M = ejes(id, S.j), sol = uno(por(donde(id, S.j), -1)), h = punt(sol, M[2]) < 0 ? -1 : 1, x = uno(resta(sol, por(M[2], punt(sol, M[2])))), y = cruz(M[2], x), v = uno(suma(suma(por(x, cos(0.95)), por(y, sin(0.95))), por(M[2], 0.36 * h)))
    return { az: atan2(v[1], v[0]) - base(id), al: asin(v[2]) }
  }
  // Vuelo de van Wijk y Nuij: se aleja, cruza y se acerca, siempre a la misma velocidad aparente.
  function vuela(id, { d, az, al: alt, dur, luego, fijo } = {}) {
    const B = TODOS[id]; if (ASPECTO[id] && fotoDe(id) && !fotos[fotoDe(id)]) al.foto?.(fotoDe(id))
    if (B.baja && cam.id !== id) B.amanece(S.j)
    d = max(minimo(id), d ?? comoda(id))
    const ancla = !vuelo ? cam.id : vuelo.s > 0.5 ? vuelo.id : vuelo.de, desvio = vuelo ? resta(cam.T, mira(ancla, cam.d)) : [0, 0, 0], A = suma(mira(ancla, cam.d), desvio), Z = mira(id, d), dA = vuelo ? por(cam.F, -1) : rumbo(cam.id, cam.az, cam.al)
    const w0 = cam.d, w1 = d, u1 = largo(resta(Z, A)), ro = 1.25
    let tramo
    if (u1 < min(w0, w1) * 1e-3) { const k = log(w1 / w0); tramo = { S: abs(k) / ro, w: (s) => w0 * exp(k * s), u: (s) => s } }
    else {
      const r2 = ro * ro, b0 = (w1 * w1 - w0 * w0 + r2 * r2 * u1 * u1) / (2 * w0 * r2 * u1), b1 = (w1 * w1 - w0 * w0 - r2 * r2 * u1 * u1) / (2 * w1 * r2 * u1), r0 = -asinh(b0), r1 = -asinh(b1), L = (r1 - r0) / ro
      tramo = { S: L, w: (s) => (w0 * cosh(r0)) / cosh(ro * s * L + r0), u: (s) => min(1, max(0, ((w0 / r2) * (cosh(r0) * tanh(ro * s * L + r0) - sinh(r0))) / u1)) }
    }
    const ll = llegada(id), azF = az ?? (id === 'galaxia' ? VISTA_G[0] : id === 'sol' ? atan2(dA[1], dA[0]) : ll.az), alF = alt ?? (id === 'galaxia' ? VISTA_G[1] : id === 'sol' ? 0.45 : ll.al)
    vuelo = { de: ancla, desvio, id, dA, arriba: cam.alto ?? [0, 0, 1], w0, w1, az: azF, al: alF, tramo, s: 0, k: 1, fijo, dur: quieto ? 0.001 : (dur ?? max(1.5, min(5.5, 0.9 + tramo.S * 0.27))), luego }
    S.foco = id; cam.va = cam.vl = 0; toca(vuelo.dur + 2)
    al.foco?.(id)
    return vuelo.dur
  }
  const comoda = (id) => { const b = TODOS[id]; if (id === 'galaxia') return RG * (W / H < 0.8 ? 4.1 : 2.45); if (id === 'sol') return W / H < 0.8 ? 4.6 : 3.1; const an = b.anillo?.tipo === 'saturno' ? 2.15 : 1; return b.clase === 'nave' ? (0.004 / UA) * (b.grande ?? 1) * lejania(b) * (b.vista?.[2] ?? 1) * (W / H < 0.8 ? 1.75 : 1) : b.radio * (b.mesa ? 7 * (b.mesa.forma?.[0] > 2 ? 1.6 : 1) : 4.6) * an * (W / H < 0.8 ? 1.45 : 1) }
  // Hasta dónde se puede bajar la vista: con el cielo completo, el horizonte queda abajo y no a media pantalla.
  const bajoM = (m) => (m.fov > 12 ? 0.16 : 0)
  // Parado en un mundo y mirando hacia arriba: a otro mundo, o hacia donde uno quiera.
  function mirador(dt) {
    const m = S.mirador, M = ejes(m.en, S.j), v = punto(m.la, m.lo), arriba = [0, 1, 2].map((k) => M[0][k] * v[0] + M[1][k] * v[1] + M[2][k] * v[2]), c = donde(m.en, S.j)
    cam.p = suma(c, por(arriba, TODOS[m.en].radio * 1.0002)); m.arriba = arriba; m.norte = uno(resta(M[2], por(arriba, punt(M[2], arriba))))
    const este = cruz(m.norte, arriba)
    m.fovM ??= m.fov; m.fov += (m.fovM - m.fov) * (1 - exp(-dt * 8))
    if (m.a) { const hacia = (x) => uno(resta(typeof x === 'string' ? donde(x, S.j) : suma(cam.p, x), cam.p)), d = typeof m.a[0] === 'string' && Array.isArray(m.a) ? uno(suma(hacia(m.a[0]), hacia(m.a[1]))) : hacia(m.a); m.h = asin(punt(d, arriba)); m.az = atan2(punt(d, este), punt(d, m.norte))
      // Lo que se sigue también se mete: ahí se suelta y se vuelve a ver el cielo.
      if (m.libre) { const cerca = m.fovM < 12; if (m.h < (cerca ? 0.01 : 0.07)) { const era = m.a; m.a = null; if (cerca) { m.fovM = 68; al.oculto?.(era) } } m.h = max(bajoM(m), m.h) } }
    const ch = cos(m.h), F2 = [0, 1, 2].map((k) => m.norte[k] * ch * cos(m.az) + este[k] * ch * sin(m.az) + arriba[k] * sin(m.h))
    // Con el telescopio al Sol, el norte del mundo va arriba: con el Sol en lo más alto, la imagen daría vueltas.
    cam.F = F2; cam.R = uno(cruz(F2, m.filtro ? M[2] : abs(punt(F2, arriba)) > 0.999 ? m.norte : arriba)); cam.U = cruz(cam.R, F2); cam.T = c; lentes(m.fov, 1)
  }
  function lentes(fov, menos) {
    const f = 1 / tan((fov * RAD) / 2), as = W / H, fy = as < 0.8 ? f * menos : f
    lente = [fy / as, fy]; pant = [W / 2, H / 2]; corre2[0] = (estorbo[0] * dpr * 2) / W; corre2[1] = (estorbo[1] * dpr * 2) / H; pxAng = 2 / (fy * H)
    for (let k = 0; k < 3; k++) { vista[k] = cam.R[k]; vista[3 + k] = cam.U[k]; vista[6 + k] = cam.F[k] }
  }
  function camara(dt) {
    if (S.mirador) return mirador(dt)
    let T, dir, alto
    if (vuelo) {
      vuelo.s = min(1, vuelo.s + dt / vuelo.dur)
      const s = vuelo.s, e = s < 0.5 ? 4 * s * s * s : 1 - (-2 * s + 2) ** 3 / 2, k = vuelo.tramo.u(e), w = vuelo.tramo.w(e) * vuelo.k ** suave(0.2, 1, e), A = suma(mira(vuelo.de, vuelo.w0), vuelo.desvio), Z = mira(vuelo.id, vuelo.w1), dZ = rumbo(vuelo.id, vuelo.az, vuelo.al)
      T = [0, 1, 2].map((i) => mezcla(A[i], Z[i], k)); const f = suave(0, 1, e), c = max(-1, min(1, punt(vuelo.dA, dZ))), an = acos(c)
      dir = an < 1e-3 || an > PI - 0.02 ? uno([0, 1, 2].map((i) => mezcla(vuelo.dA[i], dZ[i], f) + (i === 2 ? sin(f * PI) * 0.02 : 0))) : por(suma(por(vuelo.dA, sin((1 - f) * an)), por(dZ, sin(f * an))), 1 / sin(an)); cam.d = cam.dM = w
      alto = uno([0, 1, 2].map((i) => mezcla(vuelo.arriba[i], marcoDe(vuelo.id)[2][i], f)))
      if (s >= 1) { Object.assign(cam, { id: vuelo.id, az: vuelo.az, azM: vuelo.az, al: vuelo.al, alM: vuelo.al, d: w, dM: w }); const l = vuelo.luego; vuelo = null; l?.() }
    } else {
      const k = 1 - exp(-dt * 9); cam.azM += cam.va * dt; cam.alM = max(-1.52, min(1.52, cam.alM + cam.vl * dt)); cam.va *= exp(-dt * 3.2); cam.vl *= exp(-dt * 3.2); if (abs(cam.va) < 1e-4) cam.va = 0; if (abs(cam.vl) < 1e-4) cam.vl = 0
      if (cam.giro && !quieto) cam.azM += cam.giro * dt
      cam.az += (cam.azM - cam.az) * k; cam.al += (cam.alM - cam.al) * k; cam.d *= exp(log(cam.dM / cam.d) * k)
      T = mira(cam.id, cam.d); dir = rumbo(cam.id, cam.az, cam.al); alto = marcoDe(cam.id)[2]
    }
    cam.p = suma(T, por(dir, cam.d)); cam.F = por(dir, -1); cam.alto = alto; cam.R = uno(cruz(cam.F, alto)); cam.U = cruz(cam.R, cam.F); cam.T = T
    // La cámara se ladea solo al venir de Meridiano o al ir para allá: su globo tiene el norte arriba.
    if (cam.rol || cam.rolM) { cam.rol += (cam.rolM - cam.rol) * (1 - exp(-dt * (cam.rolM ? 6 : 1.5))); if (!cam.rolM && abs(cam.rol) < 1e-3) cam.rol = 0; const c = cos(cam.rol), s = sin(cam.rol), R0 = cam.R, U0 = cam.U; cam.U = suma(por(U0, c), por(R0, s)); cam.R = suma(por(R0, c), por(U0, -s)) }
    lentes(cam.fov, 0.86)
  }
  // En pantalla: x, y en pixeles de la página y a qué distancia queda.
  function proyecta(p) { const d = resta(p, cam.p), w = punt(d, cam.F); if (w <= 0) return null; return { x: ((punt(d, cam.R) * lente[0]) / w * 0.5 + 0.5) * W / dpr + estorbo[0], y: (0.5 - (punt(d, cam.U) * lente[1]) / w * 0.5) * H / dpr - estorbo[1], w } }

  // ---------- mapas de los mundos ----------
  const NADA4 = [0, 0, 0, 0], mapas = {}, fotos = {}; let disco = null, cielo = null, nubesT = null, nocheT = null
  const vacioC = (() => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_CUBE_MAP, t); for (let k = 0; k < 6; k++) gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + k, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255])); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR); return t })()
  const vacia = g.textura(new Uint8Array([0, 0, 0, 0]), { w: 1, h: 1 })
  function valores(id) {
    const b = ASPECTO[id], m = b.roca ?? b.gas, ra = new Float32Array(192), ti = new Float32Array(192)
    ;(m.rasgos ?? []).forEach(([t, la, lo, tam, c, fuerza], i) => { ra.set([...punto(la, lo), (tam * RAD) || 0.01], i * 4); ti.set([...lineal(c), b.gas ? (fuerza ?? 1) : t], i * 4) })
    return { rasgo: ra, tinte: ti, cuantos: (m.rasgos ?? []).length, semilla: m.semilla, forma: [...m.forma, 0, 0].slice(0, 4), ...(b.gas ? { bandas: (b.tiraT ??= g.textura(tira(m.bandas), { w: 512, h: 1, srgb: true })) } : { claro: lineal(m.claro), oscuro: lineal(m.oscuro), mancha: lineal(m.mancha ?? m.oscuro), grietas: m.grietas ?? 0 }) }
  }
  // Si el tiempo corre muy rápido, los planetas giran despacio: a su velocidad real se verían parpadear.
  const giro = (id) => ejes(id, TODOS[id].clase === 'luna' ? S.j : S.jg)
  // Un mapa chico para verlo de lejos y otro grande al acercarse. Se hace uno por cuadro, para no detener la imagen.
  let turno = 0
  function mapa(id, px, pxV) {
    // Mientras llega su foto, un mundo se ve con el dibujo chico. Si la foto no llega, se queda con el dibujo grande.
    const m = (mapas[id] ??= { n: 0, t: null, uso: 0 }), b = ASPECTO[id], de = fotoDe(id), f = de && fotos[de], quiere = px > 42 && !(de && f === undefined) ? q.mapa : 128
    m.uso = S.t; m.px = px; if (de && !f && pxV > (de === 'tierra' ? 3 : 12)) al.foto?.(de)
    if (m.n < quiere && turno !== cuadros) {
      if (f ? !g.listo(P.foto) : !g.listo(b.gas ? P.gas : P.roca)) return m.t
      if (f || b.gas || b.roca) {
        turno = cuadros
        const t = f ? g.cubo(quiere, P.foto, deFoto(f, id)) : g.cubo(quiere, b.gas ? P.gas : P.roca, valores(id))
        if (m.t) gl.deleteTexture(m.t); m.t = t; m.n = quiere; m.f = f && MAPAS[de]; recupera()
        // Solo cuatro mapas grandes a la vez: el que se acaba de hacer y los que se ven más grandes. Los demás vuelven a su tamaño chico.
        const g4 = Object.values(mapas).filter((x) => x.n > 128).sort((x, y) => (y === m) - (x === m) || y.uso - x.uso || y.px - x.px); for (const x of g4.slice(4)) if (x.t) { gl.deleteTexture(x.t); x.t = null; x.n = 0 }
      }
    }
    return m.t
  }
  // El suelo de Titán está debajo de su bruma: solo se enseña si se pide.
  const fotoDe = (id) => (id === 'titan' ? (S.capas.bruma ? null : 'titan') : ASPECTO[id].foto)
  const deFoto = (f, id) => { const m = MAPAS[id]; return { foto: f.color, alto: f.alto ?? vacia, conAlto: f.alto ? 1 : 0, corre: (m?.al ?? 0) / 360, semilla: (ASPECTO[id]?.roca ?? ASPECTO[id]?.gas)?.semilla ?? 1, modo: m ? [m.alto ?? 0, m.crater ?? 0, m.grano ?? 0, 1] : NADA4 } }
  function foto(id, f) {
    if (!f) fotos[id] = null
    else {
      fotos[id] = { color: g.textura(f.color, { srgb: true, repite: true, mapas: id !== 'tierra' }), alto: f.alto && g.textura(f.alto, { repite: true }) }
      if (f.aro) { const b = TODOS[id]; if (b.aroT) gl.deleteTexture(b.aroT); b.aroT = g.textura(f.aro, { srgb: true, mapas: true }) }
      if (f.noche) nocheT = (() => { const t = g.textura(f.noche, { srgb: true, repite: true }); return () => (nocheT = g.cubo(q.mapa / 2, P.foto, { ...deFoto({ color: t }), corre: 0 })) })()
    }
    rehace(id)
  }
  const rehace = (id) => { if (mapas[id]) mapas[id].n = 0; toca(2) }

  // ---------- mallas fijas ----------
  const G2 = await galaxia(q.galaxia), mGal = g.malla([[G2.a, 4], [G2.b, 4]])
  const mEst = g.malla([[datos.estrellas.a, 3], [datos.estrellas.b, 4]]), nEst = floor(datos.estrellas.n * q.estrellas)
  const mPol = datos.polvo.map((p) => ({ ...p, m: g.malla([[p.a, 3], [p.b, 3]]) }))
  const mVie = (() => { const A = 128, R = 56, v = [], ix = []; for (let i = 0; i <= R; i++) for (let k = 0; k <= A; k++) v.push(i / R, (k / A) * 2 * PI); for (let i = 0; i < R; i++) for (let k = 0; k < A; k++) { const a = i * (A + 1) + k; ix.push(a, a + 1, a + A + 1, a + 1, a + A + 2, a + A + 1) } return g.malla([[new Float32Array(v), 2]], new Uint16Array(ix)) })()
  const HN = 1200, hiloD = new Float32Array(HN * 4), hiloB = gl.createBuffer(), hiloV = gl.createVertexArray()
  gl.bindVertexArray(hiloV); gl.bindBuffer(gl.ARRAY_BUFFER, hiloB); gl.bufferData(gl.ARRAY_BUFFER, hiloD.byteLength, gl.DYNAMIC_DRAW)
  for (let k = 0; k < 2; k++) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 4, gl.FLOAT, false, 16, k * 16); gl.vertexAttribDivisor(k, 1) } gl.bindVertexArray(null)
  const CN = 40, colaA = new Float32Array(CN * 2 * 4), colaB = new Float32Array(CN * 2 * 4), mCola = g.malla([[colaA.byteLength, 4], [colaB.byteLength, 4]]), cuadroV = gl.createVertexArray()
  const mallas = {}

  // ---------- tamaño ----------
  function mide() {
    const r = lienzo.getBoundingClientRect(); dpr = min(devicePixelRatio || 1, q.pr) * rit.pr
    const w = max(2, Math.round(r.width * dpr)), h = max(2, Math.round(r.height * dpr))
    if (w === W && h === H && telas) return
    W = lienzo.width = w; H = lienzo.height = h; telas?.forEach((t) => t.suelta()); telas = [g.tela(W, H, { hondo: true })]
    for (let k = 0, a = W, b = H; k < 6; k++) { a = max(2, a >> 1); b = max(2, b >> 1); telas.push(g.tela(a, b, { formato: g.flota ? gl.R11F_G11F_B10F : gl.RGBA8 })) }
    if (S.mirador?.filtro) S.mirador.fovM = max(0.86, (0.6 * H) / W)
    toca(1)
    // Cambiar el tamaño del lienzo lo limpia: se dibuja otra vez ahí mismo, o se vería un cuadro negro.
    if (cuadros && corre) { camara(0); dibuja() }
  }
  const rit = ritmo(1, (r) => { S.ligero = r.ligero; mide() })
  let activo = 0; const toca = (s = 2) => (activo = max(activo, S.t + s))
  const recupera = () => { gl.bindFramebuffer(gl.FRAMEBUFFER, telas[0].f); marco() }

  // ---------- un cuadro ----------
  const mezclaNormal = () => { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA) }, mezclaLuz = () => { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE) }
  const comun = () => ({ vista, lente, pant, corre: corre2 }), tira4 = () => { gl.bindVertexArray(cuadroV); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) }
  const tonos = {}, tono = (b) => (tonos[b.id] ??= lineal(b.tono ?? '#ffffff'))
  // Cuánto mide en pantalla. De lejos se agranda para que se vea; al acercarse toma su tamaño verdadero.
  function radioVisto(b, d) {
    const px = { sol: 8, planeta: b.r > 20000 ? 5.4 : 3.7, luna: 2.1, enano: 2.6 }[b.clase] ?? 0
    if (S.verdad) return max(b.radio, 0.55 * dpr * pxAng * d); const m = px * dpr * pxAng * d * (S.mirador?.fijo && S.activas.has(b.id) ? 0.8 : S.mirador ? 0.3 : 1); return (b.radio ** 4 + m ** 4) ** 0.25
  }
  function visibles() {
    const L = []
    for (const id in TODOS) {
      const b = TODOS[id]; if (S.mirador?.en === id || id === 'galaxia') continue
      if ((b.clase === 'nave' && (!S.capas.naves || S.remoto)) || S.j < b.desde || S.j > b.hasta) continue
      const p = donde(id, S.j), r = resta(p, cam.p), d = largo(r); let fuerza = 1
      if (b.clase === 'luna') { const o = (b.semieje / largo(resta(donde(b.madre, S.j), cam.p))) / (pxAng * dpr); fuerza = suave(16, 34, o); if (!fuerza) continue }
      const chico = b.clase === 'cometa' || b.clase === 'asteroide' || b.clase === 'interestelar' || b.clase === 'nave' || b.clase === 'enano'
      if (chico) { const lejosDe = b.clase === 'nave' ? 1 : 1; if (S.mirador && !S.activas.has(id) && id !== S.foco) continue; fuerza = (S.activas.has(id) || id === S.foco ? 1 : b.clase === 'nave' ? 0.75 : 0.55) * lejosDe }
      L.push({ b, p, r, d, fuerza, radio: radioVisto(b, d), w: punt(r, cam.F) })
    }
    return L.sort((x, y) => y.d - x.d)
  }
  function sombras(b, p, M, solDir) {
    // Quién se pone entre este mundo y el Sol: sus lunas, su planeta o sus hermanas.
    const s = new Float32Array(16), fam = [...(DE[b.id] ?? []), ...(b.madre ? [b.madre, ...DE[b.madre].filter((x) => x !== b.id)] : [])], c = []
    for (const id of fam) { const o = TODOS[id], v = resta(donde(id, S.j), p), a = punt(v, solDir); if (a <= 0) continue; const l = sqrt(max(0, punt(v, v) - a * a)), al2 = o.radio + b.radio + a * (0.00465 / largo(p)); if (l < al2) c.push([l / al2, v, o]) }
    c.sort((x, y) => x[0] - y[0]).slice(0, 4).forEach(([, v, o], i) => s.set([punt(v, M[0]) / b.radio, punt(v, M[1]) / b.radio, punt(v, M[2]) / b.radio, o.radio / b.radio], i * 4))
    return { s, hay: c.length }
  }
  const plano = (M) => new Float32Array([...M[0], ...M[1], ...M[2]])
  const AIRE_CLARO = { c: [1.1, 0.6, 0.22, 0.09], alto: 0.02, rojo: 0.5 }
  function dibujaMundo({ b, p, r, d, radio, w }) {
    const px = radio / d / pxAng
    if (w < -radio * 3) return
    const T = mapa(b.id, px / dpr, b.radio / d / pxAng / dpr); if (!g.listo(P.mundo)) return
    const f = mapas[b.id].f, gas = b.gas && !(f && b.id === 'titan'), aire = f && b.id === 'titan' ? AIRE_CLARO : b.aire, blando = b.foto === 'tierra', M = giro(b.id), solDir = uno(por(p, -1)), an = b.anillo, R = b.r, dr = d / radio, borde = dr / sqrt(max(1e-4, dr * dr - 1))
    const rA = b.aire ? 1 + max(b.aire.alto * 9, b.id === 'tierra' ? 0.05 : 0) : 1.004, cubreA = dr > rA * 1.004 ? (rA * dr) / sqrt(dr * dr - rA * rA) : dr * 6
    const ra = an ? (an.a / R) * 1.01 : 0, ancho = an ? max(borde * 1.1, dr > ra * 1.12 ? (ra * dr) / sqrt(dr * dr - ra * ra) : dr * 2.6) : cubreA + (2 * pxAng * dr)
    // Un plano que mira a la cámara, atravesado por el centro del mundo.
    const fz = uno(r), cx = uno(cruz(fz, abs(fz[2]) > 0.99 ? [0, 1, 0] : [0, 0, 1])), cy = cruz(cx, fz), aEje = (v) => [punt(v, M[0]), punt(v, M[1]), punt(v, M[2])], so = sombras(b, p, M, solDir)
    if (!T) return
    if (b.nubes) { if (!nubesT && g.listo(P.nubes) && turno !== cuadros) { turno = cuadros; nubesT = g.cubo(q.mapa, P.nubes, {}); recupera() } if (typeof nocheT === 'function' && turno !== cuadros && g.listo(P.foto)) { turno = cuadros; nocheT(); recupera() } }
    mezclaNormal(); gl.enable(gl.DEPTH_TEST); gl.depthMask(true)
    g.usa(P.mundo, { ...comun(), centro: r, radio, ancho, cx, cy, c: aEje(por(r, 1 / radio)), sol: aEje(solDir), ejes: plano(M), mapa: T, luces: b.id === 'tierra' && !S.remoto ? suave(1885, 1990, 2000 + (S.j - 2451545) / 365.25) : 0, nubes: nubesT ?? vacioC, noche: typeof nocheT === 'object' && nocheT ? nocheT : vacioC, conNubes: b.nubes && nubesT ? 1 : 0, giroNubes: (S.j * 0.09) % (2 * PI),
      aro: an ? (b.aroT ??= g.textura(aro(an), { w: 2048, h: 1, srgb: true, mapas: true })) : vacia, anillo: an ? [an.de / R, an.a / R, 0, 0] : [0, 0, 0, 0], achata: b.achata ?? 0, px: pxAng, relieve: f?.relieve ?? b.relieve ?? b.roca?.relieve ?? b.gas?.relieve ?? 0, sombreado: nivel ? suave(26, 90, px / dpr) * (nivel > 1 ? 1 : 0.9) * (f ? 0.85 : b.sombreado ?? 1) : 0, tope: f?.tope ?? 0, alza: f ? (f.sombra ?? 0.02) : 0.1 * (b.relieve ?? b.roca?.relieve ?? 0) * (blando ? 0.45 : 1), blando: blando ? 1 : 0, ...rebota(b, p, M, px / dpr), gas: gas ? 1 : 0, brillo: b.clase === 'luna' ? 0.003 : 0.005, claro: b.claro ?? (gas ? 0.66 : 1), t: S.t, fino: !gas && !blando && nivel ? suave(260, 900, px) : 0,
      solAng: 0.00465 / largo(p), rojo: b.id === 'luna' && so.hay ? 1 : 0, aurora: b.id === 'tierra' ? (S.aurora ?? 0.10) * (1 - (S.relleno ?? 0)) * suave(40, 120, px) : 0, semilla: 1, golpe: S.golpe?.en === b.id ? S.golpe.a : NADA4, golpe2: S.golpe?.en === b.id ? S.golpe.b : NADA4, golpeC: S.golpe?.c ?? [0, 0, 0], aire: aire?.c ?? NADA4, aire2: [aire?.alto ?? 1, aire?.rojo ?? 0, 0, 0], sombra: so.s, polo: punto(80.7, -72.7) })
    tira4()
  }
  // La luz que rebota en el planeta e ilumina el lado oscuro de sus lunas, como la luz cenicienta de la nuestra.
  function rebota(b, p, M, px) {
    // De lejos, un mundo de cuatro pixeles con su lado oscuro parece mordido: ahí se dibuja como un punto de luz.
    if (px < 13 && !S.mirador?.fijo && b.clase !== 'sol') { const n = uno(resta(cam.p, p)); return { rebote: [punt(n, M[0]), punt(n, M[1]), punt(n, M[2]), 2.5 * suave(13, 7, px)], reboteC: [1, 0.98, 0.95] } }
    // Al llegar de Meridiano la Tierra viene clara por completo; la noche aparece poco a poco.
    if (b.id === 'tierra' && S.relleno > 0.004) { const n = uno(resta(cam.p, p)); return { rebote: [punt(n, M[0]), punt(n, M[1]), punt(n, M[2]), 2 * S.relleno], reboteC: [1, 0.98, 0.95] } }
    const m = b.madre ? TODOS[b.madre] : b.id === 'tierra' ? TODOS.luna : null; if (!m) return { rebote: [0, 0, 1, 0], reboteC: [0, 0, 0] }
    const v = resta(donde(m.id, S.j), p), l = largo(v), n = por(v, 1 / l), fase = 0.5 - 0.5 * punt(n, uno(por(p, -1))) * -1, t = tono(m)
    return { rebote: [punt(n, M[0]), punt(n, M[1]), punt(n, M[2]), min(0.5, (m.radio / l) ** 2 * 9) * fase + (b.madre ? 0.004 : 0)], reboteC: t }
  }
  // Manchas del Sol: más en los máximos del ciclo, y cada vez más cerca del ecuador.
  function actividad(j) { const a = 2000 + (j - 2451545) / 365.25, m = [1905.9, 1917.6, 1928.3, 1937.3, 1947.4, 1958.2, 1968.9, 1979.9, 1989.9, 2001.9, 2014.3, 2024.8, 2035.8]; const c = m.reduce((x, y) => (abs(y - a) < abs(x - a) ? y : x)), d = a - c; if (abs(d) > 8) return { k: 0.5 + 0.5 * cos((d / 11) * 2 * PI), la: 15 }; return { k: exp(-((d / (d < 0 ? 2.5 : 3.6)) ** 2)), la: max(7, min(28, 16 - d * 2.3)) } }
  function manchas() {
    const v = floor(S.j / 13), k = `${v}`; if (S.manchasK === k) return S.manchas; S.manchasK = k
    const { k: act, la } = actividad(S.j), r = new Float32Array(32); let s = (abs(v) * 7919 + 13) % 2147483647; const az = () => ((s = (s * 16807) % 2147483647) / 2147483647); az(); az()
    for (let i = 0; i < 8; i++) { const hay = az() < act * 1.05 + 0.06, l = (az() < 0.5 ? -1 : 1) * (la + (az() - 0.5) * 14), lo = az() * 360, t = 0.03 + az() * az() * 0.10; if (hay) r.set([...punto(l, lo), t * (0.6 + act * 0.6)], i * 4) }
    return (S.manchas = r)
  }
  function dibujaSol({ r, d, radio }) {
    if (!g.listo(P.sol)) return
    const px = radio / d / pxAng, M = giro('sol'), fz = uno(r), cx = uno(cruz(fz, abs(fz[2]) > 0.99 ? [0, 1, 0] : [0, 0, 1])), cy = cruz(cx, fz), dr = d / radio
    mezclaNormal(); gl.enable(gl.DEPTH_TEST); gl.depthMask(true)
    g.usa(P.sol, { ...comun(), centro: r, radio, ancho: 7.5 * (dr / sqrt(dr * dr - 1)), cx, cy, c: por(r, 1 / radio), ejes: plano(M), t: S.t, px: pxAng, cerca: suave(120, 420, px), region: manchas(), corona: S.corona ?? 1, estallido: S.estallido ?? 0, donde: S.donde ?? [1, 0, 0] }); tira4()
  }
  const PALETA = Object.fromEntries(['mercurio:#c9b8a4', 'venus:#f1d58f', 'tierra:#6fb4ff', 'marte:#ff8a5c', 'jupiter:#f0c79a', 'saturno:#f3dc9e', 'urano:#9eeaf0', 'neptuno:#7da6ff', 'luna:#dcdcdc'].map((x) => { const [a, b] = x.split(':'); return [a, lineal(b)] }))
  function orbitas(L) {
    if (!S.capas.orbitas || S.limpio || S.mirador || !g.listo(P.orbita)) return
    mezclaLuz(); gl.enable(gl.DEPTH_TEST); gl.depthMask(false); gl.bindVertexArray(cuadroV)
    // Junto a un mundo, las órbitas de los demás se apagan para no estorbar.
    const cerca1 = suave(0.25, 0.02, cam.d / max(0.3, largo(cam.p)))
    const pinta = (id, el, centro, fuerza, color) => {
      const b = TODOS[id], { a, e, i, nodo, peri, m } = el, ci = cos(i * RAD), si = sin(i * RAD), cn = cos(nodo * RAD), sn = sin(nodo * RAD), cw = cos(peri * RAD), sw = sin(peri * RAD), be = a * sqrt(1 - e * e)
      const X = [cn * cw - sn * sw * ci, sn * cw + cn * sw * ci, sw * si], Y = [-cn * sw - sn * cw * ci, -sn * sw + cn * cw * ci, cw * si], E0 = kepler(m * RAD, e), d = resta(donde(id, S.j), cam.p), tam = a / max(1e-12, largo(resta(centro, cam.p))) / pxAng / dpr
      const f = fuerza * (1 - (S.lejosO ?? 0)) * suave(9, 30, tam) * (1 - suave(0.02, 0.0005, largo(d) / a)) * (id === S.foco || b.clase === 'luna' ? 1 : 1 - 0.72 * cerca1); if (f < 0.01) return
      g.usa(P.orbita, { ...comun(), donde: d, ea: por(X, a), eb: por(Y, be), E0, e, grueso: (id === S.foco ? 1.5 : 1) * dpr, hueco: radioVisto(b, largo(d)), abre: min(1, max(0.02, (largo(d) / a) * 1.5)), estela: 2.2, color: [...color, f] }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, (N + 1) * 2)
    }
    for (const id of PLANETAS) pinta(id, elementos(id === 'tierra' ? 'baricentro' : id, S.j), [0, 0, 0], S.foco === id ? 1 : 0.62, PALETA[id])
    for (const { b, fuerza } of L) if (b.clase === 'luna' && b.id !== 'luna') pinta(b.id, b.elem(S.j), donde(b.madre, S.j), fuerza * (S.foco === b.id ? 0.7 : 0.30), [0.5, 0.62, 0.8])
  }
  // Una línea por puntos: órbitas de cometas, caminos de las sondas y la órbita de la Luna.
  function hilo(puntos, centro, color, grueso, alfa) {
    if (!g.listo(P.hilo)) return
    const n = min(HN, puntos.length)
    for (let k = 0; k < n; k++) { const x = puntos[k]; hiloD[k * 4] = x[0] + centro[0] - cam.p[0]; hiloD[k * 4 + 1] = x[1] + centro[1] - cam.p[1]; hiloD[k * 4 + 2] = x[2] + centro[2] - cam.p[2]; hiloD[k * 4 + 3] = alfa(k / (n - 1), x) }
    gl.bindBuffer(gl.ARRAY_BUFFER, hiloB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, hiloD.subarray(0, n * 4)); mezclaLuz(); gl.enable(gl.DEPTH_TEST); gl.depthMask(false)
    g.usa(P.hilo, { ...comun(), grueso: grueso * dpr, color }); gl.bindVertexArray(hiloV); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n - 1)
  }
  // Las constelaciones, solo de noche y desde el suelo.
  function figuras() {
    const m = S.mirador; S.noche = m ? suave(-0.04, -0.2, punt(uno(por(cam.p, -1)), m.arriba)) : 0; const f = S.noche * suave(13, 24, m?.fov ?? 0) * S.luzCielo
    if (!S.capas.figuras || f < 0.02) return
    for (const c of datos.figuras) hilo(c.puntos, cam.p, [0.42, 0.62, 1, f * (S.figura === c.n ? 0.42 : 0.15)], S.figura === c.n ? 1.1 : 0.9, (_, x) => x[3])
  }
  const caminos = {}
  // Se quedan los puntos donde el camino se dobla, y los rectos se quitan: así caben los encuentros con cada planeta.
  function aligera(l) {
    for (let e = 4e-4; ; e *= 1.7) {
      const si = new Uint8Array(l.length), cola = [[0, l.length - 1]]; si[0] = si[l.length - 1] = 1; let n = 2
      while (cola.length) { const [a, b] = cola.pop(); if (b - a < 2) continue; const u = resta(l[b], l[a]), uu = punt(u, u) || 1e-30; let q = 0, m = 0; for (let k = a + 1; k < b; k++) { const v = resta(l[k], l[a]), t = max(0, min(1, punt(v, u) / uu)), x = largo(resta(v, por(u, t))) / max(0.3, largo(l[k])); if (x > m) { m = x; q = k } } if (m > e) { si[q] = 1; n++; cola.push([a, q], [q, b]) } }
      if (n < HN - 10) return l.filter((_, k) => si[k])
    }
  }
  function camino(b) {
    // Los cometas llevan su elipse; las sondas, por donde pasaron.
    // Cada regreso de un cometa tiene su propia órbita: el camino dibujado es el de la fecha que se ve.
    const o = b.orbita?.(S.j)
    const c = (caminos[o?.desde ? b.id + o.desde : b.id] ??= (() => {
      if (b.clase === 'luna') return null
      if (b.c) { const { e, q: q0 } = o, l = [], tope = e < 1 ? min(PI, 1e9) : acos(-1 / e) * 0.985, lejos2 = 60; for (let k = 0; k <= 420; k++) { const s = (k / 420) * 2 - 1, nu = s * tope * (e < 1 ? 1 : 1), r = (q0 * (1 + e)) / (1 + e * cos(nu)); if (r > lejos2 && e > 0.9) continue; l.push(b.enAngulo(nu, r, o)) } return l }
      const l = []; for (const t of b.tramos.filter((x) => x.c === 'sol')) for (let k = 1; k < t.t.length; k++) for (let m = k > 1 ? 1 : 0; m <= 6; m++) { const j = t.t[k - 1] + ((t.t[k] - t.t[k - 1]) * m) / 6; l.push(Object.assign(b.donde(j, donde), { j })) } return aligera(l)
    })()); return c
  }
  function cometa({ b, p, r, d }) {
    const rs = largo(p); if (rs > 6 || !b.fuerza || !g.listo(P.cola)) return
    const ap = S.apaga?.[b.id], vive = ap ? 1 - suave(ap[0], ap[1], S.j) : 1, resto = ap ? (1 - vive) * 0.34 * (1 - suave(ap[1], ap[1] + 0.55, S.j)) : 0
    const act = min(1.6, 1.5 / rs) ** 1.5 * b.fuerza * suave(6, 3.2, rs), v = uno(resta(donde(b.id, S.j), b.donde(S.j - 0.5, donde))), sal = uno(p), largoC = (b.cola ?? 0.5) * min(1.5, act * 0.8), lejosC = suave(largoC * 0.02, largoC * 0.22, d), viva = b.id === S.foco || S.activas.has(b.id) ? 1.25 : 0.8
    mezclaLuz(); gl.enable(gl.DEPTH_TEST); gl.depthMask(false); gl.disable(gl.CULL_FACE)
    const cola = (L, curva, ancho, color, hilos, luz, base, atras = 1) => {
      for (let k = 0; k < CN; k++) {
        const s = (k / (CN - 1)) ** 1.6, x = [0, 1, 2].map((i) => r[i] * atras + sal[i] * s * L - v[i] * s * s * L * curva), tan2 = uno([0, 1, 2].map((i) => sal[i] - v[i] * 2 * s * curva)), lado = uno(cruz(tan2, uno(x))), an = L * ancho * (0.05 + s ** 0.8) + base
        for (let m = 0; m < 2; m++) { const o = (k * 2 + m) * 4, z = m ? 1 : -1; colaA.set([x[0] + lado[0] * an * z, x[1] + lado[1] * an * z, x[2] + lado[2] * an * z, luz], o); colaB.set([z, s, 0, 0], o) }
      }
      mCola.cambia(0, colaA); mCola.cambia(1, colaB); g.usa(P.cola, { ...comun(), color, t: S.t * 0.5, hilos }); gl.bindVertexArray(mCola.v); gl.drawArrays(gl.TRIANGLE_STRIP, 0, CN * 2)
    }
    if (lejosC > 0.01) for (const [L, curva, ancho, color, hilos, luz, f] of [[largoC * 0.72, 0.42, 0.15, [1, 0.82, 0.58], 0.25, 0.55, vive + resto], [largoC, 0.05, 0.045, [0.36, 0.66, 1], 1, 0.75, vive]]) if (f > 0.01) cola(L, curva, ancho, color, hilos, luz * min(1.4, act) * viva * lejosC * f, d * pxAng * 1.5)
    // Junto al núcleo, el gas sale en chorros y casi no brilla: la cabellera solo se nota de lejos.
    if (b.mesa && lejosC < 0.99) { const R = b.radio, at = 1 + 1.35 * R / d, k = (1 - lejosC) * min(1, act) * suave(R * 900, R * 60, d); if (k > 0.01) { cola(R * 26, 0.02, 0.11, [0.72, 0.84, 0.95], 0.6, 0.20 * k, R * 0.8, at); cola(R * 11, 0.10, 0.07, [0.95, 0.90, 0.80], 1, 0.30 * k, R * 0.35, at); luzEn(por(r, at), (R * 5.5) / d / pxAng, [0.45, 0.62, 0.68, 0.06 * k], 2.2) } }
    // La cabeza: una nube de gas de cien mil kilómetros alrededor de un núcleo que casi no se ve.
    const coma = max(7 * dpr, (1.1e5 / UA) * act / d / pxAng), cab = lejosC * (vive + resto * 0.22); if (cab > 0.01) { const x = max(1, coma / (H * 0.6)); luzEn(r, min(coma, H * 0.6) * min(1.6, x ** 0.3), [0.62, 0.95, 0.86, 0.75 * cab * min(1.2, act) * max(0.10, x ** -0.55)], max(1.1, 7 * x ** -0.6)) }
  }
  function luzEn(r, tam, color, nucleo = 9, p = P.punto) { if (!g.listo(p)) return; mezclaLuz(); gl.depthMask(false); g.usa(p, { ...comun(), centro: r, tam, color, nucleo }); tira4() }
  function roca({ b, p, r, d, radio }) {
    if (!g.listo(P.malla)) return
    const px = b.radio / d / pxAng, nave = b.clase === 'nave'
    if ((nave ? (0.004 / UA * (b.grande ?? 1)) / d / pxAng : px) < 1.6) return
    const m = (mallas[nave ? (b.modelo ?? b.id) : b.id] ??= (() => { const k = mallaDe(b); let punta = 0; for (let i = 0; i < k.p.length; i += 3) punta = max(punta, hypot(k.p[i], k.p[i + 1], k.p[i + 2])); return { ...g.malla([[k.p, 3], [k.n, 3], [k.c, 4], ...(k.q ? [[k.q, 2]] : [])], k.i), larga: k.i instanceof Uint32Array, punta } })())
    const M = nave ? apunta(b, p) : giro(b.id), esc = nave ? (0.004 / UA) * (b.grande ?? 1) : b.radio, sol = uno(por(p, -1)), cerca = (esc * m.punta) / d / pxAng > 26 && nivel > 0 && g.listo(P.sombra), valor = { ...comun(), centro: r, ejes: plano(M), escala: esc, sol, roca: nave ? 0 : 1, luz: 1, punta: m.punta * 1.01, hay: 0, delSol: plano([[1, 0, 0], [0, 1, 0], [0, 0, 1]]), tapa: (tapaT ??= g.sombra(1024)).t, gordo: nave ? pxAng * d * 0.55 : 0, ...refleja(b, p) }
    const traza = () => { gl.bindVertexArray(m.v); gl.drawElements(gl.TRIANGLES, m.n, m.larga ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, 0) }
    const pinta = () => { gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); g.usa(P.malla, valor); traza() }
    // De cerca, primero se mira desde el Sol: lo que él no ve queda a la sombra.
    if (cerca) {
      const s = M.map((e) => punt(e, sol)), x = uno(cruz(abs(s[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1], s)); valor.hay = 1 / tapaT.n; valor.delSol = plano([x, cruz(s, x), s])
      gl.bindFramebuffer(gl.FRAMEBUFFER, tapaT.f); gl.viewport(0, 0, tapaT.n, tapaT.n); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); g.usa(P.sombra, valor); traza(); recupera()
    }
    const l = esc / d / pxAng > 12 && g.listo(P.copia) && telaLisa(); if (!l) return pinta()
    // De cerca se dibuja aparte, con las orillas lisas, y se pega encima. Luego solo se anota a qué distancia quedó.
    gl.bindFramebuffer(gl.FRAMEBUFFER, l.f); marco(); gl.depthMask(true); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); pinta(); l.pasa(); recupera()
    gl.disable(gl.DEPTH_TEST); mezclaNormal(); g.usa(P.copia, { de: l.t }); g.todo(); gl.colorMask(false, false, false, false); pinta(); gl.colorMask(true, true, true, true)
  }
  let lisaT = null, lisaU = 0, tapaT = null
  function telaLisa() { lisaU = S.t; if (lisaT && (lisaT.w !== W || lisaT.h !== H)) { lisaT.suelta(); lisaT = null } return (lisaT ??= g.lisa(W, H, W * H > 2.4e6 || !nivel ? 2 : 4) ?? false) }
  // Junto a un planeta, su luz pinta la panza de la nave.
  function refleja(b, p) { if (b.clase !== 'nave' || !b.baja) return { abajo: [0, 0, 0, 0], abajoC: [0, 0, 0] }; const v = resta(donde(b.madre, S.j), p), l = largo(v), n = por(v, 1 / l); return { abajo: [...n, min(1, (TODOS[b.madre].radio / l) ** 2 * 1.1) * max(0, punt(n, uno(p)))], abajoC: b.madre === 'tierra' ? [0.42, 0.66, 1.05] : tono(TODOS[b.madre]) } }
  // Casi todas las sondas voltean su antena hacia la Tierra.
  function apunta(b, p) { if (b.baja && b.madre === 'tierra') { const [x, y, a] = marcoDe(b.id); return b.mira === 'cielo' ? [y, uno(cruz(suma(por(a, 0.8), por(x, 0.6)), y)), uno(suma(por(a, 0.8), por(x, 0.6)))] : [uno(cruz(x, por(a, -1))), x, por(a, -1)] } const z = b.mira === 'sol' ? uno(por(p, -1)) : b.mira === 'sol-atras' ? uno(p) : uno(resta(donde('tierra', S.j), p)), x = uno(cruz([0, 0, 1], z)); return [x, cruz(z, x), z] }

  function dibuja() {
    cuadros++; if (lisaT && S.t - lisaU > 12) { lisaT.suelta(); lisaT = null }
    const dg = largo(cam.p), afuera = suave(7.2, 8.7, log(max(1, dg)) / Math.LN10), L = visibles(); S.L = L; S.afuera = afuera
    gl.bindFramebuffer(gl.FRAMEBUFFER, telas[0].f); marco(); gl.depthMask(true); gl.clearColor(0, 0, 0, 1); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.depthFunc(gl.LEQUAL)
    // El cielo.
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND)
    if (!cielo && g.listo(P.cielo)) { cielo = g.cubo(q.cielo, P.cielo, { galaxia: plano(GAL) }); recupera() }
    // De día el cielo azul tapa las estrellas; en un eclipse total salen las más brillantes. Por el telescopio se ve el fondo.
    const mi = S.mirador, aK = mi ? suave(12, 30, mi.fov) : 0, sA = mi ? punt(uno(por(cam.p, -1)), mi.arriba) : 0, nEs = mezcla(1, max(suave(-0.03, -0.17, sA), 0.3 * suave(0.96, 1, S.tapado ?? 0)), aK), nVi = mezcla(1, suave(-0.12, -0.29, sA), aK)
    const dentro = 1 - suave(0.05, 0.75, afuera)
    if (cielo && dentro > 0 && g.listo(P.fondo)) { g.usa(P.fondo, { vista, lente, corre: corre2, cielo, luz: 0.62 * dentro * S.luzCielo * nVi * (mi && mi.fov < 12 && punt(cam.F, uno(por(cam.p, -1))) > 0.99 ? 0 : 1) }); g.todo() }
    if (dentro > 0 && g.listo(P.estrella)) { mezclaLuz(); g.usa(P.estrella, { vista, lente, corre: corre2, tam: 2.1 * dpr, luz: dentro * S.luzCielo * 0.9 * nEs }); gl.bindVertexArray(mEst.v); gl.drawArrays(gl.POINTS, 0, nEst) }
    figuras()
    if (afuera > 0 && g.listo(P.galaxia)) {
      if (!disco && g.listo(P.disco)) { const n = nivel ? 2048 : 1024; disco = g.tela(n, n, { formato: gl.RGBA8, mapas: true }); gl.bindFramebuffer(gl.FRAMEBUFFER, disco.f); gl.viewport(0, 0, n, n); g.usa(P.disco); g.todo(); disco.mapas(); recupera() }
      mezclaNormal(); if (disco && g.listo(P.plano)) { g.usa(P.plano, { ...comun(), centro: resta(CENTRO_GALAXIA, cam.p), cx: por(GAL[0], RG * 1.0761), cy: por(GAL[1], RG * 1.0761), disco: disco.t, luz: afuera }); tira4() }
      g.usa(P.galaxia, { ...comun(), centro: resta(CENTRO_GALAXIA, cam.p), ejes: plano(GAL), escala: RG, tam: H * 0.62, luz: afuera, tope: H * 0.32 }); gl.bindVertexArray(mGal.v); gl.drawArrays(gl.POINTS, 0, G2.n)
      luzEn(por(cam.p, -1), 13 * dpr, [0.62, 1, 0.82, 1.5 * afuera], 9)
    }
    // Lo macizo, de lejos a cerca.
    if (dg < 3e6) {
      for (const o of L) { const c = o.b.clase; if (c === 'sol') dibujaSol(o); else if (o.b.mesa || c === 'nave') roca(o); else dibujaMundo(o) }
      orbitas(L)
      if (S.capas.cinturon && !S.mirador && g.listo(P.polvo)) { mezclaLuz(); gl.enable(gl.DEPTH_TEST); gl.depthMask(false); const lu = suave(0.02, 0.3, dg) ; for (const k of mPol) { g.usa(P.polvo, { ...comun(), cam: cam.p, dias: S.j - k.epoca, tam: k.tam * dpr, luz: k.luz * (k.rango ? suave(k.rango[0], k.rango[1], dg) * suave(k.rango[3], k.rango[2], dg) : suave(2500, 260, dg)), lejos: [k.lejos, 0.02], color: k.color }); gl.bindVertexArray(k.m.v); gl.drawArrays(gl.POINTS, 0, floor(k.n * q.polvo)) } }
      const cercaT = largo(resta(donde('tierra', S.j), cam.p))
      if (S.capas.viento && !S.mirador && g.listo(P.viento) && dg < 120) { const hasta = 5.2; mezclaLuz(); gl.enable(gl.DEPTH_TEST); gl.depthMask(false); gl.disable(gl.CULL_FACE); const a = new Float32Array(24), b = new Float32Array(24); [...S.nubes, ...(S.nubes.length ? [] : S.fondo ?? [])].forEach((n, i) => { const x = nube(n); if (x && i < 6) { a.set(x.a, i * 4); b.set(x.b, i * 4) } }); g.usa(P.viento, { ...comun(), cam: cam.p, hasta, t: S.j % 25380, luz: suave(0.012, 0.12, dg) * suave(120, 30, dg) * suave(0.002, 0.05, cercaT) * (S.fuerteViento ?? 1) * (S.nubes.length ? 1 : mezcla(1, 0.3, suave(4.5, 7, dg))) * (cam.id === 'sol' ? 1 : suave(0.008, 0.15, cam.d)), nube: a, nube2: b }); gl.bindVertexArray(mVie.v); gl.drawElements(gl.TRIANGLES, mVie.n, gl.UNSIGNED_SHORT, 0) }
      if (S.capas.burbuja && dg > 25 && g.listo(P.burbuja)) { const r = por(cam.p, -1), d = largo(r), R = 119, fz = uno(r), cx = uno(cruz(fz, abs(fz[2]) > 0.99 ? [0, 1, 0] : [0, 0, 1])), cy = cruz(cx, fz), dr = d / R; mezclaLuz(); gl.disable(gl.DEPTH_TEST); g.usa(P.burbuja, { ...comun(), centro: dr > 1.02 ? r : por(cam.F, R), radio: R, ancho: dr > 1.02 ? dr / sqrt(dr * dr - 1) : 2.2, cx: dr > 1.02 ? cx : cam.R, cy: dr > 1.02 ? cy : cam.U, c: por(r, 1 / R), luz: suave(25, 90, dg) * suave(9000, 900, dg) * (0.05 + 0.6 * min(1, abs(dr - 1) / 0.9)) * (S.verBurbuja ? 1 : 0.3 * (cam.id === 'sol' ? 1 : suave(0.5, 30, cam.d))), t: S.t * 0.4, nariz: ecliptica(270, -24) }); tira4() }
      for (const o of L) {
        const { b, r, d, fuerza, p } = o, viva = b.id === S.foco || S.activas.has(b.id)
        if (b.clase === 'cometa' || b.clase === 'interestelar') cometa(o)
        if (viva && !S.mirador && !S.limpio && (b.c || b.clase === 'nave')) { const l = camino(b); if (l?.length > 2) hilo(l, [0, 0, 0], [...tono(b), b.clase === 'nave' ? 0.62 : 0.5], 1.1, b.clase === 'nave' ? (s, x) => (x.j > S.j ? 0.16 : 0.9) * (REPITE[b.id] ? exp(-abs(x.j - S.j) / REPITE[b.id]) : 1) : () => 0.8) }
        if (b.id === 'luna' && fuerza > 0 && S.capas.orbitas && !S.mirador && !S.limpio) hilo(b.vuelta1(S.j), donde('tierra', S.j), [0.7, 0.75, 0.82, 0.34 * fuerza], 1, (s) => 0.25 + 0.75 * s)
        // Un brillo suave para lo que de lejos es apenas un punto.
        const px = o.radio / d / pxAng / dpr
        // Frente al Sol el planeta se ve negro: ahí no lleva resplandor.
        if (S.mirador?.fijo && S.activas.has(b.id)) continue
        if (b.clase === 'planeta' && px < 14) luzEn(r, max(S.verdad ? 4.5 : 13, px * 3.4) * dpr, [...tono(b), 0.5 * suave(14, 5, px) * (S.mirador?.fov > 12 ? AVISTA[b.id] ?? 1 : 1)], 5)
        else if (S.apaga?.[b.id]?.[1] < S.j) continue
        else if ((b.mesa || b.clase === 'nave' || b.clase === 'enano') && b.radio / d / pxAng < 3) luzEn(r, (viva ? 9 : 5.5) * dpr, [...tono(b), (viva ? 1.6 : 0.62) * (fuerza < 1 && dg > 300 ? 0.6 : 1)], 12)
      }
      const suelo = (cerros) => { const m = S.mirador; if (!(m?.fov > 12) || !g.listo(P.suelo)) return; gl.disable(gl.DEPTH_TEST); mezclaNormal(); g.usa(P.suelo, { cerros, vista, lente, corre: corre2, arriba: m.arriba, norte: m.norte, sol: uno(por(cam.p, -1)), tapado: 1 - 0.97 * (S.tapado ?? 0), aireK: suave(12, 30, m.fov) }); g.todo() }; suelo(0)
      for (const f of [...(S.fijos ?? []), ...(S.dibujos ?? [])]) f({ hilo, luzEn, resta, cam, S, tono, dpr, H, pxAng, por, suma, uno, cruz })
      const s = L.find((o) => o.b.id === 'sol'); if (s && s.w > 0) { const px = s.radio / s.d / pxAng, tap = L.some((o) => o.d < s.d && o.b.id !== 'sol' && hypot(...cruz(uno(o.r), uno(s.r))) < o.radio / o.d * 0.98 && punt(o.r, s.r) > 0); const m = S.mirador, bajo = m && punt(s.r, m.arriba) < -0.012 * s.d; if (!tap && !bajo && !m?.filtro) { gl.disable(gl.DEPTH_TEST); luzEn(s.r, min(H * 0.7, max((S.verdad && !m ? 16 : 70) * dpr, px * 6)), [1, 0.82, 0.58, 0.5 * suave(H * 0.35, H * 0.04, px)], 26, P.destello); if (m && punt(s.r, m.arriba) < 0.2 * s.d) suelo(1) } }
    }
    acaba()
  }
  // Una tormenta: ángulo, ancho, distancia del frente y fuerza según los días que han pasado.
  function nube(n) { const d = S.j - n.j; if (d < 0 || d > (n.dura ?? 6)) return null; const v = n.v / 1731.46, R = 0.02 + v * d * (1 - 0.018 * d); return R > 5.2 ? null : { a: [n.az, n.ancho ?? 0.62, R, (n.k ?? 1) * suave(5, 2, R) * suave(0, 0.05, d)], b: [n.luz ?? 1.5, 0, 0, 0] } }
  function acaba() {
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(false)
    if (![P.baja, P.sube, P.final].every((p) => g.listo(p))) return
    for (let k = 1; k < telas.length; k++) { const a = telas[k - 1], b = telas[k]; gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); gl.viewport(0, 0, b.w, b.h); g.usa(P.baja, { de: a.t, paso: [0.5 / b.w, 0.5 / b.h], primero: k === 1 ? 1 : 0 }); g.todo() }
    mezclaLuz(); for (let k = telas.length - 2; k > 0; k--) { const a = telas[k + 1], b = telas[k]; gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); gl.viewport(0, 0, b.w, b.h); g.usa(P.sube, { de: a.t, paso: [0.5 / a.w, 0.5 / a.h], peso: 0.72 }); g.todo() }
    gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); g.usa(P.final, { de: telas[0].t, brillo: telas[1].t, luz: S.luz, t: S.t, velo: S.velo, fuerza: S.mirador?.filtro ? 0.08 : 0.62, colorVelo: [0.012, 0.016, 0.035] }); g.todo()
  }

  // ---------- el paso del tiempo ----------
  let corre = false, u = 0, marca = 0, antesJ = 0
  S.luzCielo = 1
  function paso(ms) {
    marca = requestAnimationFrame(paso); const pasa = (ms - u) / 1000, vivo = S.t < activo || vuelo || cam.va || cam.vl
    // Sin nadie tocando bastan treinta cuadros por segundo; en pausa y sin nada que se mueva, ninguno.
    if (pasa < (vivo ? 0.007 : S.t - activo > 40 && abs(S.v) < 0.01 ? 0.064 : 0.030)) return
    u = ms; const dt = min(0.05, max(0.001, pasa)); S.t += dt
    const antes = S.j; if (S.anda) S.j += S.v * min(0.1, pasa); al.antes?.(dt)
    // «jg» es la hora con que giran los planetas.
    const va = S.j - antes, tope = 0.14 * dt; S.jg = abs(va) <= tope * 1.01 ? S.j : (S.jg ?? S.j) + max(-tope, min(tope, va))
    for (let k = 0; k < 2; k++) if (estorbo[k] !== quiereE[k]) { estorbo[k] += (quiereE[k] - estorbo[k]) * (quieto ? 1 : 1 - exp(-dt * 6)); if (abs(estorbo[k] - quiereE[k]) < 0.5) estorbo[k] = quiereE[k]; toca(0.3) }
    camara(dt)
    if (!vivo && !S.anda && S.j === antesJ && (quieto || S.quieta || cam.d > 5)) return
    antesJ = S.j; al.mirada?.(); if (vivo && cuadros > 40) rit.cuadro(pasa); dibuja(); al.despues?.(dt)
  }
  const anda = (si) => { if (si && gl.isContextLost()) return; if (si === corre) return; corre = si; cancelAnimationFrame(marca); if (si) { u = performance.now(); marca = requestAnimationFrame(paso) } }
  lienzo.addEventListener('webglcontextlost', (e) => { e.preventDefault(); anda(false); al.falla?.() }); lienzo.addEventListener('webglcontextrestored', () => al.vuelve?.())
  new ResizeObserver(() => mide()).observe(lienzo); mide()

  // ---------- manos ----------
  // «manos» suma lo que gira y se acerca quien está mirando. La guía lo usa, porque la escena también se mueve sola.
  const dedos = new Map(), manos = { giro: 0, cerca: 0 }; let pinza = 0, movio = 0
  lienzo.addEventListener('pointerdown', (e) => { lienzo.setPointerCapture(e.pointerId); dedos.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: e.timeStamp }); if (dedos.size === 1) movio = 0; pinza = 0; cam.va = cam.vl = 0; al.mano?.() })
  lienzo.addEventListener('pointermove', (e) => {
    const p = dedos.get(e.pointerId); if (!p) { al.pasa?.(e); return }
    const dx = e.clientX - p.x, dy = e.clientY - p.y, dt = max(4, e.timeStamp - p.t) / 1000; p.x = e.clientX; p.y = e.clientY; p.t = e.timeStamp; movio = max(movio, hypot(e.clientX - p.x0, e.clientY - p.y0))
    if (dedos.size === 1 && movio > 4 && S.mirador) { const m = S.mirador, k = pxAng * dpr; manos.giro += (abs(dx) + abs(dy)) * 0.0052; if (!m.fijo) { m.a = null; m.az -= (dx * k) / max(0.3, cos(m.h)); m.h = max(bajoM(m), min(1.5, m.h + dy * k)) } }
    else if (dedos.size === 1 && movio > 4) { const k = 0.0052; gira(-dx * k, dy * k); if (!vuelo) cam.va += ((-dx * k) / dt * 0.55 - cam.va) * 0.35; if (!vuelo) cam.vl += ((dy * k) / dt * 0.55 - cam.vl) * 0.35 }
    if (dedos.size === 2) { const [a, b] = [...dedos.values()], l = hypot(a.x - b.x, a.y - b.y); if (pinza) acerca(pinza / l); pinza = l; movio = 99 }
    toca()
  })
  const suelta = (e) => { const p = dedos.get(e.pointerId); if (!p) return; dedos.delete(e.pointerId); pinza = 0; if (e.timeStamp - p.t > 90 || quieto) cam.va = cam.vl = 0; if (movio <= 6 && e.type === 'pointerup') al.toque?.(e); toca(3) }
  lienzo.addEventListener('pointerup', suelta); lienzo.addEventListener('pointercancel', suelta)
  lienzo.addEventListener('wheel', (e) => { e.preventDefault(); acerca(exp(max(-60, min(60, e.deltaY * (e.deltaMode ? 24 : 1))) * (e.ctrlKey ? 0.012 : 0.0032))); al.mano?.(); toca() }, { passive: false })
  function gira(a, l) { manos.giro += abs(a) + abs(l); if (S.mirador) { const m = S.mirador; if (!m.fijo) { m.a = null; m.az += a * 0.6; m.h = max(bajoM(m), min(1.5, m.h + l * 0.6)) } return toca() } if (vuelo) { if (!vuelo.fijo) { vuelo.az += a; vuelo.al = max(-1.52, min(1.52, vuelo.al + l)) } return toca() } cam.azM += a; cam.alM = max(-1.52, min(1.52, cam.alM + l)); toca() }
  // La Tierra como la enseña Meridiano: centrada en un lugar, con el norte arriba y del mismo tamaño.
  function comoMapa(la, lo) {
    const M = giro('tierra'), v = punto(la, lo), n = [0, 1, 2].map((k) => M[0][k] * v[0] + M[1][k] * v[1] + M[2][k] * v[2]), F0 = por(n, -1), R0 = uno(cruz(F0, [0, 0, 1])), U0 = cruz(R0, F0), as = W / H, f = 1 / tan((cam.fov * RAD) / 2), t = as < 0.8 ? (0.6 * as) / (f * 0.86) : as < 1 ? Math.min(0.34, 0.6 * as) / f : 0.34 / f
    return { az: atan2(n[1], n[0]) - base('tierra'), al: asin(n[2]), d: TODOS.tierra.radio / sin(Math.atan(t)), rol: atan2(punt(M[2], R0), punt(M[2], U0)) }
  }
  function acerca(k) {
    if (k < 1) manos.cerca -= log(k)
    // A medio vuelo no se frena: se llega más cerca o más lejos.
    if (vuelo && !S.mirador) { if (!vuelo.fijo) vuelo.k = max(minimo(vuelo.id) / vuelo.w1, 0.3, min(3, vuelo.k * k)); return toca() }
    if (!S.mirador && k < 1 && cam.dM <= minimo(cam.id) * 1.004) al.tope?.(cam.id, k)
    if (S.mirador) { const m = S.mirador; m.fovM = max(0.015, min(100, (m.fovM ?? m.fov) * k)); return toca() } cam.dM = max(minimo(cam.id), min(LEJOS, cam.dM * k)); al.zoom?.(cam.dM); toca() }
  // Dónde se tocó sobre un mundo: latitud y longitud, o nada. Sin «x», lo que queda al centro de la vista.
  function sobre(id, x, y) { const b = TODOS[id], c = lienzo.getBoundingClientRect(), nx = x === undefined ? 0 : ((x - c.left - estorbo[0]) / c.width) * 2 - 1, ny = x === undefined ? 0 : 1 - ((y - c.top + estorbo[1]) / c.height) * 2, d = uno([0, 1, 2].map((k) => cam.R[k] * (nx / lente[0]) + cam.U[k] * (ny / lente[1]) + cam.F[k])), r = resta(donde(id, S.j), cam.p), tm = punt(r, d), h = b.radio ** 2 - (punt(r, r) - tm * tm); if (h < 0) return null; const p = uno(resta(por(d, tm - sqrt(h)), r)), M = giro(id); return { la: asin(punt(p, M[2])) / RAD, lo: atan2(punt(p, M[1]), punt(p, M[0])) / RAD } }
  const V = { g, P, S, datos, manos, comoMapa, lista: (id) => mapas[id]?.n >= q.mapa && (id !== 'tierra' || (!!fotos.tierra && !!nubesT && typeof nocheT === 'object' && !!nocheT)), cam, q, vuela, anda, mide, toca, gira, acerca, proyecta, foto, conFoto: (id) => fotos[id], rehace, sobre, comoda, minimo, camara, dibuja, donde, ejes, actividad, get vuelo() { return vuelo }, get cuadros() { return cuadros }, get dpr() { return dpr }, get tam() { return [W, H] }, get pxAng() { return pxAng }, rit, base, giro, calma: quieto, estorba(x, y, ya) { quiereE[0] = x; quiereE[1] = y; if (ya) { estorbo[0] = x; estorbo[1] = y } toca(1) }, get listo() { return cuadros > 2 && ['final', 'baja', 'sube', 'sol', 'mundo', 'fondo', 'cielo', 'estrella', 'orbita', 'punto', 'plano', 'disco', 'galaxia'].every((k) => g.listo(P[k])) },
    pon(j) { S.j = j; toca() }, ya() { if (vuelo) vuelo.s = 1 }, en(id, o = {}) { const ll = id === 'galaxia' ? { az: VISTA_G[0], al: VISTA_G[1] } : llegada(id); Object.assign(cam, { id, d: o.d ?? comoda(id), az: o.az ?? ll.az, al: o.al ?? ll.al }); cam.dM = cam.d; cam.azM = cam.az; cam.alM = cam.al; S.foco = id; vuelo = null; al.foco?.(id); toca() } }
  return V
}
