// Un paseo por toda la sala: secciones, mundos, naves, escalas y experimentos. Cada botón lleva a un lugar que existe y cada ficha se lee completa.
//   node pruebas/recorrido.mjs sala     todo lo que se puede abrir
//   node pruebas/recorrido.mjs vuelos   la cámara, la rueda, el ratón y la llegada desde Meridiano
import fs from 'node:fs'
import { abre, assert, dice, direccion, espera } from './base.mjs'
const solo = process.argv[2], mal = [], exige = (ok, que) => { if (!ok) mal.push(que) }; let bien = ''
if (solo !== 'vuelos') {
const s = await abre('', { w: 1366, h: 768, q: '?nivel=0', quieto: true }), { di, hasta, errores, cierra } = s
// Una orden que truena se anota y el paseo sigue.
const haz = async (o, ms) => { try { await s.haz(o, ms); return true } catch (e) { exige(false, `${o} truena: ${e.message.split('\n')[0]}`); return false } }
const llega = async (o = 'la cámara') => { try { await s.p.waitForFunction(() => !espacio.E.vuelo && !espacio.V.saltando && !espacio.E.S.velo, { timeout: 3000 }) } catch { exige(false, `${o}: nunca termina de llegar`) } }
const ruta = () => di(() => location.hash.slice(1)), pila = () => di(() => espacio.pila.map((x) => x.v + (x.id ? ':' + x.id : '')).join(' '))
// Lo que se lee en la ficha abierta, y si lo que nombra está en la parte libre de la pantalla.
const lee = () => di(() => {
  const f = document.getElementById('ficha'), t = f.hidden ? '' : f.innerText, { E } = espacio, id = E.S.foco, q = id === 'galaxia' ? { x: 1, y: 1 } : E.proyecta(espacio.donde(id, E.S.j)), z = f.getBoundingClientRect(), o = E.S.L?.find((x) => x.b.id === id)
  return { t, h: f.querySelector('h2')?.innerText ?? '', ligas: [...f.querySelectorAll('a[href^=http]')].length, vacios: [...f.querySelectorAll('dd,p:not(#notaS),li,b,small')].filter((e) => !e.textContent.trim()).length, foco: id, ok: !!q && q.x > 0 && q.x < (f.hidden ? innerWidth : z.left) && q.y > 0 && q.y < innerHeight, esta: !!o || id === 'galaxia', px: o ? o.radio / o.d / E.pxAng / E.dpr : 0, ir: [...document.querySelectorAll('[data-ir]')].map((b) => b.dataset.ir).filter(Boolean) }
})
const ROTO = /\d min 60 s|\d h 60 min|undefined|\bNaN\b|\bnull\b|\[object|Infinity|∞/, ordenes = new Set(), vistos = new Set()
async function revisa(orden, { quien, sinLiga } = {}) {
  if (process.env.VER) console.log(orden)
  const va = await haz(orden); await llega(orden); await espera(35); const r = await lee(); if (!va) return r; vistos.add(orden); for (const o of r.ir) ordenes.add(o)
  exige(r.t.length > 40 && r.h, `${orden}: la ficha sale vacía`); exige(!ROTO.test(r.t), `${orden}: se lee «${r.t.match(ROTO)?.[0]}»`); exige(!r.vacios, `${orden}: hay ${r.vacios} renglones vacíos`); if (!sinLiga) exige(r.ligas > 0, orden + ': no enseña su fuente')
  if (quien) { exige(r.foco === quien, `${orden}: se queda mirando a ${r.foco}`); exige(r.esta, `${orden}: no está en la escena`); exige(r.ok, `${orden}: queda fuera de la pantalla o detrás de la ficha`) }
  return r
}
try {
  // La primera imagen: la fecha de hoy, los planetas con su nombre y nada abierto.
  const hoy = await di(() => [Math.abs(espacio.E.S.j - (Date.now() / 864e5 + 2440587.5)), document.getElementById('cuando').innerText, document.querySelectorAll('#rotulos .planeta.ve').length, document.getElementById('titulo').innerText])
  exige(hoy[0] < 0.001, 'al entrar no es hoy'); exige(hoy[1].includes(String(new Date().getFullYear())), 'la fecha dice ' + hoy[1]); exige(hoy[2] >= 3, `al llegar solo se leen ${hoy[2]} planetas`)

  // Las cinco secciones, y otra vez el mismo botón para cerrar.
  for (const k of ['mundos', 'sucesos', 'naves', 'cielo', 'experimentos']) { await revisa('abre:' + k, { sinLiga: k !== 'naves' }); exige((await ruta()).startsWith(k), `${k}: la dirección dice ${await ruta()}`); await haz('abre:' + k, 30); exige((await pila()) === '', `${k}: el mismo botón no la cierra`) }

  // Todos los mundos y todas las naves.
  const { mundos, naves } = await di(() => { const l = Object.values(espacio.TODOS).filter((b) => b.id !== 'galaxia'); return { mundos: l.filter((b) => b.clase !== 'nave').map((b) => b.id), naves: l.filter((b) => b.clase === 'nave').map((b) => b.id) } })
  for (const id of [...mundos, ...naves]) { const r = await revisa('foco:' + id, { quien: id }); exige(r.h && r.h !== id, `${id}: su ficha se llama «${r.h}»`) }
  // Los dos robots de Marte no son una nave en el espacio: se mira el lugar donde ruedan.
  for (const id of ['curiosity', 'perseverance']) await revisa('foco:' + id, { quien: 'marte' })
  // Un mundo que pasó hace años o que se fue lleva su propia fecha; al volver al Sol, todo sigue en pie.
  await revisa('foco:sol', { quien: 'sol' })

  // Los lugares con nombre quedan de frente, no en la orilla ni del otro lado.
  const lugares = [...ordenes].filter((o) => o.startsWith('lugar:')); exige(lugares.length > 25, `solo hay ${lugares.length} lugares con nombre`)
  for (const o of lugares) { const [id] = o.slice(6).split(','); await haz('foco:' + id); await haz(o); await llega(); const pin = await di(() => { const { E } = espacio; if (!E.S.pin) return 'sin señal'; const [w, la, lo] = E.S.pin, G = Math.PI / 180, M = E.ejes(w, E.S.jg), v = [Math.cos(la * G) * Math.cos(lo * G), Math.cos(la * G) * Math.sin(lo * G), Math.sin(la * G)], n = [0, 1, 2].map((k) => M[0][k] * v[0] + M[1][k] * v[1] + M[2][k] * v[2]), p = espacio.donde(w, E.S.j).map((x, k) => x + n[k] * espacio.TODOS[w].radio), d = E.cam.p.map((x, k) => x - p[k]), l = Math.hypot(...d); return n.reduce((a, x, k) => a + x * d[k], 0) / l }); exige(typeof pin === 'number' && pin > 0.5, `${o}: ${typeof pin === 'number' ? 'queda de lado o atrás (' + pin.toFixed(2) + ')' : pin}`) }

  // Las escalas, hasta la galaxia.
  const lejos = []; for (const k of ['interior', 'planetas', 'cinturon', 'kuiper', 'burbuja', 'oort', 'vecinas', 'galaxia']) { await haz('escala:' + k); await llega(); await espera(35); const r = await lee(); if (!['interior', 'planetas'].includes(k)) { exige(r.t.length > 60 && r.ligas, `escala ${k}: ficha incompleta`); exige(!ROTO.test(r.t), `escala ${k}: texto roto`); exige((await ruta()) === k, `escala ${k}: la dirección dice ${await ruta()}`) } if (k !== 'galaxia') lejos.push(await di(() => Math.hypot(...espacio.E.cam.p))) }
  exige([1, 3, 4, 5, 6].every((k, i, a) => !i || lejos[k] > lejos[a[i - 1]]), 'las escalas no se van alejando: ' + lejos.map((x) => x.toPrecision(2)).join(', '))
  for (const o of ['pop:escalas', 'pop:capas']) { await haz(o, 30); for (const x of (await lee()).ir) ordenes.add(x); await haz(o, 20) }

  // Los hitos de cada nave: «Ir a ese día» lleva a un día en que la nave está ahí.
  await haz('cierra'); const sinNave = []
  for (const id of naves) { await haz('foco:' + id); await llega(); const dias = await di(() => [...document.querySelectorAll('#ficha [data-ir^="dia:"]')].map((b) => b.dataset.ir)); for (const o of dias) { await haz(o); await espera(25); if (!(await di((id) => { const b = espacio.TODOS[id], { j } = espacio.E.S; return j >= b.desde && j <= b.hasta }, id))) sinNave.push(id + ' ' + o.slice(4)) } }
  exige(!sinNave.length, `«Ir a ese día» lleva a un día en que la nave no se ve: ${sinNave.join(', ')}`)
  await haz('tiempo:hoy'); await espera(60)

  // Los experimentos arrancan, y la roca dice qué pasó.
  for (const k of ['luz', 'tormenta']) { await haz('abre:experimentos'); await haz('exp:' + k); await llega(); exige((await di(() => espacio.V.clave)) === k, `experimento ${k}: no arranca`); await di(() => espacio.V.brinca(espacio.V.actos - 1, 0.99)); await hasta(() => !espacio.V.id || espacio.V.fin); await espera(60); exige((await di(() => document.getElementById('aviso').classList.contains('ve'))), `experimento ${k}: no explica lo que se vio`); await haz('cierra'); exige((await di(() => espacio.V.id ?? null)) === null, `experimento ${k}: sigue después de cerrar`) }
  await haz('abre:experimentos'); await haz('exp:tamano'); await llega(); exige(await di(() => espacio.E.S.verdad), 'los tamaños verdaderos no se encienden'); await haz('exp:tamano'); await llega(); exige(!(await di(() => espacio.E.S.verdad)), 'los tamaños verdaderos no se apagan'); await haz('cierra')
  await haz('abre:experimentos'); await haz('exp:roca'); await llega(); exige((await ruta()).startsWith('roca'), 'la roca no tiene dirección')
  for (const en of ['tierra', 'luna']) { await haz('blanco:' + en); await llega(); for (const k of [0, 3, 6]) { await di((k) => { const t = document.getElementById('tam'); t.value = k; t.dispatchEvent(new Event('input', { bubbles: true })) }, k); await haz('tira'); await espera(60); const r = await lee(); exige(/Energía/.test(r.t) && /Cráter/.test(r.t) && !ROTO.test(r.t), `roca ${k} en ${en}: no dice qué pasó`) } }
  await haz('cierra')

  // El cielo desde cada ciudad, ahora y de noche.
  await haz('abre:cielo'); await espera(60); const ciudades = await di(() => [...document.querySelectorAll('#ciudad option')].map((o) => o.value)); exige(ciudades.length >= 10, 'faltan ciudades')
  for (const c of ciudades) { await di((c) => { const e = document.getElementById('ciudad'); e.value = c; e.dispatchEvent(new Event('change', { bubbles: true })) }, c); await haz('cielo:noche'); await espera(40); const r = await di(() => { const { E } = espacio, m = E.S.mirador; return { hay: !!m, alto: m ? -m.arriba.reduce((a, x, k) => a + x * E.cam.p[k], 0) / Math.hypot(...E.cam.p) : 0, t: document.getElementById('seVe').innerText, dir: location.hash } }); exige(r.hay && r.dir === '#cielo/' + c, `cielo de ${c}: la dirección dice ${r.dir}`); exige(r.t.length > 5 && !ROTO.test(r.t), `cielo de ${c}: no dice qué se ve`); if (c !== 'reikiavik') exige(r.alto < 0, `cielo de ${c}: a las 9 de la noche todavía es de día`); await haz('cielo:ahora') }
  await haz('cierra'); await espera(60); exige(!(await di(() => espacio.E.S.mirador)), 'al cerrar el cielo no se regresa al espacio')

  // Todos los botones que se vieron en el camino llevan a algo que existe.
  const { ids, suc } = await di(() => ({ ids: Object.keys(espacio.TODOS), suc: null })), S = JSON.parse(fs.readFileSync('datos/sucesos.json')).map((x) => x.id); void suc
  for (const o of ordenes) { const [op, a = ''] = o.split(/:(.*)/); if (op === 'foco' || op === 'ficha') exige(ids.includes(a) || ['curiosity', 'perseverance'].includes(a), `el botón ${o} no lleva a nada`); if (op === 'suceso') exige(S.includes(a), `el botón ${o} no lleva a nada`); if (op === 'dia') exige(!Number.isNaN(Date.parse(a)), `el botón ${o} no lleva a nada`) }
  // Y al revés: cada suceso, mundo y nave se puede alcanzar con un botón.
  for (const id of S) exige(ordenes.has('suceso:' + id), `no hay botón para llegar a ${id}`); for (const id of [...mundos.filter((x) => ordenes.has('foco:' + x)), ...naves]) vistos.add(id); const solos = mundos.filter((x) => !ordenes.has('foco:' + x)); exige(solos.length === 0 || solos.every((x) => /^\d{4}-|^1997|^asteroide-|^torifune/.test(x)), 'sin botón: ' + solos.join(', '))
  // El buscador encuentra sin importar los acentos, y dice cuando no hay nada.
  await haz('abre:mundos'); const busca = async (q) => { await di((q) => { const b = document.getElementById('busca'); b.value = q; b.dispatchEvent(new Event('input', { bubbles: true })) }, q); return di(() => document.getElementById('resultados').innerText) }
  for (const [q, dice] of [['jupiter', 'Júpiter'], ['TITÁN', 'Titán'], ['voyager', 'Voyager 1'], ['eclipse', 'eclipse'], ['olimpo', 'Olimpo'], ['zzz', 'No encontré']]) exige((await busca(q)).includes(dice), `buscar «${q}» no da ${dice}`)

  // Enlaces directos escritos a mano, también los que no existen: la sala nunca se queda en blanco. Van seguidos, para pasar de cualquier vista a otra.
  await haz('cierra', 300)
  for (const [d, es] of [['saturno', 'ficha:saturno'], ['titan', 'ficha:titan'], ['voyager-1', 'ficha:voyager-1'], ['galaxia', 'escala:galaxia'], ['suceso/eclipse-mexico-1991', 'suceso:eclipse-mexico-1991'], ['cielo/madrid', 'cielo'], ['sucesos', 'sucesos'], ['roca', 'experimentos roca'], ['no-existe'], ['suceso/no-existe'], ['perseverance', 'ficha:perseverance']]) {
    await di((d) => { location.hash = '#' + d }, d); await espera(120); await llega('#' + d); const [x, cielo, hay] = await di(() => [espacio.pila.map((x) => x.v + (x.id ? ':' + x.id : '')).join(' '), !!espacio.E.S.mirador?.libre, !!espacio.E.S.L?.length]); if (es) exige(x.endsWith(es), `#${d} abre «${x}»`); exige(hay, `#${d} deja la sala en blanco`); exige(cielo === (es === 'cielo'), `#${d}: ${cielo ? 'la cámara se queda en el cielo de antes' : 'no abre el cielo'}`)
    if (cielo && es !== 'cielo') { await haz('abre:cielo', 200); await haz('cierra', 300) }
  }
  // Una dirección mal copiada no truena.
  { const n = errores.length; await di(() => { location.hash = '#%E0%A4%A' }); await espera(150); exige(errores.length === n, `una dirección mal copiada truena: ${errores.at(-1)?.split('\n')[0]}`); errores.length = n }
  await haz('cierra', 300); await di(() => { location.hash = '#fecha/2030-06-01' }); await espera(150); exige(await di(() => Math.abs(espacio.E.S.j - 2462654) < 2), '#fecha/2030-06-01 no lleva a esa fecha')
  await haz('tiempo:hoy'); await espera(100); exige(await di(() => Math.abs(espacio.E.S.j - (Date.now() / 864e5 + 2440587.5)) < 0.01), '«Hoy» no regresa a hoy')
  // El tiempo hacia adelante y hacia atrás, con pausa.
  const j = () => di(() => espacio.E.S.j); await haz('tiempo:adelante', 60); let a = await j(); await espera(400); exige((await j()) > a, 'el tiempo no avanza'); await haz('tiempo:atras'); await haz('tiempo:atras', 60); a = await j(); await espera(400); exige((await j()) < a, 'el tiempo no retrocede'); await haz('tiempo:pausa', 60); a = await j(); await espera(250); exige((await j()) === a, 'la pausa no detiene el tiempo'); await haz('tiempo:hoy')
  const raros = errores.filter((e) => !mal.some((m) => m.includes(e.split('\n')[0]))); assert.deepEqual(raros, [])
  bien = `${mundos.length} mundos, ${naves.length} naves, ${lugares.length} lugares, 8 escalas, ${ciudades.length} cielos y ${ordenes.size} botones distintos`
} catch (e) { if (mal.length) console.log(mal.join('\n')); throw e } finally { await cierra() }
}

// Ahora con vuelos: de un mundo a otro la cámara llega, no se mete adentro de ninguno y no se pierde. Y con la rueda se sale hasta la galaxia y se vuelve.
if (solo !== 'sala') {
const v = await abre('', { w: 1000, h: 640, q: '?nivel=0', prisa: 0 })
try {
  const r = await v.di(async () => {
    const { E, actua } = espacio, mal = [], RIEL = ['luna', 'tierra', 'marte', 'jupiter', 'saturno', 'urano', 'neptuno', 'pluton', 'mercurio', 'venus', 'sol', 'voyager-1', 'saturno', 'luna'], descansa = () => new Promise((ok) => setTimeout(ok, 0)); let largo = 0
    for (const id of RIEL) {
      actua('foco:' + id); let n = 0, choca = ''; const de = E.vuelo?.de
      while (E.vuelo && n < 600) { reloj.da(1, 20); n++; if (E.cam.p.some((x) => !Number.isFinite(x))) { mal.push(id + ': la cámara se pierde'); break } for (const o of E.S.L) if (o.d < o.b.radio * 1.02) choca = o.b.id }
      largo = Math.max(largo, n * 0.02); if (E.vuelo) mal.push(`de ${de} a ${id}: no llega en 12 segundos`); if (choca) mal.push(`de ${de} a ${id}: la cámara atraviesa ${choca}`); if (E.S.foco !== id) mal.push(`a ${id}: se queda en ${E.S.foco}`); reloj.da(5, 20); await descansa()
    }
    actua('cierra'); actua('foco:tierra'); let n = 0; while (E.S.foco !== 'galaxia' && n < 90) { if (!E.vuelo) actua('zoom:menos'); reloj.da(14, 20); n++; await descansa() } if (E.S.foco !== 'galaxia') mal.push('alejándose no se llega a la galaxia'); const sale = n
    while (E.vuelo) reloj.da(1, 20); n = 0; while (!(E.S.foco === 'sol' && E.cam.d < 5) && n < 140) { if (!E.vuelo) actua('zoom:mas'); reloj.da(14, 20); n++; if (n % 5 === 0) await descansa() } if (!(E.S.foco === 'sol' && E.cam.d < 5)) mal.push(`acercándose desde la galaxia no se vuelve a los planetas (${E.S.foco}, ${E.cam.d.toPrecision(2)} ua)`)
    return { mal, largo, sale, entra: n }
  })
  mal.push(...r.mal)
  // Con el ratón: arrastrar gira sin abrir nada, y tocar un planeta va a él.
  await v.prisa(1); await v.haz('cierra'); await v.haz('escala:interior'); await v.llega(); await v.haz('tiempo:hoy', 500); const az = await v.di(() => espacio.E.cam.az); await v.p.mouse.move(300, 420); await v.p.mouse.down(); await v.p.mouse.move(430, 430, { steps: 8 }); await v.p.mouse.up(); await espera(300); exige(Math.abs((await v.di(() => espacio.E.cam.az)) - az) > 0.05, 'arrastrar no gira la cámara'); exige((await v.di(() => espacio.pila.length)) === 0, 'arrastrar abre algo')
  await espera(1500); const q = await v.di(() => { const { E } = espacio; return ['venus', 'tierra', 'marte', 'jupiter', 'mercurio'].map((id) => [id, E.proyecta(espacio.donde(id, E.S.j))]).find(([, p]) => p && p.x > 60 && p.x < innerWidth - 90 && p.y > 170 && p.y < innerHeight - 170) }); exige(q, 'no hay un planeta a la mano'); if (q) { await v.p.mouse.click(q[1].x, q[1].y); await espera(250); exige((await v.di(() => espacio.E.vuelo?.id ?? espacio.E.S.foco)) === q[0], `tocar ${q[0]} no lleva a ${q[0]}`) }
  // De Meridiano a Espacio: la Tierra ocupa la pantalla como el globo del mapa y de ahí se sale al Sistema Solar. La dirección queda limpia, y el botón de la ficha lleva de regreso a un archivo que existe.
  await v.p.goto('about:blank'); await v.p.goto(direccion + '?nivel=0#meridiano/19.4,-99.1'); await v.lista(); exige((await v.di(() => espacio.E.S.foco)) === 'tierra', 'desde Meridiano no se llega a la Tierra'); await espera(1500); await v.p.waitForFunction(() => !espacio.E.vuelo && espacio.E.S.foco === 'sol', { timeout: 14000 }).catch(() => exige(false, 'desde Meridiano no se sale al Sistema Solar')); exige(await v.di(() => !location.hash && !document.documentElement.classList.contains('cruce') && !document.body.classList.contains('cruza')), 'el cruce desde Meridiano no termina')
  assert.deepEqual(v.errores, []); bien += `${bien ? ' · ' : ''}el vuelo más largo, ${r.largo.toFixed(1)} s`
} finally { await v.cierra() }
}
dice(mal, bien)
