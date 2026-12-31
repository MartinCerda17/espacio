// Prepara los mapas de los mundos: rellena lo que ninguna nave ha fotografiado, devuelve colores cercanos a los naturales y comprime.
//   node taller/mapas.mjs <carpeta con los archivos de taller/mapas.json> [mundo …]
// Los originales no se guardan aquí: su dirección, su tamaño y su licencia están en taller/mapas.json. Usa ffmpeg para leer y Pillow para escribir WebP.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
const [dir, ...pide] = process.argv.slice(2), LISTA = JSON.parse(fs.readFileSync('taller/mapas.json')), SALE = 'fuentes/mapas/'
if (!dir) throw Error('Di en qué carpeta están los archivos.')
const { min, max, round, floor, abs } = Math, corta = (v) => min(1, max(0, v)), suave = (a, b, x) => { const t = corta((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const busca = (n) => { const x = fs.readdirSync(dir, { recursive: true }).find((f) => path.basename(f) === n); if (!x) throw Error('Falta ' + n + ': su dirección está en taller/mapas.json'); return path.join(dir, x) }
const archivo = (id, papel = 'color') => busca(LISTA.find((x) => x.id === id && (x.papel ?? 'color') === papel).archivo)
// Una imagen es { w, h, d }: tres números de 0 a 1 por punto.
function lee(f, w, h, antes = '', canales = 'rgb24') { const b = execFileSync('ffmpeg', ['-v', 'error', '-nostdin', '-i', 'file:' + f, '-frames:v', '1', '-vf', `${antes}scale=${w}:${h}:flags=lanczos`, '-f', 'rawvideo', '-pix_fmt', canales, '-'], { maxBuffer: 1 << 28 }); return { w, h, d: Float32Array.from(b, (v) => v / 255) } }
const PY = 'import sys\nfrom PIL import Image\nm,w,h,q,f=sys.argv[1:6]\ni=Image.frombytes(m,(int(w),int(h)),sys.stdin.buffer.read())\ni.save(f,"WEBP",lossless=True,exact=True) if q=="0" else i.save(f,"WEBP",quality=int(q),method=6)'
// Cerca de los polos cada renglón da una vuelta muy corta: se promedia a lo ancho lo que de verdad cabe en un punto, y así no salen rayos.
function polos({ w, h, d }) {
  const o = Float32Array.from(d)
  for (let y = 0; y < h; y++) { const k = min(w, round(1 / Math.cos(((y + 0.5) / h - 0.5) * Math.PI))), a = k >> 1; if (k > 1) for (let i = 0; i < 3; i++) { const p = (x) => (y * w + ((x % w) + w) % w) * 3 + i; let s = 0; for (let x = -a; x < k - a; x++) s += d[p(x)]; for (let x = 0; x < w; x++) { o[p(x)] = s / k; s += d[p(x + k - a)] - d[p(x - a)] } } }
  return { w, h, d: o }
}
function guarda(n, m, q, modo = 'RGB') { const { w, h, d } = modo === 'RGB' ? polos(m) : m, f = SALE + n + '.webp'; execFileSync('python3', ['-I', '-c', PY, modo, w, h, q, f], { input: Buffer.from(Uint8Array.from(d, (v) => round(corta(v) * 255))) }); console.log(n.padEnd(14), `${w}×${h}`, round(fs.statSync(f).size / 1000), 'kB') }
// Promedio de los vecinos, tres pasadas. A lo ancho da la vuelta al mundo.
function borroso(d, w, h, c, r) {
  let a = Float32Array.from(d), b = new Float32Array(d.length); const n = 2 * r + 1, rx = min(r, (w >> 1) - 1), nx = 2 * rx + 1
  for (let k = 0; k < 3; k++) {
    for (let y = 0; y < h; y++) for (let i = 0; i < c; i++) { let s = 0; const p = (x) => (y * w + ((x % w) + w) % w) * c + i; for (let x = -rx; x <= rx; x++) s += a[p(x)]; for (let x = 0; x < w; x++) { b[p(x)] = s / nx; s += a[p(x + rx + 1)] - a[p(x - rx)] } }
    for (let x = 0; x < w; x++) for (let i = 0; i < c; i++) { let s = 0; const p = (y) => (min(h - 1, max(0, y)) * w + x) * c + i; for (let y = -r; y <= r; y++) s += b[p(y)]; for (let y = 0; y < h; y++) { a[p(y)] = s / n; s += b[p(y + r + 1)] - b[p(y - r)] } }
  }
  return a
}
const brillo = (d) => { const s = new Float32Array(d.length / 3); for (let k = 0; k < s.length; k++) s[k] = d[k * 3] * 0.3 + d[k * 3 + 1] * 0.59 + d[k * 3 + 2] * 0.11; return s }
// Lo que falta: el tono se extiende desde la orilla y el detalle se toma de la misma latitud, del otro lado del ecuador. Es un dibujo, y la ficha lo dice.
// basta: qué tan negro debe estar un punto y sus vecinos para tomarse como hueco · orilla: columnas repetidas al final del mapa, que también se rellenan
function rellena(m, negro = 0.03, junta = 3, basta = 0.8, orilla = 0) {
  const { w, h, d } = m, L = brillo(d), nucleo = borroso(Float32Array.from(L, (v) => (v < negro ? 1 : 0)), w, h, 1, junta), polar = (k) => abs((floor(k / w) + 0.5) / h - 0.5), hueco = borroso(Float32Array.from(nucleo, (v, k) => (v > (polar(k) < 0.39 ? basta : 0.8) || (k % w >= w - orilla && polar(k) < 0.45) ? 1 : 0)), w, h, 1, basta === 0.8 ? junta + 2 : junta), va = Float32Array.from(hueco, (v, k) => (v > 0.02 || (L[k] < negro * 1.6 && polar(k) > 0.44) ? 0 : 1))
  const falta = 1 - va.reduce((s, v) => s + v, 0) / va.length; if (!falta) return m
  const parte = Float32Array.from(d, (v, k) => v * va[floor(k / 3)]), base = new Float32Array(d.length)
  for (const r of [200, 96, 48, 24, 12, 6, 3]) { const a = borroso(parte, w, h, 3, r), b = borroso(va, w, h, 1, r); for (let k = 0; k < va.length; k++) { const t = r === 200 ? 1 : suave(0.02, 0.35, b[k]); if (b[k] > 1e-3) for (let i = 0; i < 3; i++) base[k * 3 + i] += (a[k * 3 + i] / b[k] - base[k * 3 + i]) * t } }
  const lleno = Float32Array.from(d, (v, k) => (va[floor(k / 3)] ? v : base[k])), liso = borroso(lleno, w, h, 3, 9), cerca = borroso(va, w, h, 1, 5), o = Float32Array.from(lleno)
  const pasos = [0.37, 0.12, 0.62, 0.86, 0.25, 0.5, 0.74, 0]
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = y * w + x; if (va[k]) continue; const p = pasos.map((s) => (h - 1 - y) * w + ((x + round(s * w)) % w)).find((q) => va[q]); if (p === undefined) continue; for (let i = 0; i < 3; i++) o[k * 3 + i] = base[k * 3 + i] + (lleno[p * 3 + i] - liso[p * 3 + i]) * (1 - cerca[k]) }
  console.log('  faltaba el', (falta * 100).toFixed(1), '%'); return { w, h, d: o }
}
const color = (s) => [1, 3, 5].map((k) => parseInt(s.slice(k, k + 2), 16) / 255), aLuz = (v) => max(v, 0) ** 2.2, aVista = (v) => max(v, 0) ** (1 / 2.2)
const cada = (m, f) => { const { w, h, d } = m, o = new Float32Array(d.length); for (let k = 0; k < d.length; k += 3) { const i = k / 3, c = f([d[k], d[k + 1], d[k + 2]], 90 - ((floor(i / w) + 0.5) / h) * 180, ((i % w) + 0.5) / w, i); o[k] = c[0]; o[k + 1] = c[1]; o[k + 2] = c[2] } return { w, h, d: o } }
const luzDe = (c) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11, mezcla = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), satura = (c, s) => { const l = luzDe(c); return c.map((v) => l + (v - l) * s) }
// De gris a color: pasos [brillo, color].
const escala = (pasos) => { const P = pasos.map(([t, c]) => [t, color(c)]); return (v) => { let n = 0; while (n < P.length - 2 && v > P[n + 1][0]) n++; return mezcla(P[n][1], P[n + 1][1], corta((v - P[n][0]) / (P[n + 1][0] - P[n][0]))) } }
// Lleva el promedio de todo el mundo, contando lo que de verdad ocupa cada latitud, al color pedido.
function promedio(m, pedido) {
  const q = color(pedido).map(aLuz), s = [0, 0, 0]; let n = 0; for (let y = 0; y < m.h; y++) { const c = Math.cos(((y + 0.5) / m.h - 0.5) * Math.PI); for (let x = 0; x < m.w; x++) { const k = (y * m.w + x) * 3; for (let i = 0; i < 3; i++) s[i] += aLuz(corta(m.d[k + i])) * c; n += c } }
  const g = q.map((v, i) => v / (s[i] / n)); return cada(m, (c) => c.map((v, i) => { const x = aLuz(v) * g[i]; return aVista(x < 0.7 ? x : 0.7 + 0.3 * (1 - Math.exp(-(x - 0.7) / 0.3))) }))
}
// Júpiter no tiene fotos de sus polos: los últimos renglones se vuelven franjas parejas y el casquete toma el tono de su orilla.
function franjas({ w, h, d }) {
  const o = Float32Array.from(d), n = floor(h * 0.05)
  for (let y = 0; y < h; y++) { const la = abs(90 - ((y + 0.5) / h) * 180), r = round(min(w / 2 - 1, (14 / Math.cos((la * Math.PI) / 180)) * suave(58, 76, la) + w * 0.5 * suave(74, 81, la))), yy = min(h - 1 - n, max(n, y)); if (r > 0) for (let i = 0; i < 3; i++) { const p = (x) => (yy * w + ((x % w) + w) % w) * 3 + i; let s = 0; for (let x = -r; x <= r; x++) s += d[p(x)]; for (let x = 0; x < w; x++) { o[(y * w + x) * 3 + i] = s / (2 * r + 1); s += d[p(x + r + 1)] - d[p(x - r)] } } }
  return { w, h, d: o }
}
// Una parte sin foto puede venir pintada de un solo gris en lugar de negro: se marca como hueco.
function sinPlano({ w, h, d }, r = 3) {
  const o = Float32Array.from(d), p = (x, y) => (y * w + ((x % w) + w) % w) * 3
  for (let y = r; y < h - r; y++) for (let x = 0; x < w; x++) { let a = 9, b = -9; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const v = d[p(x + i, y + j)]; a = min(a, v); b = max(b, v) } if (b - a < 1.5 / 255) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) o.fill(0, p(x + i, y + j), p(x + i, y + j) + 3) }
  return { w, h, d: o }
}
const W = 1024, H = 512, usgs = (id) => lee(archivo(id), W, H)

const HAZ = {
  mercurio() {
    // Cerca de los polos el Sol siempre está bajo y las fotos traen sombras muy negras: ahí se bajan, o el relieve saldría como surcos.
    const m = rellena(usgs('mercurio'), 0.09, 1, 0.12, 6), liso = borroso(m.d, W, H, 3, 14)
    guarda('mercurio', promedio(cada(m, (c, la, x, i) => { const k = 1 - 0.8 * suave(62, 80, abs(la)); return satura(c.map((v, n) => liso[i * 3 + n] + (v - liso[i * 3 + n]) * k), 0.16).map((v) => 0.5 + (v - 0.5) * 1.12) }), '#948a80'), 80)
  },
  venus() { const m = lee(archivo('venus'), W, H); guarda('venus', promedio(cada(m, (c) => mezcla([0.86, 0.78, 0.62], satura(c, 0.62), 0.62)), '#dcc798'), 78) },
  luna() {
    guarda('luna', promedio(cada(lee(archivo('luna'), 2048, 1024), (c) => satura(c, 0.72).map((v) => corta((v - 0.13) * 1.12))), '#98948d'), 80)
    const a = lee(archivo('luna', 'relieve'), W, H); guarda('luna-alto', { w: W, h: H, d: brillo(a.d) }, 72, 'L')
  },
  marte() {
    // El mosaico de las Viking exagera el azul de las zonas oscuras. El brillo se queda y el color sale de lo que se ve desde la órbita.
    const e = escala([[0, '#2c1a14'], [0.3, '#5a3526'], [0.47, '#8f5638'], [0.62, '#c07f51'], [0.78, '#d9a675'], [1, '#e8c49a']]), hielo = escala([[0, '#4a2f24'], [0.4, '#a87355'], [0.62, '#e2cfc0'], [1, '#fbf8f4']])
    const m = lee(archivo('marte'), W, H, 'crop=iw-4:ih-4:2:2,')
    guarda('marte', promedio(cada(m, (c, la) => { const t = c[0] * 0.78 + c[1] * 0.4 - c[2] * 0.12, polo = suave(66, 76, la) + suave(-72, -80, la); return mezcla(e(corta((t - 0.52) * 1.45 + 0.5)), hielo(corta((luzDe(c) - 0.5) * 1.3 + 0.5)), corta(polo)) }), '#b67a50'), 84)
    const a = lee(archivo('marte', 'relieve'), W, H); guarda('marte-alto', { w: W, h: H, d: brillo(a.d) }, 76, 'L')
  },
  jupiter() { guarda('jupiter', promedio(cada(franjas(lee(archivo('jupiter'), 2880, 1440)), (c) => satura(c, 1.12)), '#c9b39b'), 76) },
  saturno() {
    guarda('saturno', promedio(cada(lee(archivo('saturno'), W, H), (c) => satura(c, 0.95)), '#d9c295'), 82)
    // Los anillos: una sola línea, del más cercano al más lejano. Se guarda con su transparencia.
    const a = lee(archivo('saturno', 'anillos'), 2048, 5, '', 'rgba'), d = new Float32Array(2048 * 4); for (let x = 0; x < 2048 * 4; x++) { let s = 0; for (let y = 1; y < 4; y++) s += a.d[y * 2048 * 4 + x]; d[x] = (s / 3) * [1.72, 1.62, 1.42, 1][x % 4] }
    // Lo tenue sale morado al comprimirse el original; el anillo C es gris pardo.
    for (let x = 0; x < 2048; x++) { const c = [...d.slice(x * 4, x * 4 + 3)], l = luzDe(c), n = mezcla(c, [l * 1.08, l, l * 0.88], 1 - suave(0.5, 0.8, d[x * 4 + 3])); for (let i = 0; i < 3; i++) d[x * 4 + i] = n[i] }
    guarda('saturno-aro', { w: 2048, h: 1, d }, 0, 'RGBA')
  },
  neptuno() { const e = escala([[0, '#3a68a6'], [0.22, '#5585c4'], [0.36, '#6ea2da'], [0.5, '#8abbe8'], [0.75, '#cfe3f6'], [1, '#f2f8fd']]); guarda('neptuno', promedio(cada(lee(archivo('neptuno'), W, H), (c) => e(corta(luzDe(c) * 1.02))), '#6b9cd4'), 82) },
  ceres() { const m = usgs('ceres'); guarda('ceres', promedio(cada(m, (c) => { const v = 0.47 + (luzDe(c) - 0.47) * 0.8; return [v * 1.02, v, v * 0.97] }), '#77736d'), 80) },
  pluton() { const e = escala([[0, '#2a1711'], [0.12, '#4a2c20'], [0.32, '#7d5440'], [0.5, '#b8916f'], [0.64, '#dcc3a2'], [1, '#fbf3e6']]), m = rellena(usgs('pluton')), l = brillo(m.d), liso = borroso(l, W, H, 1, 4); guarda('pluton', promedio(cada(m, (c, la, x, i) => e(corta(liso[i] + (l[i] - liso[i]) * 0.5))), '#b5967a'), 82) },
  caronte() { const m = rellena(usgs('caronte'), 0.02); guarda('caronte', promedio(cada(m, (c, la) => { const v = 0.24 + luzDe(c) * 0.72; return mezcla([v * 1.02, v, v * 0.96], [v * 1.14, v * 0.86, v * 0.72], suave(58, 74, la) * 0.9) }), '#8f8982'), 82) },
  // Se baja el color en todo menos en lo que de verdad es rojo, como el anillo del volcán Pele.
  io() { guarda('io', promedio(cada(usgs('io'), (c) => { const l = luzDe(c), rojo = suave(1.2, 1.7, c[0] / max(c[1], 0.05)), t = satura(c, 0.72 + 0.38 * rojo); return mezcla([t[0] * 1.12, t[1] * 0.94, t[2] * 0.98], [l * 1.18, l * 0.98, l * 0.72], 0.4 * (1 - rojo)) }), '#d3ac74'), 82) },
  europa() { const e = escala([[0, '#5a382a'], [0.36, '#96725a'], [0.5, '#c0a78c'], [0.66, '#e2d6c3'], [1, '#fbf7ef']]), m = rellena(usgs('europa')); guarda('europa', promedio(cada(m, (c) => e(corta((luzDe(c) - 0.6) * 1.25 + 0.55))), '#cdc0aa'), 84) },
  ganimedes() { const m = rellena(lee(archivo('ganimedes'), W, H, 'crop=iw-4:ih-4:2:2,'), 0.06, 2); guarda('ganimedes', promedio(cada(m, (c) => mezcla(satura(c, 0.5), [1.04, 0.98, 0.9].map((v) => v * luzDe(c)), 0.4)), '#8f867a'), 82) },
  calisto() { const e = escala([[0, '#1d1815'], [0.12, '#3b332c'], [0.26, '#5f554a'], [0.45, '#8c8173'], [0.75, '#cfc6b8'], [1, '#f4efe6']]), m = rellena(usgs('calisto'), 0.055, 2); guarda('calisto', promedio(cada(m, (c) => e(luzDe(c))), '#665c50'), 82) },
  titan() { const m = rellena(sinPlano(usgs('titan')), 0.03, 1), e = escala([[0, '#2b1a10'], [0.3, '#5d3b20'], [0.55, '#a87843'], [0.8, '#dcb67c'], [1, '#f8e8c8']]); guarda('titan', promedio(cada(m, (c) => e(luzDe(c))), '#a3794a'), 80) },
  encelado() { const m = usgs('encelado'); guarda('encelado', promedio(cada(m, (c, la) => { const l = luzDe(c), v = 0.5 + (l - 0.46) * 0.85, az = corta((0.44 - l) * 3) * suave(-30, -62, la); return mezcla([v * 0.985, v, v * 1.012], [v * 0.62, v * 0.98, v * 1.16], az * 0.8) }), '#e4ebef'), 82) },
  triton() { const m = rellena(usgs('triton')), e = escala([[0, '#6d5a52'], [0.35, '#a38b80'], [0.6, '#d6c1b6'], [0.8, '#f0e2da'], [1, '#fffaf6']]); guarda('triton', promedio(cada(m, (c) => mezcla(e(luzDe(c)), satura(c, 0.5), 0.14)), '#cbb7ac'), 82) },
}
for (const k of pide.length ? pide : Object.keys(HAZ)) HAZ[k]()
