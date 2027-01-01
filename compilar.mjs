// Junta todo en una sola página que se abre con doble clic, sin servidor. Lo pesado queda aparte, en archivos .js que se piden cuando hacen falta.
import { build } from 'esbuild'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import { gzipSync } from 'node:zlib'
const lee = (p) => fs.readFileSync(p, 'utf8'), pon = (p, t) => { fs.writeFileSync('docs/' + p, t); return createHash('sha1').update(t).digest('hex').slice(0, 8) }
fs.mkdirSync('docs', { recursive: true })
const letras = ['fraunces', 'dm-sans'], json = (n) => JSON.parse(lee('datos/' + n + '.json'))
const cielo = 'globalThis.CIELO=' + JSON.stringify({ asteroides: fs.existsSync('datos/asteroides.json') ? json('asteroides') : null, estrellas: fs.existsSync('datos/estrellas.json') ? json('estrellas') : null, figuras: fs.existsSync('datos/constelaciones.json') ? json('constelaciones') : [] }), hc = pon('cielo.js', cielo)
const foto = (n) => 'data:image/webp;base64,' + fs.readFileSync('fuentes/' + n).toString('base64'), tierra = `globalThis.TIERRA={color:"${foto('tierra.webp')}",alto:"${foto('relieve.webp')}",ciudades:${JSON.stringify(json('ciudades'))}}`, ht = pon('tierra.js', tierra)
// Un archivo por mundo, para pedir solo el que se visita.
fs.mkdirSync('docs/mapas', { recursive: true })
const F = 'fuentes/mapas/', mundos = fs.readdirSync(F).filter((f) => /^[a-z]+\.webp$/.test(f)).map((f) => f.slice(0, -5)), hm = {}
for (const id of mundos) hm[id] = pon(`mapas/${id}.js`, `(globalThis.MAPAS??={}).${id}={${['', 'alto', 'aro'].map((k) => [k || 'color', `mapas/${id}${k && '-' + k}.webp`]).filter(([, f]) => fs.existsSync('fuentes/' + f)).map(([k, f]) => `${k}:"${foto(f)}"`).join()}}`)
const css = letras.map((f) => `@font-face{font-family:${f};font-weight:100 900;font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(`node_modules/@fontsource-variable/${f}/files/${f}-latin-wght-normal.woff2`).toString('base64')})}`).join('') + (await build({ stdin: { contents: ['src/estilo.css', 'src/comun/sonido.css', 'src/comun/guia.css'].map(lee).join(''), loader: 'css' }, minify: true, write: false })).outputFiles[0].text
const js = `HUELLA="${ht}";HUELLAC="${hc}";HUELLAM=${JSON.stringify(hm)};` + (await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, write: false, target: 'es2022', legalComments: 'none' })).outputFiles[0].text
const html = lee('src/index.html').replace('/*CSS*/', () => css).replace('/*APP*/', () => js.replaceAll('</script', '<\\/script'))
fs.writeFileSync('docs/index.html', html)
fs.writeFileSync('docs/licencias.txt', ['lucide', ...letras.map((f) => '@fontsource-variable/' + f)].map((n) => n + '\n' + lee('node_modules/' + n + '/LICENSE')).join('\n\n') + '\n\nMapas de los mundos. Aquí se les cambió el color; algunos se redujeron y a otros se les rellenaron los huecos.\n\n' + JSON.parse(lee('taller/mapas.json')).filter((x) => mundos.includes(x.id)).map((x) => `${x.id}${x.papel ? ' (' + x.papel + ')' : ''}: ${x.pagina}\n  ${x.licencia}\n  Crédito: ${x.credito}`).join('\n') + '\nCC BY 4.0: https://creativecommons.org/licenses/by/4.0/\n\nMapa y relieve de la Tierra: three-globe\n' + lee('fuentes/three-globe-LICENSE'))
const kb = (t) => Math.round(gzipSync(t).length / 1000)
console.log(`Espacio ${kb(html)} kB · estrellas y asteroides ${kb(cielo)} kB · mapa de la Tierra ${kb(tierra)} kB · ${mundos.length} mapas ${mundos.reduce((s, id) => s + kb(lee(`docs/mapas/${id}.js`)), 0)} kB (comprimidos)`)
