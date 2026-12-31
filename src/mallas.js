// Sondas y rocas hechas con código. Una unidad de sonda son cuatro metros; una roca tiene radio cercano a uno.
const { PI, sin, cos, sqrt, abs, max, min, exp, hypot, floor } = Math
const uno = (v) => { const l = hypot(...v) || 1; return v.map((x) => x / l) }, cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], resta = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], suma = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
const lin = (h, m = 0.3) => [...[1, 3, 5].map((k) => (parseInt(h.slice(k, k + 2), 16) / 255) ** 2.2), m]
const ORO = lin('#d29a3c', 0.95), BLANCO = lin('#e9e9e6', 0.25), GRIS = lin('#8d9196', 0.6), NEGRO = lin('#23262b', 0.4), PANEL = lin('#1d2f63', 0.85), PLATA = lin('#c3c8cf', 0.9), ROJO = lin('#b5563a', 0.3), VIOLETA = lin('#8d7bd0', 0.8), ROSADO = lin('#8f7cab', 0.2)

// El revés de un panel, y la tela negra que abriga algunas piezas.
const REVES = lin('#6d6a62', 0.35)
// Cada celda de un panel tiene un tono apenas distinto: si no, el ala parece un cartón de un solo color.
const tinte = (c, k) => { const f = 0.86 + 0.28 * abs(sin(k * 2.4 + 1)); return [c[0] * f, c[1] * f, c[2] * f, c[3]] }
function taller() {
  const p = [], n = [], c = [], q = [], i = []
  const cara = (vs, col, ns, qs) => { const o = p.length / 3, N = ns ? null : uno(cruz(resta(vs[1], vs[0]), resta(vs[2], vs[0]))); vs.forEach((v, k) => { p.push(...v); n.push(...(ns ? ns[k] : N)); c.push(...col); q.push(...(qs?.[k] ?? [0, 0])) }); for (let k = 2; k < vs.length; k++) i.push(o, o + k - 1, o + k) }
  // Una base para orientar cada pieza a lo largo de una dirección.
  const marco = (z) => { z = uno(z); const x = uno(cruz(abs(z[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1], z)); return [x, cruz(z, x), z] }
  const T = {
    p, n, c, q, i,
    caja(o, [a, b, d], col, z = [0, 0, 1], giro = 0) {
      let [X, Y, Z] = marco(z); if (giro) { const s = sin(giro), k = cos(giro), x = X; X = suma(X.map((v) => v * k), Y, s); Y = suma(Y.map((v) => v * k), x, -s) }
      const v = (x, y, w) => suma(suma(suma(o, X, x * a / 2), Y, y * b / 2), Z, w * d / 2)
      for (const [q, r, s, t] of [[[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], [[-1, 1, -1], [1, 1, -1], [1, -1, -1], [-1, -1, -1]], [[1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1]], [[-1, -1, 1], [-1, 1, 1], [-1, 1, -1], [-1, -1, -1]], [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]]) cara([v(...q), v(...r), v(...s), v(...t)], col)
    },
    tubo(a, b, r, col, { r2 = r, lados = 12, tapas = true } = {}) {
      const [X, Y] = marco(resta(b, a)), en = (o, R, k) => { const t = (k / lados) * 2 * PI; return suma(suma(o, X, cos(t) * R), Y, sin(t) * R) }, nn = (k) => { const t = (k / lados) * 2 * PI; return suma(X.map((v) => v * cos(t)), Y, sin(t)) }
      for (let k = 0; k < lados; k++) { cara([en(a, r, k), en(a, r, k + 1), en(b, r2, k + 1), en(b, r2, k)], col, [nn(k), nn(k + 1), nn(k + 1), nn(k)]); if (tapas) { cara([a, en(a, r, k + 1), en(a, r, k)], col); cara([b, en(b, r2, k), en(b, r2, k + 1)], col) } }
    },
    // Antena de plato, con su borde y su receptor al frente.
    plato(o, z, R, col, hondo = 0.24, pies = true) {
      const [X, Y, Z] = marco(z), L = 32, A = 7, en = (r, t) => suma(suma(suma(o, X, cos(t) * r * R), Y, sin(t) * r * R), Z, r * r * hondo * R), nn = (r, t) => uno(suma(suma(Z, X, -2 * hondo * r * cos(t)), Y, -2 * hondo * r * sin(t)))
      for (let a = 0; a < A; a++) for (let k = 0; k < L; k++) { const r0 = a / A, r1 = (a + 1) / A, t0 = (k / L) * 2 * PI, t1 = ((k + 1) / L) * 2 * PI; cara([en(r0, t0), en(r1, t0), en(r1, t1), en(r0, t1)], col, [nn(r0, t0), nn(r1, t0), nn(r1, t1), nn(r0, t1)]) }
      if (pies) { const f = suma(o, Z, R * 0.86); for (let k = 0; k < 3; k++) T.tubo(en(0.8, (k / 3) * 2 * PI + 0.5), f, 0.008 * R + 0.004, GRIS, { lados: 5, tapas: false }); T.tubo(suma(f, Z, -0.07 * R), suma(f, Z, 0.03 * R), R * 0.13, BLANCO, { r2: R * 0.08 }) }
    },
    // Un panel solar con sus celdas.
    panel(o, u, v, w, h, col = PANEL, celdas = 4) {
      u = uno(u); v = uno(v); const N = uno(cruz(u, v)), g = min(0.012, h * 0.02), na = max(2, Math.round(w / celdas / (h / 6))), nb = 6
      for (let k = 0; k < celdas; k++) { const a = -w / 2 + (w / celdas) * (k + 0.03), b = -w / 2 + (w / celdas) * (k + 0.97), q = (x, y, d) => suma(suma(suma(o, u, x), v, y), N, d), r = 1 + k * na; cara([q(a, -h / 2, g), q(b, -h / 2, g), q(b, h / 2, g), q(a, h / 2, g)], tinte(col, k), null, col[3] > 0.7 ? [[r, 1], [r + na, 1], [r + na, 1 + nb], [r, 1 + nb]] : null); cara([q(a, h / 2, -g), q(b, h / 2, -g), q(b, -h / 2, -g), q(a, -h / 2, -g)], REVES) }
      T.caja(o, [0.02, 0.02, w], GRIS, u)
    },
    disco(o, z, R, col, lados = 28) { const [X, Y, Z] = marco(z); for (const s of [1, -1]) for (let k = 0; k < lados; k++) { const e = (t) => suma(suma(suma(o, X, cos(t) * R), Y, sin(t) * R), Z, s * 0.008), a = (k / lados) * 2 * PI, b = ((k + 1) / lados) * 2 * PI; cara(s > 0 ? [suma(o, Z, 0.008), e(a), e(b)] : [suma(o, Z, -0.008), e(b), e(a)], s > 0 && k % 2 ? col.map((v, m) => (m < 3 ? v * 0.82 : v)) : s > 0 ? col : PLATA) } },
    // Un panel redondo que se abrió como abanico, con sus gajos de celdas.
    abanico(o, z, R) { const [X, Y, Z] = marco(z), e = (r, t, d) => suma(suma(suma(o, X, cos(t) * r), Y, sin(t) * r), Z, d); for (let k = 0; k < 10; k++) { const a = (k / 10) * 2 * PI + 0.02, b = ((k + 1) / 10) * 2 * PI - 0.02, A = 5; for (let m = 0; m < A; m++) { const r0 = R * (0.12 + (0.88 * m) / A), r1 = R * (0.12 + (0.88 * (m + 1)) / A), u = 1 + k * 4, w = 1 + m * 2; for (let h = 0; h < 2; h++) { const t0 = a + ((b - a) * h) / 2, t1 = a + ((b - a) * (h + 1)) / 2, L = [e(r0, t0, 0.008), e(r1, t0, 0.008), e(r1, t1, 0.008), e(r0, t1, 0.008)]; cara(L, tinte(PANEL, k), null, [[u + h * 2, w], [u + h * 2, w + 2], [u + h * 2 + 2, w + 2], [u + h * 2 + 2, w]]); cara([e(r0, t1, -0.008), e(r1, t1, -0.008), e(r1, t0, -0.008), e(r0, t0, -0.008)], REVES) } } T.tubo(e(R * 0.08, a - 0.02, 0), e(R * 1.01, a - 0.02, 0), 0.008, PLATA, { lados: 4, tapas: false }) } T.tubo(e(0, 0, -0.03), e(0, 0, 0.03), R * 0.12, PLATA, { lados: 16 }) },
    // El cuerpo de una sonda: su caja abrigada con lámina dorada, un marco de metal y las piezas que lleva a los lados.
    cuerpo([a, b, d], semilla = 7, forro = ORO) {
      const az = azar(semilla), G = 0.012 * max(a, b, d) + 0.004; az(); az(); T.caja([0, 0, 0], [a, b, d], forro)
      for (const x of [-1, 1]) for (const y of [-1, 1]) T.caja([(x * a) / 2, (y * b) / 2, 0], [G * 2, G * 2, d + G], PLATA)
      for (const z of [-1, 1]) for (const s of [-1, 1]) { T.caja([0, (s * b) / 2, (z * d) / 2], [a, G * 2, G * 2], PLATA); T.caja([(s * a) / 2, 0, (z * d) / 2], [G * 2, b, G * 2], PLATA) }
      for (const [eje, s] of [[0, 1], [0, -1], [1, 1], [1, -1]]) {
        const L = eje ? a : b, D = eje ? b : a, en = (u, w, f) => (eje ? [u * L, s * (D / 2 + f), w * d] : [s * (D / 2 + f), u * L, w * d])
        if (eje) { const w = az() < 0.5 ? 0.2 : -0.2; T.panel(en(0, w, 0.012), [0, 0, 1], [s, 0, 0], d * 0.34, L * 0.6, [...BLANCO.slice(0, 3), 0.2], 4) }
        for (let k = 0; k < 4; k++) { const m = 0.05 + 0.09 * az(), h = 0.03 + 0.07 * az(), u = (az() - 0.5) * 0.66, w = (k / 3 - 0.5) * 0.72, col = [PLATA, NEGRO, GRIS, forro][k]; if (az() < 0.62) T.caja(en(u, w, h / 2), eje ? [m * L * 2, h, m * d * 1.4] : [h, m * L * 2, m * d * 1.4], col); else { const e = en(u, w, 0), f = en(u, w, h * 1.6); T.tubo(e, f, m * 0.42 * L, col, { lados: 14 }); T.tubo(f, en(u, w, h * 1.7), m * 0.3 * L, NEGRO, { lados: 14 }) } }
      }
      // Su motor, por detrás.
      T.tubo([0, 0, -d / 2 - 0.16 * min(a, b)], [0, 0, -d / 2], 0.2 * min(a, b), GRIS, { r2: 0.08 * min(a, b), lados: 18, tapas: false }); for (const x of [-1, 1]) for (const y of [-1, 1]) T.tubo([x * a * 0.4, y * b * 0.4, -d / 2 - 0.05], [x * a * 0.4, y * b * 0.4, -d / 2], 0.025, NEGRO, { r2: 0.012, lados: 8 })
    },
    // Un mástil de celosía.
    mastil(a, b, r = 0.02) { const [X, Y] = marco(resta(b, a)), L = hypot(...resta(b, a)), n2 = max(2, floor(L / (r * 5))); for (let k = 0; k < 3; k++) { const o = suma(X.map((v) => v * cos(k * 2.0944) * r), Y, sin(k * 2.0944) * r); T.tubo(suma(a, o), suma(b, o), 0.0045, GRIS, { lados: 4, tapas: false }); for (let m = 0; m < n2; m++) { const o2 = suma(X.map((v) => v * cos((k + 1) * 2.0944) * r), Y, sin((k + 1) * 2.0944) * r), f = (t) => a.map((v, q) => v + (b[q] - v) * t); T.tubo(suma(f(m / n2), o), suma(f((m + 1) / n2), o2), 0.003, GRIS, { lados: 3, tapas: false }) } } },
  }
  return T
}
const MODELOS = {
  voyager(T) { T.plato([0, 0, 0.12], [0, 0, 1], 0.46, BLANCO); T.tubo([0, 0, -0.07], [0, 0, 0.07], 0.22, ORO, { lados: 10 }); T.tubo([0, 0, 0.06], [0, 0, 0.15], 0.10, GRIS); T.disco([0.222, 0.02, 0], [1, 0, 0], 0.045, ORO)
    T.tubo([-0.2, 0, -0.03], [-0.92, 0, -0.10], 0.012, GRIS); for (let k = 0; k < 3; k++) T.tubo([-0.50 - k * 0.15, 0, -0.06 - k * 0.012], [-0.62 - k * 0.15, 0, -0.072 - k * 0.012], 0.05, NEGRO, { lados: 10 })
    T.mastil([0.2, 0, -0.03], [0.78, 0.06, -0.08]); T.caja([0.82, 0.06, -0.09], [0.11, 0.13, 0.16], ORO); T.tubo([0.86, 0.06, -0.16], [0.86, 0.06, -0.30], 0.035, BLANCO); T.tubo([0.78, 0.12, -0.14], [0.78, 0.12, -0.24], 0.022, NEGRO); T.caja([0.5, 0.05, -0.02], [0.07, 0.06, 0.09], PLATA)
    T.mastil([0, 0.2, -0.05], [0.25, 3.3, -0.35], 0.022); T.tubo([0.05, -0.2, -0.05], [1.5, -1.9, -0.3], 0.005, PLATA, { lados: 4 }); T.tubo([-0.05, -0.2, -0.05], [-1.5, -1.9, -0.3], 0.005, PLATA, { lados: 4 }) },
  pioneer(T) { T.plato([0, 0, 0.08], [0, 0, 1], 0.343, BLANCO); T.tubo([0, 0, -0.05], [0, 0, 0.05], 0.18, ORO, { lados: 6 }); for (const t of [0.3, 2.4]) { T.mastil([cos(t) * 0.17, sin(t) * 0.17, 0], [cos(t) * 0.75, sin(t) * 0.75, 0], 0.014); for (const k of [0, 1]) T.tubo([cos(t) * (0.76 + k * 0.1), sin(t) * (0.76 + k * 0.1), -0.05], [cos(t) * (0.76 + k * 0.1), sin(t) * (0.76 + k * 0.1), 0.05], 0.04, NEGRO, { lados: 8 }) } T.tubo([-0.05, -0.17, 0], [-0.4, -1.7, 0], 0.006, PLATA, { lados: 4 }); T.caja([-0.4, -1.72, 0], [0.05, 0.05, 0.05], GRIS); T.caja([0, -0.19, 0.03], [0.01, 0.057, 0.038], ORO) },
  horizontes(T) { T.plato([0, 0, 0.11], [0, 0, 1], 0.262, BLANCO); const h = 0.075; T.cuerpo([0.42, 0.40, h * 2], 11); T.caja([-0.24, 0, 0], [0.12, 0.22, h * 1.8], ORO); T.tubo([0.24, 0, -0.01], [0.52, 0, -0.01], 0.055, NEGRO, { lados: 8 }); for (let k = 0; k < 8; k++) T.caja([0.38, cos(k * 0.785) * 0.07, -0.01 + sin(k * 0.785) * 0.07], [0.006, 0.05, 0.24], NEGRO, [1, 0, 0], k * 0.785); T.tubo([-0.1, 0.2, 0], [-0.1, 0.29, 0], 0.05, BLANCO); T.tubo([0.08, -0.2, 0], [0.08, -0.30, 0], 0.035, GRIS) },
  parker(T) { T.disco([0, 0, 0.42], [0, 0, 1], 0.29, BLANCO); T.tubo([0, 0, 0.36], [0, 0, 0.415], 0.285, NEGRO, { lados: 24 }); T.tubo([0, 0, 0.10], [0, 0, 0.34], 0.09, GRIS, { r2: 0.22, lados: 8, tapas: false }); T.tubo([0, 0, -0.26], [0, 0, 0.10], 0.12, ORO, { lados: 6 }); for (const s of [1, -1]) { T.panel([s * 0.27, 0, 0.08], [s, 0, -0.35], [0, 1, 0], 0.28, 0.17, PANEL, 3); T.tubo([0, s * 0.12, 0.3], [s * 0.1, s * 0.7, 0.16], 0.004, PLATA, { lados: 4 }) } T.mastil([0, 0, -0.26], [0, 0, -1.0], 0.012) },
  juno(T) { T.plato([0, 0, 0.16], [0, 0, 1], 0.31, BLANCO); T.tubo([0, 0, -0.12], [0, 0, 0.12], 0.30, ORO, { lados: 6 }); T.caja([0, 0, 0.15], [0.2, 0.2, 0.12], GRIS); for (let k = 0; k < 3; k++) { const t = k * 2.0944, u = [cos(t), sin(t), 0], v = [-sin(t), cos(t), 0]; T.panel(suma([0, 0, 0], u, 0.30 + 1.05), u, v, 2.05, 0.66, PANEL, 4) } T.tubo([2.35, 0, 0], [2.75, 0, 0], 0.012, PLATA) },
  webb(T) { const c = [0, 0, 0]; for (let k = 0; k < 5; k++) { const z = -0.12 - k * 0.045, a = 2.6 - k * 0.09, b = 1.72 - k * 0.07, h = (x, y) => [x * a, y * b, z]; const vs = [h(-1, 0), h(-0.42, -1), h(0.42, -1), h(1, 0), h(0.42, 1), h(-0.42, 1)]; const o = [0, 0, z - 0.04]; for (let m = 0; m < 6; m++) { const A = vs[m], B = vs[(m + 1) % 6]; const u = [0.62, 0.9, 0.7, 1.06, 0.8, 0.96][m], tono = (c, f) => [c[0] * f, c[1] * f, c[2] * f, c[3]]; pinta(T, [o, A, B], tono(k ? PLATA : ROSADO, k ? u : 0.5 + u * 0.5)); pinta(T, [o, B, A], tono(k > 3 ? VIOLETA : PLATA, 0.34 + u * 0.16))
      // Cinco velas muy delgadas, con dobleces que salen del centro.
      for (const f of [0.34, 0.67]) { const p = [0, 1, 2].map((i) => A[i] + (B[i] - A[i]) * f); T.tubo([o[0] + (p[0] - o[0]) * 0.2, o[1] + (p[1] - o[1]) * 0.2, o[2] + 0.004], [p[0], p[1], p[2] + 0.004], 0.006, k ? PLATA : ROSADO, { lados: 3 }) } } }
    T.caja([0, 0, -0.42], [0.55, 0.5, 0.22], ORO); T.panel([0, -0.75, -0.44], [1, 0, 0], [0, 1, 0], 1.5, 0.42, PANEL, 5)
    // Dieciocho espejos de oro.
    for (let q = -2; q <= 2; q++) for (let r = max(-2, -q - 2); r <= min(2, -q + 2); r++) { if (!q && !r) continue; const x = 0.332 * (q + r / 2), y = 0.2875 * r, L = []; for (let k = 0; k < 6; k++) { const t = k * 1.0472 + 0.5236; L.push([0.02 - 0.10 * (x * x + y * y), x + cos(t) * 0.182, 0.95 + y + sin(t) * 0.182]) } { const c = lin('#ffbf3c', 1), f = 1.9 + 0.5 * sin(q * 2.3 + r * 3.7); pinta(T, L, [c[0] * f, c[1] * f, c[2] * f, 1]) }; pinta(T, [...L].reverse().map((v) => [v[0] - 0.03, v[1], v[2]]), NEGRO) }
    for (const [y, z] of [[0, 1.72], [0.62, 0.35], [-0.62, 0.35]]) T.tubo([0, y, z], [1.75, 0, 0.95], 0.012, NEGRO, { lados: 5 }); T.tubo([1.72, 0, 0.95], [1.79, 0, 0.95], 0.09, ORO); T.caja([-0.25, 0, 0.85], [0.35, 0.5, 0.5], PLATA); void c },
  hubble(T) { T.tubo([0, 0, -1.5], [0, 0, -0.5], 0.52, PLATA, { lados: 24 }); T.tubo([0, 0, -0.5], [0, 0, 1.6], 0.38, PLATA, { lados: 24, tapas: false }); T.disco([0, 0, 0.9], [0, 0, 1], 0.36, NEGRO); T.caja([0.2, 0, 1.95], [0.02, 0.74, 0.74], PLATA, [0.6, 0, 1]); for (const s of [1, -1]) { T.panel([0, s * 1.05, 0], [0, 0, 1], [0, 1, 0], 1.8, 0.75, PANEL, 5); T.tubo([0, s * 0.38, 0], [0, s * 0.7, 0], 0.03, GRIS); T.tubo([s * 0.38, 0, -0.1], [s * 1.0, 0, -0.1], 0.015, GRIS); T.plato([s * 1.02, 0, -0.1], [s, 0, 0], 0.16, BLANCO, 0.24, false) } },
  iss(T) { const CASCO = lin('#a9aaa6', 0.3); for (let k = -13; k < 13; k++) T.caja([k + 0.5, 0, 0], [0.42 + 0.12 * (k & 1), 0.42 + 0.12 * (k & 1), 0.96], k & 1 ? PLATA : GRIS, [1, 0, 0])
    // Cada ala son dos mantas de celdas con su mástil en medio, sujetas a la viga.
    for (const x of [-12.2, -8.6, 8.6, 12.2]) for (const s of [1, -1]) { T.tubo([x, 0, 0], [x, s * 9.25, 0], 0.075, PLATA, { lados: 6 }); for (const z of [1, -1]) { T.panel([x + z * 0.76, s * 5, 0], [0, 1, 0], [1, 0, 0], 8.3, 1.3, lin('#a86a2c', 0.75), 14); for (const y of [0.8, 9.2]) T.caja([x + z * 0.76, s * y, 0], [1.34, 0.1, 0.1], PLATA) } }
    for (const [a, b, r] of [[[0, -6.5, -0.7], [0, 5, -0.7], 0.55], [[-2.6, 3.4, -0.7], [2.8, 3.4, -0.7], 0.55], [[0, -6.5, -0.7], [0, -9, -0.7], 0.48], [[0, 1, -0.7], [0, 1, -2.4], 0.5]]) T.tubo(a, b, r, CASCO, { lados: 16 }); for (const s of [1, -1]) T.panel([s * 3.4, -2.4, 0.3], [0, 1, 0], [0, 0, 1], 5, 2.2, CASCO, 3); T.panel([0, -8, -0.7], [1, 0, 0], [0, 1, 0], 6, 0.9, PANEL, 6) },
  orion(T) { T.tubo([0, 0, 0.35], [0, 0, 1.0], 0.62, PLATA, { r2: 0.2, lados: 28 }); T.tubo([0, 0, -0.6], [0, 0, 0.34], 0.55, BLANCO, { lados: 28 }); T.tubo([0, 0, -1.05], [0, 0, -0.6], 0.36, NEGRO, { r2: 0.14, lados: 20 }); for (let k = 0; k < 4; k++) { const t = k * 1.5708 + 0.785, u = [cos(t), sin(t), 0], v = [-sin(t), cos(t), 0]; T.panel(suma([0, 0, -0.4], u, 1.5), u, v, 1.7, 0.5, PANEL, 3) } },
  lucy(T) { T.cuerpo([0.5, 0.45, 0.6], 23); T.plato([0, 0, 0.32], [0, 0, 1], 0.25, BLANCO); for (const s of [1, -1]) { T.tubo([s * 0.25, 0, 0], [s * 0.6, 0, 0], 0.02, GRIS); T.abanico([s * 1.52, 0, 0], [0, 0.12, 1], 0.9) } T.caja([0, -0.3, -0.25], [0.18, 0.18, 0.18], GRIS); T.tubo([0, -0.35, -0.25], [0, -0.35, -0.42], 0.07, BLANCO) },
  psique(T) { T.cuerpo([0.45, 0.42, 0.75], 41); T.plato([0, 0, 0.4], [0, 0, 1], 0.25, BLANCO); for (const s of [1, -1]) { const c = s * 1.75; for (let k = 0; k < 3; k++) T.panel([s * (0.75 + k * 0.62), 0, 0], [1, 0, 0], [0, 1, 0], 0.58, 0.56, PANEL, 3); for (const z of [1, -1]) T.panel([s * 1.37, z * 0.6, 0], [1, 0, 0], [0, 1, 0], 0.58, 0.58, PANEL, 3); T.tubo([s * 0.2, 0, 0], [c, 0, 0], 0.012, GRIS) } T.mastil([0, 0.2, -0.3], [0, 0.7, -0.75], 0.01) },
  // Cassini, Galileo y la tercera etapa del Saturno V no llevaban paneles: las dos sondas se movían con plutonio.
  cassini(T) { T.plato([0, 0, 0.62], [0, 0, 1], 0.5, BLANCO); T.tubo([0, 0, -0.62], [0, 0, 0.5], 0.2, ORO, { lados: 12 }); T.tubo([0, 0, 0.18], [0, 0, 0.5], 0.3, ORO, { lados: 12 }); T.caja([0.34, 0, 0.1], [0.3, 0.42, 0.42], ORO); T.caja([-0.34, 0.05, 0.12], [0.26, 0.34, 0.3], ORO); for (const s of [1, -1]) T.tubo([s * 0.09, 0, -0.84], [s * 0.09, 0, -0.62], 0.075, GRIS, { r2: 0.03, tapas: false }); for (let k = 0; k < 3; k++) { const t = k * 2.0944 + 0.5; T.tubo([cos(t) * 0.24, sin(t) * 0.24, -0.5], [cos(t) * 0.52, sin(t) * 0.52, -0.6], 0.055, NEGRO, { lados: 10 }) } T.mastil([0, 0.3, 0.32], [0, 2.95, 0.32], 0.02) },
  galileo(T) { T.plato([0, 0, 0.5], [0, 0, 1], 0.16, GRIS); T.tubo([0, 0, 0.5], [0, 0, 1.05], 0.13, GRIS, { r2: 0.05, lados: 18 }); T.tubo([0, 0, -0.12], [0, 0, 0.34], 0.36, ORO, { lados: 8 }); T.tubo([0, 0, -0.42], [0, 0, -0.12], 0.2, PLATA); T.plato([0, 0, -0.5], [0, 0, -1], 0.27, BLANCO, undefined, false); for (const s of [1, -1]) { T.mastil([s * 0.34, 0, 0.1], [s * 1.1, 0, 0.02]); T.tubo([s * 1.1, 0, -0.14], [s * 1.1, 0, 0.18], 0.06, NEGRO, { lados: 8 }) } T.mastil([0, 0.34, 0.1], [0, 2.75, 0.1], 0.022); T.caja([0, -0.42, -0.3], [0.24, 0.3, 0.24], ORO) },
  etapa(T) { T.tubo([0, 0, -1.5], [0, 0, 1.5], 0.825, BLANCO, { lados: 40 }); T.tubo([0, 0, 1.5], [0, 0, 1.72], 0.826, NEGRO, { lados: 40 }); T.tubo([0, 0, -1.62], [0, 0, -1.5], 0.828, NEGRO, { lados: 40 }); T.tubo([0, 0, -1.85], [0, 0, -1.62], 0.5, GRIS, { r2: 0.8, lados: 28 }); T.tubo([0, 0, -2.4], [0, 0, -1.85], 0.26, GRIS, { r2: 0.1, lados: 24, tapas: false }); for (const s of [1, -1]) T.caja([s * 0.86, 0, -1.2], [0.1, 0.26, 0.6], NEGRO) },
  // Las demás: un cuerpo dorado, dos alas de paneles y su antena.
  sonda(T, { alas = 2.4, alto = 0.6, cuerpo = [0.55, 0.5, 0.7], plato = 0.27 } = {}) { T.cuerpo(cuerpo, 5 + Math.round(alas * 31 + cuerpo[2] * 17)); T.tubo([0, 0, cuerpo[2] / 2], [0, 0, cuerpo[2] / 2 + 0.05], plato * 0.3, GRIS); T.plato([0, 0, cuerpo[2] / 2 + 0.05], [0, 0, 1], plato, BLANCO); for (const s of [1, -1]) { T.tubo([s * cuerpo[0] / 2, 0, 0], [s * (cuerpo[0] / 2 + 0.2), 0, 0], 0.015, GRIS); T.panel([s * (cuerpo[0] / 2 + 0.2 + alas / 2), 0, 0], [1, 0, 0], [0, 1, 0.12], alas, alto, PANEL, max(3, Math.round(alas * 2))) } },
}
const pinta = (T, vs, col) => { const o = T.p.length / 3, N = uno(cruz(resta(vs[1], vs[0]), resta(vs[2], vs[0]))); for (const v of vs) { T.p.push(...v); T.n.push(...N); T.c.push(...col); T.q.push(0, 0) } for (let k = 2; k < vs.length; k++) T.i.push(o, o + k - 1, o + k) }
// Qué modelo usa cada sonda, hacia dónde mira y cuánto mide respecto a cuatro metros.
// Al final: desde qué ángulo se llega y, si hace falta, qué tan cerca.
export const FORMA = { 'voyager-1': ['voyager', 'tierra', null, 1, [0.98, 0.32, 0.64]], 'voyager-2': ['voyager', 'tierra', null, 1, [0.98, 0.32, 0.64]], 'pioneer-10': ['pioneer'], 'pioneer-11': ['pioneer'], 'new-horizons': ['horizontes'], 'parker-solar-probe': ['parker', 'sol'], 'solar-orbiter': ['sonda', 'sol', { alas: 1.9, alto: 0.32 }], juno: ['juno', 'tierra', null, 2.2], juice: ['sonda', 'tierra', { alas: 3, alto: 0.95, cuerpo: [0.7, 0.7, 1], plato: 0.33 }, 2.4], 'europa-clipper': ['sonda', 'tierra', { alas: 3.4, alto: 1, cuerpo: [0.5, 0.5, 1.1], plato: 0.38 }, 2.6], bepicolombo: ['sonda', 'tierra', { alas: 3.2, alto: 0.5, cuerpo: [0.6, 0.6, 1.2], plato: 0.16 }, 2.4], lucy: ['lucy', 'tierra', null, 1.7], psyche: ['psique', 'tierra', null, 1.9], hera: ['sonda'], 'osiris-apex': ['sonda', 'tierra', { alas: 0.8, alto: 0.6 }], hayabusa2: ['sonda', 'tierra', { alas: 1, alto: 0.4 }], 'james-webb': ['webb', 'sol-atras', null, 3.2, [4.3, 0.3]], hubble: ['hubble', 'cielo', null, 1.6], soho: ['sonda', 'sol', { alas: 0.9, alto: 0.6, cuerpo: [0.7, 0.7, 1], plato: 0.15 }], iss: ['iss', 'tierra', null, 9], 'artemis-2': ['orion', 'tierra', null, 1.8], cassini: ['cassini'], galileo: ['galileo'], 'apolo-11-s-ivb': ['etapa'] }

// ---------- Rocas ----------
function esfera(n) {
  const t = (1 + sqrt(5)) / 2; let v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(uno), f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]]
  for (let k = 0; k < n; k++) { const m = new Map(), en = (a, b) => { const q = a < b ? a * 65536 + b : b * 65536 + a; let x = m.get(q); if (x === undefined) { x = v.length; v.push(uno(suma(v[a], v[b]))); m.set(q, x) } return x }; f = f.flatMap(([a, b, c]) => { const x = en(a, b), y = en(b, c), z = en(c, a); return [[a, x, z], [b, y, x], [c, z, y], [x, y, z]] }) }
  return { v, f }
}
const azar = (s) => { s = (s * 7919 + 17) % 2147483647; return () => ((s = (s * 16807) % 2147483647) / 2147483647) }
function roca({ claro, oscuro, semilla, forma, trompo = 0, doble = 0, metal = 0 }) {
  const { v, f } = esfera(5), az = azar(semilla); az(); az()
  const hoyos = Array.from({ length: 70 }, () => [uno([az() * 2 - 1, az() * 2 - 1, az() * 2 - 1]), 0.05 + 0.40 * az() ** 3]), ondas = Array.from({ length: 26 }, (_, k) => [uno([az() * 2 - 1, az() * 2 - 1, az() * 2 - 1]), 1.5 + k * 0.45, az() * 6.3, (trompo ? 0.035 : 0.085) / (1 + k * 0.62)])
  const A = lin(claro), B = lin(oscuro), p = new Float32Array(v.length * 3), n = new Float32Array(v.length * 3), c = new Float32Array(v.length * 4)
  v.forEach((d, k) => {
    let h = 1, l = 0; for (const [w, q, s, a] of ondas) { const x = sin((d[0] * w[0] + d[1] * w[1] + d[2] * w[2]) * q * 2 + s) * a; h += x; l += x }
    for (const [o, r] of hoyos) { const e = hypot(d[0] - o[0], d[1] - o[1], d[2] - o[2]) / r; if (e < 2) { const y = e < 1 ? (e * e - 0.85) * 0.34 : 0.06 * exp(-(e - 1) * 4); h += y * r; l += e < 1 ? -0.04 : 0.05 * exp(-(e - 1) * 3) } }
    // Los que giran rápido se afilan por el ecuador, como un trompo; otros son dos rocas pegadas.
    if (trompo) h *= 1 - trompo * 0.13 * (1 - (1 - abs(d[2])) ** 2) + trompo * 0.07 * exp(-(d[2] ** 2) * 60)
    if (doble) h *= 1 - doble * 0.42 * exp(-((d[0] - 0.12) ** 2) * 14) + doble * 0.1 * d[0]
    for (let m = 0; m < 3; m++) p[k * 3 + m] = d[m] * h * forma[m]
    const q = max(0, min(1, 0.55 + l * 2.6)); for (let m = 0; m < 3; m++) c[k * 4 + m] = B[m] + (A[m] - B[m]) * q; c[k * 4 + 3] = metal
  })
  for (const [a, b, d] of f) { const P = (k) => [p[k * 3], p[k * 3 + 1], p[k * 3 + 2]], N = cruz(resta(P(b), P(a)), resta(P(d), P(a))); for (const k of [a, b, d]) for (let m = 0; m < 3; m++) n[k * 3 + m] += N[m] }
  for (let k = 0; k < v.length; k++) { const l = hypot(n[k * 3], n[k * 3 + 1], n[k * 3 + 2]) || 1; for (let m = 0; m < 3; m++) n[k * 3 + m] /= l }
  return { p, n, c, i: new Uint16Array(f.flat()) }
}
export function hecha(b) {
  if (b.mesa) return roca(b.mesa)
  const T = taller(), [m, , extra] = FORMA[b.id] ?? ['sonda']
  MODELOS[m](T, extra ?? undefined)
  return { p: new Float32Array(T.p), n: new Float32Array(T.n), c: new Float32Array(T.c), q: new Float32Array(T.q), i: T.p.length / 3 > 65535 ? new Uint32Array(T.i) : new Uint16Array(T.i) }
}
// Desde qué distancia se ve bien una nave, en unidades del dibujo: que su cuerpo llene la vista y que sus brazos no se salgan.
const lejos = {}
export function lejania(b) {
  return (lejos[b.modelo ?? b.id] ??= (() => {
    const { p, i } = hecha(b), P = (k) => [p[i[k] * 3], p[i[k] * 3 + 1], p[i[k] * 3 + 2]], l = []; let todo = 0, punta = 0, va = 0
    for (let k = 0; k < i.length; k += 3) { const q = [P(k), P(k + 1), P(k + 2)], a = hypot(...cruz(resta(q[1], q[0]), resta(q[2], q[0]))); todo += a; l.push([hypot(...q[0].map((_, m) => (q[0][m] + q[1][m] + q[2][m]) / 3)), a]); punta = max(punta, ...q.map((v) => hypot(...v))) }
    for (const [r, a] of l.sort((x, y) => x[0] - y[0])) { va += a; if (va > todo * 0.85) return min(punta / 0.25, max(r / 0.105, punta / 0.29)) }
  })())
}
export { MODELOS, taller }
