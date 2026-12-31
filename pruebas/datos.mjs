// Los datos cuadran, sin navegador: fuentes que se pueden abrir, fechas que existen, textos en español, y cada nombre lleva a algo de la escena.
import fs from 'node:fs'
import { deSrc, dice } from './base.mjs'
const lee = (n) => JSON.parse(fs.readFileSync(`datos/${n}.json`, 'utf8')), M = lee('mundos'), O = lee('objetos'), N = lee('sondas'), S = lee('sucesos')
const { TODOS, DE, donde, PUESTAS, Fi, TEMAS, ESCALAS, LUGARES, FUENTE_LUGARES, CIUDADES, VECINAS } = await deSrc("export { TODOS, DE, donde } from './cuerpos.js'; export { PUESTAS } from './puestas.js'; export * as Fi from './fichas.js'; export * from './temas.js'; export * from './lugares.js'")
const mal = [], exige = (ok, que) => { if (!ok) mal.push(que) }
const jd = (ms) => ms / 864e5 + 2440587.5

// ---------- fuentes, fechas y textos ----------
let fuentes = new Set()
function fuente(f, quien) {
  if (!Array.isArray(f) || f.length !== 2) return exige(false, `${quien}: sin fuente`)
  const [nombre, dir] = f; let u; try { u = new URL(dir) } catch { return exige(false, `${quien}: la dirección «${dir}» no sirve`) }
  exige(typeof nombre === 'string' && nombre.length > 2, `${quien}: la fuente no dice quién la publica`)
  exige(u.protocol === 'https:' && /\.[a-z]{2,}$/.test(u.hostname) && !/\s/.test(dir), `${quien}: la fuente no es una página https: ${dir}`); fuentes.add(dir)
}
// Una fecha escrita: año-mes-día, con o sin hora, o año-mes. «Libre» acepta además frases como «hace 66 millones de años».
function fecha(t, quien, libre) {
  const m = /^(\d{4})-(\d\d)(?:-(\d\d)(?:T(\d\d):(\d\d)Z)?)?$/.exec(t ?? ''); if (!m) return exige(libre && /^(hace|desde|en) .+/.test(t ?? ''), `${quien}: «${t}» no es una fecha`), NaN
  const [, a, me, d = '15', h = '12', mi = '00'] = m, x = new Date(Date.UTC(+a, me - 1, +d, +h, +mi)); exige(x.getUTCMonth() === me - 1 && x.getUTCDate() === +d && +h < 24 && +mi < 60, `${quien}: ${t} no existe en el calendario`); return jd(+x)
}
const INGLES = /\b(the|of|and|with|from|which|was|were|has|have|this|that|flyby|spacecraft|asteroid|comet|moon|earth|years?|light-year|launch(ed)?|orbiter's|its|when|about)\b/i, HUECO = /lorem|ipsum|\bto-?do:|\btbd\b|xxx|undefined|\bnull\b|\bNaN\b|\[object|por definir|\?\?\?|\.\.\.$/i, OTRO = /\busted(es)?\b|vosotr|\b(podéis|tenéis|sabéis|mirad|vos|sabés|tenés)\b/i
function texto(t, quien, { min = 12, max = 460, punto = true } = {}) {
  if (typeof t !== 'string' || !t.trim()) return exige(false, `${quien}: vacío`)
  t = t.replace(/https:\/\/[^\s)]+[^\s).,;]/g, 'enlace').replace(/(^|\s)\d\) /g, '$1')
  exige(!INGLES.test(t), `${quien}: hay inglés (${t.match(INGLES)?.[0]})`); exige(!HUECO.test(t), `${quien}: hay relleno (${t.match(HUECO)?.[0]})`); exige(!OTRO.test(t), `${quien}: no habla de tú (${t.match(OTRO)?.[0]})`)
  exige(!/ {2}| [,.;:](?!\d)|\p{Extended_Pictographic}/u.test(t) && t === t.trim(), `${quien}: espacios o signos fuera de lugar`); exige((t.match(/«/g) ?? []).length === (t.match(/»/g) ?? []).length && (t.match(/\(/g) ?? []).length === (t.match(/\)/g) ?? []).length && (t.match(/¿/g) ?? []).length === (t.match(/\?/g) ?? []).length, `${quien}: comillas, paréntesis o preguntas sin cerrar`)
  exige(t.length >= min && t.length <= max, `${quien}: ${t.length} letras (de ${min} a ${max})`); if (punto) exige(/[.?!»)]$/.test(t), `${quien}: termina sin punto`)
}

// ---------- mundos, objetos y sondas ----------
const enEscena = (id) => TODOS[id] ?? TODOS[id + '-asteroide']
for (const [id, m] of Object.entries(M)) {
  const q = 'mundo ' + id; exige(enEscena(id), q + ': no está en la escena'); fuente(m.fuente, q); texto(m.resumen, q, { min: 60 })
  for (const k of ['nombre', 'tipo', 'temperatura', 'atmosfera', 'lunas']) texto(m[k], `${q}, ${k}`, { min: 2, max: 170, punto: false })
  for (const k of ['radio_km', 'masa_kg', 'gravedad', 'dia_horas']) exige(Number.isFinite(m[k]) && m[k] !== 0, `${q}: ${k} no es un número`)
  // La gravedad sale de la masa y del radio, menos lo que quita el giro. Si no cuadra de ningún modo, uno de los tres está mal.
  const w = (2 * Math.PI) / (m.dia_horas * 3600), g = [m.radio_km, (enEscena(id)?.radio ?? 0) * 149597870.7].flatMap((r) => [0, w * w * r * 1000].map((x) => (6.6743e-11 * m.masa_kg) / (r * 1000) ** 2 - x)), cerca = Math.min(...g.map((x) => Math.abs(x / m.gravedad - 1)))
  exige(cerca < 0.12, `${q}: con su masa y su radio la gravedad sería ${g[0].toPrecision(3)}, y dice ${m.gravedad}`)
  if (TODOS[id]) exige(Math.abs((TODOS[id].radio * 149597870.7) / m.radio_km - 1) < 0.04, `${q}: se dibuja de ${(TODOS[id].radio * 149597870.7).toFixed(0)} km de radio y la ficha dice ${m.radio_km}`)
  exige(m.datos?.length >= 2, q + ': le faltan datos para contar'); m.datos?.forEach((d, k) => { texto(d.t, `${q}, dato ${k + 1}`); fuente(d.fuente, `${q}, dato ${k + 1}`) })
}
for (const [id, o] of Object.entries(O)) {
  const q = 'objeto ' + id; exige(id === 'juno' ? TODOS['juno-asteroide'] : TODOS[id], q + ': no está en la escena'); fuente(o.fuente, q); texto(o.texto, q, { min: 40 }); texto(o.tipo, q + ', tipo', { min: 4, max: 60, punto: false })
  exige(o.q_ua > 0 && o.q_ua < 90, `${q}: lo más cerca del Sol, ${o.q_ua}`); exige(o.tamano_km >= 0, `${q}: tamaño ${o.tamano_km}`) // cero: nadie lo ha medido, y la ficha se lo salta
  const c = (TODOS[id === 'juno' ? 'juno-asteroide' : id] ?? {}).c; if (c) exige(Math.abs(c.q / o.q_ua - 1) < 0.06, `${q}: la órbita pasa a ${c.q.toFixed(3)} ua del Sol y la ficha dice ${o.q_ua.toFixed(3)}`)
}
const RUEDAN = ['curiosity', 'perseverance']
for (const [id, s] of Object.entries(N)) {
  const q = 'sonda ' + id; exige(TODOS[id] || (RUEDAN.includes(id) && LUGARES.some((l) => l[4] === 'ficha:' + id)), q + ': no está en la escena'); fuente(s.fuente, q); texto(s.texto, q, { min: 60 }); texto(s.estado, q + ', estado', { min: 4, max: 260, punto: false })
  fecha(s.lanzada, q); exige(s.hitos?.length >= 2, q + ': sin hitos'); let antes = -Infinity
  for (const h of s.hitos ?? []) { const j = fecha(h.fecha, `${q}, «${h.t}»`); texto(h.t, `${q}, hito`, { min: 6, max: 170 }); exige(j >= antes - 20, `${q}: los hitos no van en orden (${h.fecha})`); antes = j }
}
// Todo lo que hay en la escena tiene un nombre para leerse, no su clave.
for (const id in TODOS) { const n = Fi.nombreDe(id); exige(n && !/^[a-z0-9]+(-[a-z0-9]+)+$/.test(n), `escena, ${id}: se llama «${n}»`); if (TODOS[id].clase === 'luna') exige(DE[TODOS[id].madre]?.includes(id) || id === 'luna', `escena, ${id}: su planeta no la conoce`) }

// ---------- lugares, escalas y ciudades ----------
const enMapa = (la, lo) => Math.abs(la) <= 90 && Math.abs(lo) <= 180
fuente(FUENTE_LUGARES, 'lugares'); for (const [id, la, lo, n] of LUGARES) exige(TODOS[id] && enMapa(la, lo) && n.length > 1, `lugar ${n}: ${id} ${la}, ${lo}`)
for (const [k, n, la, lo] of CIUDADES) exige(/^[a-z-]+$/.test(k) && n && enMapa(la, lo), 'ciudad ' + k)
for (const [k, t] of Object.entries(TEMAS)) { texto(t.texto, 'escala ' + k, { min: 60 }); exige(t.datos.length > 0, `escala ${k}: sin datos`); t.datos.forEach(([d, f], i) => { texto(d, `escala ${k}, dato ${i + 1}`); fuente(f, `escala ${k}, dato ${i + 1}`) }) }
for (const [k] of ESCALAS) exige(TEMAS[k] || ['interior', 'planetas'].includes(k), 'escala ' + k)
for (const [n, ra, dec, al] of VECINAS) exige(ra >= 0 && ra < 360 && Math.abs(dec) <= 90 && al > 4 && al < 12, 'estrella ' + n)

// Las líneas de una constelación unen estrellas del catálogo que en el cielo quedan cerca.
if (fs.existsSync('datos/constelaciones.json') && fs.existsSync('datos/estrellas.json')) {
  const e = lee('estrellas'), b = Buffer.from(e.b64, 'base64'), u = new Uint16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), G = Math.PI / 180, de = (k) => { const ra = (u[k * 4] / 65535) * 360 * G, dec = ((u[k * 4 + 1] / 65535) * 180 - 90) * G; return [Math.cos(dec) * Math.cos(ra), Math.cos(dec) * Math.sin(ra), Math.sin(dec)] }
  for (const { n, l } of lee('constelaciones')) { exige(n.length > 2 && l.length, 'constelación ' + n); for (const t of l) t.forEach((k, i) => { exige(Number.isInteger(k) && k >= 0 && k < e.n, `constelación ${n}: no hay estrella ${k}`); if (i && k < e.n) { const a = Math.acos(Math.min(1, de(k).reduce((x, v, m) => x + v * de(t[i - 1])[m], 0))) / G; exige(a > 0.1 && a < 30, `constelación ${n}: una línea de ${a.toFixed(1)} grados`) } }) }
}

// ---------- sucesos ----------
const EFECTOS = [...fs.readFileSync('src/efectos.js', 'utf8').matchAll(/^ {2}([a-z]+)(?:\(|: \()/gm)].map((x) => x[1]), foco = (id) => TODOS[id] || id === 'galaxia'
exige(S.length === 56 && new Set(S.map((s) => s.id)).size === S.length, `son ${S.length} sucesos, o hay repetidos`)
for (const s of S) {
  const q = 'suceso ' + s.id, p = PUESTAS[s.id], j = fecha(s.fecha, q, true); fuente(s.fuente, q); texto(s.titulo, q + ', título', { min: 8, max: 60, punto: false }); texto(s.texto, q, { min: 60 }); if (s.distancia) texto(s.distancia, q + ', distancia', { min: 4, max: 130, punto: false })
  if (s.hasta) exige(fecha(s.hasta, q) > j, q + ': termina antes de empezar')
  exige(TODOS[s.mira], `${q}: mira a ${s.mira}, que no está en la escena`)
  if (!p) { exige(false, q + ': no tiene puesta'); continue }
  const j0 = p.j ? fecha(p.j, q + ', puesta') : j; exige(p.remoto || Math.abs(j0 - j) < 1, `${q}: la puesta es a ${Math.abs(j0 - j).toFixed(1)} días de su fecha`); if (p.nota) texto(p.nota, q + ', nota', { min: 15 })
  exige(p.actos?.length || p.bolido || p.choque || p.pase || p.nave || p.roca || p.eclipse || p.luna || p.transito, q + ': la puesta no dice qué se ve')
  for (const x of [...(p.activas ?? []), p.pase?.id, p.pase?.en, p.bolido?.en, p.choque?.en, p.transito, p.pin?.[0], ...Object.keys(p.apaga ?? {})].filter(Boolean)) exige(TODOS[x], `${q}: usa ${x}, que no está en la escena`)
  // Una nave o un cometa que ya no existe en esa fecha no se vería.
  for (const x of [...(p.activas ?? []), p.pase?.id, TODOS[s.mira] ? s.mira : null].filter((x) => TODOS[x])) exige(!(j0 < TODOS[x].desde || j0 > TODOS[x].hasta + 0.01), `${q}: ${x} no existe en esa fecha`)
  for (const [n] of p.efectos ?? []) exige(EFECTOS.includes(n), `${q}: no hay un efecto «${n}»`)
  let dura = 0; for (const a of p.actos ?? []) { exige(a.suelo ? TODOS[a.suelo.en] && enMapa(a.suelo.la, a.suelo.lo) && (typeof a.suelo.a !== 'string' || TODOS[a.suelo.a]) : a.pase ? TODOS[a.pase.id] && TODOS[a.pase.en] : foco(a.foco), `${q}: un acto mira a ${a.foco ?? a.suelo?.a}, que no existe`); if (a.de !== undefined) exige(a.de < a.a, q + ': un acto termina antes de empezar'); if (a.dura) { exige(a.dura >= 5 && a.dura <= 45, `${q}: un acto dura ${a.dura} s`); dura += a.dura } }
  exige(dura <= 60, `${q}: dura ${dura} s`)
}
for (const id in PUESTAS) exige(S.some((s) => s.id === id), `puesta ${id}: no hay un suceso con ese nombre`)
// Lo que la ficha dice y lo que la escena dibuja es lo mismo: la distancia se vuelve a medir en la escena, ese día.
const NOMBRES = { Tierra: 'tierra', Sol: 'sol', Luna: 'luna', Marte: 'marte', Júpiter: 'jupiter', Saturno: 'saturno', Urano: 'urano', Neptuno: 'neptuno', Plutón: 'pluton' }, UA = 149597870.7, largo = (a) => Math.hypot(...a); let cotejo = 0, peor = [0, '']
for (const s of S) {
  const p = PUESTAS[s.id]; if (!s.distancia || !p) continue
  const quien = p.pase?.id ?? p.activas?.[0], t = s.distancia.split(';')[0], de = NOMBRES[/(?:de la|del|de|a la) (Tierra|Sol|Luna|Marte|Júpiter|Saturno|Urano|Neptuno|Plutón)/.exec(t)?.[1]], num = (x) => +x.replace(/,/g, '')
  if (!TODOS[quien] || !de || quien === de || /máximo|contacto/.test(t)) continue
  const R = TODOS[de].radio * UA, dice = /([\d.,]+) ua/.exec(t) ? num(/([\d.,]+) ua/.exec(t)[1]) * UA : /([\d.,]+) millones de km/.exec(t) ? num(/([\d.,]+) millones/.exec(t)[1]) * 1e6 : /([\d.,]+) km del centro/.exec(t) ? num(/([\d.,]+) km del centro/.exec(t)[1]) : /([\d.,]+) mil km del centro/.exec(t) ? num(/([\d.,]+) mil/.exec(t)[1]) * 1e3 : /([\d.,]+) km/.exec(t) ? num(/([\d.,]+) km/.exec(t)[1]) + R : 0; if (!dice) continue
  // Se busca el momento más cercano en las doce horas de alrededor: algunas fechas están redondeadas.
  const j0 = p.j ? fecha(p.j, s.id) : fecha(s.fecha, s.id); let d = Infinity; for (let k = -720; k <= 720; k++) d = Math.min(d, largo(donde(quien, j0 + k / 1440).map((v, i) => v - donde(de, j0 + k / 1440)[i])) * UA)
  const e = Math.abs(d / dice - 1); cotejo++; if (e > peor[0]) peor = [e, s.id]; if (process.env.VER) console.log(s.id, quien, de, Math.round(dice), Math.round(d), (e * 100).toFixed(1) + ' %')
  exige(e < 0.05, `suceso ${s.id}: la ficha dice ${Math.round(dice).toLocaleString('es-MX')} km y en la escena pasa a ${Math.round(d).toLocaleString('es-MX')}`)
}
dice(mal, `${Object.keys(M).length} mundos, ${Object.keys(O).length} objetos, ${Object.keys(N).length} sondas y ${S.length} sucesos con ${fuentes.size} páginas citadas; ${cotejo} distancias vueltas a medir, la peor ${peor[1]} con ${(peor[0] * 100).toFixed(1)} %`)
