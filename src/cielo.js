// Las estrellas de verdad y los asteroides de verdad, guardados en un archivo aparte (docs/cielo.js).
import { ecliptica } from './orbitas.js'
import { RAD } from './orbitas.js'
const u16 = (b) => { const s = atob(b), a = new Uint8Array(s.length); for (let k = 0; k < s.length; k++) a[k] = s.charCodeAt(k); return new Uint16Array(a.buffer) }
// El color de una estrella según su temperatura, aproximado a partir de su índice B−V.
function tinte(bv) { const t = Math.max(-0.4, Math.min(2, bv)); return t < 0 ? [0.62 + t * 0.2, 0.75 + t * 0.1, 1] : t < 0.4 ? [0.62 + t * 0.95, 0.75 + t * 0.6, 1] : t < 0.8 ? [1, 0.99 - (t - 0.4) * 0.35, 1 - (t - 0.4) * 0.65] : [1, 0.85 - (t - 0.8) * 0.36, 0.74 - (t - 0.8) * 0.5] }
export async function cargaCielo() {
  if (!globalThis.CIELO) await new Promise((ok) => { const t = document.createElement('script'); t.src = 'cielo.js' + (globalThis.HUELLAC ? '?v=' + HUELLAC : ''); t.onload = t.onerror = ok; document.head.append(t) })
  const C = globalThis.CIELO, polvo = []; let a, b, n
  if (C?.estrellas) {
    const d = u16(C.estrellas.b64); n = d.length / 4; a = new Float32Array(n * 3); b = new Float32Array(n * 4)
    for (let k = 0; k < n; k++) { const ra = (d[k * 4] / 65535) * 360, dec = (d[k * 4 + 1] / 65535) * 180 - 90, mag = (d[k * 4 + 2] - 2000) / 1000, bv = d[k * 4 + 3] / 10000 - 0.5; a.set(ecliptica(ra, dec), k * 3); b.set([...tinte(bv), Math.min(1, 10 ** (-0.17 * (mag + 0.6)))], k * 4) }
  } else { n = 1; a = new Float32Array(3); b = new Float32Array(4) }
  if (C?.asteroides) {
    const A = C.asteroides, d = u16(A.b64), v = (k, c) => A.rangos[c][0] + (d[k * 6 + c] / 65535) * (A.rangos[c][1] - A.rangos[c][0])
    for (const [g, tam, luz, lejos, color] of [['cinturon', 1.7, 0.55, 4, [0.92, 0.80, 0.64]], ['troyanos', 1.7, 0.5, 6, [0.86, 0.72, 0.60]], ['cercanos', 1.6, 0.5, 2, [1, 0.86, 0.66]], ['kuiper', 1.8, 0.62, 60, [0.62, 0.76, 1]]]) {
      const [de, hasta] = A.grupos[g], m = hasta - de, x = new Float32Array(m * 3), y = new Float32Array(m * 3)
      for (let k = 0; k < m; k++) { const i = de + k; x.set([v(i, 0), v(i, 1), v(i, 2) * RAD], k * 3); y.set([v(i, 3) * RAD, v(i, 4) * RAD, v(i, 5) * RAD], k * 3) }
      polvo.push({ a: x, b: y, n: m, epoca: A.epoca, tam, luz, lejos, color })
    }
  }
  // La nube de Oort no se ha visto: estos puntos son un dibujo con el tamaño que se calcula.
  let s = 77; const az = () => ((s = (s * 16807) % 2147483647) / 2147483647), N = 9000, x = new Float32Array(N * 3), y = new Float32Array(N * 3)
  for (let k = 0; k < N; k++) { x.set([3000 * 28 ** (az() ** 0.6), 0.2 + az() * 0.7, Math.acos(az() * 2 - 1)], k * 3); y.set([az() * 6.283, az() * 6.283, az() * 6.283], k * 3) }
  polvo.push({ a: x, b: y, n: N, epoca: 2461200.5, tam: 1.8, luz: 0.5, lejos: 2e5, color: [0.66, 0.82, 1], rango: [6e3, 5e4, 6e5, 3e6] })
  // Las constelaciones: líneas entre estrellas del catálogo, partidas en tramos cortos y con un hueco junto a cada estrella.
  const de = (k) => [a[k * 3], a[k * 3 + 1], a[k * 3 + 2]], uno = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l) }
  const figuras = (C?.figuras ?? []).map(({ n, l }) => {
    const puntos = [], c = [0, 0, 0]; for (const t of l) t.forEach((k, i) => { const p = de(k); c.forEach((_, m) => (c[m] += p[m])); if (!i) return; const o = de(t[i - 1]), d = Math.hypot(...p.map((x, m) => x - o[m])), h = Math.min(0.3, 0.012 / d); for (let q = 0; q <= 3; q++) { const u = h + (1 - 2 * h) * (q / 3), v = uno(o.map((x, m) => x + (p[m] - x) * u)); if (q === 0) puntos.push([...v, 0]); puntos.push([...v, 1]); if (q === 3) puntos.push([...v, 0]) } })
    return { n, puntos: puntos.map((v) => [v[0] * 1e-3, v[1] * 1e-3, v[2] * 1e-3, v[3]]), centro: uno(c) }
  })
  return { estrellas: { a, b, n }, polvo, figuras, nombres: (C?.estrellas?.nombres ?? []).map(([ra, dec, n]) => ({ n, d: ecliptica(ra, dec) })) }
}
