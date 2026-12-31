// Lo que pasa en cada suceso: piedras que entran al aire, choques, lluvias de estrellas, pulsos de luz.
// Todo depende de la fecha y no del reloj de la pantalla: si regresas el tiempo, se ve al revés.
import { punto } from './aspecto.js'
import { TODOS, donde, ejes } from './cuerpos.js'
import { ecliptica } from './orbitas.js'
const { PI, sin, cos, exp, max, min, abs, sqrt, hypot, floor } = Math, HORA = 1 / 24, SEG = 1 / 86400
const suma = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], uno = (a) => { const l = hypot(...a) || 1; return a.map((x) => x / l) }
const sube = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const azar = (n) => { const x = sin(n * 127.1 + 311.7) * 43758.5453; return x - floor(x) }
// Hacia dónde apunta un lugar de la superficie, en la escena.
export function rumboDe(en, la, lo, j) { const M = ejes(en, j), v = punto(la, lo); return [0, 1, 2].map((k) => M[0][k] * v[0] + M[1][k] * v[1] + M[2][k] * v[2]) }
export const lugar = (en, la, lo, j, alto = 1) => suma(donde(en, j), rumboDe(en, la, lo, j), TODOS[en].radio * alto)
// Dónde cae el centro de la sombra de la Luna: la línea que va del Sol a la Luna y sigue hasta la Tierra.
export function sombraEn(j) {
  const l = donde('luna', j), t = donde('tierra', j), d = uno(l), r = suma(l, t, -1), R = TODOS.tierra.radio, b = r[0] * d[0] + r[1] * d[1] + r[2] * d[2], c = r[0] ** 2 + r[1] ** 2 + r[2] ** 2, h = R * R - (c - b * b)
  if (h < 0) return null
  const p = uno(suma(r, d, -b - sqrt(h))), M = ejes('tierra', j)
  return { la: Math.asin(p[0] * M[2][0] + p[1] * M[2][1] + p[2] * M[2][2]) * 180 / PI, lo: Math.atan2(p[0] * M[1][0] + p[1] * M[1][1] + p[2] * M[1][2], p[0] * M[0][0] + p[1] * M[0][1] + p[2] * M[0][2]) * 180 / PI }
}
const CLASES = {
  // Una piedra que entra al aire y estalla. El trazo y el destello se agrandan para que se vean desde lejos.
  bolido({ en = 'tierra', la, lo, rumbo = 2.2, fuerza = 1, j0 }) {
    return ({ S, cam, hilo, luzEn, resta, dpr, pxAng }) => {
      const t = (S.j - j0) / SEG, R = TODOS[en].radio, n = rumboDe(en, la, lo, j0), M = ejes(en, S.j), N = rumboDe(en, la, lo, S.j), e = uno(cruz(M[2], N)), no = cruz(N, e), v = uno([0, 1, 2].map((k) => -N[k] * 0.62 + e[k] * cos(rumbo) + no[k] * sin(rumbo))), c = donde(en, S.j), fin = suma(c, N, R * 1.006); void n
      if (t < -420 || t > 2400) return
      if (t < 0) { const L = [], x = (k) => suma(fin, v, (R * 18.5 * k) / 6378 * 1.0); for (let k = 0; k <= 24; k++) L.push(x(t - 26 * (1 - k / 24))); hilo(L, [0, 0, 0], [1, 0.82, 0.55, 1.5 * sube(-420, -260, t)], 1.3 + fuerza * 0.4, (s) => s * s); luzEn(resta(L[24], cam.p), (6 + fuerza * 4) * dpr, [1, 0.88, 0.66, 1.5 * sube(-420, -200, t)], 9) }
      else {
        const k = exp(-t / 70), p = resta(fin, cam.p), px = R / hypot(...p) / pxAng
        // Nunca llena la pantalla: en un celular el mundo es más ancho que ella.
        const cabe = 0.17 * min(innerWidth, innerHeight) * dpr, ta = min(cabe, px * (0.10 + 0.20 * fuerza)); luzEn(p, ta * (1 + t / 200), [1, 0.76, 0.42, 5 * k * sube(0, 6, t)], 5)
        // El frente de aire que empuja el estallido: se dibuja mucho más grande y rápido que el verdadero.
        for (const [a, f] of [[0, 1], [60, 0.6], [130, 0.35]]) { const r = (t - a) / 900; if (r > 0 && r < 1) { const A = r * (0.10 + 0.16 * fuerza), L = []; for (let q = 0; q <= 72; q++) { const g = (q / 72) * 2 * PI, u = uno([0, 1, 2].map((w) => N[w] * cos(A) + (e[w] * cos(g) + no[w] * sin(g)) * sin(A))); L.push(suma(c, u, R * 1.004)) } hilo(L, [0, 0, 0], [1, 0.72, 0.42, 0.9 * f * (1 - r) ** 1.5], 1.4, () => 1) } }
      }
    }
  },
  // Un choque: destello, columna que se levanta y material que cae alrededor.
  choque({ en, la, lo, fuerza = 1, dura = 40, j0, mancha }) {
    return ({ S, cam, hilo, luzEn, resta, pxAng, dpr }) => {
      const t = (S.j - j0) * 1440, R = TODOS[en].radio, suelto = !!TODOS[en].mesa
      if (t < -8 || t > dura * 60) return
      // Un asteroide casi no tiene peso: el polvo no vuelve a caer ni gira con la roca, y se va alejando.
      const jn = suelto ? j0 : S.j, N = rumboDe(en, la, lo, jn), M = ejes(en, jn), e = uno(cruz(M[2], N)), no = cruz(N, e), c = donde(en, S.j), p0 = suma(c, N, R * 1.004), p = resta(p0, cam.p), px = R / hypot(...p) / pxAng
      if (t < 0) { S.golpe = null; const L = []; for (let k = 0; k <= 16; k++) L.push(suma(p0, uno(suma(N, e, 0.6)), -(t - 1.2 * (1 - k / 16)) * R * 0.32)); hilo(L, [0, 0, 0], [1, 0.8, 0.55, 1.4 * sube(-8, -4, t)], 1.6 + fuerza, (s) => s * s); return void luzEn(resta(L[16], cam.p), (5 + fuerza * 5) * dpr, [1, 0.85, 0.62, 1.6 * sube(-8, -4, t)], 9) }
      const u = t / dura
      // Lo que queda: el suelo quemado, su orilla al rojo que se va apagando y, si el golpe fue enorme, el polvo que tapa el cielo.
      if (mancha) { const { r, tono = [0.05, 0.035, 0.028], polvo = 0, calor = 1 } = mancha; S.golpe = { en, a: [...punto(la, lo), r * sube(-0.02, 0.35, u)], b: [calor * sube(0.02, 0.16, u) * exp(-max(0, u - 0.15) * 2.1), polvo ? -0.2 + 3.7 * sube(0.25, 1.75, u) ** 1.2 : -9, 0.92 * sube(0, 0.2, u), polvo], c: tono } }
      // El destello nunca llena la pantalla: así se ve lo que pasa debajo.
      luzEn(p, min(px * 0.62, 0.24 * min(innerWidth, innerHeight) * dpr) * min(1.25, 0.45 + fuerza * 0.5) * (0.35 + min(1, u * 2)), [1, 0.62 - 0.2 * min(1, u), 0.30 - 0.18 * min(1, u), 5.5 * exp(-u * 4.2) * sube(0, 0.03, u)], 4.5)
      if (suelto) for (let k = 1; k < 5; k++) luzEn(resta(suma(c, N, R * (1 + 0.5 * k * (1 - exp(-u * 1.6)))), cam.p), px * (0.35 + 0.22 * k) * (1 - exp(-u * 3)), [0.9, 0.86, 0.78, 0.16 * exp(-u * 0.3)], 1.5)
      for (let k = 0; k < 34; k++) {
        const g = azar(k) * 2 * PI, i = 0.45 + azar(k + 50) * 0.75, vel = (0.25 + 0.75 * azar(k + 90)) * fuerza, tt = suelto ? 2.6 * (1 - exp(-u * 1.6)) : min(u * 1.8, 2.2), L = []; if (tt <= 0) continue
        for (let q = 0; q <= 14; q++) { const x = max(0, tt - 0.42 + 0.42 * (q / 14)), h = vel * sin(i) * x * (suelto ? 1.1 : 0.7) - (suelto ? 0 : 0.30) * x * x, A = vel * cos(i) * x * 0.62; if (h < -0.002) break; const r = uno([0, 1, 2].map((w) => N[w] * cos(A) + (e[w] * cos(g) + no[w] * sin(g)) * sin(A))); L.push(suma(c, r, R * (1.004 + h))) }
        if (L.length > 2) hilo(L, [0, 0, 0], [1, 0.52, 0.22, suelto ? 0.9 * exp(-u * 0.35) : 1.5 * exp(-u * 1.1)], 1.1, (s) => s)
      }
    }
  },
  // Una lluvia de estrellas vista desde el suelo: todas parecen salir del mismo punto del cielo.
  lluvia({ ra, dec, ritmo = 1.8 }) {
    const r = ecliptica(ra, dec), a = uno(cruz(r, [0, 0, 1])), b = cruz(r, a)
    return ({ S, cam, hilo }) => {
      if (!S.mirador) return; S.radiante = { t: S.t, d: r }; const T = S.tv ?? S.t
      for (let q = floor(T * ritmo) - 2; q <= T * ritmo; q++) for (let w = 0; w < 2; w++) {
        const n = q * 2 + w, t = T - (q + azar(n + 9) * 0.9) / ritmo, dur = 0.55 + azar(n + 3) * 0.5; if (t < 0 || t > dur || azar(n + 77) < 0.35) continue
        const g = azar(n) * 2 * PI, A = 0.10 + azar(n + 21) * 0.75, lar = 0.05 + A * 0.26, u = t / dur, fin = A + lar * u, ini = A + lar * max(0, u - 0.45), L = []
        for (let k = 0; k <= 10; k++) { const z = ini + (fin - ini) * (k / 10); L.push(suma(cam.p, [0, 1, 2].map((m) => r[m] * cos(z) + (a[m] * cos(g) + b[m] * sin(g)) * sin(z)), 1e-3)) }
        hilo(L, [0, 0, 0], [0.80, 1, 0.94, (0.7 + 1.5 * azar(n + 5) ** 3) * sube(0, 0.15, u) * (1 - u) * 2.2], 1.5, (s) => s * s)
      }
    }
  },
  // Por dónde pasa una nave o una roca junto a un mundo: lo andado, claro; lo que falta, tenue.
  ruta({ en, id, L, de, a }) {
    return ({ S, hilo }) => { const u = (S.j - de) / (a - de), c = TODOS[id].clase === 'nave' ? [0.62, 0.86, 1] : [1, 0.82, 0.56]; if (u < -0.5 || u > 1.5 || S.mirador) return; hilo(L, donde(en, S.j), [...c, 1.1], 1.5, (s) => (s < u ? 0.35 + 0.65 * Math.max(0, 1 - (u - s) * 1.6) : 0.2)) }
  },
  // Un pulso de luz que sale de un mundo hacia otro, a la velocidad verdadera.
  pulso({ de = 'tierra', a, j0 }) {
    return ({ S, cam, hilo, luzEn, resta, dpr }) => {
      const t = S.j - j0; if (t < 0) return
      const p = donde(de, j0), q = donde(a, S.j), d = suma(q, p, -1), l = hypot(...d), x = min(1, (t * 173.1446) / l), L = []; for (let k = 0; k <= 60; k++) L.push(suma(p, d, max(0, x - 0.25 * (1 - k / 60))))
      hilo([p, q], [0, 0, 0], [0.4, 0.7, 1, 0.16], 1, () => 1); hilo(L, [0, 0, 0], [0.62, 0.9, 1, 1.4], 1.8, (s) => s * s); luzEn(resta(L[60], cam.p), 13 * dpr, [0.7, 0.92, 1, 1.6], 8)
    }
  },
  // Una esfera de luz que sale del Sol: se dibuja como un aro en el plano de los planetas.
  onda({ j0 }) {
    return ({ S, hilo }) => { const r = (S.j - j0) * 173.1446; if (r <= 0 || r > 60) return; for (const [k, f] of [[1, 1], [0.985, 0.5], [0.965, 0.25]]) { const L = []; for (let q = 0; q <= 180; q++) L.push([cos((q / 180) * 2 * PI) * r * k, sin((q / 180) * 2 * PI) * r * k, 0]); hilo(L, [0, 0, 0], [1, 0.90, 0.66, 1.3 * f * sube(60, 30, r)], 1.6, () => 1) } }
  },
  // Una llamarada en el Sol, y las auroras que llegan después.
  llamarada: ({ j0, fuerza = 1 }) => ({ S }) => { const t = (S.j - j0) * 1440; S.estallido = t < -3 ? 0 : fuerza * sube(-3, 2, t) * exp(-max(0, t - 2) / 45) },
  aurora: ({ j0, fuerza = 0.8, dura = 20 }) => ({ S }) => { const t = (S.j - j0) * 24; S.aurora = 0.16 + (fuerza - 0.16) * sube(-0.6, 1.2, t) * sube(dura, dura * 0.6, t) },
}
export const efecto = ([clase, o]) => CLASES[clase](o)
export { HORA }
