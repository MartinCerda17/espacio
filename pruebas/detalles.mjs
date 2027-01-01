// Errores que alguien encontró a ojo. Cada uno dejó aquí la prueba que lo atrapa si regresa.
//   node pruebas/detalles.mjs              todos
//   node pruebas/detalles.mjs entrada      solo esa parte: entrada, vuelos, reloj, naves, fecha, teclado, volver, cielo, roca, celular, red, tamano, tarjeta, repaso o chico
import { abre, assert, dice, espera } from './base.mjs'
process.setMaxListeners(40)
const pide = process.argv.slice(2), quejas = [], exige = (ok, que) => { if (!ok) quejas.push(que) }, hechas = []
async function parte(nombre, opciones, f) {
  if (pide.length && !pide.includes(nombre)) return
  const s = await abre(opciones.ruta ?? '', { w: 1280, h: 760, q: '?nivel=0', ...opciones })
  try { await f(s); if (!opciones.falla) assert.deepEqual(s.errores, []); hechas.push(nombre) } catch (e) { exige(false, `${nombre}: ${e.message.split('\n')[0]}`) } finally { await s.cierra() }
}
const hoyJ = () => Date.now() / 864e5 + 2440587.5
const fecha = (s) => s.di(() => espacio.E.S.j)
const pila = (s) => s.di(() => espacio.pila.map((x) => x.v + (x.id ? ':' + x.id : '')).join(' '))

await Promise.all([
  // Tocar durante la llegada la apura, no la corta: siempre se acaba frente al Sol.
  parte('entrada', { primera: true }, async (s) => {
    await espera(900); await s.p.mouse.click(500, 400); await s.p.waitForFunction(() => espacio.E.cam.id === 'sol' && !espacio.E.vuelo && espacio.E.cam.d < 6, { timeout: 7000 }).catch(() => exige(false, 'un toque al llegar deja la cámara a medio camino'))
    // Arrastrar o girar la rueda a medio vuelo tampoco lo corta.
    for (const gesto of ['arrastra', 'rueda']) {
      await s.haz('foco:' + (gesto === 'rueda' ? 'saturno' : 'marte'), 700); exige(await s.di(() => !!espacio.E.vuelo), 'el vuelo terminó antes de tiempo'); if (gesto === 'rueda') { await s.p.mouse.move(400, 400); await s.p.mouse.wheel({ deltaY: -240 }) } else { await s.p.mouse.move(300, 300); await s.p.mouse.down(); await s.p.mouse.move(380, 320, { steps: 5 }); await s.p.mouse.up() }
      await espera(120); exige(await s.di(() => !!espacio.E.vuelo), `${gesto} a medio vuelo lo corta`); await s.llega(); const r = await s.di(() => { const o = espacio.E.S.L.find((x) => x.b.id === espacio.E.S.foco); return o ? o.radio / o.d / espacio.E.pxAng / espacio.E.dpr : 0 }); exige(r > 25 && r < 900, `después de ${gesto} a medio vuelo, el mundo se ve de ${r.toFixed(0)} px`)
    }
  }),
  // Escoger otro mundo a medio vuelo: la cámara cambia de rumbo desde donde va, sin brincar ni meterse en nada.
  parte('vuelos', {}, async (s) => {
    const sigue = (lista) => s.di(async (lista) => {
      const { E } = espacio, L = (a) => Math.hypot(...a), menos = (a, b) => a.map((x, k) => x - b[k]); let peor = 0, dentro = '', antes = null
      for (const [orden, hasta] of lista) { espacio.actua(orden); for (let k = 0; k < 400 && (hasta === 1 ? E.vuelo : !E.vuelo || E.vuelo.s < hasta); k++) { reloj.da(1, 16); const p = [...E.cam.p], d = E.cam.d; if (antes) peor = Math.max(peor, L(menos(p, antes.p)) / Math.max(d, antes.d)); antes = { p, d }; for (const id of ['sol', 'jupiter', 'tierra', 'marte']) if (L(menos(p, espacio.donde(id, E.S.j))) < espacio.TODOS[id].radio) dentro = id } }
      return { peor, dentro, id: E.cam.id }
    }, lista)
    await espera(300); await s.prisa(0)
    for (const l of [[['foco:tierra', 0.7], ['foco:marte', 1]], [['foco:jupiter', 0.85], ['foco:tierra', 0.6], ['foco:marte', 1]], [['foco:tierra', 0.8], ['foco:tierra', 1]]]) { await s.di(() => { espacio.actua('cierra'); espacio.E.en('sol', { d: 3.1 }) }); const r = await sigue(l), n = l.map((x) => x[0]).join(' y '); exige(!r.dentro, `${n}: la cámara se mete en ${r.dentro}`); exige(r.peor < 1.2, `${n}: la cámara brinca ${r.peor.toFixed(1)} veces su distancia`); exige('foco:' + r.id === l.at(-1)[0], `${n}: acaba en ${r.id}`) }
    // Un lugar que está de noche mueve el reloj; si mientras tanto se escoge otro mundo, manda el último.
    await s.prisa(8); await s.haz('foco:marte', 900); const l = await s.di(() => { const E = espacio.E, p = espacio.donde('marte', E.S.j); for (let lo = -180; lo < 180; lo += 30) { const M = E.ejes('marte', E.S.j), G = Math.PI / 180, n = [0, 1, 2].map((k) => M[0][k] * Math.cos(lo * G) + M[1][k] * Math.sin(lo * G)); if (n[0] * p[0] + n[1] * p[1] + n[2] * p[2] > 0.9 * Math.hypot(...p)) return `lugar:marte,0,${lo}` } }); exige(l, 'no hay un lugar de noche en Marte'); await s.haz(l, 60); await s.haz('foco:jupiter', 2500); await s.llega(); exige((await s.di(() => espacio.E.cam.id)) === 'jupiter', 'un lugar de noche se lleva la cámara después de escoger otro mundo')
  }),
  // El botón del reloj pausa el suceso, y al dejar un suceso por un mundo se vuelve a hoy.
  parte('reloj', { quieto: true }, async (s) => {
    const v = () => s.di(() => ({ V: espacio.V.id ?? '', pausa: espacio.V.pausa, j: espacio.E.S.j, anda: espacio.E.S.anda, t: document.getElementById('veloT').textContent, b: document.querySelector('[data-ir="tiempo:pausa"]').title }))
    await s.haz('suceso:apophis-2029', 500); let r = await v(); exige(r.b === 'Detener el tiempo', `con un suceso corriendo, el botón del reloj dice «${r.b}»`); await s.haz('tiempo:pausa', 300); r = await v(); exige(r.V === 'apophis-2029' && r.pausa && r.b === 'Dejar correr el tiempo', 'el botón del reloj no pausa el suceso')
    for (const deja of ['suceso:cheliabinsk-2013', 'exp:luz', 'exp:tormenta']) { await s.haz(deja, 500); await s.haz('foco:marte', 500); r = await v(); exige(Math.abs(r.j - hoyJ()) < 0.02 && r.anda, `de ${deja} a Marte queda en ${r.j}, «${r.t}»`); await s.haz('cierra', 300); r = await v(); exige(Math.abs(r.j - hoyJ()) < 0.02 && /vivo/.test(r.t), `al cerrar Marte después de ${deja} dice «${r.t}»`) }
    await s.haz('suceso:cheliabinsk-2013', 400); await s.haz('escala:planetas', 400); r = await v(); exige(Math.abs(r.j - hoyJ()) < 0.02, 'de un suceso a otra distancia, la fecha no vuelve a hoy'); await s.haz('cierra', 200)
    // «Ir a ese día» al final de una misión: la nave sigue ahí.
    await s.haz('foco:rosetta', 300); await s.haz('dia:2016-09-30', 1500); exige(await s.di(() => espacio.E.S.j <= espacio.TODOS.rosetta.hasta && !!espacio.E.S.L.find((o) => o.b.id === 'rosetta')), 'al final de su viaje Rosetta desaparece'); await s.haz('cierra', 400); r = await v(); exige(Math.abs(r.j - hoyJ()) < 0.02, 'al dejar Rosetta la fecha no vuelve a hoy')
    // Los tamaños verdaderos dejan la ficha abierta: «atrás» la cierra y no saca de la sala.
    await s.haz('abre:experimentos', 100); await s.haz('exp:tamano', 300); exige((await pila(s)) === 'experimentos' && /tamaño verdadero/.test(await s.di(() => document.getElementById('ceja').textContent)) && /otra vez/.test(await s.di(() => document.getElementById('ficha').innerText)), 'con los tamaños verdaderos no se dice en dónde se está ni cómo volver'); await s.haz('exp:tamano', 200); exige(!(await s.di(() => espacio.E.S.verdad)), 'tocar otra vez no regresa los tamaños')
    // La luz dice cuánto tardó en llegar a cada planeta.
    await s.haz('exp:luz', 500); await s.di(() => espacio.V.brinca(1, 0.97)); await espera(500); const t = await s.di(() => [...document.querySelectorAll('#rotulos .pin.ve')].map((e) => e.textContent)); exige(t.some((x) => /^4 h/.test(x)) && t.length >= 3, `el rayo de luz solo escribe: ${t.join(', ')}`)
  }),
  // Lo que se dice de las naves es cierto, también con otra fecha.
  parte('naves', { quieto: true }, async (s) => {
    const mal = () => s.di(() => [...document.querySelectorAll('#ficha .fila')].filter((e) => { const b = espacio.TODOS[e.dataset.ir?.slice(5)]; return b && /Da vueltas/.test(e.innerText) && (!b.madre || espacio.E.S.j > b.hasta || espacio.E.S.j < b.desde) }).map((e) => e.innerText.replace(/\n/g, ' · ')))
    await s.haz('abre:naves', 200); exige(!(await mal()).length, 'en la lista de hoy: ' + (await mal())[0]); await s.haz('foco:cassini', 400); await s.haz('atras', 500); exige(!(await mal()).length, 'al volver de Cassini: ' + (await mal())[0]); exige(await s.di(() => /Cassini[^]*Terminó su misión/.test(document.getElementById('ficha').innerText.split('Ya terminaron')[1] ?? '')), 'al volver de Cassini la lista se queda en su fecha')
    await s.haz('foco:juno', 100); await s.haz('cierra', 200); const c = await s.di(() => document.getElementById('ceja').textContent); exige(c === 'Nave espacial', `la sonda Juno se anuncia como «${c}»`)
    // Cassini, Galileo y el cohete del Apolo 11 no llevaban paneles solares.
    const f = await s.di(() => ['cassini', 'galileo', 'apolo-11-s-ivb'].filter((id) => espacio.TODOS[id].modelo === 'sonda')); exige(!f.length, `salen con paneles que no tuvieron: ${f.join(', ')}`)
  }),
  // La fecha, lo que se dice de ella y las direcciones mal escritas.
  parte('fecha', { quieto: true }, async (s) => {
    const ceja = () => s.di(() => document.getElementById('ceja').textContent); exige(/momento/.test(await ceja()), `al llegar la ceja dice «${await ceja()}»`)
    for (let k = 0; k < 4; k++) await s.haz('tiempo:adelante'); await espera(900); exige(!/momento/.test(await ceja()), 'adelantado el tiempo, sigue diciendo «en este momento»'); await s.haz('tiempo:hoy', 200); exige(/momento/.test(await ceja()), 'al volver a hoy no lo dice')
    for (const d of ['constructor', '__proto__', 'toString', 'fecha/2030-02-31', 'fecha/hola', 'suceso/constructor', 'cielo/constructor']) { await s.di((d) => { location.hash = '#' + d }, d); await espera(140); exige(Math.abs((await fecha(s)) - hoyJ()) < 0.6, `#${d} cambia la fecha`); exige(await s.di(() => !!espacio.E.S.L?.length && Number.isFinite(espacio.E.cam.d)), `#${d} deja la sala en blanco`); await s.haz('cierra', 60) }
    // Al final de las cuentas el reloj se detiene y lo dice.
    await s.di(() => { location.hash = '#fecha/2099-12-20' }); await espera(200); for (let k = 0; k < 6; k++) await s.haz('tiempo:adelante'); await s.p.waitForFunction(() => !espacio.E.S.anda, { timeout: 5000 }).catch(() => exige(false, 'pasado el año 2100 el tiempo sigue')); exige(/1800 a 2100/.test(await s.di(() => document.getElementById('aviso').textContent)), 'no se avisa hasta dónde llegan las cuentas'); await s.haz('tiempo:hoy', 200)
  }),
  // Lo que se vuelve a escribir en pantalla no le quita su lugar al teclado, y una lista queda donde se dejó.
  parte('teclado', { quieto: true }, async (s) => {
    const foco = () => s.di(() => document.activeElement?.dataset?.ir ?? document.activeElement?.id ?? ''), pulsa = async (q) => { await s.di((q) => document.querySelector(q).focus(), q); await s.p.keyboard.press('Enter'); await espera(160) }
    await s.haz('abre:sucesos', 150); const t = await s.di(() => [...document.querySelectorAll('#ficha [data-ir^="tipo:"]')][1].dataset.ir); await pulsa(`#ficha [data-ir="${t}"]`); exige((await foco()) === t, `al filtrar los sucesos el foco pasa a «${await foco()}»`)
    await pulsa('#mando [data-ir="pop:capas"]'); await pulsa('#pop [data-ir="capa:nombres"]').catch(() => {}); exige((await foco()).startsWith('capa:') || (await foco()) === 'pop:capas', `al prender una capa el foco pasa a «${await foco()}»`)
    await s.haz('cierra', 60); await s.haz('abre:cielo', 250); await pulsa('#ficha [data-ir="cielo:noche"]'); await espera(200); exige((await foco()) === 'cielo:noche', `en el cielo el foco pasa a «${await foco()}»`); await s.haz('cierra', 200)
    await s.haz('abre:experimentos', 60); await s.haz('exp:roca', 150); await pulsa('#ficha [data-ir="blanco:luna"]'); exige((await foco()) === 'blanco:luna', `en la roca el foco pasa a «${await foco()}»`); await s.haz('cierra', 100)
    // La diagonal, dos veces: la lista sigue abierta y el foco en el buscador.
    for (let k = 0; k < 2; k++) { await s.di(() => document.getElementById('lienzo').focus()); await s.p.keyboard.press('/'); await espera(160); exige((await pila(s)) === 'mundos' && (await foco()) === 'busca', `la diagonal, vez ${k + 1}: queda «${await pila(s)}» con el foco en «${await foco()}»`) }
    await s.haz('cierra', 60); await s.haz('abre:sucesos', 120); await s.di(() => { document.getElementById('ficha').scrollTop = 900 }); const de = await s.di(() => document.getElementById('ficha').scrollTop); await s.haz('suceso:apophis-2029', 250); await s.haz('atras', 250); const a = await s.di(() => document.getElementById('ficha').scrollTop); exige(de > 100 && Math.abs(a - de) < 40, `al volver a la lista queda en ${a} y no en ${de}`)
  }),
  // Lo de arriba de la pila es lo que se ve, y la fecha es la suya.
  parte('volver', { quieto: true }, async (s) => {
    const v = () => s.di(() => ({ foco: espacio.E.S.foco, V: espacio.V.id ?? '', j: espacio.E.S.j, t: document.querySelector('#ficha h2')?.textContent ?? '' }))
    await s.haz('suceso:eclipse-mexico-1991', 400); await s.haz('foco:luna', 400); let r = await v(); exige(r.foco === 'luna' && !r.V, 'de un suceso a un mundo, el suceso sigue corriendo'); await s.haz('atras', 500); r = await v(); if ((await pila(s)).startsWith('suceso')) exige(r.V === 'eclipse-mexico-1991' && Math.abs(r.j - 2448449) < 3, `de regreso al suceso no se ve (${r.V}, ${r.j})`)
    await s.haz('cierra', 300); await s.haz('foco:marte', 300); await s.haz('suceso:apophis-2029', 500); await s.haz('atras', 500); r = await v(); if (await pila(s)) exige(r.foco === 'marte' && Math.abs(r.j - hoyJ()) < 0.6, `de regreso a Marte se mira ${r.foco} en ${r.j}`)
    // Una nave que ya terminó presta su fecha; al dejarla, se vuelve a hoy. Y con «Hoy» no queda una nave que no existe.
    await s.haz('cierra', 100); await s.haz('foco:cassini', 400); r = await v(); exige(r.foco === 'cassini' && r.j < 2458012 && r.j > 2457000, 'Cassini se busca en una fecha en que ya no estaba'); exige(await s.di(() => /km\/s/.test(document.getElementById('vivo').textContent)), 'la ficha de Cassini no enseña sus datos'); await s.haz('cierra', 400); r = await v(); exige(Math.abs(r.j - hoyJ()) < 0.6 && r.foco === 'sol', `al dejar Cassini queda ${r.foco} en ${r.j}`)
    await s.haz('foco:cassini', 400); await s.haz('tiempo:hoy', 400); r = await v(); exige(r.foco === 'sol' && Math.abs(r.j - hoyJ()) < 0.6, `con «Hoy», Cassini deja la cámara en ${r.foco}`)
    // Cada mundo dice lo que es.
    for (const [id, dice] of [['encke', /cometa/i], ['bennu', /asteroide/i], ['oumuamua', /estrella|interestelar/i], ['eris', /enano/i]]) { if (!(await s.di((id) => !!espacio.TODOS[id], id))) continue; await s.haz('foco:' + id, 60); const c = await s.di(() => document.querySelector('#ficha .tope')?.textContent ?? ''); exige(dice.test(c) && !/Nave/.test(c), `${id} dice que es «${c.slice(0, 40)}»`) }
    await s.haz('foco:tierra', 100); exige(!/pesas en la Tierra|Tu peso/i.test(await s.di(() => document.getElementById('ficha').innerText)), 'en la ficha de la Tierra se compara tu peso con el de la Tierra')
    // Lo que pasó del otro lado del mundo lleva la fecha de allá.
    for (const [id, dice] of [['tunguska-1908', '30 de junio de 1908'], ['cheliabinsk-2013', '15 de febrero de 2013'], ['voyager-2-neptuno', '25 de agosto de 1989']]) { await s.haz('suceso:' + id, 150); exige((await s.di(() => document.querySelector('#ficha .tope').textContent)).includes(dice), `${id} no dice ${dice}`) }
  }),
  // El cielo empieza de noche, y su hora se puede mover con el dedo.
  parte('cielo', { quieto: true, ruta: 'cielo/cdmx' }, async (s) => {
    await espera(500); const sol = () => s.di(() => { const m = espacio.E.S.mirador, p = espacio.E.cam.p, l = Math.hypot(...p); return Math.asin(-(p[0] * m.arriba[0] + p[1] * m.arriba[1] + p[2] * m.arriba[2]) / l) * 180 / Math.PI }); exige((await sol()) < -5, `al abrir el cielo el Sol está a ${(await sol()).toFixed(0)}°`)
    const mueve = (h) => s.di((h) => { const e = document.getElementById('horaC'); e.value = h; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })) }, h)
    await mueve(13); await espera(300); exige((await sol()) > 20, 'a la una de la tarde no es de día'); await espera(900); exige(await s.di(() => document.body.classList.contains('dia')), 'de día el título lleva la sombra de la noche'); exige(/1:0\d p/.test(await s.di(() => document.getElementById('horaT').textContent)), 'la hora no se escribe'); exige(/Sol/.test(await s.di(() => document.getElementById('seVe').innerText)), 'de día la lista no nombra al Sol')
    await mueve(23); await espera(400); exige((await sol()) < -20, 'a las once de la noche no es de noche'); exige(!/Sol\b/.test(await s.di(() => document.getElementById('seVe').innerText)), 'de noche la lista nombra al Sol'); exige((await s.di(() => document.querySelectorAll('#arribaC [data-ir^="figura:"]').length)) > 3, 'de noche no hay constelaciones')
    for (let k = 0; k < 6; k++) await s.haz('tiempo:adelante'); exige((await s.di(() => Math.abs(espacio.E.S.v))) <= 1.01 * 3600 || (await s.di(() => /segundo/.test(document.getElementById('reloj').textContent))), 'el cielo gira demasiado rápido')
  }),
  // Una roca que se tiró y se dejó no vuelve a abrir su ficha. El control de tamaño no se suelta a medio arrastre.
  parte('roca', { ruta: 'roca' }, async (s) => {
    await espera(600); const mismo = await s.di(() => { const t = document.getElementById('tam'); t.value = 5; t.dispatchEvent(new Event('input', { bubbles: true })); return t === document.getElementById('tam') && document.querySelector('.elige.grande b').textContent }); exige(mismo, 'al mover el tamaño se vuelve a escribir el control')
    await s.haz('tira', 900); await s.haz('cierra', 300); await s.haz('foco:marte', 200); await espera(7300); exige((await pila(s)) === 'ficha:marte', `una roca que se dejó vuelve a abrir: ${await pila(s)}`); exige(Math.abs((await fecha(s)) - hoyJ()) < 0.6, 'al dejar la roca la fecha no vuelve a hoy'); exige(!(await s.di(() => espacio.E.S.golpe)), 'queda la huella de un golpe que ya no se ve')
    // Un experimento que empieza mientras el reloj regresa a hoy, empieza en hoy.
    await s.prisa(1); for (const x of ['luz', 'tormenta', 'roca']) { await s.haz('cierra', 60); await s.haz('dia:2017-06-01', 3200); await s.haz('tiempo:hoy', 300); await s.haz('abre:experimentos', 60); await s.haz('exp:' + x, 60); if (x === 'roca') await s.haz('tira', 60); await espera(200); const j = await s.di(() => espacio.V.j0); exige(Math.abs(j - hoyJ()) < 0.2, `el experimento ${x} empieza en ${j}`) } await s.haz('cierra', 3200)
    // Una pausa manda sobre un viaje de fechas que no ha terminado.
    await s.haz('dia:1980-06-01', 350); exige(await s.di(() => !!espacio.V.saltando), 'el viaje de fechas termina de inmediato'); await s.haz('tiempo:pausa', 200); const a = await fecha(s); await espera(500); exige(!(await s.di(() => espacio.V.saltando || espacio.E.S.anda)) && (await fecha(s)) === a, 'la pausa no detiene un viaje de fechas')
  }),
  // Celular: los nombres dejan girar, un toque sobre ellos lleva a su mundo, y la hoja sigue al dedo.
  parte('celular', { w: 390, h: 844, movil: true, quieto: true }, async (s) => {
    await espera(900); exige(await s.di(() => [...document.querySelectorAll('.rotulo')].every((e) => getComputedStyle(e).pointerEvents === 'none')), 'un nombre atrapa el dedo')
    const n = await s.di(() => { for (const e of document.querySelectorAll('#rotulos .planeta.ve')) { const z = e.getBoundingClientRect(), x = z.left + z.width / 2, y = z.top + z.height / 2; if (z.left > 4 && z.right < innerWidth - 4 && document.elementFromPoint(x, y)?.id === 'lienzo') return [x, y, e.textContent] } }); exige(n, 'no hay un nombre a la mano'); if (n) { await s.p.touchscreen.tap(n[0], n[1]); await espera(400); exige((await s.di(() => document.querySelector('#ficha h2')?.textContent)) === n[2], `tocar «${n[2]}» abre «${await s.di(() => document.querySelector('#ficha h2')?.textContent)}»`) }
    const alto = () => s.di(() => document.getElementById('ficha').offsetHeight), h = await alto(), y = await s.di(() => document.querySelector('#ficha .tope').getBoundingClientRect().top + 14)
    await s.p.touchscreen.touchStart(150, y); for (let k = 1; k <= 6; k++) await s.p.touchscreen.touchMove(150, y - k * 20); const m = await alto(); exige(m > h + 80, `la hoja no sigue al dedo (${h} → ${m})`); await s.p.touchscreen.touchEnd(); await espera(500); exige((await alto()) > h + 150 && (await s.di(() => document.getElementById('ficha').dataset.alto)) === 'alto', 'la hoja no se queda arriba')
  }),
  // Si el mapa de la Tierra no llega, se pide otra vez.
  parte('red', { falla: true, quieto: true, q: '?nivel=1' }, async (s) => {
    // Se cambia la dirección desde la página: con un archivo abierto a doble clic, Chrome no avisa de lo que pide un <script>.
    await s.di(() => { const a = document.head.append.bind(document.head); globalThis.fallas = 0; document.head.append = (n) => { if (n.src?.includes('tierra.js') && !fallas) { fallas++; n.src = 'no-existe.js' } a(n) } }); await s.haz('foco:tierra'); await s.p.waitForFunction(() => globalThis.TIERRA === 2, { timeout: 14000 }).catch(() => exige(false, 'el mapa de la Tierra no se vuelve a pedir')); exige((await s.di(() => fallas)) === 1, 'la prueba no hizo fallar el mapa de la Tierra')
  }),
  // En pausa y sin movimiento, cada luna de una familia grande se queda en pantalla: solo caben cuatro mapas a la vez.
  parte('familia', { quieto: true, q: '?nivel=1' }, async (s) => {
    for (const id of ['io', 'europa', 'ganimedes', 'calisto', 'mimas', 'encelado', 'tetis', 'titan']) { await s.haz('foco:' + id); await s.p.waitForFunction((id) => espacio.E.lista(id), { timeout: 6000 }, id).catch(() => exige(false, `${id} desaparece después de ver a sus hermanas`)) }
  }),
  // Al cambiar de tamaño o de calidad no se cuela un cuadro negro.
  parte('tamano', { quieto: true, ruta: 'jupiter' }, async (s) => {
    await espera(700); await s.prisa(0); const r = await s.di(() => { const l = document.getElementById('lienzo'), gl = l.getContext('webgl2'), mira = () => { const q = espacio.E.proyecta(espacio.donde('jupiter', espacio.E.S.j)), b = new Uint8Array(4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(Math.round(q.x * espacio.E.dpr), Math.round(l.height - q.y * espacio.E.dpr), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b); return b[0] }; reloj.da(2, 40); const antes = mira(); l.style.width = '70%'; espacio.E.mide(); const va = mira(); l.style.width = ''; espacio.E.mide(); return [antes, va, mira()] }); exige(r.every((x) => x > 40), `al cambiar de tamaño se ve un cuadro negro (${r})`)
  }),
  // La tarjeta gráfica suelta la página y luego vuelve.
  parte('tarjeta', { falla: true, quieto: true, ruta: 'marte' }, async (s) => {
    await espera(400); await s.di(() => { globalThis.suelta = document.getElementById('lienzo').getContext('webgl2').getExtension('WEBGL_lose_context'); suelta.loseContext(); globalThis.marca1 = 1 }); await espera(400)
    const r = await s.di(() => { const f = document.getElementById('falla'); return { ve: !f.hidden, t: f.innerText, boton: !!f.querySelector('button') } }); exige(r.ve && r.boton && /detuvo/.test(r.t) && !/WebGL/.test(r.t), `si se detiene la imagen se lee «${r.t.slice(0, 60)}»`)
    await s.di(() => suelta.restoreContext()); await s.p.waitForFunction(() => !globalThis.marca1 && globalThis.espacio?.listo && espacio.E.S.foco === 'marte', { timeout: 12000 }).catch(() => exige(false, 'al volver la tarjeta gráfica la sala no se abre donde estaba'))
  }),
  // Lo que se encontró al hacer la guía: la hora, los avisos, las distancias, el buscador y tres textos.
  parte('repaso', { quieto: true }, async (s) => {
    const lee = (q) => s.di((q) => document.querySelector(q)?.textContent ?? '', q), aviso = () => s.di(() => document.getElementById('aviso').classList.contains('ve')), marca = () => s.di(() => [...document.querySelectorAll('#pop [aria-pressed=true]')].map((b) => b.dataset.ir).join())
    // Con el tiempo a una hora por segundo, la hora escrita y la perilla del año avanzan.
    await s.haz('tiempo:adelante', 500); const mira = () => s.di(() => [document.getElementById('cuando').textContent, +document.getElementById('anio').value]), a = await mira(); await espera(1500); const b = await mira(); exige(a[0] !== b[0] && b[1] !== a[1], `a una hora por segundo la pantalla sigue diciendo «${b[0]}»`); await s.haz('tiempo:hoy', 300)
    // Un aviso se va con lo que lo puso.
    await s.haz('abre:experimentos', 60); await s.haz('exp:luz', 300); exige(/experimento/.test(await lee('#veloT')), `con el rayo de luz el reloj dice «${await lee('#veloT')}»`)
    for (const [luego, n] of [['cierra', 'al cerrar'], ['exp:tormenta', 'al lanzar la tormenta']]) { if (!(await pila(s))) { await s.haz('abre:experimentos', 60); await s.haz('exp:luz', 200) } await s.di(() => espacio.V.brinca(1, 0.995)); await s.hasta(() => espacio.V.fin); await espera(80); exige(await aviso(), 'el rayo de luz ya no dice cuánto tardó'); await s.haz(luego, 200); exige(!(await aviso()), `${n} se queda el aviso del rayo de luz`) }
    await s.haz('cierra', 100); await s.haz('abre:cielo', 300); await s.haz('apunta:luna', 200); await s.haz('cierra', 200); exige(!(await aviso()), 'al cerrar el cielo se queda su aviso')
    // La hora escogida se respeta en otra ciudad.
    await s.haz('abre:cielo', 400); const pon = (id, v, ...e) => s.di((id, v, e) => { const x = document.getElementById(id); x.value = v; for (const n of e) x.dispatchEvent(new Event(n, { bubbles: true })) }, id, v, e); await pon('horaC', 22.5, 'input', 'change'); await espera(200); const dia = async () => (await lee('#cuando')).split(/(?<=\d{4})/)[0], era = await dia(); await pon('ciudad', 'madrid', 'change'); await espera(500); exige(/^10:3\d p/.test(await lee('#horaT')), `a las 10:30 de la noche, al cambiar de ciudad queda en «${await lee('#horaT')}»`); exige((await dia()) === era, `al cambiar de ciudad, el ${era} se vuelve ${await dia()}`); await pon('ciudad', 'cdmx', 'change'); await s.haz('cierra', 200)
    // «Distancias» solo señala dónde estás.
    await s.haz('foco:saturno', 100); await s.haz('pop:escalas', 60); exige(!(await marca()), `en Saturno, «Distancias» señala ${await marca()}`); await s.haz('cierra', 60); await s.haz('escala:interior', 100); await s.haz('pop:escalas', 60); exige((await marca()) === 'escala:interior', `en el Sistema Solar, «Distancias» señala «${await marca()}»`); await s.haz('pop:escalas', 60)
    await s.haz('abre:mundos', 60); await pon('busca', 'galaxia', 'input'); exige(/Vía Láctea/.test(await lee('#resultados')), 'buscar «galaxia» no encuentra la Vía Láctea')
    await s.haz('foco:fobos', 100); exige(!/\d,\d{3},\d{3}/.test(await lee('.compara')), `Fobos se compara con una exactitud que no existe: «${await lee('.compara p')}»`); await s.haz('foco:mimas', 100); exige(/unos 33,000/.test(await lee('.compara')), `Mimas da por exacta una cifra redonda: «${await lee('.compara p')}»`); await s.haz('foco:marte', 100); exige(/AireMuy delgado/.test(await lee('.tabla')), 'el aire de Marte no concuerda'); await s.haz('foco:jupiter', 100); exige(!/Ganímedes/.test(await lee('#ficha')), 'Ganimedes se escribe de dos maneras'); await s.haz('cierra', 60)
    // El aro del teclado cabe completo en la fila de mundos.
    await s.di(() => document.querySelector('[data-ir="tiempo:atras"]').focus()); await s.p.keyboard.down('Shift'); await s.p.keyboard.press('Tab'); await s.p.keyboard.up('Shift'); const r = await s.di(() => { const e = document.activeElement, z = document.getElementById('riel').getBoundingClientRect(), g = getComputedStyle(e), b = e.getBoundingClientRect(), m = parseFloat(g.outlineWidth) + parseFloat(g.outlineOffset); return [e.closest('#riel') ? 'riel' : e.id, b.top - m - z.top, z.bottom - b.bottom - m] }); exige(r[0] === 'riel' && r[1] > -0.5 && r[2] > -0.5, `el aro del teclado se corta en la fila de mundos (${r})`)
  }),
  // En el celular más chico, el título cabe en dos renglones y deja ver los planetas.
  parte('chico', { w: 320, h: 568, movil: true, quieto: true }, async (s) => {
    const r = await s.di(() => ['ceja', 'titulo'].map((id) => { const e = document.getElementById(id), g = document.createRange(); g.selectNodeContents(e); return new Set([...g.getClientRects()].map((x) => Math.round(x.top))).size })); exige(r[0] + r[1] <= 2, `en 320 px el título ocupa ${r[0]} y ${r[1]} renglones`)
  }),
])
dice(quejas, `${hechas.length} partes: ${hechas.join(', ')}`)
