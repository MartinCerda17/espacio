// Las luces de la noche: ciudades de más de 90 mil habitantes con su lugar y su población, de Wikidata (dominio público, CC0).
// Corre con:  node taller/ciudades.mjs   (tarda unos 20 segundos)
import fs from 'node:fs'
const CLASES = 'Q515 Q1549591 Q1637706 Q1093829 Q748149 Q200250 Q5119 Q486972 Q3957 Q747074 Q42744322 Q484170 Q494721 Q1115575 Q2616791 Q27676428 Q174844 Q253019 Q1520223 Q15127012 Q1842014 Q7930989 Q3184121 Q1840161 Q498162 Q21672098 Q12131640'
const q = `SELECT ?c (MAX(?p) AS ?pop) (SAMPLE(?lat) AS ?la) (SAMPLE(?lon) AS ?lo) WHERE { ?c wdt:P1082 ?p . FILTER(?p > 90000 && ?p < 40000000) ?c wdt:P31 ?t . VALUES ?t { ${CLASES.split(' ').map((x) => 'wd:' + x).join(' ')} } ?c p:P625/psv:P625 ?v . ?v wikibase:geoLatitude ?lat ; wikibase:geoLongitude ?lon . } GROUP BY ?c`
const r = await fetch('https://query.wikidata.org/sparql', { method: 'POST', body: new URLSearchParams({ query: q }), headers: { Accept: 'text/csv', 'User-Agent': 'museo-atlas/1.0' }, signal: AbortSignal.timeout(58000) })
if (!r.ok) throw new Error('Wikidata contestó ' + r.status)
let l = (await r.text()).trim().split('\n').slice(1).map((x) => x.trim().split(',')).map(([, p, la, lo]) => [+la, +lo, +p]).filter((x) => x.every(Number.isFinite) && Math.abs(x[0]) < 78 && Math.abs(x[1]) <= 180)
// Muchas ciudades aparecen dos veces, como municipio y como ciudad: si están a menos de 8 km, se queda la más grande.
l.sort((a, b) => b[2] - a[2]); const cel = new Map(), sale = []
for (const c of l) { const k = (a, b) => Math.round(a * 4) + ',' + Math.round(b * 4); let rep = false; for (let i = -1; i <= 1 && !rep; i++) for (let j = -1; j <= 1 && !rep; j++) for (const o of cel.get(k(c[0] + i / 4, c[1] + j / 4)) ?? []) if (Math.hypot(o[0] - c[0], (o[1] - c[1]) * Math.cos(c[0] * Math.PI / 180)) < 0.072) { rep = true; break } if (rep) continue; const x = k(c[0], c[1]); cel.set(x, [...(cel.get(x) ?? []), c]); sale.push(c) }
if (sale.length < 2500) throw new Error('llegaron muy pocas ciudades: ' + sale.length)
const u = new Uint16Array(sale.length * 3); sale.forEach(([la, lo, p], k) => u.set([Math.round(((la + 90) / 180) * 65535), Math.round(((lo + 180) / 360) * 65535), Math.round(Math.log10(p) * 8000)], k * 3))
fs.writeFileSync('datos/ciudades.json', JSON.stringify({ n: sale.length, b64: Buffer.from(u.buffer).toString('base64') }))
const caja = (n, a, b, c, d) => `${n} ${sale.filter(([y, x]) => y > a && y < b && x > c && x < d).length}`
console.log(`${l.length} filas, ${sale.length} ciudades · ${[caja('México', 15, 32, -117, -87), caja('EE. UU.', 25, 49, -125, -67), caja('Europa', 36, 60, -10, 30), caja('India', 8, 32, 69, 88), caja('China', 20, 45, 98, 125), caja('Nigeria', 4, 14, 3, 14), caja('Brasil', -33, 4, -70, -35), caja('Australia', -44, -10, 113, 154), caja('Japón', 31, 45, 130, 146)].join(' · ')} · la más grande ${Math.round(sale[0][2] / 1e6)} millones en ${sale[0][0].toFixed(1)}, ${sale[0][1].toFixed(1)} · ${fs.statSync('datos/ciudades.json').size} bytes`)
