// El recorrido completo, haciendo cada cosa con ratón o dedo de verdad: cada paso se cumple al hacerlo y nunca solo.
//   node pruebas/guia.mjs 1366|390|320|844     los nueve pasos en esa pantalla, desde la invitación hasta el sello
//   node pruebas/guia.mjs invita               «Ahora no», #guia, capítulos sueltos, «Atrás», Escape y que cerrada no gaste
//   node pruebas/guia.mjs desorden             quien abre otra cosa a medio paso siempre ve señalado cómo regresar
//   node pruebas/guia.mjs teclado              los nueve pasos sin ratón: Tab va de la tarjeta a lo que señala y regresa
import { abre, assert, dice, direccion, espera } from './base.mjs'
const TAM = { 1366: [1366, 768], 390: [390, 844, true], 320: [320, 568, true], 844: [844, 390, true] }, parte = process.argv[2] ?? '1366', quejas = [], exige = (ok, que) => { if (!ok) quejas.push(que); return ok }
const cruza = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y))
const mira = () => {
  const c = (e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height } }, t = document.querySelector('.guiaT.ve'), a = document.querySelector('.guiaA.ve'), G = espacio.G, P = G.pasos[G.paso]
  const g = { paso: G.paso, hecho: G.hecho, titulo: t?.querySelector('h2').textContent, t: t && c(t), corta: t && t.scrollHeight > t.clientHeight + 1, pide: !!P?.en, a: a && !a.matches('.no') && +getComputedStyle(a).opacity > 0.5 ? c(a) : null }
  // Lo señalado queda bajo el aro y se puede tocar. Los nombres de la escena los atiende el lienzo.
  if (g.a) { const z = document.elementFromPoint(g.a.x + g.a.w / 2, g.a.y + g.a.h / 2), e = typeof P.en === 'function' ? P.en() : document.querySelector(P.en), b = e && c(e); g.senala = e?.dataset.ir ?? e?.className; g.libre = !!b && !!z && (e.contains(z) || (z.id === 'lienzo' && !!e.closest('#rotulos'))) && Math.abs(b.x + b.w / 2 - g.a.x - g.a.w / 2) < 3 && Math.abs(b.y + b.h / 2 - g.a.y - g.a.h / 2) < 3 }
  const s = espacio.E.proyecta([0, 0, 0]), v = document.getElementById('aviso'); g.sol = s && [s.x, s.y]; g.aviso = v.classList.contains('ve') ? c(v) : null; return g
}
// Los textos de la guía que no llegan a contraste AA, y los botones de menos de 44 px o sin nombre.
const flojos = () => {
  const n = (c) => { const m = c.match(/[\d.]+/g).map(Number); if (/^color/.test(c)) for (let i = 0; i < 3; i++) m[i] *= 255; return [m[0], m[1], m[2], m[3] ?? 1] }, lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), lum = (q) => 0.2126 * lin(q[0]) + 0.7152 * lin(q[1]) + 0.0722 * lin(q[2]), sobre = (a, b) => [0, 1, 2].map((i) => a[i] * a[3] + b[i] * (1 - a[3]))
  const fondo = (e) => { const g = n(getComputedStyle(e).backgroundColor); return g[3] > 0.99 || !e.parentElement ? g : sobre(g, fondo(e.parentElement)) }, mal = []
  for (const c of document.querySelectorAll('.guiaH[open], .guiaT.ve, .guiaI.ve')) for (const e of c.querySelectorAll('*')) {
    if (!e.getClientRects().length || e.closest('.oculto')) continue
    if ([...e.childNodes].some((x) => x.nodeType === 3 && x.data.trim())) { const f = fondo(e), a = lum(sobre(n(getComputedStyle(e).color), f)), b = lum(f), k = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); if (k < 4.5) mal.push(`«${e.textContent.trim().slice(0, 20)}» ${k.toFixed(1)}`) }
    if (e.matches('button, a')) { const r = e.getBoundingClientRect(); if (r.height < 43.5 || r.width < 43.5 || !(e.getAttribute('aria-label') || e.textContent.trim())) mal.push(`${e.dataset.guia ?? e.textContent.trim()} mide ${Math.round(r.width)}×${Math.round(r.height)}`) }
  } return mal
}
// Un dedo o un ratón en el centro de lo que se ve. Si algo lo tapa, le toca a lo que esté encima, como a cualquiera.
const mano = ({ p, di }, movil) => {
  const donde = (q) => di((q) => { const e = [...document.querySelectorAll(q)].find((x) => x.offsetWidth); if (!e) return null; if (e.closest('.gCuerpo')) e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, r.x, r.width] }, q)
  const en = (x, y) => (movil ? p.touchscreen.tap(x, y) : p.mouse.click(x, y)), toca = async (q, ms = 0) => { const c = await donde(q); assert(c, 'no está ' + q); await en(c[0], c[1]); if (ms) await espera(ms) }
  return { donde, en, toca, async arrastra() {
    // En la parte libre de la escena, que es donde cualquiera pondría el dedo.
    const c = await di(() => { for (let y = innerHeight * 0.6; y > 60; y -= 16) for (const x of [0.3, 0.1, 0.05, 0.5]) if ([0, 30, 60, 90].every((d) => document.elementFromPoint(innerWidth * x + d, y)?.id === 'lienzo')) return [innerWidth * x, y] }); assert(c, 'la tarjeta no deja lugar para arrastrar')
    if (movil) { await p.touchscreen.touchStart(...c); for (let i = 1; i <= 8; i++) await p.touchscreen.touchMove(c[0] + i * 11, c[1]); await p.touchscreen.touchEnd() } else { await p.mouse.move(...c); await p.mouse.down(); await p.mouse.move(c[0] + 90, c[1], { steps: 8 }); await p.mouse.up() }
  } }
}

async function recorre([w, h, movil]) {
  const s = await abre('', { w, h, movil, guia: true }), { p, di, errores } = s, M = mano(s, movil), HACE = {
    'Gira el espacio': () => M.arrastra(),
    async 'Vuela a Saturno'() { if (h > 480) return M.toca('#riel [data-ir="foco:saturno"]'); await M.toca('#nav [data-ir="abre:mundos"]', 900); await M.toca('#ficha [data-ir="foco:saturno"]') },
    async 'Acércate a sus anillos'() { await M.toca('#mando [data-ir="zoom:mas"]', 200); await M.toca('#mando [data-ir="zoom:mas"]') },
    async 'Tu peso en la Luna'() { const c = await M.donde('#peso'); await M.en(c[2] + c[3] * 0.65, c[1]) },
    async 'Acelera el tiempo'() { for (let i = 0; i < 3; i++) await M.toca('#reloj [data-ir="tiempo:adelante"]', 160) },
    async 'Vive un eclipse'() { await M.toca('#nav [data-ir="abre:sucesos"]', 900); const g = await di(mira); exige(g.a && g.libre && cruza(g.t, g.a) < g.a.w * g.a.h * 0.12, 'la tarjeta tapa el eclipse en la lista'); await M.toca('#ficha [data-ir="suceso:eclipse-mexico-1991"]') },
    'Mira tu cielo': () => M.toca('#nav [data-ir="abre:cielo"]'),
    async 'Sal de la galaxia'() { await M.toca('#mando [data-ir="pop:escalas"]', 900); const g = await di(mira); exige(g.a && g.libre && cruza(g.t, g.a) < g.a.w * g.a.h * 0.12, 'la tarjeta tapa «Vía Láctea» en el menú'); await M.toca('#pop [data-ir="escala:galaxia"]') },
    'Vuelve a casa': () => M.toca('#rotulos .aqui.ve'),
  }
  // Lo que se vino a ver no queda debajo de la tarjeta: aquí, el Sol, que está al centro de todo.
  const tapaSol = (g, n) => exige(!g.sol || cruza(g.t, { x: g.sol[0] - 14, y: g.sol[1] - 14, w: 28, h: 28 }) === 0, `en ${n} la tarjeta tapa el Sol`)
  // Cinco segundos en el reloj de la sala, que aquí corre más rápido que el de la pared.
  const pasan = async (ms) => { await s.prisa(8); await di((ms) => new Promise((ok) => { let a = null; const f = (t) => { a ??= t; if (t - a > ms) ok(); else requestAnimationFrame(f) }; requestAnimationFrame(f) }), ms); await espera(420); await s.prisa(1) }
  try {
    await p.waitForSelector('.guiaI.ve', { timeout: 15000 }); await espera(600); exige(await di(() => document.activeElement === document.body), 'la invitación robó el foco')
    const tapa = await di(() => { const i = document.querySelector('.guiaI').getBoundingClientRect(); return [i.left < 0 || i.top < 0 || i.right > innerWidth || i.bottom > innerHeight ? 'se sale' : '', ...[...document.querySelectorAll('#cabeza button, #cabeza a, #nav button, #mando button, #riel button, #reloj button')].filter((b) => { const r = b.getBoundingClientRect(); return b.offsetWidth && r.right > 0 && r.left < innerWidth && Math.min(i.right, r.right) - Math.max(i.left, r.left) > 1 && Math.min(i.bottom, r.bottom) - Math.max(i.top, r.top) > 1 }).map((b) => 'tapa ' + b.dataset.ir)].filter(Boolean) }); exige(!tapa.length, 'la invitación ' + tapa); const lee = async (n) => { const m = await di(flojos); exige(!m.length, `${n}: ${m.slice(0, 4)}`) }; await lee('invitación')
    await M.toca('.guiaI [data-guia=empieza]'); const n = await di(() => espacio.G.pasos.length); exige(n === Object.keys(HACE).length, `hay ${n} pasos y la prueba conoce ${Object.keys(HACE).length}`)
    for (let i = 0; i < n; i++) {
      await p.waitForFunction((i) => espacio.G.paso === i && document.querySelector('.guiaT.ve'), { timeout: 5000 }, i); await s.prisa(8); await s.llega(); await pasan(5200); await espera(300)
      let g = await di(mira); const de = `«${g.titulo}»`; assert(HACE[g.titulo], 'paso desconocido: ' + g.titulo)
      exige(!g.hecho, de + ' se cumplió solo'); if (!i) await lee('tarjeta'); exige(g.t.x >= 0 && g.t.y >= 0 && g.t.x + g.t.w <= w + 1 && g.t.y + g.t.h <= h + 1 && !g.corta, `la tarjeta de ${de} no cabe`); if (g.pide) exige(g.a && g.libre, de + ' señala algo que no se ve')
      if (g.a) exige(cruza(g.t, g.a) < g.a.w * g.a.h * 0.12, `la tarjeta tapa lo que señala en ${de}`)
      if (!i) tapaSol(g, de)
      await HACE[g.titulo](); await p.waitForFunction(() => espacio.G.hecho, { timeout: 5000 }).catch(() => assert(false, de + ' no se dio por hecho'))
      await s.prisa(8); await espera(700); await s.prisa(1); g = await di(mira); exige(g.t.x >= 0 && g.t.y >= 0 && g.t.x + g.t.w <= w + 1 && g.t.y + g.t.h <= h + 1 && !g.corta, `ya cumplida, la tarjeta de ${de} no cabe`)
      if (i === n - 1) { await s.llega(); await espera(300); tapaSol(await di(mira), de + ', ya cumplido,') }
      // De día, el cielo avisa que enseña la noche: aquí se pone a cualquier hora, y la tarjeta no lo tapa.
      if (g.titulo === 'Mira tu cielo') { await di(() => { const a = document.getElementById('aviso'); a.textContent = 'Ahorita es de día. Así se verá hoy a las 9 de la noche.'; a.classList.add('ve') }); await espera(900); const { t, aviso } = await di(mira); exige(!aviso || cruza(t, aviso) === 0, 'la tarjeta tapa el aviso del cielo') }
      await M.toca('.guiaT [data-guia=sigue]')
    }
    await p.waitForFunction(() => espacio.G.hoja, { timeout: 5000 }); await espera(500)
    exige(await di(() => JSON.parse(localStorage['museo:guia']).sellos.includes('espacio')), 'no se guardó el sello'); await lee('final'); exige(await di(() => /Lo lograste/.test(document.querySelector('.guiaH').innerText) && document.querySelectorAll('.guiaH .gIdeas a').length === 3), 'al terminar no se dice qué sigue')
    // Lo que se propone al final lleva a donde dice, y la guía se quita.
    await M.toca('.guiaH .gIdeas a[href="#roca"]', 500); exige(await di(() => !espacio.G.capas && espacio.pila.at(-1)?.v === 'roca'), 'la primera idea no lleva a la roca'); assert.deepEqual(errores, [])
  } finally { await s.cierra() }
}

async function invita() {
  const s = await abre('', { w: 1280, h: 720, guia: true }), { p, di, haz, errores } = s, M = mano(s), tecla = async (k) => { await p.keyboard.press(k); await espera(250) }
  const estado = () => di(() => [espacio.G.paso, espacio.G.capas, espacio.pila.map((x) => x.v + (x.id ? ' ' + x.id : '')).join('+'), espacio.E.S.foco, location.hash].join(' ')), rastro = () => di(() => document.querySelectorAll('.guiaT, .guiaA, .guiaI, .guiaH').length)
  const es = async (q, n) => { for (let i = 0; i < 25 && (await estado()) !== q; i++) await espera(80); const e = await estado(); exige(e === q, `${n}: quedó «${e}» y no «${q}»`) }
  try {
    // La invitación sale una sola vez, aunque nadie la conteste. Quien dice «Ahora no» ya no la vuelve a ver.
    const vuelve = async () => { await p.reload({ waitUntil: 'domcontentloaded' }); await s.lista() }, sale = () => p.waitForSelector('.guiaI.ve', { timeout: 6000 }).then(() => true, () => false)
    exige(await sale(), 'la invitación no salió'); await vuelve(); exige(!(await sale()), 'la invitación salió dos veces'); await di(() => localStorage.removeItem('museo:guia')); await vuelve(); await sale(); await espera(500); await M.toca('.guiaI [data-guia=no]', 300); exige(!(await rastro()) && (await di(() => JSON.parse(localStorage['museo:guia']).no)) === 1, '«Ahora no» no se recuerda')
    await di(() => { globalThis.relojes = new Set(); const a = setInterval, b = clearInterval; window.setInterval = (...x) => { const i = a(...x); relojes.add(i); return i }; window.clearInterval = (i) => { relojes.delete(i); b(i) } })
    // El botón abre la hoja; Escape y «atrás» la cierran, y el foco regresa a él.
    const foco = () => di(() => document.activeElement?.dataset.ir ?? document.activeElement?.tagName), hoja = async () => { await M.toca('#ajustes [data-ir=guia]'); await p.waitForFunction(() => espacio.G.hoja, { timeout: 4000 }); await espera(350) }
    await hoja(); exige((await p.$$('.guiaH .gPdf a[download]')).length === 2, 'faltan los PDF en la hoja'); { const m = await di(flojos); exige(!m.length, 'hoja: ' + m.slice(0, 4)) } await tecla('Escape'); await es('-1 0  sol ', 'Escape cierra la hoja'); exige((await foco()) === 'guia', 'al cerrar la hoja el foco queda en ' + (await foco()))
    await hoja(); await p.goBack(); await es('-1 0  sol ', '«atrás» cierra la hoja'); exige((await foco()) === 'guia', 'con «atrás» el foco queda en ' + (await foco()))
    // Un capítulo suelto empieza limpio aunque la sala esté en otra parte y en otra fecha.
    await haz('abre:sucesos', 200); await haz('suceso:sputnik-1957', 400); await hoja(); await M.toca('.guiaH [data-guia="cap:tiempo"]'); await es('4 1  sol ', 'el capítulo del tiempo'); exige(await di(() => !espacio.V.id && Math.abs(espacio.E.S.j - (Date.now() / 86400000 + 2440587.5)) < 1), 'el capítulo no empezó en la fecha de hoy')
    // «Atrás» deja listo el paso anterior, y con lo que se abrió cerrado.
    await espera(300); await M.toca('.guiaT [data-guia=sigue]'); await es('5 1  sol ', 'el siguiente'); await M.toca('#nav [data-ir="abre:sucesos"]', 500); await M.toca('.guiaT [data-guia=atras]'); await es('4 1  sol ', 'el botón «Atrás» del recorrido')
    // Escape quita la guía y nada más: lo que se veía se queda.
    await di(() => espacio.G.empieza('vuela')); await es('0 1  sol ', 'el primer capítulo'); for (const i of [1, 2, 3]) { await espera(550); await M.toca('.guiaT [data-guia=sigue]'); await p.waitForFunction((i) => espacio.G.paso === i, { timeout: 4000 }, i) }
    await es('3 1 ficha luna luna #luna', 'sin hacer los pasos se puede seguir'); await tecla('Escape'); await es('-1 0 ficha luna luna #luna', 'Escape a medio recorrido'); await tecla('Escape'); await es('-1 0  luna ', 'el segundo Escape cierra la ficha')
    await di(() => espacio.G.empieza('lejos')); await es('6 1  sol ', 'otro capítulo'); await p.goBack(); await es('-1 0  sol ', '«atrás» a medio recorrido')
    // Escrita en la dirección no deja una entrada rara; y cerrada no quedan relojes ni rastro.
    await di(() => { location.hash = '#guia' }); await p.waitForFunction(() => espacio.G.hoja, { timeout: 4000 }); await espera(300); await tecla('Escape'); await es('-1 0  sol ', '#guia'); exige(!(await rastro()), 'la guía cerrada deja algo en la página'); exige(!(await di(() => relojes.size)), 'la guía cerrada deja relojes corriendo')
    // Al llegar con #guia la hoja ya está abierta y debajo está la sala. A quien dijo que no, nadie lo vuelve a invitar.
    await p.goto(direccion + '?nivel=0#guia'); await s.lista(); await p.waitForFunction(() => espacio.G.hoja, { timeout: 6000 }); await espera(400); await tecla('Escape'); await es('-1 0  sol ', 'llegar con #guia'); await vuelve(); exige(!(await sale()), 'la invitación regresó después de «Ahora no»')
    assert.deepEqual(errores, [])
  } finally { await s.cierra() }
}
// Con el dedo, como quien toca de más: abre otra cosa, cierra la ficha o filtra la lista. El aro siempre señala algo que se puede tocar y que lleva de regreso.
async function desorden() {
  const s = await abre('', { w: 390, h: 844, movil: true, guia: true, primera: true }), { p, di, haz, errores } = s, M = mano(s, true)
  // Se le da un momento a la tarjeta para que llegue a su lugar.
  const senala = async (q, n) => { let g, ok; for (let i = 0; i < 24 && !ok; i++) { await espera(120); g = await di(mira); g.donde = g.a ? g.senala : ''; g.tapa = g.a && cruza(g.t, g.a) >= g.a.w * g.a.h * 0.12; ok = g.donde === q && (!q || (g.libre && !g.tapa)) } exige(ok, `${n}: el aro señala «${g.donde}»${g.a && !g.libre ? ', que no se puede tocar,' : ''}${g.tapa ? ', tapado por la tarjeta,' : ''} y no «${q}»`) }
  const X = '#ficha .tope [data-ir="cierra"]', cap = async (c, i, n = 0) => { await di((c) => espacio.G.empieza(c), c); for (let k = 0; k <= n; k++) { await p.waitForFunction((k) => espacio.G.paso === k && document.querySelector('.guiaT.ve'), { timeout: 5000 }, i + k); await s.prisa(8); await s.llega(); await espera(300); await s.prisa(1); if (k < n) { await espera(550); await M.toca('.guiaT [data-guia=sigue]') } } }, hecho = (n) => p.waitForFunction(() => espacio.G.hecho, { timeout: 4000 }).catch(() => exige(false, n))
  try {
    // Quien abrió la guía durante la llegada y la cerró ya no recibe la invitación.
    exige(await di(() => espacio.entrando), 'la primera visita ya no llega desde la galaxia'); await haz('guia', 400); await M.toca('.guiaH [data-guia=empieza]', 700); await di(() => espacio.G.cierra()); await s.prisa(8); await s.llega(); await espera(3600); exige(!(await di(() => espacio.G.invitando || espacio.entrando)), 'después de cerrar el recorrido sale la invitación'); await s.prisa(1)
    await cap('vuela', 0, 1); await senala('foco:saturno', 'Saturno'); await M.toca('#nav [data-ir="abre:naves"]', 500); await senala('cierra', 'con Naves abierto'); await M.toca(X, 300); await senala('foco:saturno', 'al cerrar Naves')
    await cap('vuela', 0, 2); await senala('zoom:mas', 'los anillos'); await haz('abre:mundos', 500); await senala('cierra', 'con Mundos abierto'); await M.toca(X, 300); await senala('zoom:mas', 'al cerrar Mundos'); await espera(500); await M.toca('.guiaT [data-guia=atras]', 300); await senala('foco:saturno', 'al regresar con «Atrás»')
    await di(() => { espacio.G.cierra(); document.getElementById('riel').scrollLeft = 0 }); await cap('vuela', 0, 1); await senala('foco:saturno', 'al repetir, con la fila de mundos en otra parte')
    await cap('vuela', 0, 3); await senala('peso', 'el peso'); await M.toca(X, 300); await senala('foco:luna', 'al cerrar la Luna'); exige(!(await di(() => espacio.G.hecho)), 'cerrar la Luna cuenta como mover el peso'); await M.toca('#riel [data-ir="foco:luna"]', 500); await senala('peso', 'de vuelta en la Luna'); { const c = await M.donde('#peso'); if (c) await M.en(c[2] + c[3] * 0.65, c[1]) } await hecho('el peso ya no se cumple después de cerrar y abrir la Luna')
    await cap('tiempo', 4); await M.toca('#nav [data-ir="abre:cielo"]', 500); await senala('cierra', 'con el cielo abierto'); await M.toca(X, 500); await senala('tiempo:adelante', 'al cerrar el cielo'); for (const o of ['atras', 'adelante', 'adelante', 'adelante']) await M.toca(`#reloj [data-ir="tiempo:${o}"]`, 160); await hecho('ir primero hacia atrás impide acelerar')
    await cap('tiempo', 4, 1); await M.toca('#nav [data-ir="abre:sucesos"]', 500); await senala('suceso:eclipse-mexico-1991', 'la lista'); await di(() => (document.getElementById('ficha').scrollTop = 0)); await senala('', 'con el eclipse fuera de la vista'); await espera(600); await M.toca('#ficha [data-ir="tipo:cometa"]', 300); await senala('tipo:', 'con solo cometas en la lista'); await M.toca('#ficha [data-ir="tipo:"]', 300); await senala('suceso:eclipse-mexico-1991', 'con todos los sucesos')
    await cap('lejos', 6, 1); await senala('pop:escalas', 'la regla'); await haz('escala:oort', 500); await senala('cierra', 'en otra distancia'); await M.toca(X, 300); await senala('pop:escalas', 'al cerrar esa distancia')
    // En el cielo también cuenta girar la vista.
    await cap('vuela', 0); await haz('abre:cielo', 600); await M.arrastra(); await hecho('girar la vista desde el cielo no cuenta')
    assert.deepEqual(errores, [])
  } catch (e) { quejas.push(e.message) } finally { await s.cierra() }
}
// Sin ratón: de «Siguiente», un Tab llega a lo que se pide; al lograrlo, otro Tab regresa a «Siguiente».
async function teclado() {
  const s = await abre('', { w: 1366, h: 768, guia: true }), { p, di, errores } = s, pulsa = async (...l) => { for (const k of l) { await p.keyboard.press(k); await espera(120) } }
  const foco = () => di(() => { const e = document.activeElement; return e.dataset.ir ?? e.dataset.guia ?? e.id }), va = async (q, n) => { await pulsa('Tab'); const f = await foco(); assert(f === q, `${n}: Tab llega a «${f}» y no a «${q}»`) }
  const PASOS = [
    ['lienzo', 'ArrowRight', 'ArrowRight', 'ArrowRight'], ['foco:saturno', 'Enter'], ['zoom:mas', 'Enter', 'Enter'], ['peso', 'ArrowRight', 'ArrowRight', 'ArrowRight'], ['tiempo:adelante', 'Enter', 'Enter', 'Enter'],
    ['abre:sucesos', 'Enter', ['suceso:eclipse-mexico-1991'], 'Enter'], ['abre:cielo', 'Enter'], ['pop:escalas', 'Enter', ['escala:galaxia'], 'Enter'], ['escala:interior', 'Enter'],
  ]
  try {
    await di(() => espacio.G.empieza()); await p.waitForSelector('.guiaT.ve')
    for (const [i, [q, ...l]] of PASOS.entries()) {
      const n = `paso ${i + 1}`; await p.waitForFunction((i) => espacio.G.paso === i, { timeout: 5000 }, i); await s.prisa(8); await s.llega(); await espera(500); await s.prisa(1)
      // De la tarjeta se sale por «Siguiente»; Mayúsculas y Tab regresa a él.
      await di(() => document.querySelector('.guiaT .gSigue').focus()); await va(q, n); await p.keyboard.down('Shift'); await va('sigue', n + ', de regreso'); await p.keyboard.up('Shift'); await va(q, n)
      for (const k of l) { if (typeof k === 'string') { await pulsa(k); continue } await espera(900); await di(() => document.querySelector('.guiaT .gSigue').focus()); await va(k[0], n + ', adentro') }
      await p.waitForFunction(() => espacio.G.hecho, { timeout: 5000 }).catch(() => assert(false, n + ' no se cumple con el teclado')); await va('sigue', n + ', cumplido'); await pulsa('Enter')
    }
    await p.waitForFunction(() => espacio.G.hoja, { timeout: 5000 }); assert.deepEqual(errores, [])
  } catch (e) { quejas.push(e.message) } finally { await s.cierra() }
}
await ({ invita, desorden, teclado }[parte] ?? (() => recorre(TAM[parte])))()
dice(quejas, { invita: 'Invitación, hoja, capítulos sueltos, «Atrás», Escape y nada corriendo al cerrarla', desorden: 'Aunque se abra otra cosa a medio paso, el aro señala cómo regresar', teclado: 'Nueve pasos solo con el teclado: Tab llega a lo que se pide y regresa a «Siguiente»' }[parte] ?? `Nueve pasos con ${TAM[parte][2] ? 'el dedo' : 'ratón'} en ${TAM[parte].slice(0, 2).join('×')}: ninguno se cumple solo y la tarjeta no tapa lo que señala`)
