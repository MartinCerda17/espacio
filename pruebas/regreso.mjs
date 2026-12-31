// «Atrás» cierra lo que está abierto y solo sale de la sala cuando ya no queda nada. En un celular es el gesto más usado.
import { abre, assert, dice, direccion, espera } from './base.mjs'
const ANTES = 'data:text/html,<title>antes</title>antes', s = await abre('', { w: 390, h: 844, movil: true, q: '?nivel=0', quieto: true, antes: ANTES }), { p, errores, cierra, haz } = s
const ve = () => p.evaluate(() => (globalThis.espacio ? [...espacio.pila.map((x) => x.v + (x.id ? ' ' + x.id : '')), document.getElementById('pop').hidden ? '' : 'menú', espacio.E.S.mirador?.libre ? 'desde el suelo' : '', '#' + location.hash.slice(1)].filter(Boolean).join(' · ') : document.title)).catch(() => 'cambiando')
const quejas = [], pasos = [], es = async (q, n) => { for (let i = 0; i < 40 && (await ve()) !== q; i++) await espera(80); assert.equal(await ve(), q, n + ' (antes: ' + pasos.slice(-3).join(' → ') + ')'); pasos.push(n) }
const atras = async (q, n) => { await p.evaluate(() => history.back()).catch(() => {}); await espera(150); await es(q, n) }, adelante = async (q, n) => { await p.evaluate(() => history.forward()).catch(() => {}); await espera(150); await es(q, n) }
try {
  await espera(200); await es('#', 'llegar')
  // La sala se anota en el historial desde que llega. Si no, lo primero que alguien abre no ocupa lugar, y «atrás» lo saca del museo.
  if ((await p.evaluate(() => history.state?.sala)) !== 0) { quejas.push('Al llegar, la sala no se anota en el historial: quien abre una ficha y regresa con «atrás» sale del museo'); await haz('pop:capas', 200); await haz('pop:capas', 200) }
  // De la lista a la ficha y de vuelta, una capa a la vez.
  await haz('abre:mundos'); await es('mundos · #mundos', 'la lista'); await haz('foco:saturno'); await es('mundos · ficha saturno · #saturno', 'una ficha'); await haz('foco:titan'); await es('mundos · ficha titan · #titan', 'otra ficha ocupa el mismo lugar')
  await atras('mundos · #mundos', 'atrás de la ficha'); await atras('#', 'atrás de la lista')
  // Adelante vuelve a abrir lo que se cerró con atrás.
  await adelante('mundos · #mundos', 'adelante a la lista')
  await atras('#', 'atrás otra vez')
  // Un suceso abierto desde su lista, y Escape como si fuera atrás.
  await haz('abre:sucesos'); await es('sucesos · #sucesos', 'sucesos'); await haz('suceso:eclipse-mexico-1991'); await es('sucesos · suceso eclipse-mexico-1991 · #suceso/eclipse-mexico-1991', 'un suceso'); await haz('sigue'); await es('sucesos · suceso shoemaker-levy-9 · #suceso/shoemaker-levy-9', 'el siguiente'); await atras('sucesos · #sucesos', 'atrás del suceso')
  assert.equal(await p.evaluate(() => espacio.V.id ?? null), null, 'el suceso sigue corriendo después de atrás')
  await p.keyboard.press('Escape'); await espera(200); await es('#', 'Escape cierra la lista')
  // El menú de distancias también es una capa; el cielo devuelve la cámara al espacio.
  await haz('pop:escalas'); await es('menú · #', 'menú'); await atras('#', 'atrás del menú'); await haz('abre:cielo'); await espera(250); await es('cielo · desde el suelo · #cielo/cdmx', 'el cielo'); await atras('#', 'atrás del cielo')
  // Lo que se cierra con su botón no deja pasos muertos.
  await haz('abre:experimentos'); await haz('exp:roca'); await es('experimentos · roca · #roca', 'un experimento'); await haz('cierra'); await es('#', 'cerrar'); await espera(300)
  // Abrir y cerrar muy rápido no confunde al historial.
  await haz('foco:marte'); await espera(300); for (let i = 0; i < 40; i++) { await haz('pop:capas'); await espera(8 + (i % 5) * 9); await haz('pop:capas'); await espera(6 + (i % 3) * 11) }
  await espera(400); await es('ficha marte · #marte', 'abrir y cerrar rápido'); await haz('cierra'); await espera(300)
  // Una dirección escrita a mano, y de regreso.
  await p.evaluate(() => { location.hash = '#galaxia' }); await es('escala galaxia · #galaxia', 'escribir una escala'); await p.evaluate(() => { location.hash = '#jupiter' }); await espera(300); assert.match(await ve(), /ficha jupiter · #jupiter$/, 'escribir un mundo')
  // Con todo cerrado, se llega a la página anterior sin quedarse atorado.
  let n = 0; while ((await ve()) !== 'antes' && n < 8) { await p.evaluate(() => history.back()).catch(() => {}); await espera(700); n++ }
  assert.equal(await ve(), 'antes'); assert(n <= 6, 'hizo falta regresar ' + n + ' veces')
  // Quien llega con un enlace directo y lo mira, sale de una vez.
  await p.goto(direccion + '?nivel=0#suceso/apophis-2029'); await s.lista(); await es('suceso apophis-2029 · #suceso/apophis-2029', 'enlace directo'); await espera(300); await p.evaluate(() => history.back()).catch(() => {}); await espera(1000); assert.equal(await ve(), 'antes', 'el enlace directo no deja salir')
  assert.deepEqual(errores, [])
} catch (e) { if (quejas.length) console.log(quejas.join('\n')); throw e } finally { await cierra() }
dice(quejas, `${pasos.length} pasos: atrás cierra ficha, lista, suceso, menú, cielo y experimento, y después sale de la sala`)
