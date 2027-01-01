// Lo que se lee en cada ficha y en cada lista.
import { ArrowLeft, ChevronDown, CloudFog, CloudLightning, Eclipse, Flame, Map as MapIcon, Orbit, Pause, Play, Rocket, RotateCcw, Satellite, Search, SkipForward, Sparkles, Star, Sun, Telescope, X, Zap } from 'lucide'
import MUNDOS from '../datos/mundos.json'
import OBJETOS from '../datos/objetos.json'
import SONDAS from '../datos/sondas.json'
import { DE, PLANETAS, TODOS, donde, largo, resta } from './cuerpos.js'
import { FUENTE_LUGARES, LUGARES, CIUDADES } from './lugares.js'
import { MAPAS } from './mapas.js'
import { TEMAS } from './temas.js'
import { SUCESOS, fechaSuceso } from './viaje.js'
import { AU, I, btn, cuandoFue, esc, escrita, ext, icono, km, num, tarda } from './ui.js'
export { MUNDOS, OBJETOS, SONDAS }
// En los datos, una sonda y un asteroide se llaman Juno.
const objeto = (id) => OBJETOS[id.replace('-asteroide', '')], sonda = (id) => SONDAS[id]
const APODO = { 'james-webb': 'James Webb', hubble: 'Hubble', iss: 'Estación Espacial', mro: 'Mars Reconnaissance', 'panstarrs-r3': 'PANSTARRS', '3i-atlas': '3I/ATLAS', maps: 'MAPS', '67p': '67P (Rosetta)', 'swift-tuttle': 'Swift-Tuttle', 'tempel-tuttle': 'Tempel-Tuttle', neowise: 'NEOWISE', 'hale-bopp': 'Hale-Bopp', 'tsuchinshan-atlas': 'Tsuchinshan-ATLAS', lemmon: 'Lemmon', borisov: 'Borisov', oumuamua: 'ʻOumuamua', halley: 'Halley', encke: 'Encke', wierzchos: 'Wierzchos', 'tempel-2': 'Tempel 2', schaumasse: 'Schaumasse', dart: 'DART', cassini: 'Cassini', rosetta: 'Rosetta', galileo: 'Galileo', 'apolo-11-s-ivb': 'Apolo 11', 'osiris-apex': 'OSIRIS-APEX', 'asteroide-2026-jh2': '2026 JH2', 'asteroide-2026-tp128': '2026 TP128', 'asteroide-2026-rw1': '2026 RW1' }
const CLASE = { asteroide: 'Asteroide', cometa: 'Cometa', interestelar: 'Visitante de otra estrella', enano: 'Planeta enano' }, mayus = (t) => t[0].toUpperCase() + t.slice(1)
export const tipoDe = (id) => TODOS[id]?.clase === 'nave' ? 'Nave espacial' : mayus(MUNDOS[id]?.tipo ?? objeto(id)?.tipo ?? CLASE[TODOS[id]?.clase] ?? 'Nave espacial')
export const nombreDe = (id) => APODO[id] ?? (sonda(id)?.nombre ?? MUNDOS[id]?.nombre ?? objeto(id)?.nombre.replace(/^\d+ (?=[A-ZÁÉÍÓÚ])/, '') ?? TODOS[id]?.nombre ?? id)
const TIPOS = { eclipse: [Eclipse, 'Eclipses'], lluvia: [Sparkles, 'Lluvias de estrellas'], meteoro: [Flame, 'Bólidos'], impacto: [Flame, 'Impactos'], cometa: [Star, 'Cometas'], asteroide: [Orbit, 'Asteroides'], sol: [Sun, 'El Sol'], misión: [Rocket, 'Misiones'], alineación: [Orbit, 'Alineaciones'] }
const GRUPOS = [['', 'Todos'], ['eclipse', 'Eclipses'], ['cometa', 'Cometas'], ['meteoro impacto asteroide', 'Rocas'], ['lluvia alineación', 'En el cielo'], ['sol', 'El Sol'], ['misión', 'Misiones']]
export const color = (id) => TODOS[id]?.tono ?? '#cfe0ff'
const cabeza = (ceja, titulo, { atras, cierra = true } = {}) => `<header class="tope"><button type="button" class="asa" data-ir="asa" aria-label="Agrandar o achicar la ficha"><i></i></button>${atras ? icono('atras', ArrowLeft, 'Volver a la lista') : ''}<div><p class="ceja">${esc(ceja)}</p><h2 tabindex="-1">${esc(titulo)}</h2></div>${cierra ? icono('cierra', X, 'Cerrar') : ''}</header>`
const datos = (l) => `<ul class="datos">${l.map(([t, f]) => `<li><p>${esc(t)}</p>${ext(f)}</li>`).join('')}</ul>`
const limpia = (t) => t.replace(/\s*\((consulta|diciembre|NASA|NASA y JPL|JPL)[^)]*\)/g, '').trim()
// Horas y días, dichos como los diría una persona.
const dura = (h) => { h = Math.abs(h); return h < 60 ? `${num(Math.floor(h))} h ${num(Math.round((h % 1) * 60))} min` : num(h / 24, h / 24 < 10 ? 1 : 0) + ' días' }
const anio = (d) => (d < 700 ? num(d, d < 20 ? 1 : 0) + ' días' : num(d / 365.25, d < 7000 ? 1 : 0) + ' años')

// Lo que cambia con la fecha. Se vuelve a escribir mientras la ficha está abierta.
export function vivo(id, j) {
  // Los robots que ruedan por Marte están donde está Marte.
  if (id === 'curiosity' || id === 'perseverance') id = 'marte'
  const b = TODOS[id]; if (!b) return []
  // Más allá de su primera y su última noticia no hay nada que medir: se dice, y no se inventa una distancia.
  if (j < b.desde || j > b.hasta) return [['En esta fecha', j < b.desde ? (b.clase === 'nave' ? 'Todavía no despegaba' : 'Aún no hay datos de su paso') : b.hasta > 2440587.5 + Date.now() / 864e5 ? 'No hay datos tan adelante' : b.clase === 'nave' ? 'Ya terminó su viaje' : b.id === 'maps' ? 'Ya se deshizo' : 'Ya no hay datos de su paso']]
  const p = donde(id, j), t = donde('tierra', j), l = [], dT = largo(resta(p, t)), dS = largo(p)
  if (id !== 'tierra') l.push(['A la Tierra', km(b.madre === 'tierra' && b.clase === 'nave' ? dT - 6371 / AU : dT)], ['Su luz tarda en llegarnos', tarda(dT)])
  if (id !== 'sol') l.push(['Al Sol', km(dS)])
  if (b.clase === 'nave' || b.c) { const h = b.madre ? 0.002 : 0.02, a = donde(id, j - h), v = (largo(resta(p, a)) * AU) / (h * 86400); if (v > 0.1 && !b.madre) l.push(['Velocidad respecto al Sol', `${num(v, 1)} km/s`]) }
  return l
}
export const filas = (l) => l.filter(([, v]) => v).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')
// De muchos, basta con decir cuántos más o menos.
const caben = (n, luna) => (n >= 1e6 ? `unos ${num(+(n / 1e6).toPrecision(2))} millones ${luna ? 'de lunas como esta' : 'como este'}` : `${n < 1000 ? num(n, n < 8 ? 1 : 0) : 'unos ' + num(+n.toPrecision(2))} como ${luna ? 'esta luna' : 'este'}`)
function compara(id, r) {
  const R = 6371, a = Math.max(r, R), k = 46 / a, x = Math.max(1.2, r * k), y = Math.max(1.2, R * k), v = r / R
  return `<figure class="compara"><svg viewBox="0 0 220 100" aria-hidden="true"><circle cx="64" cy="50" r="${x.toFixed(1)}" fill="${color(id)}"/><circle cx="162" cy="50" r="${y.toFixed(1)}" fill="#6fb4ff"/></svg><figcaption><span>${esc(nombreDe(id))}</span><span>Tierra</span></figcaption><p>${v > 1.05 ? `Es ${num(v, v < 10 ? 1 : 0)} veces más ancho que la Tierra. Adentro cabrían ${v ** 3 > 1000 ? num(Math.round(v ** 3 / 100) * 100) : num(v ** 3, v < 2 ? 1 : 0)} Tierras.` : v > 0.93 ? 'Es casi del tamaño de la Tierra.' : `En la Tierra cabrían ${caben(1 / v ** 3, TODOS[id].clase === 'luna')}.`}</p></figure>`
}
const peso = (id, g) => `<div class="peso"><label for="peso">Si aquí pesas <b id="pesoA">40</b> kg, allá la báscula marcaría <b id="pesoB">${num((40 * g) / 9.82, 1)}</b> kg</label><input id="peso" type="range" min="10" max="120" value="40" data-g="${g}">${/Gigante|Estrella/.test(MUNDOS[id].tipo) ? '<small>Es para comparar: ahí no hay suelo donde pararse.</small>' : ''}</div>`
const enlaces = (titulo, l) => (l.length ? `<section><h3>${titulo}</h3><div class="fichas">${l.join('')}</div></section>` : '')
const chip = (id) => btn('foco:' + id, `<i style="--c:${color(id)}"></i>${esc(nombreDe(id))}`, 'chip')
const sucesosDe = (id) => SUCESOS.filter((s) => s.mira === id || s.objeto === id || (TODOS[id]?.clase === 'nave' && s.id.startsWith(id)))
export const fichaSuceso = (s) => `<li>${btn('suceso:' + s.id, `<span class="ico">${I((TIPOS[s.tipo] ?? TIPOS.cometa)[0], 18)}</span><span><b>${esc(s.titulo)}</b><small>${esc(cuandoFue(s, true))}</small></span>`, 'fila')}</li>`

export function mundo(id, j, atras, bruma = true, foto) {
  const b = TODOS[id], m = MUNDOS[id], o = objeto(id), s = sonda(id), nombre = nombreDe(id); let h = ''
  const aqui = LUGARES.filter((x) => x[0] === id), lunas = (DE[id] ?? []).filter((x) => TODOS[x]), suc = sucesosDe(id)
  if (s) {
    h = cabeza('Nave espacial', nombre, { atras }) + `<div class="cuerpo"><p class="resumen">${esc(s.texto)}</p><dl class="vivo" id="vivo">${filas(vivo(id, j))}</dl>${id === 'soho' ? '<p class="nota">Está entre la Tierra y el Sol, a un millón y medio de kilómetros de aquí. Su lugar exacto es aproximado.</p>' : b?.ejemplo ? '<p class="nota">Su altura y su inclinación son las verdaderas. El punto exacto de la vuelta es de ejemplo.</p>' : ''}
      <dl class="tabla">${filas([['Despegó', escrita(s.lanzada)], ['Cómo está', s.estado]])}</dl>${b ? '<p class="nota">Su forma es un modelo sencillo.</p>' : ''}
      ${s.hitos?.length ? `<section><h3>Su viaje</h3><ol class="hitos">${s.hitos.map((x) => { const su = SUCESOS.find((y) => y.id.startsWith(id) && y.fecha.slice(0, 10) === x.fecha.slice(0, 10)); return `<li><time>${esc(escrita(x.fecha, true))}</time><p>${esc(x.t)}</p>${su ? btn('suceso:' + su.id, 'Ver', 'mini') : /^\d{4}-\d\d-\d\d/.test(x.fecha) && !b?.ejemplo && b && b.desde < Date.parse(x.fecha.slice(0, 10)) / 864e5 + 2440589.5 ? btn('dia:' + x.fecha.slice(0, 10), 'Ir a ese día', 'mini') : ''}</li>` }).join('')}</ol></section>` : ''}
      <p class="fuente">Fuente: ${ext(s.fuente)}${s.mas ? ' y ' + ext(s.mas) : ''}</p></div>`
    return h
  }
  if (m) {
    const masa = m.masa_kg / 5.9722e24
    h = cabeza(m.tipo, nombre, { atras }) + `<div class="cuerpo"><p class="resumen">${esc(m.resumen)}</p>${id === 'tierra' ? `<div class="doble">${btn('mapa', `${I(MapIcon, 18)} Entrar al mapa`, 'pide')}${btn('abre:cielo', `${I(Telescope, 18)} Ver el cielo`, 'pide suave')}</div>` : id === 'titan' ? `<div class="doble">${btn('bruma', `${I(CloudFog, 18)} ${bruma ? 'Quitar la bruma' : 'Poner la bruma'}`, 'pide suave')}</div><p class="nota">${bruma ? 'Su bruma tapa el suelo. Quítala y verás el mapa que hizo la Cassini.' : 'El ojo no lo vería así: este mapa se hizo con luz infrarroja, que cruza la bruma. El color es inventado.'}</p>` : ''}
      <dl class="vivo" id="vivo">${filas(vivo(id, j))}</dl>
      ${id === 'tierra' ? '' : compara(id, m.radio_km)}
      <dl class="tabla">${filas([['Ancho', num(m.radio_km * 2, m.radio_km < 50 ? 1 : 0) + ' km'], ['Pesa', id === 'tierra' ? '5.97 cuatrillones de kg' : masa > 0.1 ? num(masa, masa < 20 ? 2 : 0) + ' Tierras' : masa > 1e-4 ? num(masa * 100, 2) + ' % de la Tierra' : ''], ['Gira en', dura(m.dia_horas) + (m.dia_horas < 0 ? ', al revés que la Tierra' : '')], [b.clase === 'luna' ? 'Da la vuelta a su planeta en' : 'Su año dura', m.anio_dias ? anio(m.anio_dias) : ''], ['Temperatura', limpia(m.temperatura)], ['Aire', limpia(m.atmosfera)], ['Lunas', b.clase === 'luna' ? '' : limpia(m.lunas)], ['Anillos', limpia(m.anillos)]])}</dl>
      ${m.gravedad > 0.05 && id !== 'tierra' ? peso(id, m.gravedad) : ''}
      ${enlaces(lunas.length > 1 ? 'Sus lunas principales' : 'Su luna', lunas.map(chip))}
      ${aqui.length ? enlaces('Lugares', aqui.map(([, la, lo, n]) => btn(`lugar:${id},${la},${lo}`, esc(n), 'chip')).concat()) + (['tierra', 'jupiter', 'saturno'].includes(id) ? '' : `<p class="fuente">Nombres: ${ext(FUENTE_LUGARES)}</p>`) : ''}
      ${suc.length ? `<section><h3>Lo que ha pasado aquí</h3><ul class="lista">${suc.map(fichaSuceso).join('')}</ul></section>` : ''}
      <section><h3>Para contar</h3>${datos(m.datos.map((x) => [x.t, x.fuente]))}</section><p class="nota">${pintado(b, bruma, foto)}</p>${conMapa(b, bruma, foto) ? `<p class="fuente">Mapa: ${ext(MAPAS[id].fuente)}${MAPAS[id].cc ? `, con licencia ${ext(['CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/deed.es'])}. Aquí se redujo y se le cambió el color.` : ''}</p>` : ''}<p class="fuente">Medidas: ${ext(m.fuente)}</p></div>`
    return h
  }
  if (o) {
    h = cabeza(tipoDe(id), nombre, { atras }) + `<div class="cuerpo"><p class="resumen">${esc(o.texto)}</p><dl class="vivo" id="vivo">${filas(vivo(id, j))}</dl>
      <dl class="tabla">${filas([['Tamaño', o.tamano_km ? (o.tamano_km < 1 ? num(o.tamano_km * 1000) + ' m' : num(o.tamano_km, o.tamano_km < 20 ? 1 : 0) + ' km') : ''], ['Su vuelta al Sol dura', o.periodo_anios ? (o.periodo_anios < 2 ? num(o.periodo_anios * 365.25) + ' días' : num(o.periodo_anios, o.periodo_anios < 20 ? 1 : 0) + ' años') : ''], ['Lo más cerca que pasa del Sol', km(o.q_ua)]])}</dl>
      ${b?.mesa ? '<p class="nota">Su forma es aproximada.</p>' : ''}
      ${suc.length ? `<section><h3>Sucesos</h3><ul class="lista">${suc.map(fichaSuceso).join('')}</ul></section>` : ''}<p class="fuente">Fuente: ${ext(o.fuente)}</p></div>`
    return h
  }
  return cabeza(tipoDe(id), b.nombre, { atras }) + `<div class="cuerpo"><dl class="vivo" id="vivo">${filas(vivo(id, j))}</dl>${suc.length ? `<ul class="lista">${suc.map(fichaSuceso).join('')}</ul>` : ''}<p class="fuente">Trayectoria: ${ext(['JPL Horizons', 'https://ssd.jpl.nasa.gov/horizons/'])}</p></div>`
}
export const tema = (id) => { const t = TEMAS[id]; return cabeza(t.tipo, t.nombre) + `<div class="cuerpo"><p class="resumen">${esc(t.texto)}</p>${datos(t.datos)}</div>` }

export function suceso(id, V, atras) {
  const s = SUCESOS.find((x) => x.id === id), t = TIPOS[s.tipo] ?? TIPOS.cometa
  return cabeza(cuandoFue(s), s.titulo, { atras }) + `<div class="cuerpo suceso"><div class="cinta"><progress id="avance" max="1" value="0" aria-label="Avance del suceso"></progress>${btn('pausa', I(Pause, 18) + '<span>Pausa</span>', 'pide', '')}${btn('sigue', '<span>Siguiente</span>' + I(SkipForward, 18), 'pide suave')}</div>
    <p class="resumen">${esc(s.texto)}</p>${s.distancia ? `<dl class="tabla">${filas([['Distancia', s.distancia]])}</dl>` : ''}<p class="nota" id="notaS">${esc(V.nota ?? '')}</p>
    ${TODOS[s.objeto] || TODOS[s.mira] ? enlaces('Para saber más', [...new Set([s.objeto, s.mira])].filter((x) => TODOS[x]).map(chip)) : ''}<p class="fuente">${esc(t[1])} · Fuente: ${ext(s.fuente)}${s.mas ? ' y ' + ext(s.mas) : ''}</p></div>`
}
export const botonPausa = (fin, pausa) => (fin ? I(RotateCcw, 18) + '<span>Repetir</span>' : pausa ? I(Play, 18) + '<span>Seguir</span>' : I(Pause, 18) + '<span>Pausa</span>')

export function sucesos(tipo, hoy) {
  const l = SUCESOS.filter((s) => !tipo || tipo.split(' ').includes(s.tipo)).map((s) => ({ s, j: s.id === 'chicxulub' ? -1e9 : fechaSuceso(s.id) })).sort((a, b) => a.j - b.j)
  const y = new Date().getFullYear(), en = (f) => l.filter(f).map((x) => fichaSuceso(x.s)), este = (x) => /^\d{4}/.test(x.s.fecha) && +x.s.fecha.slice(0, 4) === y
  const parte = (t, a) => (a.length ? `<section><h3>${t}</h3><ul class="lista">${a.join('')}</ul></section>` : '')
  return cabeza('Viaja a la fecha y míralo pasar', 'Sucesos') + `<div class="cuerpo"><div class="filtros" role="group" aria-label="Qué quieres ver">${GRUPOS.map(([k, n]) => btn('tipo:' + k, n, 'chip', '', k === (tipo ?? ''))).join('')}</div>${parte('Lo que viene', en((x) => x.j > hoy))}${parte('En ' + y, en((x) => este(x) && x.j <= hoy).reverse())}${parte('En la historia', en((x) => !este(x) && x.j <= hoy).reverse())}</div>`
}
// Qué hay de cierto y qué de dibujo en la superficie de cada mundo.
const ALTO = ' El relieve no está medido: se calculó con lo claro y lo oscuro de las fotos. Los detalles más chicos son un dibujo.'
const conMapa = (b, bruma, foto) => MAPAS[b.id] && foto !== null && !(b.id === 'titan' && bruma)
const pintado = (b, bruma, foto) => b.id === 'titan' && bruma ? 'Los colores siguen a los verdaderos. Las franjas de su bruma son un dibujo.'
  : MAPAS[b.id] && foto === null ? 'Su mapa no llegó. Lo que ves es un dibujo.'
  : MAPAS[b.id] ? (MAPAS[b.id].texto ?? `Su mapa está hecho con fotos de ${MAPAS[b.id].nave}. ${MAPAS[b.id].nota}${b.gas && b.id !== 'titan' ? '' : MAPAS[b.id].medido ? ' Los detalles más chicos son un dibujo.' : ALTO}`)
  : b.id === 'tierra' ? 'El mapa y el relieve son verdaderos. Las nubes son un dibujo, no las de hoy. De noche se ven las ciudades de más de 90 mil habitantes.'
  : b.id === 'sol' ? 'Las manchas, las llamas, la corona y las nubes que lanza son un dibujo que se mueve, no una foto de hoy.'
  : b.gas ? 'Los colores y las franjas siguen a los verdaderos. Las nubes y los remolinos son un dibujo.'
  : LUGARES.some((x) => x[0] === b.id) ? 'Lo que tiene nombre está en su lugar. El resto de los cráteres y las manchas es un dibujo.'
  : b.mesa ? 'Su forma es aproximada y su superficie es un dibujo.'
  : b.madre === 'urano' ? 'Solo la Voyager 2 la ha visto de cerca, en 1986. Aquí su superficie es un dibujo.'
  : b.madre === 'saturno' ? 'La Cassini la fotografió de cerca. Aquí su superficie es un dibujo.'
  : b.clase === 'enano' ? 'Ninguna nave lo ha visitado: su superficie es un dibujo.' : 'Su superficie es un dibujo.'
const ORIGEN = [['Mapas de los mundos', 'USGS, NASA y Solar System Scope: créditos y licencias', 'licencias.txt'], ['Posiciones de planetas, lunas, cometas y naves', 'NASA JPL Horizons', 'https://ssd.jpl.nasa.gov/horizons/'], ['Asteroides', 'NASA JPL, base de cuerpos pequeños', 'https://ssd.jpl.nasa.gov/tools/sbdb_query.html'], ['Estrellas', 'Catálogo Hipparcos de la ESA', 'https://www.cosmos.esa.int/web/hipparcos'], ['Luces de las ciudades', 'Wikidata', 'https://www.wikidata.org/']]
export function mundos(busca = '') {
  const q = llano(busca), va = (id) => !q || llano(nombreDe(id)).includes(q), clase = (...c) => Object.values(TODOS).filter((b) => c.includes(b.clase) && (MUNDOS[b.id] || objeto(b.id))).map((b) => b.id)
  const g = [['El Sol y los planetas', ['sol', ...PLANETAS]], ...PLANETAS.concat('pluton').filter((p) => DE[p]?.length).map((p) => ['Lunas de ' + (p === 'tierra' ? 'la Tierra' : nombreDe(p)), DE[p].filter((x) => TODOS[x].clase === 'luna')]), ['Planetas enanos', clase('enano')], ['Asteroides', clase('asteroide')], ['Cometas', clase('cometa')], ['Visitantes de otras estrellas', clase('interestelar')]]
  const h = g.map(([t, l]) => enlaces(t, l.filter(va).map(chip))).join(''), le = Object.entries(TEMAS).filter(([k, t]) => !q || llano(k + ' ' + t.nombre).includes(q)), lu = q ? LUGARES.filter((x) => llano(x[3]).includes(q)) : [], na = q ? Object.keys(SONDAS).filter(va) : [], su = q ? SUCESOS.filter((s) => llano(s.titulo).includes(q)) : []
  return h + enlaces('Lugares', lu.map(([m, la, lo, n]) => btn(`lugar:${m},${la},${lo}`, esc(n), 'chip'))) + enlaces('Naves', na.map(chip)) + (su.length ? `<section><h3>Sucesos</h3><ul class="lista">${su.map(fichaSuceso).join('')}</ul></section>` : '') + enlaces('Más lejos', le.map(([k, t]) => btn('escala:' + k, esc(t.nombre), 'chip'))) + (q ? '' : `<section><h3>De dónde sale lo que ves</h3><ul class="origen">${ORIGEN.map(([t, n, u]) => `<li>${t}: ${ext([n, u])}</li>`).join('')}</ul></section>`) || '<p class="nota">No encontré nada con ese nombre. Prueba con «luna», «cometa» o «Marte».</p>'
}
export const llano = (t) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
export const buscador = () => cabeza('Planetas, lunas, cometas y más', 'Mundos') + `<div class="cuerpo"><label class="busca">${I(Search, 18)}<input id="busca" type="search" placeholder="Busca un mundo" autocomplete="off" aria-label="Busca un mundo"></label><div id="resultados">${mundos()}</div></div>`

export function naves(j) {
  const l = Object.entries(SONDAS).map(([id, s]) => { const b = TODOS[id], p = b && j >= b.desde && j <= b.hasta && donde(id, j); return { id, s, d: p ? largo(resta(p, donde('tierra', j))) : 0 } }), lejos = l.filter((x) => x.d > 0.0005 && !TODOS[x.id].madre).sort((a, b) => b.d - a.d), fin = l.filter((x) => TODOS[x.id] && j > TODOS[x.id].hasta), falta = l.filter((x) => TODOS[x.id] && j < TODOS[x.id].desde), cerca = l.filter((x) => !lejos.includes(x) && !fin.includes(x) && !falta.includes(x))
  const fila = ({ id, s, d }) => `<li>${btn('foco:' + id, `<span class="ico">${I(Satellite, 18)}</span><span><b>${esc(s.nombre)}</b><small>${d && !TODOS[id]?.ejemplo ? 'A ' + km(d) : j > TODOS[id]?.hasta ? 'Terminó su misión' : j < TODOS[id]?.desde ? 'Todavía no despegaba' : esc(TODOS[id] ? 'Da vueltas a ' + (TODOS[id].madre === 'marte' ? 'Marte' : id === 'soho' ? 'mira al Sol sin parar' : 'la Tierra') : id === 'curiosity' || id === 'perseverance' ? 'Rueda sobre Marte' : 'Terminó su misión')}</small></span>`, 'fila')}</li>`.replace('Da vueltas a mira al Sol sin parar', 'Mira al Sol sin parar')
  return cabeza('Dónde va cada una', 'Naves') + `<div class="cuerpo"><section><h3>De viaje, de la más lejana a la más cercana</h3><ul class="lista">${lejos.map(fila).join('')}</ul></section>${cerca.length ? `<section><h3>Junto a un mundo</h3><ul class="lista">${cerca.map(fila).join('')}</ul></section>` : ''}${fin.length ? `<section><h3>Ya terminaron</h3><ul class="lista">${fin.map(fila).join('')}</ul></section>` : ''}${falta.length ? `<section><h3>Todavía no despegaban</h3><ul class="lista">${falta.map(fila).join('')}</ul></section>` : ''}<p class="fuente">Trayectorias: ${ext(['JPL Horizons', 'https://ssd.jpl.nasa.gov/horizons/'])}</p></div>`
}
export const constelaciones = (figuras, una) => (figuras.length ? `<h3>Constelaciones arriba</h3><div class="fichas">${figuras.map((n) => btn('figura:' + n, esc(n), 'chip', '', n === una)).join('')}</div><p class="nota">Las líneas son una costumbre: unen estrellas que se ven juntas, aunque unas estén mucho más lejos que otras.</p>` : '')
export const cielo = (ciudad, lista, cual, figuras, una, h, dice) => cabeza('Párate en la Tierra y mira hacia arriba', 'El cielo') + `<div class="cuerpo"><label class="elige">Desde <select id="ciudad">${CIUDADES.map(([k, n]) => `<option value="${k}"${k === ciudad ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label><div class="fichas">${btn('cielo:ahora', 'Ahora', 'chip', '', cual === 'ahora')}${btn('cielo:noche', 'Hoy a las 9 de la noche', 'chip', '', cual === 'noche')}</div><div class="horaC"><label for="horaC">Hora: <b id="horaT">${esc(dice)}</b></label><input id="horaC" type="range" min="0" max="23.75" step="0.25" value="${h}" aria-valuetext="${esc(dice)}"></div><section><h3>Lo que se ve</h3><ul class="lista" id="seVe">${lista}</ul></section><section id="arribaC">${constelaciones(figuras, una)}</section><p class="nota">Arrastra para mirar alrededor. Acerca para usar el telescopio. Los cerros son un dibujo.</p></div>`
export const cieloFila = ({ id, n, t }) => `<li>${btn('apunta:' + id, `<i class="bola" style="--c:${color(id)}"></i><span><b>${esc(n)}</b><small>${esc(t)}</small></span>`, 'fila')}</li>`

export const experimentos = (verdad) => cabeza('Prueba y mira qué pasa', 'Experimentos') + `<div class="cuerpo"><ul class="cartas">
  <li>${btn('exp:luz', `${I(Zap, 22)}<b>Suelta un rayo de luz</b><small>Sale del Sol y corre a su velocidad verdadera. ¿Cuánto tarda en llegar a cada planeta?</small>`, 'carta')}</li>
  <li>${btn('exp:tormenta', `${I(CloudLightning, 22)}<b>Lanza una tormenta solar</b><small>Apúntale a la Tierra y mira las auroras.</small>`, 'carta')}</li>
  <li>${btn('exp:tamano', `${I(Orbit, 22)}<b>Tamaños verdaderos</b><small>${verdad ? 'Puestos. Tócalo otra vez para agrandar los mundos.' : 'Quita la ayuda y descubre qué tan vacío está el espacio.'}</small>`, 'carta', '', !!verdad)}</li>
  <li>${btn('exp:roca', `${I(Flame, 22)}<b>Tira una roca</b><small>Escoge su tamaño y dónde cae. Es un simulador: no lastimas a nadie.</small>`, 'carta')}</li></ul></div>`
export const ROCAS = [[1, 'Un balón de playa gigante'], [4, 'Una camioneta'], [19, 'Como la de Cheliábinsk, en 2013'], [40, 'Como la de Tunguska, en 1908'], [340, 'Como Apophis'], [1000, 'Un cerro'], [12000, 'Como la que acabó con los dinosaurios']]
export function roca(k, en, r) {
  return cabeza('Experimento', 'Tira una roca', { atras: true }) + `<div class="cuerpo"><label class="elige grande" for="tam">Mide <b>${ROCAS[k][0] < 1000 ? num(ROCAS[k][0]) + ' m' : num(ROCAS[k][0] / 1000) + ' km'}</b><small>${esc(ROCAS[k][1])}</small></label><input id="tam" type="range" min="0" max="${ROCAS.length - 1}" value="${k}" aria-label="Tamaño de la roca"><div class="fichas">${btn('blanco:tierra', 'En la Tierra', 'chip', '', en === 'tierra')}${btn('blanco:luna', 'En la Luna', 'chip', '', en === 'luna')}</div>${btn('tira', 'Tirar', 'pide')}<p class="nota">También puedes tocar el lugar donde quieres que caiga.</p>${r ? `<section class="res"><h3>Qué pasó</h3><p>${esc(r.texto)}</p><dl class="tabla">${filas(r.filas)}</dl><p class="nota">El destello, los aros y lo quemado se dibujan más grandes de lo que serían, para que se vean.</p></section>` : ''}<p class="fuente">Cuentas con una roca de piedra a 20 km/s que cae a 45°. Fórmulas: ${ext(['Collins, Melosh y Marcus, 2005: Earth Impact Effects', 'https://impact.ese.ic.ac.uk/ImpactEffects'])}</p></div>`
}
export const CAPAS = [['orbitas', 'Órbitas'], ['nombres', 'Nombres'], ['viento', 'Viento solar'], ['cinturon', 'Asteroides'], ['naves', 'Naves'], ['burbuja', 'Burbuja del Sol'], ['figuras', 'Constelaciones']]
export { ChevronDown, X }
