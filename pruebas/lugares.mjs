// Cada lugar con nombre se enseña de día: si allá es de noche, el reloj avanza hasta que amanece. Y cada robot, en su suelo.
import { abre, assert, dice } from './base.mjs'
const s = await abre('', { w: 900, h: 600, q: '?nivel=0', quieto: true }), mal = []
try {
  await s.haz('abre:mundos'); const mundos = await s.di(() => [...document.querySelectorAll('#ficha [data-ir^="foco:"]')].map((b) => b.dataset.ir)), lugares = new Set(['foco:curiosity', 'foco:perseverance'])
  for (const m of mundos) { await s.haz(m); for (const l of await s.di(() => [...document.querySelectorAll('#ficha [data-ir^="lugar:"]')].map((b) => b.dataset.ir))) lugares.add(l) }
  if (lugares.size < 25) mal.push(`solo hay ${lugares.size} lugares con nombre`)
  const r = await s.di(async (L) => {
    const { E } = espacio, hoy = E.S.j, G = Math.PI / 180, sale = []
    for (const l of L) {
      document.getElementById('aviso').textContent = ''; E.pon(hoy); espacio.actua(l); await new Promise((r) => setTimeout(r, 150))
      const [w, la, lo] = E.S.pin ?? []; if (!w) { sale.push([l, NaN, 0, '']); continue }
      const M = E.ejes(w, E.S.j), p = [Math.cos(la * G) * Math.cos(lo * G), Math.cos(la * G) * Math.sin(lo * G), Math.sin(la * G)], d = espacio.donde(w, E.S.j), D = Math.hypot(...d)
      sale.push([l, -[0, 1, 2].reduce((a, k) => a + ((M[0][k] * p[0] + M[1][k] * p[1] + M[2][k] * p[2]) * d[k]) / D, 0), E.S.j - hoy, document.getElementById('aviso').textContent])
    }
    return sale
  }, [...lugares])
  for (const [l, alto, dias, aviso] of r) {
    if (!(alto > 0.03) && !/tarda años/.test(aviso)) mal.push(`${l}: se ve de noche (altura del Sol ${alto.toFixed(2)}) y no lo dice`)
    if (Math.abs(dias) > 0.001 && !/reloj avanza/.test(aviso)) mal.push(`${l}: el reloj se movió ${dias.toFixed(1)} días sin avisar`)
  }
  assert.deepEqual(s.errores, []); var bien = `${r.length} lugares con nombre, todos con Sol o con su aviso; en ${r.filter((x) => Math.abs(x[2]) > 0.001).length} el reloj espera a que amanezca`
} finally { await s.cierra() }
dice(mal, bien)
