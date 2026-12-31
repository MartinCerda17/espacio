// De 320 a 1920 px, parado y acostado, con ficha y sin ella: nada se encima, nada se sale, ningún texto queda cortado o tapado, y los botones se alcanzan con el dedo.
//   FOTOS=carpeta node pruebas/tamanos.mjs    guarda una toma de cada vista
import { abre, dice, espera } from './base.mjs'
const grupos = [[[320, 568], [360, 740], [390, 844], [430, 932]], [[568, 320], [844, 390], [768, 1024], [1024, 768]], [[1280, 720], [1366, 768], [1920, 1080]]]
const mide = (vista) => {
  const ve = (e) => { if (!e || !e.offsetWidth) return false; for (let x = e; x && x !== document.body; x = x.parentElement) { const s = getComputedStyle(x); if (s.visibility === 'hidden' || +s.opacity < 0.1) return false } return true }, c = (s) => { const e = document.querySelector(s); return ve(e) ? e.getBoundingClientRect() : null }
  const choca = (a, b) => a && b && a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1, w = innerWidth, h = innerHeight, tactil = matchMedia('(pointer: coarse)').matches
  const mal = [['#marca', '#nav'], ['#nav', '#ajustes'], ['#marca', '#ajustes'], ['#nav', '#donde'], ['#nav', '#muelle > *'], ['#nav', '#ficha'], ['#ajustes', '#ficha'], ['#marca', '#donde'], ['#mando', '#riel'], ['#mando', '#reloj'], ['#mando', '#ajustes'], ['#mando', '#nav'], ['#mando', '#ficha'], ['#pop', '#ficha'], ['#pop', '#ajustes'], ['#donde', '#ficha'], ['#cuando', '#mando'], ['#titulo', '#mando'], ['#ficha', '#riel'], ['#ficha', '#reloj'], ['#aviso', '#mando'], ['#aviso', '#riel'], ['#aviso', '#reloj'], ['#aviso', '#ficha .tope'], ['#aviso', '#donde'], ['#riel', '#reloj'], ['#cuando', '#riel']].filter((q) => choca(...q.map(c))).map((q) => { const [a, z] = q.map(c); return `${q.join(' con ')} (${Math.round(Math.min(a.right, z.right) - Math.max(a.left, z.left))}×${Math.round(Math.min(a.bottom, z.bottom) - Math.max(a.top, z.top))} px)` })
  const b = [...document.querySelectorAll('#cabeza a,#cabeza button,#mando button,#pop button,#riel button,#reloj button:not(#puntos button),#reloj .fecha,#ficha button:not(.asa),#ficha input,#ficha select')].filter(ve), n = (x) => x.dataset?.ir || x.id || x.className || x.textContent.slice(0, 20)
  const caja = (x) => x.closest('#ficha,#pop,#riel'), fuera = b.filter((x) => { const r = x.getBoundingClientRect(), k = caja(x); return k?.id === 'riel' ? false : r.left < -1 || r.right > w + 1 || (!k && (r.top < -1 || r.bottom > h + 1)) }).map(n)
  // El blanco real: desde el centro se camina hacia cada lado hasta que responde otra cosa. Con el dedo, 37 px por lado; con ratón, 22. Un menú abierto sí puede taparlos: se cierra tocando fuera.
  const m = tactil ? 37 : 22, tapados = [], P = c('#pop'), bajoMenu = (x) => { const r = x.getBoundingClientRect(); return P && !x.closest('#pop') && choca(P, r) }, chicos = b.filter((x) => {
    const r = x.getBoundingClientRect(), X = r.left + r.width / 2, Y = r.top + r.height / 2, da = (a, d) => { const e = document.elementFromPoint(X + a, Y + d); return e && (x.contains(e) || e.closest('button,a,label') === x || (x.tagName === 'INPUT' && e.closest('label')?.contains(x))) }, k = caja(x), anda = (a, d) => { let n = 0; while (n < 22 && da(a * (n + 1), d * (n + 1))) n++; return n }; if (bajoMenu(x)) return false
    // Lo que está más abajo en su panel se alcanza al recorrerlo; lo tapado por otra pieza, no.
    if (k) { const z = k.getBoundingClientRect(), t = k.querySelector('.tope')?.getBoundingClientRect(); if (X < z.left + 20 || X > z.right - 20 || Y < (t && !x.closest('.tope') ? t.bottom + 20 : z.top) || Y > z.bottom - 20) return false }
    if (!da(0, 0)) { if (Y > 0 && Y < h && X > 0 && X < w) tapados.push(n(x)); return false }
    const W = anda(-1, 0) + anda(1, 0) + 1, H = anda(0, -1) + anda(0, 1) + 1; x.mide = `${W}×${H}`; return W < m || H < m
  }).map((x) => `${n(x)} ${x.mide}`)
  // Un texto cortado: su contenido mide más que su caja. Los nombres del riel y los renglones de una ficha caben completos.
  const cortos = [...document.querySelectorAll('#marca b,#marca small,#nav span,#titulo,#ceja,#cuando,#fechaT,#veloT,.hoy,#riel span,#ficha h2,#ficha h3,#ficha p,#ficha dt,#ficha dd,#ficha b,#ficha small,#ficha .chip,#ficha .pide,#pop button,#aviso')].filter((e) => ve(e) && (e.scrollWidth > e.clientWidth + 1.5) && getComputedStyle(e).display !== 'inline').map((e) => (e.id || e.className || e.tagName) + ' «' + e.textContent.trim().slice(0, 24) + '»')
  // Nadie lee letras de menos de 11 px.
  const chiquitas = [...document.querySelectorAll('body *')].filter((e) => e.childNodes.length && [...e.childNodes].some((x) => x.nodeType === 3 && x.data.trim()) && ve(e) && parseFloat(getComputedStyle(e).fontSize) < 11).map((e) => e.textContent.trim().slice(0, 16))
  // Los nombres que flotan no se escriben unos sobre otros ni encima de los paneles.
  const R = [...document.querySelectorAll('#rotulos .ve')].filter((e) => !e.hidden).map((e) => ({ t: e.textContent, r: (() => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect() })() })), encima = []
  const pisa = (a, z, m) => Math.min(a.right, z.right) - Math.max(a.left, z.left) > m && Math.min(a.bottom, z.bottom) - Math.max(a.top, z.top) > m
  for (let i = 0; i < R.length; i++) for (let k = i + 1; k < R.length; k++) if (pisa(R[i].r, R[k].r, 3)) encima.push(R[i].t + ' y ' + R[k].t)
  for (const q of ['#nav', '#ajustes', '#mando', '#pop', '#ficha', '#riel', '#reloj', '#cuando', '#titulo']) { const z = c(q); if (z) for (const x of R) if (pisa(x.r, z, 3)) encima.push(x.t + ' en ' + q) }
  // Con la ficha abierta en el celular, todavía se ve el mundo.
  const f = c('#ficha'), libre = f ? (f.width > w * 0.9 ? (f.top - 58) / h : (f.left * h) / (w * h)) : 1, r = { mal, fuera: [...new Set(fuera)], chicos: [...new Set(chicos)], tapados: [...new Set(tapados)], cortos: [...new Set(cortos)], chiquitas: [...new Set(chiquitas)], encima, ancho: Math.max(document.documentElement.scrollWidth - w, 0), poco: vista !== 'alto' && libre < 0.27 ? Math.round(libre * 100) + ' % libre' : '' }
  return Object.fromEntries(Object.entries(r).filter(([, x]) => (Array.isArray(x) ? x.length : x)))
}
// Cada vista se arma con órdenes, como si alguien tocara los botones.
const vistas = [['inicio', []], ['escalas', ['pop:escalas']], ['capas', ['pop:escalas', 'pop:capas']], ['lejos', ['pop:capas', 'escala:planetas']], ['ficha', ['foco:saturno']], ['alto', ['asa'], 'angosto'], ['nave', ['foco:voyager-1']], ['galaxia', ['escala:galaxia']], ['suceso', ['cierra', 'suceso:meteorito-ohio-vesta', 'pausa']], ['sucesos', ['abre:sucesos']], ['mundos', ['abre:mundos']], ['cielo', ['abre:cielo']], ['roca', ['abre:experimentos', 'exp:roca']]]
const quejas = []
// «0/2» y «1/2» se reparten las pantallas, para que ninguna prueba ocupe a la computadora demasiado rato.
const toca = process.argv[2]?.split('/').map(Number), van = grupos.filter((_, i) => !toca || i % toca[1] === toca[0])
await Promise.all(van.map(async (g) => {
  const i = grupos.indexOf(g)
  // Teléfonos y tabletas se tocan con el dedo; en computadora hay ratón.
  const movil = i < 2, { p, errores, cierra, haz, di, llega } = await abre('', { w: g[0][0], h: g[0][1], movil, q: '?nivel=0', quieto: true })
  try {
    for (const [n, orden, solo] of vistas) {
      for (const o of orden) { await haz(o); await espera(40) } await llega()
      for (const [w, h] of g) {
        await p.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: movil, hasTouch: movil }); await espera(130)
        if (solo === 'angosto' && !(await di(() => document.body.classList.contains('angosto')))) continue
        // El aviso dura unos segundos: se deja puesto, con su texto más largo, para medirlo también. Los nombres se acomodan al cuadro siguiente.
        if (n === 'inicio' || n === 'nave') await di(() => { const a = document.getElementById('aviso'); a.textContent = 'La luz tarda 8 minutos y 20 segundos en llegar a la Tierra, y más de 4 horas en llegar a Neptuno.'; a.classList.add('ve') })
        await di(() => espacio.E.toca(3)); await espera(560)
        const r = await di(mide, n); await di(() => document.getElementById('aviso').classList.remove('ve'))
        if (process.env.FOTOS) await p.screenshot({ path: `${process.env.FOTOS}/${n}-${w}x${h}.jpg`, type: 'jpeg', quality: 75 })
        if (Object.keys(r).length) quejas.push(`${n} ${w}×${h} ${JSON.stringify(r).slice(0, 420)}`)
      }
    }
    if (errores.length) quejas.push('errores: ' + errores[0])
  } finally { await cierra() }
}))
dice(quejas, `${vistas.length} vistas en ${van.flat().map((x) => x.join('×')).join(', ')}`)
