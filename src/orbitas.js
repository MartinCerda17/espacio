// Dónde está cada cosa en cada momento. Todo en unidades astronómicas, eclíptica J2000 y días julianos.
//
// Planetas: elementos aproximados de JPL (E. M. Standish, ssd.jpl.nasa.gov/planets/approx_pos.html).
// Luna: los términos principales de la serie de J. Meeus, «Astronomical Algorithms», capítulo 47.
// Lo demás: elementos y trayectorias de JPL Horizons, que prepara taller/efemerides.mjs.
const { PI, sin, cos, sqrt, abs, atan2, floor, sinh, cosh, log, sign, hypot, min, max, tan } = Math
export const RAD = PI / 180, UA = 149597870.7, J2000 = 2451545
export const jd = (ms) => ms / 864e5 + 2440587.5
export const ms = (j) => (j - 2440587.5) * 864e5

// Entre el reloj de todos los días y el de los planetas hay un minuto y pico de diferencia.
export function deltaT(j) {
  const a = 2000 + (j - J2000) / 365.25, u = (a - 1820) / 100
  let s
  if (a > 2005 && a < 2050) { const t = a - 2000; s = 62.92 + 0.32217 * t + 0.005589 * t * t; if (a < 2030) s = min(s, 69.2) }
  else if (a >= 1900 && a <= 2005) { const t = a - 1900; s = -2.79 + 1.494119 * t - 0.0598939 * t ** 2 + 0.0061966 * t ** 3 - 0.000197 * t ** 4; if (a > 1920) s = 21.2 + (a - 1920) * 0.505 }
  else s = -20 + 32 * u * u
  return s / 86400
}

// ---------- Órbitas de Kepler ----------
// Tabla 1: de 1800 a 2050. Tabla 2: de 3000 a. C. a 3000 d. C.
// a, e, i, L, longitud del perihelio, nodo; y cuánto cambia cada uno por siglo.
const CORTA = {
  mercurio: [0.38709927, 0.20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593, 0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081],
  venus: [0.72333566, 0.00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255, 0.0000039, -0.00004107, -0.0007889, 58517.81538729, 0.00268329, -0.27769418],
  baricentro: [1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0, 0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0],
  marte: [1.52371034, 0.0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891, 0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343],
  jupiter: [5.202887, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909, -0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106],
  saturno: [9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448, -0.0012506, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794],
  urano: [19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.9542763, 74.01692503, -0.00196176, -0.00004397, -0.00242939, 428.48202785, 0.40805281, 0.04240589],
  neptuno: [30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574, 0.00026291, 0.00005105, 0.00035372, 218.45945325, -0.32241464, -0.00508664],
}
const LARGA = {
  mercurio: [0.38709843, 0.20563661, 7.00559432, 252.25166724, 77.45771895, 48.33961819, 0, 0.00002123, -0.00590158, 149472.67486623, 0.15940013, -0.12214182],
  venus: [0.72332102, 0.00676399, 3.39777545, 181.9797085, 131.76755713, 76.67261496, -0.00000026, -0.00005107, 0.00043494, 58517.8156026, 0.05679648, -0.27274174],
  baricentro: [1.00000018, 0.01673163, -0.00054346, 100.46691572, 102.93005885, -5.11260389, -0.00000003, -0.00003661, -0.01337178, 35999.37306329, 0.3179526, -0.24123856],
  marte: [1.52371243, 0.09336511, 1.85181869, -4.56813164, -23.91744784, 49.71320984, 0.00000097, 0.00009149, -0.00724757, 19140.29934243, 0.45223625, -0.26852431],
  jupiter: [5.20248019, 0.0485359, 1.29861416, 34.33479152, 14.27495244, 100.29282654, -0.00002864, 0.00018026, -0.00322699, 3034.90371757, 0.18199196, 0.13024619, -0.00012452, 0.0606406, -0.35635438, 38.35125],
  saturno: [9.54149883, 0.05550825, 2.49424102, 50.07571329, 92.86136063, 113.63998702, -0.00003065, -0.00032044, 0.00451969, 1222.11494724, 0.54179478, -0.25015002, 0.00025899, -0.13434469, 0.87320147, 38.35125],
  urano: [19.18797948, 0.0468574, 0.77298127, 314.20276625, 172.43404441, 73.96250215, -0.00020455, -0.0000155, -0.00180155, 428.49512595, 0.09266985, 0.05739699, 0.00058331, -0.97731848, 0.17689245, 7.67025],
  neptuno: [30.06952752, 0.00895439, 1.77005520, 304.22289287, 46.68158724, 131.78635853, 0.00006447, 0.00000818, 0.000224, 218.46515314, 0.01009938, -0.00606302, -0.00041348, 0.68346318, -0.10162547, 7.67025],
}
// Anomalía excéntrica (o hiperbólica) a partir de la media.
export function kepler(M, e) {
  if (e < 1) {
    M = ((M + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI
    let E = e > 0.8 ? sign(M || 1) * PI * min(1, abs(M) ** 0.35) : M + e * sin(M)
    for (let k = 0; k < 40; k++) { const d = (E - e * sin(E) - M) / (1 - e * cos(E)); E -= max(-1, min(1, d)); if (abs(d) < 1e-13) break }
    return E
  }
  let H = sign(M || 1) * log((2 * abs(M)) / e + 1.8)
  for (let k = 0; k < 60; k++) { const d = (e * sinh(H) - H - M) / (e * cosh(H) - 1); H -= max(-1, min(1, d)); if (abs(d) < 1e-13) break }
  return H
}
// Ejes de una órbita: P apunta al perihelio y Q, noventa grados adelante.
export function ejes(i, nodo, peri) {
  const ci = cos(i * RAD), si = sin(i * RAD), cn = cos(nodo * RAD), sn = sin(nodo * RAD), cw = cos(peri * RAD), sw = sin(peri * RAD)
  return [[cn * cw - sn * sw * ci, sn * cw + cn * sw * ci, sw * si], [-cn * sw - sn * cw * ci, -sn * sw + cn * cw * ci, cw * si]]
}
const GM = 0.01720209895 ** 2 // del Sol, en ua³/día²
// Una órbita lista para dibujarse: centro del foco, semiejes y anomalía. Sirve para elipses.
export function elementos(id, j) {
  const T = (j - J2000) / 36525, pesa = (t) => (t < -2 ? max(0, 1 + (t + 2) / 0.5) : t > 0.5 ? max(0, 1 - (t - 0.5) / 0.5) : 1), k = pesa(T)
  const uno = (d) => {
    const v = [0, 1, 2, 3, 4, 5].map((n) => d[n] + d[n + 6] * T)
    let M = v[3] - v[4]
    if (d.length > 12) M += d[12] * T * T + d[13] * cos(d[15] * T * RAD) + d[14] * sin(d[15] * T * RAD)
    return { a: v[0], e: v[1], i: v[2], nodo: v[5], peri: v[4] - v[5], m: M }
  }
  if (k >= 1) return uno(CORTA[id])
  if (k <= 0) return uno(LARGA[id])
  const p = uno(CORTA[id]), q = uno(LARGA[id]), gira = (x, y) => { const d = ((((y - x + 180) % 360) + 360) % 360) - 180; return x + d * (1 - k) }
  return { a: p.a * k + q.a * (1 - k), e: p.e * k + q.e * (1 - k), i: gira(p.i, q.i), nodo: gira(p.nodo, q.nodo), peri: gira(p.peri, q.peri), m: gira(p.m, q.m) }
}
export function enElipse({ a, e, i, nodo, peri, m }) {
  const E = kepler(m * RAD, e), x = a * (cos(E) - e), y = a * sqrt(1 - e * e) * sin(E), [P, Q] = ejes(i, nodo, peri)
  return [P[0] * x + Q[0] * y, P[1] * x + Q[1] * y, P[2] * x + Q[2] * y]
}
// Cometas y asteroides: vale para elipses, parábolas e hipérbolas. q en ua, tp en día juliano.
export function enConica({ q, e, i, nodo, peri, tp }, j) {
  const dt = j - tp, [P, Q] = ejes(i, nodo, peri)
  let x, y
  if (abs(e - 1) < 2e-3) {
    // Casi parabólica: serie de Gauss, estable cuando la elipse y la hipérbola dejan de serlo.
    let w = 0
    const c = (1.5 * dt * sqrt((GM * (1 + e)) / (2 * q ** 3)))
    const b = Math.cbrt(c + sqrt(c * c + 1)); w = b - 1 / b
    const f = (1 - e) / (1 + e)
    for (let k = 0; k < 30; k++) { const w2 = w * w, g = w + (w * w2) / 3 - f * ((2 / 3) * w * w2 + (2 / 5) * w ** 5) * 1 + f * f * ((3 / 5) * w ** 5 + (3 / 7) * w ** 7) - c * (2 / 3), dg = 1 + w2 - f * (2 * w2 + 2 * w2 * w2) + f * f * (3 * w2 * w2 + 3 * w2 ** 3), d = g / dg; w -= max(-1, min(1, d)); if (abs(d) < 1e-12) break }
    const nu = 2 * Math.atan(w), r = (q * (1 + e)) / (1 + e * cos(nu)); x = r * cos(nu); y = r * sin(nu)
  } else if (e < 1) {
    const a = q / (1 - e), E = kepler(sqrt(GM / a ** 3) * dt, e); x = a * (cos(E) - e); y = a * sqrt(1 - e * e) * sin(E)
  } else {
    const a = q / (e - 1), H = kepler(sqrt(GM / a ** 3) * dt, e); x = a * (e - cosh(H)); y = a * sqrt(e * e - 1) * sinh(H)
  }
  return [P[0] * x + Q[0] * y, P[1] * x + Q[1] * y, P[2] * x + Q[2] * y]
}

// ---------- La Luna ----------
// D, M, M', F, longitud (millonésimas de grado), distancia (metros)
const LL = [0,0,1,0,6288774,-20905355, 2,0,-1,0,1274027,-3699111, 2,0,0,0,658314,-2955968, 0,0,2,0,213618,-569925, 0,1,0,0,-185116,48888, 0,0,0,2,-114332,-3149, 2,0,-2,0,58793,246158, 2,-1,-1,0,57066,-152138, 2,0,1,0,53322,-170733, 2,-1,0,0,45758,-204586, 0,1,-1,0,-40923,-129620, 1,0,0,0,-34720,108743, 0,1,1,0,-30383,104755, 2,0,0,-2,15327,10321, 0,0,1,2,-12528,0, 0,0,1,-2,10980,79661, 4,0,-1,0,10675,-34782, 0,0,3,0,10034,-23210, 4,0,-2,0,8548,-21636, 2,1,-1,0,-7888,24208, 2,1,0,0,-6766,30824, 1,0,-1,0,-5163,-8379, 1,1,0,0,4987,-16675, 2,-1,1,0,4036,-12831, 2,0,2,0,3994,-10445, 4,0,0,0,3861,-11650, 2,0,-3,0,3665,14403, 0,1,-2,0,-2689,-7003, 2,0,-1,2,-2602,0, 2,-1,-2,0,2390,10056, 1,0,1,0,-2348,6322, 2,-2,0,0,2236,-9884, 0,1,2,0,-2120,5751, 0,2,0,0,-2069,0, 2,-2,-1,0,2048,-4950, 2,0,1,-2,-1773,4130, 2,0,0,2,-1595,0, 4,-1,-1,0,1215,-3958, 0,0,2,2,-1110,0, 3,0,-1,0,-892,3258, 2,1,1,0,-810,2616, 4,-1,-2,0,759,-1897, 0,2,-1,0,-713,-2117, 2,2,-1,0,-700,2354, 2,1,-2,0,691,0, 2,-1,0,-2,596,0, 4,0,1,0,549,-1423, 0,0,4,0,537,-1117, 4,-1,0,0,520,-1571, 1,0,-2,0,-487,-1739]
// D, M, M', F, latitud
const LB = [0,0,0,1,5128122, 0,0,1,1,280602, 0,0,1,-1,277693, 2,0,0,-1,173237, 2,0,-1,1,55413, 2,0,-1,-1,46271, 2,0,0,1,32573, 0,0,2,1,17198, 2,0,1,-1,9266, 0,0,2,-1,8822, 2,-1,0,-1,8216, 2,0,-2,-1,4324, 2,0,1,1,4200, 2,1,0,-1,-3359, 2,-1,-1,1,2463, 2,-1,0,1,2211, 2,-1,-1,-1,2065, 0,1,-1,-1,-1870, 4,0,-1,-1,1828, 0,1,0,1,-1794, 0,0,0,3,-1749, 0,1,-1,1,-1565, 1,0,0,1,-1491, 0,1,1,1,-1475, 0,1,1,-1,-1410, 0,1,0,-1,-1344, 1,0,0,-1,-1335, 0,0,3,1,1107, 4,0,0,-1,1021, 4,0,-1,1,833]
export function luna(j) {
  const T = (j - J2000) / 36525
  const L = 218.3164477 + 481267.88123421 * T - 0.0015786 * T * T, D = (297.8501921 + 445267.1114034 * T - 0.0018819 * T * T) * RAD, M = (357.5291092 + 35999.0502909 * T - 0.0001536 * T * T) * RAD
  const N = (134.9633964 + 477198.8675055 * T + 0.0087414 * T * T) * RAD, F = (93.272095 + 483202.0175233 * T - 0.0036539 * T * T) * RAD
  const E = 1 - 0.002516 * T, Lr = L * RAD, a1 = (119.75 + 131.849 * T) * RAD, a2 = (53.09 + 479264.29 * T) * RAD, a3 = (313.45 + 481266.484 * T) * RAD
  let l = 3958 * sin(a1) + 1962 * sin(Lr - F) + 318 * sin(a2), r = 0, b = -2235 * sin(Lr) + 382 * sin(a3) + 175 * sin(a1 - F) + 175 * sin(a1 + F) + 127 * sin(Lr - N) - 115 * sin(Lr + N)
  for (let k = 0; k < LL.length; k += 6) { const g = LL[k] * D + LL[k + 1] * M + LL[k + 2] * N + LL[k + 3] * F, w = E ** abs(LL[k + 1]); l += LL[k + 4] * w * sin(g); r += LL[k + 5] * w * cos(g) }
  for (let k = 0; k < LB.length; k += 5) b += LB[k + 4] * E ** abs(LB[k + 1]) * sin(LB[k] * D + LB[k + 1] * M + LB[k + 2] * N + LB[k + 3] * F)
  // De la eclíptica de la fecha a la del año 2000: la precesión y la inclinación, que cambia muy poco.
  const lo = (L + l * 1e-6 - 1.396971278 * T - 0.0003086 * T * T) * RAD, la = b * 1e-6 * RAD, d = (385000.56 + r / 1000) / UA
  const x = d * cos(la) * cos(lo), y = d * cos(la) * sin(lo), z = d * sin(la), nodo = (174.87 - 0.2417 * T) * RAD, g = -0.013056 * T * RAD
  // Giro pequeño alrededor del nodo entre las dos eclípticas.
  const nx = cos(nodo), ny = sin(nodo)
  return [x + g * ny * z, y - g * nx * z, z + g * (nx * y - ny * x)]
}
const MASA_LUNA = 1 / 82.30057
export function planeta(id, j) {
  if (id !== 'tierra') return enElipse(elementos(id, j))
  const b = enElipse(elementos('baricentro', j)), l = luna(j)
  return [b[0] - l[0] * MASA_LUNA, b[1] - l[1] * MASA_LUNA, b[2] - l[2] * MASA_LUNA]
}

// ---------- Trayectorias por nodos: posición y velocidad en cada uno, y una curva suave entre ellos ----------
export function enCurva({ t, p, v }, j, sale = [0, 0, 0]) {
  let a = 0, b = t.length - 1
  if (j <= t[0]) b = 1
  else if (j >= t[b]) a = b - 1
  else while (b - a > 1) { const m = (a + b) >> 1; if (t[m] <= j) a = m; else b = m }
  const h = t[b] - t[a], s = (j - t[a]) / h
  for (let k = 0; k < 3; k++) {
    const p0 = p[a * 3 + k], p1 = p[b * 3 + k], v0 = v[a * 3 + k], v1 = v[b * 3 + k]
    // Fuera del tramo sigue derecho, con la última velocidad.
    if (s < 0) sale[k] = p0 + v0 * (j - t[a])
    else if (s > 1) sale[k] = p1 + v1 * (j - t[b])
    else { const s2 = s * s, s3 = s2 * s; sale[k] = (2 * s3 - 3 * s2 + 1) * p0 + (s3 - 2 * s2 + s) * h * v0 + (3 * s2 - 2 * s3) * p1 + (s3 - s2) * h * v1 }
  }
  return sale
}

// ---------- Orientación ----------
const OB = 23.4392911 * RAD
export function ecliptica(ra, dec) {
  const a = ra * RAD, d = dec * RAD, x = cos(d) * cos(a), y = cos(d) * sin(a), z = sin(d)
  return [x, y * cos(OB) + z * sin(OB), z * cos(OB) - y * sin(OB)]
}
// Tres ejes del mundo que gira: el meridiano cero, noventa grados al este y el polo norte.
export function orientacion({ ra, dec, w0, w1 }, j) {
  const W = (w0 + w1 * (j - J2000)) % 360, z = ecliptica(ra, dec), n = ecliptica(ra + 90, 0), m = [z[1] * n[2] - z[2] * n[1], z[2] * n[0] - z[0] * n[2], z[0] * n[1] - z[1] * n[0]]
  const c = cos(W * RAD), s = sin(W * RAD)
  return [[c * n[0] + s * m[0], c * n[1] + s * m[1], c * n[2] + s * m[2]], [c * m[0] - s * n[0], c * m[1] - s * n[1], c * m[2] - s * n[2]], z]
}
export const largo = (v) => hypot(v[0], v[1], v[2])

// La Tierra gira con el reloj de todos los días (UT); su eje se mueve despacio por la precesión.
export const giroTierra = (j) => orientacion({ ra: 0, dec: 90 - (0.5567 * (j - J2000)) / 36525, w0: 190.46061837, w1: 360.98561122888 }, j)
// La Luna siempre da la misma cara, con un vaivén que sale de su órbita y de estos términos (IAU, informe de 2015).
export function giroLuna(j) {
  const d = j - J2000, E1 = (125.045 - 0.0529921 * d) * RAD, E2 = (250.089 - 0.1059842 * d) * RAD, E3 = (260.008 + 13.0120009 * d) * RAD
  return orientacion({ ra: 269.9949 - 3.8787 * sin(E1) - 0.1204 * sin(E2) + 0.07 * sin(E3), dec: 66.5392 + 1.5419 * cos(E1) + 0.0239 * cos(E2) - 0.0278 * cos(E3), w0: 38.3213 + 3.561 * sin(E1) + 0.1208 * sin(E2) - 0.0642 * sin(E3), w1: 13.17635815 }, j)
}
