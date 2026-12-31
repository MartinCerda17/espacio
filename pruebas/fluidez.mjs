// Cuánto tarda un cuadro completo (cálculo y tarjeta gráfica) en cada vista, y cuánto se dibuja cuando nadie toca nada.
import { abre, dice, espera } from './base.mjs'
// De uno en uno: medir en paralelo falsearía el resultado.
const EQUIPOS = [['Computadora', { w: 1440, h: 810, q: '?nivel=2' }, 9], ['Celular', { w: 390, h: 844, dpr: 3, movil: true, q: '?nivel=1' }, 14]], VISTAS = [['llegada', []], ['Saturno', ['foco:saturno']], ['la Tierra', ['foco:tierra']], ['galaxia', ['escala:galaxia']], ['cielo', ['cierra', 'abre:cielo', 'cielo:noche']], ['tormenta', ['cierra', 'suceso:tormenta-mayo-2024']]]
const quejas = [], L = []
for (const [equipo, o, tope] of EQUIPOS) {
  const s = await abre('', o), { p, di, haz, prisa } = s, r = []
  try {
    for (const [n, orden] of VISTAS) {
      for (const x of orden) { await haz(x); await espera(60) }
      // La cámara llega y las texturas terminan de pintarse; después el reloj se detiene y los cuadros se dan a mano.
      await prisa(4); await s.llega(); await espera(n === 'la Tierra' ? 1800 : 1000); await prisa(0)
      const [ms, cpu, k] = await di(() => {
        const { E } = espacio, gl = document.getElementById('lienzo').getContext('webgl2'), px = new Uint8Array(4), fin = () => { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px) }
        E.toca(9); reloj.da(20, 16.7); fin(); const a = E.cuadros, m = []; let cpu = 0
        // Cada cuadro se espera completo, hasta que la tarjeta gráfica lo entrega: sale un poco más alto que de verdad, nunca más bajo.
        for (let v = 0; v < 60; v++) { if (v % 20 === 0) E.toca(9); const t = performance.now(); reloj.da(1, 16.7); cpu += performance.now() - t; fin(); m.push(performance.now() - t) } return [m.reduce((x, y) => x + y) / 60, cpu / 60, E.cuadros - a]
      })
      if (k !== 60) quejas.push(`${equipo}, ${n}: se pidieron 60 cuadros y dibujó ${k}`); if (!(ms < tope * (process.env.CI ? 4 : 1))) quejas.push(`${equipo}, ${n}: ${ms.toFixed(1)} ms por cuadro; el tope es ${tope}`); r.push(`${n} ${ms.toFixed(1)} (cálculo ${cpu.toFixed(1)})`)
    }
    // Viajar de un mundo a otro no se traba: se mide con el reloj de verdad.
    await prisa(1); await haz('cierra'); await espera(300); const viaje = await di(async () => { const t = []; let a = 0, va = true; const f = (ms) => { if (a) t.push(ms - a); a = ms; if (va) requestAnimationFrame(f) }; requestAnimationFrame(f); for (const id of ['jupiter', 'marte', 'saturno']) { espacio.actua('foco:' + id); await new Promise((ok) => setTimeout(ok, 2600)) } va = false; t.sort((x, y) => x - y); return [t[t.length >> 1], t[Math.floor(t.length * 0.95)], t.at(-1)] }); if (viaje[1] > 40) quejas.push(`${equipo}: viajar se traba, 95 % en ${viaje[1].toFixed(0)} ms`); if (viaje[2] > 250) quejas.push(`${equipo}: un cuadro del viaje tardó ${viaje[2].toFixed(0)} ms`)
    L.push(`${equipo}: ${r.join(' · ')} ms · viajando: mediana ${viaje[0].toFixed(0)}, 95 % ${viaje[1].toFixed(0)}, peor ${viaje[2].toFixed(0)} ms`)
    if (equipo === 'Celular') continue
    // En reposo baja el dibujo: 30 cuadros por segundo, 15 cuando pasa un rato, y ninguno si la pestaña no se ve.
    await haz('cierra'); await haz('escala:interior'); await haz('tiempo:hoy'); await espera(300); await s.llega(); const cuenta = async (ms = 1000) => { const a = await di(() => [espacio.E.cuadros, performance.now()]); await espera(ms); const b = await di(() => [espacio.E.cuadros, performance.now()]); return ((b[0] - a[0]) * 1000) / (b[1] - a[1]) }
    await di(() => espacio.E.toca(2)); const tocando = await cuenta(); await prisa(0); await di(() => reloj.da(260, 50)); await prisa(1); await espera(200); const quieto = await cuenta(); await prisa(0); for (let i = 0; i < 4; i++) await di(() => reloj.da(260, 50)); await prisa(1); await espera(200); const rato = await cuenta(1500)
    const oculta = await (async () => { await di(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')) }); await espera(150); const n = await cuenta(700); await di(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')) }); return n })(); await espera(300); const vuelve = await cuenta(600)
    if (quieto > 34) quejas.push(`en reposo dibuja ${quieto.toFixed(0)} cuadros por segundo; el tope es 34`); if (rato > 18) quejas.push(`después de un rato sin tocar dibuja ${rato.toFixed(0)} por segundo; el tope es 18`); if (oculta > 0) quejas.push(`escondida sigue dibujando ${oculta.toFixed(0)} por segundo`); if (!(vuelve > 5)) quejas.push('al volver a la pestaña no se mueve')
    L.push(`Cuadros por segundo: ${tocando.toFixed(0)} al tocar, ${quieto.toFixed(0)} en reposo, ${rato.toFixed(0)} después de un rato, ${oculta.toFixed(0)} escondida`)
    if (s.errores.length) quejas.push('errores: ' + s.errores[0])
  } finally { await s.cierra() }
}
// Con el tiempo detenido y sin movimiento, la imagen es la misma: no se dibuja nada.
{ const s = await abre('', { w: 1440, h: 810, q: '?nivel=2', quieto: true }); try { await s.haz('tiempo:pausa', 2600); await s.p.waitForFunction(() => { const n = espacio.E.cuadros; return new Promise((ok) => setTimeout(() => ok(espacio.E.cuadros === n), 400)) }, { timeout: 12000 }).catch(() => quejas.push('en pausa y con menos movimiento sigue dibujando')); L.push('En pausa con menos movimiento: ' + (quejas.some((q) => q.startsWith('en pausa')) ? 'sigue dibujando' : '0 cuadros')) } finally { await s.cierra() } }
console.log(L.join('\n')); dice(quejas, 'Fluidez')
