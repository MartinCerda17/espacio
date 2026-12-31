// La música espera el primer toque, se quita con un botón, recuerda la elección y no gasta cuando está apagada. Nada habla solo.
import { abre, assert, espera } from './base.mjs'
const s = await abre('', { w: 1280, h: 720, q: '?nivel=0' }), { p, di } = s, estado = () => di(() => espacio.S1.reloj?.state ?? 'nada'), boton = () => di(() => { const b = document.querySelector('[data-ir=sonido]'); return [b.getAttribute('aria-pressed'), b.getAttribute('aria-label')] })
const toca = async (q) => { const e = await p.waitForSelector(q, { visible: true }), b = await e.boundingBox(); await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2) }, VACIO = [640, 640]
try {
  await espera(600); assert.notEqual(await estado(), 'running', 'sonó antes de que alguien tocara la página'); assert.deepEqual(await boton(), ['true', 'Quitar la música'])
  await p.mouse.click(...VACIO); await espera(500); assert.equal(await estado(), 'running', 'el primer toque no la enciende')
  // Suena de verdad y suena bajito.
  const v = await di(async () => { const c = espacio.S1.reloj, a = c.createAnalyser(), f = new Float32Array(2048); a.fftSize = 2048; espacio.S1.prueba(a); let m = 0; for (let i = 0; i < 50; i++) { await new Promise((r) => setTimeout(r, 100)); a.getFloatTimeDomainData(f); for (const x of f) m = Math.max(m, Math.abs(x)) } return m })
  assert(v > 0.002 && v < 0.3, `volumen fuera de lugar: ${v}`)
  // Con la pestaña escondida no sigue sonando.
  await di(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')) }); await espera(1200); const sola = await estado()
  await di(() => { delete document.hidden; delete document.visibilityState; document.dispatchEvent(new Event('visibilitychange')) }); await espera(600); assert.equal(sola, 'suspended', 'sigue sonando con la pestaña escondida'); assert.equal(await estado(), 'running', 'no vuelve a sonar al regresar')
  // Con el botón se calla, y se acuerda.
  await toca('[data-ir=sonido]'); assert.deepEqual(await boton(), ['false', 'Poner música']); await espera(1000); assert.equal(await estado(), 'suspended', 'sigue gastando en silencio')
  await p.reload(); await s.lista(); await p.mouse.click(...VACIO); await espera(500); assert.notEqual(await estado(), 'running', 'olvidó que se quitó la música'); assert.deepEqual(await boton(), ['false', 'Poner música']); await toca('[data-ir=sonido]'); await espera(500); assert.equal(await estado(), 'running', 'el botón no la vuelve a poner')
  // Abrir fichas, sucesos y experimentos no pone a hablar a nadie: la voz solo sale si alguien la pide.
  const habla = await di(async () => { let voz = 0; const f = globalThis.speechSynthesis?.speak; if (f) speechSynthesis.speak = () => voz++; const pon = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { voz++; return pon.call(this) }; for (const o of ['abre:mundos', 'foco:saturno', 'suceso:apophis-2029', 'abre:experimentos', 'exp:luz', 'cierra']) { espacio.actua(o); await new Promise((r) => setTimeout(r, 350)); if (espacio.S1.habla) voz++ } return voz }); assert.equal(habla, 0, 'habla sin que se lo pidan')
  assert.deepEqual(s.errores, []); console.log(`Música tras el primer toque (${v.toFixed(3)} de volumen), callada al esconderse, silencio que se recuerda y nada habla solo OK`)
} finally { await s.cierra() }
process.exit(0)
