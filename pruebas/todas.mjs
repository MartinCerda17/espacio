// Corre todas las pruebas en paralelo; la de fluidez va sola al final para que nada la estorbe.
//   npm test               todas
//   npm test -- peso       solo las que se nombran
import { spawn } from 'node:child_process'
const pide = process.argv.slice(2), t0 = Date.now(), mal = []
const PARTES = { sucesos: ['sucesos 0/4', 'sucesos 1/4', 'sucesos 2/4', 'sucesos 3/4', 'sucesos celular 0/2', 'sucesos celular 1/2'], tamanos: ['tamanos 0/2', 'tamanos 1/2'], recorrido: ['recorrido sala', 'recorrido vuelos'], guia: ['guia 1366', 'guia 390', 'guia 320', 'guia 844', 'guia invita', 'guia desorden', 'guia teclado'], accesible: ['accesible uso', 'accesible contraste'] }
const corre = (n) => new Promise((ok) => {
  const [f, ...a] = n.split(' '), t = Date.now(), h = spawn(process.execPath, ['pruebas/' + f + '.mjs', ...a], { env: process.env })
  let s = ''
  const alto = setTimeout(() => { s += '\nSe detuvo a los 90 segundos.'; h.kill('SIGTERM'); setTimeout(() => h.kill('SIGKILL'), 4000).unref() }, 90000)
  for (const c of [h.stdout, h.stderr]) c.on('data', (d) => (s += d))
  h.on('close', (c) => { clearTimeout(alto); c = c === 0 ? 0 : 1; if (c) mal.push(n); console.log((c ? '✗ ' : '✓ ') + n.padEnd(20) + ((Date.now() - t) / 1000).toFixed(1).padStart(5) + ' s  ' + s.trim().split('\n').join('\n' + ' '.repeat(32))); ok() })
})
const L = pide.length ? pide.flatMap((n) => PARTES[n] ?? n) : ['datos', 'efemerides', 'peso', 'mapas', 'sonido', ...PARTES.sucesos, ...PARTES.tamanos, ...PARTES.recorrido, ...PARTES.guia, ...PARTES.accesible, 'detalles', 'regreso', 'cruce', 'lugares', 'fluidez'], juntas = L.filter((n) => n !== 'fluidez')
// De tres en tres: con más ventanas a la vez la computadora se satura y los tiempos mienten.
await Promise.all([0, 1, 2].map(async () => { while (juntas.length) await corre(juntas.shift()) }))
if (L.includes('fluidez')) await corre('fluidez')
console.log('\n' + (mal.length ? 'Fallaron: ' + mal.join(', ') : 'Todas pasaron') + ' · ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s')
process.exit(mal.length ? 1 : 0)
