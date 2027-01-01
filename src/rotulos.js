// Los nombres que flotan sobre la escena. Son botones: se tocan igual que el mundo que señalan.
import { TODOS, donde } from './cuerpos.js'
import { punto } from './aspecto.js'
const { hypot, min, max } = Math
export function rotulos(E, caja, { extras, toca, evita = [] }) {
  const { S, cam } = E, vivos = new Map(), libres = []; let foco = null, t = 0, zonas = [], tz = 0
  // Lo que ya ocupa la pantalla: ahí no se escribe ningún nombre.
  const mide = () => { zonas = evita.map((n) => n.hidden ? null : n.getBoundingClientRect()).filter((q) => q?.width).map((q) => ({ x: q.left - 4, y: q.top - 2, w: q.width + 8, h: q.height + 4 })) }
  caja.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) toca(b.dataset.ir) })
  // Un planeta frente al Sol puede medir tres pixeles: un aro fino dice dónde está.
  const aro = Object.assign(document.createElement('i'), { className: 'aro', hidden: true }); caja.append(aro)
  // Los mundos ya están en su lista, así que el teclado y los lectores se saltan sus nombres. «Estás aquí» solo está en la escena.
  function nuevo() { const b = document.createElement('button'); b.type = 'button'; b.tabIndex = -1; b.className = 'rotulo'; b.ariaHidden = 'true'; caja.append(b); return b }
  const ORDEN = { sol: 9, planeta: 8, luna: 4, nave: 5, enano: 3, cometa: 3, interestelar: 3, asteroide: 2 }
  function pone() {
    aro.hidden = true; if (!S.L || !S.capas.nombres) { for (const [, o] of vivos) o.b.hidden = true; return }
    const L = [], [W, H] = E.tam.map((x) => x / E.dpr)
    const alto = [];
    for (const o of S.L) { const r = o.radio / o.d / E.pxAng / E.dpr; if (r > 26) alto.push(o); const p = E.proyecta(o.p); if (!p) continue; o.x = p.x; o.y = p.y; o.rp = r }
    // Desde muy lejos todos los mundos caen en el mismo punto: basta con decir dónde está el Sol.
    const juntos = hypot(...cam.p) > 1500
    for (const o of S.L) {
      const { b } = o; if (juntos) { o.x = undefined; continue } if (o.x === undefined || o.w <= 0) continue
      if (o.x < -20 || o.x > W + 20 || o.y < 10 || o.y > H - 10) { o.x = undefined; continue }
      if (S.mirador?.fijo && !S.activas.has(b.id)) { o.x = undefined; continue }
      // Desde el suelo, lo que está bajo el horizonte no se nombra.
      if (S.mirador?.fov > 12 && o.r[0] * S.mirador.arriba[0] + o.r[1] * S.mirador.arriba[1] + o.r[2] * S.mirador.arriba[2] < 0.05 * o.d) { o.x = undefined; continue }
      const viva = b.id === S.foco || S.activas.has(b.id), prio = (viva ? 20 : 0) + (ORDEN[b.clase] ?? 1) + (b.madre && b.madre === TODOS[S.foco]?.id ? 2 : 0) - (1 - o.fuerza) * 2
      if (o.rp > min(W, H) * 0.12 || o.fuerza < 0.3 || (b.id === S.foco && b.clase === 'nave' && cam.d < 2e-8 * (b.grande ?? 1))) { o.x = undefined; continue }
      // Lo que quedó detrás de un mundo grande no lleva nombre.
      if (alto.some((a) => a !== o && a.d < o.d && (a.r[0] * o.r[0] + a.r[1] * o.r[1] + a.r[2] * o.r[2]) / (a.d * o.d) > Math.sqrt(1 - min(1, a.radio / a.d) ** 2))) { o.x = undefined; continue }
      if (S.mirador?.fijo) { if (o.rp < 4 && b.clase === 'planeta') { aro.hidden = false; aro.style.transform = `translate(${o.x.toFixed(1)}px,${o.y.toFixed(1)}px)` } o.x += 16; o.y -= 20 }
      const chico = !viva && (b.clase === 'asteroide' || b.clase === 'cometa' || b.clase === 'interestelar' || b.clase === 'enano' || b.clase === 'nave')
      L.push({ k: b.id, ir: 'foco:' + b.id, n: b.corto ?? b.nombre, x: o.x + o.rp * 0.72 + 7, y: o.y - o.rp * 0.72 - 5, prio, c: b.clase + (viva ? ' viva' : chico ? ' chico' : ''), tono: b.tono }); o.x = undefined
    }
    extras?.((k, n, p, o = {}) => { const q = p.x !== undefined ? p : E.proyecta(p); if (q && q.x > -20 && q.x < W && q.y > 10 && q.y < H - 10) L.push({ k, n, x: q.x + (o.dx ?? 9), y: q.y - 7 + (o.dy ?? 0), prio: o.prio ?? 1, c: o.c ?? 'lugar', ir: o.ir ?? '' }) })
    // Primero los importantes; el que choca con otro se queda sin nombre.
    L.sort((a, b) => b.prio - a.prio); const puestos = [...zonas], usa = new Set(), tope = W < 700 ? 16 : 34
    for (const l of L) {
      const w = l.n.length * (l.c.includes('chico') ? 7 : 7.2) + 16, h = 20; if (l.x + w > W - 4) l.x -= w + 16; if (l.x < 2) continue
      const choca = (x, y) => puestos.some((q) => x < q.x + q.w && x + w > q.x && y < q.y + (q.h ?? h) && y + h > q.y)
      if (puestos.length - zonas.length >= tope) continue
      // Si a la derecha no cabe, se prueba a la izquierda y abajo, pero solo con lo importante.
      if (choca(l.x, l.y)) { if (l.prio < 7) continue; const o = [[l.x - w - 14, l.y], [l.x - 4, l.y + 26], [l.x - w - 10, l.y + 26]].find(([x, y]) => x > 4 && y < H - 24 && !choca(x, y)); if (!o) continue; [l.x, l.y] = o }
      puestos.push({ x: l.x, y: l.y, w }); usa.add(l.k)
      let o = vivos.get(l.k); if (!o) { o = { b: libres.pop() ?? nuevo() }; vivos.set(l.k, o); o.b.classList.remove('ve') }
      if (o.n !== l.n) { o.b.textContent = l.n; o.n = l.n } const c = 'rotulo ' + l.c + ' ve'; if (o.c !== c) { o.b.className = c + (bajo === o.b ? ' bajo' : ''); o.c = c; const solo = l.c.includes('aqui'); o.b.tabIndex = solo ? 0 : -1; o.b.ariaHidden = solo ? null : 'true' } if (o.ir !== l.ir) { o.b.dataset.ir = l.ir; o.ir = l.ir }
      o.b.hidden = false; o.b.style.transform = `translate(${l.x.toFixed(1)}px,${l.y.toFixed(1)}px)`
    }
    for (const [k, o] of vivos) if (!usa.has(k)) { o.b.hidden = true; o.c = ''; vivos.delete(k); libres.push(o.b) }
  }
  // Qué hay debajo del dedo: el mundo más cercano a donde se tocó.
  function cual(x, y, dedo) {
    let mejor = null, m = dedo ? 30 : 20
    for (const o of S.L ?? []) { const p = E.proyecta(o.p); if (!p || o.fuerza < 0.3) continue; const r = o.radio / o.d / E.pxAng / E.dpr, d = max(0, hypot(p.x - x, p.y - y) - r); if (d < m || (d === 0 && (!mejor || o.d < mejor.d))) { m = d; mejor = o } }
    return mejor?.b.id
  }
  // Los nombres no atrapan el dedo: así se puede girar o pellizcar aunque el gesto empiece sobre uno. Aquí se busca cuál se tocó.
  let bajo = null
  function letrero(x, y, marca) {
    let mejor = null, m = 1e9
    for (const [, o] of vivos) { if (!o.ir || o.b.hidden) continue; const c = o.b.getBoundingClientRect(); if (x < c.left - 3 || x > c.right + 3 || y < c.top - 3 || y > c.bottom + 3) continue; const d = hypot(x - (c.left + c.right) / 2, (y - (c.top + c.bottom) / 2) * 2); if (d < m) { m = d; mejor = o } }
    if (marca && bajo !== mejor?.b) { bajo?.classList.remove('bajo'); bajo = mejor?.b ?? null; bajo?.classList.add('bajo') }
    return mejor?.ir
  }
  return { letrero, pone(dt) { t += dt; tz -= dt; if (tz < 0) { tz = 0.4; mide() } if (t < 0.03 && !E.vuelo) return; t = 0; pone() }, cual, get foco() { return foco }, get cuantos() { return vivos.size } }
}
// Un punto fijo de la superficie, si está del lado que se ve.
export function enSuelo(E, en, la, lo) { const c = donde(en, E.S.j), M = E.giro(en), v = punto(la, lo), r = TODOS[en].radio, n = [0, 1, 2].map((k) => M[0][k] * v[0] + M[1][k] * v[1] + M[2][k] * v[2]), p = [0, 1, 2].map((k) => c[k] + n[k] * r); const d = [0, 1, 2].map((k) => E.cam.p[k] - p[k]), l = hypot(...d); return (d[0] * n[0] + d[1] * n[1] + d[2] * n[2]) / l > 0.18 ? p : null }
