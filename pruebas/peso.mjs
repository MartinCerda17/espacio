// Presupuesto de peso. Lo que se descarga al entrar debe caber en una conexión de celular.
import fs from 'node:fs'
import zlib from 'node:zlib'
import { abre, assert, dice } from './base.mjs'
const lista = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? lista(d + '/' + f.name) : [d + '/' + f.name])), L = lista('docs').filter((f) => !f.endsWith('.DS_Store')), kB = (f) => fs.statSync(f).size / 1000
// GitHub Pages comprime la página y los .js; las imágenes viajan como están.
const quejas = [], viaja = (f) => (/\.(js|html|css|txt|json|svg)$/.test(f) ? zlib.gzipSync(fs.readFileSync(f)).length / 1000 : kB(f))
const app = viaja('docs/index.html'), cielo = viaja('docs/cielo.js'), tierra = viaja('docs/tierra.js'), total = L.reduce((s, f) => s + kB(f), 0) / 1000, mayor = L.map((f) => [kB(f), f]).sort((a, b) => b[0] - a[0])[0]
console.log(`La página: ${Math.round(app)} kB · estrellas y asteroides: ${Math.round(cielo)} kB · mapa de la Tierra: ${Math.round(tierra)} kB · primera visita: ${((app + cielo + tierra) / 1000).toFixed(2)} MB · sitio completo: ${total.toFixed(1)} MB en ${L.length} archivos · mayor: ${mayor[1].slice(5)} ${Math.round(mayor[0])} kB`)
assert(app < 330, `la página pesa ${Math.round(app)} kB comprimida; el tope es 330`)
assert(cielo < 180, `cielo.js pesa ${Math.round(cielo)} kB comprimido; el tope es 180`)
assert(tierra < 1150, `tierra.js pesa ${Math.round(tierra)} kB comprimido; el tope es 1150`)
assert(app + cielo + tierra < 1600, 'la primera visita pasa de 1.6 MB')
assert(total < 100, 'el sitio pasa de 100 MB')
assert(mayor[0] < 1600, 'hay un archivo de más de 1.6 MB')
// La huella de cada archivo aparte es la suya: si no, el navegador guardaría uno viejo.
const html = fs.readFileSync('docs/index.html', 'utf8'), { createHash } = await import('node:crypto'), huella = (f) => createHash('sha1').update(fs.readFileSync(f)).digest('hex').slice(0, 8)
const mapas = lista('docs/mapas'); for (const f of mapas) assert(viaja(f) < 400, `${f} pesa ${Math.round(viaja(f))} kB; el tope de cada mapa es 400`)
for (const f of ['docs/cielo.js', 'docs/tierra.js', ...mapas]) assert(html.includes(huella(f)), f + ' cambió y la página todavía pide el anterior: falta compilar')
// Las imágenes que la página promete a quien la comparte, y los documentos a quien la lee, existen.
for (const x of html.matchAll(/github\.io\/espacio\/([\w./-]+\.(?:jpg|png|webp))/g)) if (!fs.existsSync('docs/' + x[1])) quejas.push(`falta docs/${x[1]}: es la imagen que se ve al compartir la sala`)
for (const d of ['AGENTS.md', 'README.md', 'CONTRIBUTING.md', 'FUENTES.md']) for (const x of fs.readFileSync(d, 'utf8').matchAll(/\]\((?!https?:|#)([^)#]+)\)/g)) if (!fs.existsSync(x[1])) quejas.push(`${d} enlaza ${x[1]}, que no existe`)
// Lo que de verdad pide el navegador al llegar, y que no salga de la carpeta: abre sin internet.
const s = await abre('', { w: 1366, h: 768, q: '?nivel=2', antes: 'about:blank' }), pide = []
try {
  s.p.on('request', (r) => { if (!/^(data|blob):/.test(r.url())) pide.push(r.url()) }); await s.p.reload(); await s.lista()
  const texto = await s.di(() => { const n = performance.getEntriesByType('navigation')[0], v = performance.getEntriesByName('first-contentful-paint')[0]; return [n.domContentLoadedEventEnd, v?.startTime ?? 0] })
  const fuera = pide.filter((u) => !u.startsWith('file:') && !u.startsWith(new URL('.', s.p.url()).href)); assert.deepEqual(fuera, [], 'pide algo de otro sitio')
  const archivos = [...new Set(pide.map((u) => u.split('?')[0].split('/').pop()))]; for (const f of archivos) assert(['index.html', 'cielo.js', 'tierra.js', ''].includes(f), 'al llegar también pide ' + f)
  // El mapa de la Tierra espera a que la Tierra se vea de cerca; al llegar ya se lee algo.
  assert(texto[1] < 1500, `tarda ${Math.round(texto[1])} ms en verse algo`); assert.deepEqual(s.errores, [])
  console.log(`Al llegar pide ${archivos.join(', ')} · lo primero se ve a los ${Math.round(texto[1])} ms`)
} finally { await s.cierra() }
dice(quejas, 'Peso')
