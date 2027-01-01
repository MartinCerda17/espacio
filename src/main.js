// Espacio: la sala. Aquí se junta la escena con lo que se lee, se toca y se escribe en la dirección.
import { Compass, FastForward, FlaskConical, Layers, Minus, Orbit, Pause, Play, Plus, Rewind, Rocket, Ruler, Search, Sparkles, Telescope, Volume2, VolumeX, X } from 'lucide'
import { ICONO } from './comun/guia.js'
import { regreso } from './comun/regreso.js'
import { sonido } from './comun/sonido.js'
import { PLANETAS, TODOS, donde, ejes, largo, resta } from './cuerpos.js'
import { cargaCielo } from './cielo.js'
import { sombraEn } from './efectos.js'
import { RG, enGalaxia, escena } from './escena.js'
import * as Fi from './fichas.js'
import { CIUDADES, GALAXIA, LUGARES, VECINAS } from './lugares.js'
import { recorrido } from './guia.js'
import { luces } from './luces.js'
import { ecliptica } from './orbitas.js'
import { enSuelo, rotulos } from './rotulos.js'
import { roca as calculaRoca } from './roca.js'
import { ESCALAS, TEMAS } from './temas.js'
import { $, AU, I, aLas, angosto, btn, calma, dedo, esc, fechaL, fechaZ, guarda, hora, icono, jd, local, ms, num, portal, sala, tarda } from './ui.js'
import { SUCESOS, suceso as delSuceso, viaje } from './viaje.js'
const { abs, max, min, hypot, acos, asin, atan2, PI, sqrt } = Math
const ahora = () => jd(Date.now()), punt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], uno = (a) => { const l = largo(a) || 1; return a.map((x) => x / l) }, suave = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

// ---------- lo que está abierto ----------
// Cada vista abierta ocupa un lugar en la pila; el botón «atrás» quita la de arriba.
const pila = []; let E, V, R, marca = () => {}, pop = '', baja = 0, tipo = '', ciudad = CIUDADES.find((x) => x[0] === guarda.lee('espacio:ciudad', 'cdmx'))?.[0] ?? 'cdmx', noche = false, tam = 3, blanco = 'tierra', salio = null, elige = false, vivoAl = true, entrando = false, escalaN = 'interior'
const arriba = () => pila.at(-1), hoy = ahora()
// Volver a escribir una parte de la pantalla no le quita su lugar a quien va con el teclado.
function repinta(caja, pone) {
  const a = document.activeElement, si = a !== caja && caja.contains(a), k = !si ? '' : a.dataset.ir ? `[data-ir="${CSS.escape(a.dataset.ir)}"]` : a.id ? '#' + a.id : a.tagName === 'H2' ? 'h2' : ''
  pone(); if (k && !caja.contains(document.activeElement)) caja.querySelector(k)?.focus({ preventScroll: true })
}
const NAV = [['mundos', Orbit, 'Mundos'], ['sucesos', Sparkles, 'Sucesos'], ['naves', Rocket, 'Naves'], ['cielo', Telescope, 'Cielo'], ['experimentos', FlaskConical, 'Experimentos']]
const VELOS = [[1 / 86400, 'Tiempo real'], [1 / 24, '1 hora por segundo'], [1, '1 día por segundo'], [30.44, '1 mes por segundo'], [365.25, '1 año por segundo']]; let vel = 0, lado = 1
const S1 = sonido({ tema: 'espacio', cambia: () => cabeza(), avisa: () => {} })

const LOGO = '<svg width="34" height="34" viewBox="0 0 40 40" fill="none" aria-hidden="true"><defs><radialGradient id="lg"><stop offset="0" stop-color="#fff3d6"/><stop offset=".45" stop-color="#ffc970"/><stop offset="1" stop-color="#e8853a"/></radialGradient></defs><circle cx="20" cy="20" r="7.6" fill="url(#lg)"/><ellipse cx="20" cy="20" rx="18" ry="6.6" stroke="#cfdcff" stroke-width="1.4" transform="rotate(-24 20 20)"/><circle cx="36" cy="13" r="2.3" fill="#8fc0ff"/></svg>'
function cabeza() {
  const v = pila[0]?.v
  $('marca').innerHTML = `<a class="marca" href="${portal}" aria-label="Volver al Museo de Mundos">${LOGO}<span><b>Espacio</b><small>Museo de Mundos</small></span></a>`
  repinta($('nav'), () => ($('nav').innerHTML = NAV.map(([k, ic, n]) => btn('abre:' + k, I(ic, 20) + `<span>${n}</span>`, v === k ? 'activo' : '', '', v === k)).join('')))
  // El botón de la guía se escribe una sola vez: al cerrarla, el foco regresa a él.
  if (!$('suena')) $('ajustes').innerHTML = `<button type="button" class="redondo ayuda" data-ir="guia" data-guia="boton" aria-label="Guía: cómo se usa la sala" title="Guía: cómo se usa la sala">${ICONO}<span>Guía</span></button><span id="suena"></span>`
  repinta($('suena'), () => ($('suena').innerHTML = icono('sonido', S1.on ? Volume2 : VolumeX, S1.on ? 'Quitar la música' : 'Poner música', S1.on)))
}
function mando() {
  repinta($('mando'), () => ($('mando').innerHTML = `<div>${icono('zoom:mas', Plus, 'Acercar')}${icono('zoom:menos', Minus, 'Alejar')}</div><div>${icono('pop:escalas', Ruler, 'Distancias', pop === 'escalas')}${icono('pop:capas', Layers, 'Qué se dibuja', pop === 'capas')}</div>`))
  const p = $('pop'); if (!pop && p.contains(document.activeElement)) $('mando').querySelector('[data-ir^="pop:"]').focus({ preventScroll: true }); p.hidden = !pop; repinta(p, () => {
  if (pop === 'escalas') p.innerHTML = `<h2>¿Qué tan lejos?</h2>${ESCALAS.map(([k, n]) => btn('escala:' + k, esc(n), '', '', k === escalaN && !E.S.mirador && ['sol', 'galaxia'].includes(E.S.foco))).join('')}`
  if (pop === 'capas') p.innerHTML = `<h2>Qué se dibuja</h2>${Fi.CAPAS.map(([k, n]) => btn('capa:' + k, `<i class="llave"></i>${n}`, 'capa', '', !!E.S.capas[k])).join('')}${btn('capa:verdad', '<i class="llave"></i>Tamaños verdaderos', 'capa', '', !!E.S.verdad)}<p class="nota">El viento solar es un dibujo: así sopla el Sol, pero sus nubes no son las de hoy.</p>`
  })
}
const RIEL = ['sol', 'mercurio', 'venus', 'tierra', 'luna', 'marte', 'jupiter', 'saturno', 'urano', 'neptuno', 'pluton'], TAM = { sol: 30, mercurio: 12, venus: 18, tierra: 19, luna: 10, marte: 14, jupiter: 28, saturno: 23, urano: 20, neptuno: 20, pluton: 9 }
function riel() { $('riel').innerHTML = RIEL.map((id) => btn('foco:' + id, `<i class="bola ${id}" style="--t:${TAM[id]}px"></i><span>${esc(Fi.nombreDe(id))}</span>`, '', '', false)).join('') }
function reloj() {
  $('reloj').innerHTML = `<div class="pasos">${icono('tiempo:atras', Rewind, 'Regresar el tiempo')}${icono('tiempo:pausa', Pause, 'Detener el tiempo')}${icono('tiempo:adelante', FastForward, 'Adelantar el tiempo')}</div><label class="fecha"><b id="fechaT"></b><small id="veloT"></small><input id="fecha" type="datetime-local" min="1800-01-01T00:00" max="2100-12-31T23:59" aria-label="Escoge una fecha"></label>${btn('tiempo:hoy', 'Hoy', 'hoy')}<div id="regla"><input id="anio" type="range" min="0" max="364.99" step="0.01" aria-label="Día del año"><div id="puntos" aria-hidden="true"></div><div class="meses" aria-hidden="true">${[...'EFMAMJJASOND'].map((x) => `<span>${x}</span>`).join('')}</div></div>`
}
// ---------- la fecha en pantalla ----------
let dicho = '', anioP = 0
function pintaFecha() {
  if (!E) return
  const { S } = E, j = S.j, d = new Date(ms(j)), y = d.getFullYear(), real = vivoAl && vel === 0 && S.anda
  const z = zona(), ahi = V.id ? delSuceso(V.id)?.ahi : '', f = V.remoto ?? (z ? fechaZ(j, z) : fechaL(j)), v = V.saltando ? 'Viajando…' : V.id ? (V.fin ? 'Terminó' : V.pausa ? 'En pausa' : V.clave ? 'Viendo un experimento' : 'Viendo un suceso') : !S.anda ? 'En pausa' : real ? hora(j, z) + ' · en vivo' : (lado < 0 ? 'Hacia atrás · ' : '') + (abs(S.v) < abs(VELOS[vel][0]) * 0.99 ? (abs(S.v) < 0.9 ? '1 vuelta cada 24 segundos' : '1 día por segundo') : VELOS[vel][1])
  const luz = V.clave === 'luz' && !V.saltando ? 'La luz lleva ' + tarda(max(0, (j - V.j0) * 173.1446)) + ' de viaje' : ''
  const sinHora = V.remoto || (abs(S.v) > 0.5 && !V.id), t = f + '|' + v + luz + (sinHora ? '' : hora(j, z)); if (t === dicho) return; dicho = t; ceja()
  $('fechaT').textContent = innerWidth < 380 ? f.replace(/ de ([a-z]{3})[a-z]* de /, ' $1 ') : f; $('veloT').textContent = v
  $('cuando').innerHTML = `<b>${esc(luz || f)}</b>${luz || sinHora || V.saltando ? '' : `<span>${esc(hora(j, z) + (ahi ? ' ' + ahi : ''))}</span>`}`
  const ini = new Date(y, 0, 1).getTime(), r = $('anio'); if (document.activeElement !== r || !r.dataset.mano) r.value = (d - ini) / 864e5
  if (y !== anioP) { anioP = y; $('puntos').innerHTML = SUCESOS.filter((s) => s.fecha.startsWith(y + '-')).map((s) => `<button type="button" tabindex="-1" data-ir="suceso:${s.id}" title="${esc(s.titulo)}" style="left:${((Date.parse(/T/.test(s.fecha) ? s.fecha : s.fecha + 'T12:00Z') - ini) / 864e5 / 365) * 100}%"></button>`).join('') }
  const b = document.querySelector('[data-ir="tiempo:pausa"]'), va = V.id ? !V.fin && !V.pausa : S.anda, an = va ? 'Detener el tiempo' : 'Dejar correr el tiempo'; if (b && b.title !== an) { b.innerHTML = I(va ? Pause : Play); b.title = an; b.setAttribute('aria-label', an) }
}
function velocidad() { const { S } = E; const k = VELOS[vel][0] * lado, cerca = !['sol', 'galaxia'].includes(E.cam.id) && E.cam.d < 0.3; const b = TODOS[E.cam.id], tope = S.mirador?.libre ? 1 / 24 : b?.baja && E.cam.d < b.semieje * 6 ? b.baja / 1440 / 24 : cerca ? 1 : Infinity; S.v = abs(k) > tope ? tope * lado : k; dicho = '' }
function tiempo(op) {
  const { S } = E
  if (V.id && op === 'pausa') return actua('pausa')
  if (V.id) { V.sal(); if (arriba()?.v === 'suceso') { pila.pop(); pinta() } }
  // Lo que se toca manda sobre un viaje de fechas que todavía no termina.
  const iba = V.saltando; V.para(); prestada = false; if (S.mirador?.libre) noche = false
  if (op === 'pausa') { S.anda = iba ? false : !S.anda; vivoAl = false } else if (op === 'hoy') { const b = TODOS[S.foco]; if (b && fuera(b)) { const n = Fi.nombreDe(b.id); avisa(b.clase === 'nave' ? `${n} ya no viaja hoy. Escoge otro mundo o abre su ficha para ver dónde terminó.` : `${n} ya no se ve hoy.`, 6); escalaN = 'interior'; S.activas = new Set(); E.vuela('sol'); hasta(0) } vel = 0; lado = 1; V.ir(ahora(), () => { vivoAl = true; S.anda = true; velocidad() }) }
  else { const d = op === 'adelante' ? 1 : -1; S.anda = true; vivoAl = false; if (lado === d) vel = min(VELOS.length - 1, vel + 1); else if (vel > 1) vel--; else { lado = d; vel = 1 } S1.toca(1, 0.04) }
  velocidad(); E.toca(1); pintaFecha()
}
// ---------- las fichas ----------
function pinta(quieta) {
  const x = arriba(), f = $('ficha'), j = E.S.j; let h = ''
  document.body.dataset.v = x?.v ?? ''; document.body.classList.toggle('conFicha', !!x)
  if (x?.v === 'ficha') h = Fi.mundo(x.id, j, pila.length > 1, E.S.capas.bruma, E.conFoto(x.id))
  else if (x?.v === 'escala') h = Fi.tema(x.id)
  else if (x?.v === 'suceso') h = Fi.suceso(x.id, V, pila.length > 1)
  else if (x?.v === 'sucesos') h = Fi.sucesos(tipo, hoy)
  else if (x?.v === 'mundos') h = Fi.buscador()
  else if (x?.v === 'naves') h = Fi.naves(j)
  else if (x?.v === 'cielo') h = Fi.cielo(ciudad, seVe(), cualHora(), arribaDe(), E.S.figura, horaDe(), hora(j, zona()))
  else if (x?.v === 'experimentos') h = Fi.experimentos(E.S.verdad)
  else if (x?.v === 'roca') h = Fi.roca(tam, blanco, salio)
  document.body.classList.toggle('igual', ['ficha', 'escala', 'suceso'].includes(x?.v)); f.hidden = !x; if (x) { const y = quieta ? f.scrollTop : 0; repinta(f, () => (f.innerHTML = h)); f.scrollTop = y; if (!quieta && !dedo()) f.querySelector('h2')?.focus({ preventScroll: true }) }
  if (!quieta) baja = x?.v === 'suceso' || x?.v === 'cielo' ? 1 : 0
  cabeza(); lugar(); encuadra(); marca()
}
// El centro de la vista se corre para que la ficha no tape el mundo.
function encuadra() {
  const f = $('ficha'), an = angosto(); document.body.classList.toggle('angosto', an); document.body.classList.toggle('acostado', !an && innerHeight <= 480); f.dataset.alto = ['medio', 'asoma', 'alto'][baja]
  // Durante el cruce con el mapa, la Tierra va justo al centro: ahí la pone la otra sala.
  if (document.body.classList.contains('cruza')) return E?.estorba(0, 0)
  // En el celular, la tarjeta del recorrido también ocupa lugar: lo que se mira se corre a lo que queda libre.
  if (f.hidden) { const g = G.paso >= 0; return E?.estorba(g && document.body.matches('.acostado') ? -206 : 0, an ? (g && innerHeight < 640 ? 84 : 40) : 0) }
  if (an) E?.estorba(0, min(innerHeight * 0.26, ({ 0: innerHeight * 0.46, 1: 210, 2: innerHeight * 0.8 }[baja] ?? 0) / 2 - 20)); else E?.estorba(-min(f.offsetWidth, innerWidth * 0.4) / 2, 0)
}
// Lejos de hoy, el letrero lo dice.
const asi = () => { const d = E.S.j - ahora(); return abs(d) < 1 / 48 ? 'Así están los planetas en este momento' : abs(d) < 0.8 ? 'Así están los planetas este día' : d < 0 ? 'Así estaban los planetas ese día' : 'Así estarán los planetas ese día' }
function lugar() {
  const x = arriba(), id = E?.S.foco, t = $('titulo'), c = $('ceja')
  if (E?.S.mirador && !V.id) { t.textContent = 'El cielo'; c.textContent = 'Desde ' + CIUDADES.find((y) => y[0] === ciudad)[1]; return }
  t.textContent = id === 'sol' || id === 'galaxia' ? (TEMAS[escalaN]?.nombre ?? 'El Sistema Solar') : Fi.nombreDe(id ?? 'sol'); ceja()
}
// Se revisa cada vez que cambia la fecha: «en este momento» solo se dice cuando es cierto.
function ceja() {
  const id = E?.S.foco, sol = id === 'sol' || id === 'galaxia'; if (!E || (E.S.mirador && !V.id)) return
  const t = sol ? (TEMAS[escalaN]?.tipo ?? (E.S.verdad ? 'Con su tamaño verdadero' : asi())) : arriba()?.v === 'suceso' ? '' : Fi.tipoDe(id), c = $('ceja'); if (c.textContent !== t) c.textContent = t
}
function abre(v, id, encima) {
  pop = ''; mando(); clearTimeout(tiraT); recuerda()
  if (!encima) pila.length = 0
  else if (arriba()?.v === v) pila.pop()
  pila.push({ v, id }); pinta(); S1.toca(1, 0.035)
}
// Al volver, una lista queda en el renglón donde se dejó.
const recuerda = () => { const x = arriba(); if (x) x.sube = $('ficha').scrollTop }
function cierraUna() { pop ? ((pop = ''), mando(), marca()) : pila.length && hasta(pila.length - 1) }
function hasta(n) {
  const era = arriba(), dentro = $('ficha').contains(document.activeElement); while (pila.length > n) pila.pop()
  const x = arriba(), b = x?.v === 'ficha' && TODOS[x.id]
  // Lo que queda arriba debe ser lo que se ve: el suceso vuelve a correr y la ficha lleva de nuevo a su mundo.
  if (x?.v === 'suceso' && x !== era && V.id !== x.id) { vivoAl = false; vel = 0; escalaN = 'interior'; V.ve(x.id) }
  else if (era?.v === 'suceso' && x?.v !== 'suceso') { if (x?.v === 'ficha') foco(x.id, { sin: true }); else { V.sal(); aHoy() } }
  // Los experimentos de la luz y de la tormenta también son un viaje: terminan al cerrarlos.
  else if (['luz', 'tormenta'].includes(V.clave)) { V.sal(); aHoy(); sinAviso() }
  // Una nave que ya terminó prestó su fecha: al dejarla se vuelve a hoy.
  else if (prestada && era?.v === 'ficha' && !b) { if (fuera(TODOS[E.S.foco] ?? {})) { E.S.activas = new Set(); E.vuela('sol') } aHoy() }
  else if (era?.v === 'ficha' && b && era.id !== x.id && E.S.foco !== x.id) foco(x.id, { sin: true })
  if (era?.v === 'cielo' && x?.v !== 'cielo') saleCielo()
  if (x?.v === 'roca' && x !== era && E.S.foco !== blanco) { E.S.activas = new Set(); E.vuela(blanco) }
  if (era?.v === 'roca') { sinAviso(); clearTimeout(tiraT); const iba = V.id; V.sal(); elige = false; if (iba || !E.S.anda) aHoy() }
  pinta(); if (x?.sube) $('ficha').scrollTop = x.sube
  // Con el teclado se sigue desde el botón que abrió lo que se cerró.
  if (dentro && !pila.length) (document.querySelector(`#nav [data-ir="abre:${era?.v}"], #riel [data-ir="foco:${era?.id}"]`) ?? $('nav').querySelector('button')).focus({ preventScroll: true })
}
// Se regresa a este momento: arriba dice «así están los planetas» y debe ser cierto.
function aHoy() { prestada = false; vel = 0; lado = 1; V.ir(ahora(), () => { vivoAl = true; E.S.anda = true; velocidad(); if (arriba()?.v === 'naves') pinta(true) }) }
function sigueVivo() { const { S } = E; vel = 0; lado = 1; vivoAl = abs(S.j - ahora()) < 0.02; S.anda = true; velocidad() }
// ---------- ir a un lugar ----------
let prestada = false, tiraT = 0, turno = 0
const fuera = (b) => ahora() < b.desde || ahora() > b.hasta
function foco(id, o = {}) {
  sinAviso(); clearTimeout(tiraT); turno++; const iba = V.id; if (iba) V.sal(true); if (E.S.mirador) saleCielo()
  if (!TODOS[id]) { if (id === 'curiosity' || id === 'perseverance') { if (iba) { if (!o.sin) abre('ficha', id, true); prestada = false; vel = 0; lado = 1; return V.ir(ahora(), () => { vivoAl = E.S.anda = true; foco(id, { sin: true }); velocidad() }) } const l = LUGARES.find((x) => x[4] === 'ficha:' + id); mira(l[0], l[1], l[2], l[3]); if (!o.sin) abre('ficha', id, ['mundos', 'naves'].includes(pila[0]?.v)); return } return }
  const b = TODOS[id]
  if (b.desde > E.S.j || b.hasta < E.S.j) {
    const antes = b.desde > E.S.j, j = antes ? min(b.desde + 1, (b.desde + b.hasta) / 2 || b.desde + 1) : max(b.hasta - 1, (b.desde + b.hasta) / 2 || b.hasta - 1)
    if (fuera(b)) { prestada = true; vivoAl = false; avisa(`El reloj va al ${fechaL(j)}, cuando ${Fi.nombreDe(id)} todavía ${b.clase === 'nave' ? 'viajaba' : 'se veía'}. Al cerrar regresas a hoy.`, 7); V.ir(j, null, true) } else aHoy()
  } else if ((prestada || iba) && !fuera(b)) aHoy()
  else if (iba) { prestada = E.S.anda = true; vivoAl = false }
  if (id === 'sol') o = { d: b.radio * 5.4, al: 0.12, ...o }
  escalaN = 'interior'; E.S.activas = new Set([id]); E.S.pin = null; E.vuela(id, o); velocidad(); setTimeout(velocidad, 50)
  if (!o.sin) abre('ficha', id, ['mundos', 'naves', 'suceso', 'sucesos'].includes(arriba()?.v) || pila.length > 1)
}
// Si en ese lugar es de noche, el reloj avanza hasta media mañana: a oscuras no se vería nada.
const altoSol = (id, la, lo, j) => { const v = ejes(id, j), G = PI / 180, p = [Math.cos(la * G) * Math.cos(lo * G), Math.cos(la * G) * Math.sin(lo * G), Math.sin(la * G)], s = uno(donde(id, j).map((x) => -x)); return [0, 1, 2].reduce((n, k) => n + (v[0][k] * p[0] + v[1][k] * p[1] + v[2][k] * p[2]) * s[k], 0) }
// ¿Su planeta le tapa el Sol a esta luna en esa fecha?
function tapada(id, j) { const m = TODOS[id].madre; if (!m) return false; const p = donde(id, j), q = resta(p, donde(m, j)), l = largo(p), s = punt(q, p) / l; return s > 0 && largo(q) ** 2 - s * s < TODOS[m].radio ** 2 }
function mira(id, la, lo, nombre, listo) {
  const { S } = E, alto = altoSol(id, la, lo, S.j), yo = ++turno
  if (!listo && (alto < 0.28 || tapada(id, S.j))) {
    // Se busca de poco en poco, según lo que tarda en girar, hasta que el Sol esté alto o empiece a bajar.
    const A = ejes(id, S.j)[0], B = ejes(id, S.j + 1e-3)[0], gira = (2 * PI) / (Math.acos(Math.min(1, punt(A, B))) / 1e-3)
    let j = null, mejor = tapada(id, S.j) ? 0.16 : Math.max(0.16, alto + 0.1); for (let k = 1; k <= 700; k++) { const x = S.j + (gira * k) / 200, a = tapada(id, x) ? -1 : altoSol(id, la, lo, x); if (a > mejor) { mejor = a; j = x } if (mejor > 0.5 || (j && a < mejor - 0.03)) break }
    if (j) { avisa('Ahí está oscuro: el reloj avanza hasta que le dé el Sol. Con «Hoy» regresas.', 5); vivoAl = false; vel = 0; V.ir(j, () => { S.jg = S.j; S.anda = true; if (yo === turno) mira(id, la, lo, nombre, true); velocidad(); pintaFecha() }, true); return }
    if (alto < -0.05) avisa('Ahí es la noche larga del polo: el Sol tarda años en volver a salir.', 6)
  }
  vuelaA(id, la, lo, nombre)
}
function vuelaA(id, la, lo, nombre) { const v = ejes(id, E.S.jg), G = PI / 180, p = [Math.cos(la * G) * Math.cos(lo * G), Math.cos(la * G) * Math.sin(lo * G), Math.sin(la * G)], w = [0, 1, 2].map((k) => v[0][k] * p[0] + v[1][k] * p[1] + v[2][k] * p[2]); E.vuela(id, { d: TODOS[id].radio * 2.6, al: asin(w[2]) * 0.96, az: atan2(w[1], w[0]) - E.base(id) }); if (nombre) E.S.pin = [id, la, lo, nombre] }
function escala(k) {
  sinAviso(); turno++; escalaN = k; E.S.verBurbuja = k === 'burbuja'; if (V.id) { V.sal(true); aHoy() } if (E.S.mirador) saleCielo(); E.S.activas = new Set(); E.S.pin = null
  const alto = innerWidth / innerHeight < 0.8 ? 1.5 : 1
  if (k === 'galaxia') E.vuela('galaxia'); else E.vuela('sol', { d: { interior: 3.1, planetas: 64 }[k] * alto || TEMAS[k].d * alto, al: TEMAS[k]?.al ?? (k === 'planetas' ? 0.62 : 0.45) })
  pop = ''; mando(); if (TEMAS[k]) abre('escala', k); else { pila.length = 0; pinta() }
}
// ---------- el cielo desde una ciudad ----------
let antesC = null
function enCielo() { const [, , la, lo] = CIUDADES.find((x) => x[0] === ciudad); return { la, lo } }
const zona = () => (E.S.mirador?.libre ? CIUDADES.find((x) => x[0] === ciudad)[4] : V?.id ? delSuceso(V.id)?.zona : undefined)
const cualHora = () => (vivoAl ? 'ahora' : noche ? 'noche' : ''), horaDe = () => { const j = E.S.j, h = (j - aLas(0, zona(), j)) * 24; return Math.round(max(0, min(23.75, h)) * 4) / 4 }
// La lista del cielo cambia con la hora: se escribe otra vez cada diez minutos de los de allá.
let jCielo = 0, tCielo = 0
function pintaCielo(ya) {
  const t = performance.now(), j = E.S.j; if (arriba()?.v !== 'cielo' || !$('seVe') || V.saltando || (!ya && (abs(j - jCielo) < 10 / 1440 || t - tCielo < 240))) return; jCielo = j; tCielo = t
  repinta($('seVe'), () => ($('seVe').innerHTML = seVe())); const c = Fi.constelaciones(arribaDe(), E.S.figura); if ($('arribaC').dataset.t !== c) { $('arribaC').dataset.t = c; repinta($('arribaC'), () => ($('arribaC').innerHTML = c)) }
  const d = hora(j, zona()), h = $('horaC'); $('horaT').textContent = d; h.setAttribute('aria-valuetext', d); if (document.activeElement !== h || !h.dataset.mano) h.value = horaDe()
  for (const b of $('ficha').querySelectorAll('[data-ir^="cielo:"]')) b.setAttribute('aria-pressed', b.dataset.ir === 'cielo:' + cualHora())
}
// Al llegar se mira hacia la constelación más llamativa que esté a buena altura.
function miraAlgo() { const m = E.S.mirador; if (!m?.libre || m.a) return; const alto = arribaDe(), n = ['Orión', 'Escorpión', 'Cruz del Sur', 'Cisne', 'Leo', 'Sagitario', 'Osa Mayor', 'Tauro', 'Casiopea', 'Pegaso'].find((x) => alto.includes(x)); if (n) { m.a = E.datos.figuras.find((f) => f.n === n).centro; E.toca(3) } }
function entraCielo() {
  const { S } = E; if (V.id) V.sal(true); if (!S.mirador) antesC = S.foco
  S.mirador = { en: 'tierra', ...enCielo(), az: 170 * PI / 180, h: 0.42, fov: 68, fovM: 68, libre: true }; S.pin = null; velocidad(); E.toca(3)
  // De día no se ven las estrellas: se empieza con la noche que viene y se dice.
  if (!noche && altura('sol', ahora()).h > -8) { noche = true; avisa('Ahorita es de día. Así se verá hoy a las 9 de la noche.', 6) }
  ponHora()
}
function ponHora() { vivoAl = false; if (noche) { V.ir(aLas(21, zona(), ahora()), () => { vivoAl = false; vel = 0; velocidad(); E.S.anda = true; miraAlgo(); pinta(true) }, true) } else V.ir(ahora(), () => { vivoAl = true; E.S.anda = true; vel = 0; velocidad(); miraAlgo(); pinta(true) }, true) }
function saleCielo() { const { S } = E; if (!S.mirador) return; sinAviso(); S.figura = null; S.mirador = null; S.luz = 1; const id = antesC && antesC !== 'galaxia' ? antesC : 'tierra'; E.en('tierra', { d: TODOS.tierra.radio * 1.4 }); E.vuela(id === 'sol' ? 'sol' : id); antesC = null; noche = false; if (abs(E.S.j - ahora()) < 1.6) aHoy() }
function altura(id, j) { const { la, lo } = enCielo(), G = PI / 180, M = ejes('tierra', j), p = [Math.cos(la * G) * Math.cos(lo * G), Math.cos(la * G) * Math.sin(lo * G), Math.sin(la * G)], arr = [0, 1, 2].map((k) => M[0][k] * p[0] + M[1][k] * p[1] + M[2][k] * p[2]), yo = donde('tierra', j).map((x, k) => x + arr[k] * TODOS.tierra.radio), d = uno(resta(donde(id, j), yo)), nor = uno(resta(M[2], arr.map((x) => x * punt(M[2], arr)))), est = [nor[1] * arr[2] - nor[2] * arr[1], nor[2] * arr[0] - nor[0] * arr[2], nor[0] * arr[1] - nor[1] * arr[0]]; return { h: asin(punt(d, arr)) / G, az: (atan2(punt(d, est), punt(d, nor)) / G + 360) % 360, d } }
// Las constelaciones que están altas y con el cielo ya oscuro.
function arribaDe() { const { la, lo } = enCielo(), j = E.S.j, G = PI / 180; if (altura('sol', j).h > -8) return []; const M = ejes('tierra', j), p = [Math.cos(la * G) * Math.cos(lo * G), Math.cos(la * G) * Math.sin(lo * G), Math.sin(la * G)], arr = [0, 1, 2].map((k) => M[0][k] * p[0] + M[1][k] * p[1] + M[2][k] * p[2]); return E.datos.figuras.map((f) => [f.n, punt(f.centro, arr)]).filter((x) => x[1] > 0.42).sort((x, y) => y[1] - x[1]).slice(0, 9).map((x) => x[0]) }
const RUMBOS = ['norte', 'noreste', 'este', 'sureste', 'sur', 'suroeste', 'oeste', 'noroeste']
function seVe() {
  const j = E.S.j, sol = altura('sol', j), l = []
  for (const id of ['luna', 'mercurio', 'venus', 'marte', 'jupiter', 'saturno']) { const a = altura(id, j); if (a.h > 4) l.push({ id, n: Fi.nombreDe(id), h: a.h, t: `${a.h > 60 ? 'Muy alto' : a.h > 28 ? 'A media altura' : 'Cerca del horizonte'}, hacia el ${RUMBOS[Math.round(a.az / 45) % 8]}${sol.h > -4 && id !== 'luna' ? '. La luz del día lo tapa' : ''}` }) }
  l.sort((a, b) => b.h - a.h); if (sol.h > -1) l.unshift({ id: 'sol', n: 'El Sol', t: 'Nunca lo mires de frente ni con telescopio' })
  return l.map(Fi.cieloFila).join('') || '<li class="nota">Ahora no hay planetas sobre el horizonte. Prueba otra hora.</li>'
}
// ---------- experimentos ----------
function experimento(k) {
  const { S } = E, an = angosto(); clearTimeout(tiraT); sinAviso()
  if (k !== 'tamano') { escalaN = 'interior'; S.verBurbuja = false } if (an && (k === 'luz' || k === 'tormenta')) { baja = 1; encuadra() }
  if (k === 'luz') { if (V.id) V.sal(true); V.pone({ actos: [{ foco: 'sol', d: an ? 6 : 3.6, al: 0.85, de: 0, a: 0.35, dura: 14, p: 1 }, { foco: 'sol', d: an ? 150 : 100, al: 0.7, de: 0.35, a: 5.2, dura: 20, p: 1 }], efectos: [['onda', { t: 0 }]] }, 'luz') }
  if (k === 'tormenta') { if (V.id) V.sal(true); V.pone({ actos: [{ foco: 'sol', d: an ? 4.4 : 2.7, al: 0.8, de: -0.3, a: 41, dura: 15, p: 1, viento: 1.5 }, { foco: 'tierra', r: 4.2, az: 2.28, al: 0.62, de: 40, a: 56, dura: 13, p: 1, tenue: 0.05 }], nubes: [{ t: 0, hacia: 'tierra', v: 1100, k: 1.7 }], efectos: [['llamarada', { t: 0, fuerza: 1.4 }], ['aurora', { t: 41, fuerza: 1.1 }]] }, 'tormenta') }
  if (k === 'tamano') { S.verdad = !S.verdad; if (V.id) { V.sal(true); aHoy() } if (S.mirador) saleCielo(); turno++; escalaN = 'planetas'; S.verBurbuja = false; S.pin = null; S.activas = new Set(); E.vuela('sol', { d: 64 * (innerWidth / innerHeight < 0.8 ? 1.5 : 1), al: 0.62 }); mando(); pinta(true); if (an) { baja = 1; encuadra() } avisa(S.verdad ? 'Así de vacío está el espacio. Hasta Júpiter es apenas un punto.' : 'Los mundos se ven otra vez más grandes de lo que son.', 6) }
  if (k === 'roca') { salio = null; elige = true; if (V.id) V.sal(true); abre('roca', '', true); S.activas = new Set(); E.vuela(blanco); avisa('Toca dónde quieres que caiga.', 4) }
}
const DICE = { luz: 'La luz tarda 8 minutos y 20 segundos en llegar a la Tierra, y más de 4 horas en llegar a Neptuno.', tormenta: 'Una nube así tarda casi dos días en llegar. El escudo magnético de la Tierra la desvía y se encienden las auroras.' }
function tira(la, lo) {
  const an = angosto(), m = Fi.ROCAS[tam][0]; if (an) { baja = 1; encuadra() }
  if (la === undefined) { const c = E.sobre(blanco, innerWidth / 2 + (angosto() ? 0 : -$('ficha').offsetWidth / 2), innerHeight / 2 - (angosto() ? innerHeight * 0.2 : 0)) ?? { la: 20, lo: -100 }; la = c.la + 6 - Math.random() * 12; lo = c.lo + 12 - Math.random() * 24
    // De noche no se vería qué pasa: si ahí está oscuro, cae donde es de día.
    const j = V.destino ?? E.S.j, M = ejes(blanco, j), s = uno(donde(blanco, j).map((v) => -v)), G = PI / 180, sla = asin(punt(M[2], s)) / G, slo = atan2(punt(M[1], s), punt(M[0], s)) / G
    if (Math.sin(la * G) * Math.sin(sla * G) + Math.cos(la * G) * Math.cos(sla * G) * Math.cos((lo - slo) * G) < 0.3) { la = max(-40, min(40, sla + 20 - Math.random() * 10)); lo = slo + 18 + Math.random() * 14 }
  }
  const r = calculaRoca(m, blanco), f = max(0.35, min(2.6, 0.45 + Math.log10(max(1, m)) * 0.55)); salio = null; vel = 0; vivoAl = false
  V.pone({ quieta: true, actos: [{ foco: blanco, r: 2.5, sobre: an || innerHeight <= 480 ? [la - 2, lo + 4] : [la - 8, lo + 10], de: -0.05, a: r.crater ? 0.7 + f * 0.5 : 0.25, dura: 11, p: 1.25 }], efectos: [r.crater ? ['choque', { en: blanco, la, lo, fuerza: f * 0.62, dura: 14 + f * 14, t: 0, mancha: { r: blanco === 'luna' ? max(0.012, r.ancho / 1737400 * 0.3) : m < 400 ? 0.022 : m < 2000 ? 0.05 : 0.22, tono: blanco === 'luna' ? [0.05, 0.045, 0.04] : [0.035, 0.024, 0.018], calor: blanco === 'luna' ? 0.5 : min(1.3, 0.4 + f * 0.35), polvo: blanco === 'tierra' && m > 5000 ? 0.9 : 0 } }] : ['bolido', { en: blanco, la, lo, fuerza: f, rumbo: Math.random() * 6, t: 0 }]] }, 'roca')
  // El resultado se cuenta cuando ya cayó: el golpe va a la mitad del acto, y el acto espera a la cámara.
  clearTimeout(tiraT); const cuenta = () => { if (arriba()?.v !== 'roca' || V.clave !== 'roca') return; if (!calma && V.avance < 0.68) return void (tiraT = setTimeout(cuenta, 200)); salio = r; pinta(true); if (an) { baja = 0; encuadra() } $('ficha').querySelector('.res')?.scrollIntoView({ block: 'nearest', behavior: calma ? 'auto' : 'smooth' }) }; tiraT = setTimeout(cuenta, calma ? 0 : 1500)
}
// ---------- avisos ----------
let av = 0; const sinAviso = () => $('aviso').classList.remove('ve')
function avisa(t, seg = 5) { const a = $('aviso'); a.textContent = t; a.classList.add('ve'); clearTimeout(av); av = setTimeout(() => a.classList.remove('ve'), seg * 1000) }

// ---------- órdenes ----------
function actua(cmd) {
  const i = cmd.indexOf(':'), op = i < 0 ? cmd : cmd.slice(0, i), a = i < 0 ? '' : cmd.slice(i + 1), { S } = E
  if (op !== 'pop' && op !== 'capa' && pop) { pop = ''; mando() }
  if (op === 'abre') { if (pila[0]?.v === a && pila.length === 1) return hasta(0); if (arriba()?.v === 'cielo') saleCielo(); if (V.id) { V.sal(); aHoy(); sinAviso() } else if (prestada) { E.vuela('sol'); aHoy() } abre(a); if (a === 'cielo') entraCielo() }
  else if (op === 'foco') foco(a)
  else if (op === 'lugar') { const [id, la, lo] = a.split(','), l = LUGARES.find((x) => x[0] === id && +la === x[1] && +lo === x[2]); if (l?.[4] && !(arriba()?.id === id)) return actua(l[4]); mira(id, +la, +lo, l?.[3]); if (arriba()?.id !== id) abre('ficha', id, true) }
  else if (op === 'ficha') foco(a)
  else if (op === 'escala') escala(a)
  else if (op === 'suceso') suceso(a)
  else if (op === 'dia') { vivoAl = false; vel = 0; const b = TODOS[arriba()?.id]; prestada = !!b && b.clase === 'nave' && fuera(b); const j = jd(Date.parse(a + 'T12:00:00Z')); V.ir(b ? Math.max((b.desde ?? -Infinity) + 0.02, Math.min((b.hasta ?? Infinity) - 0.02, j)) : j, () => { S.anda = true; vel = 1; lado = 1; velocidad(); pinta(true) }) }
  else if (op === 'tipo') { tipo = a; pinta(true) }
  else if (op === 'cierra') hasta(0)
  else if (op === 'atras') hasta(pila.length - 1)
  else if (op === 'asa') { baja = (baja + 1) % 3; encuadra() }
  else if (op === 'pausa') { if (V.fin) V.repite(); else V.sigue(V.pausa); cinta(true) }
  else if (op === 'sigue') { const l = SUCESOS.map((s) => s.id), k = l.indexOf(arriba()?.id); suceso(l[(k + 1) % l.length]) }
  else if (op === 'tiempo') tiempo(a)
  else if (op === 'zoom') { E.acerca(a === 'mas' ? 0.62 : 1.6) }
  else if (op === 'pop') { pop = pop === a ? '' : a; mando(); marca() }
  else if (op === 'bruma') { S.capas.bruma = !S.capas.bruma; if (!S.capas.bruma && !E.conFoto('titan')) { avisa('Trayendo el mapa de la Cassini…', 3); if (pedidos.titan) pedidos.titan.espera = 0 } E.rehace('titan'); pinta(true) }
  else if (op === 'capa') { if (a === 'verdad') { S.verdad = !S.verdad; ceja(); if (arriba()?.v === 'experimentos') pinta(true) } else S.capas[a] = !S.capas[a]; mando(); E.toca(1) }
  else if (op === 'sonido') { S1.alterna() }
  else if (op === 'cielo') { noche = a === 'noche'; ponHora(); pinta(true) }
  else if (op === 'apunta') { if (S.mirador) { S.mirador.a = a; S.mirador.fovM = { luna: 1.3, sol: 1.3, jupiter: 0.034, saturno: 0.03, venus: 0.024, marte: 0.016, mercurio: 0.016 }[a] ?? 2; E.toca(3); avisa('Como por un telescopio. Aléjate para volver a ver el cielo.', 5) } }
  else if (op === 'figura') { const f = E.datos.figuras.find((x) => x.n === a); if (S.mirador && f) { S.figura = S.figura === a ? null : a; if (S.figura) { S.mirador.a = f.centro; S.mirador.fovM = 58 } E.toca(3); pinta(true) } }
  else if (op === 'mapa') alMapa()
  else if (op === 'exp') experimento(a)
  else if (op === 'blanco') { clearTimeout(tiraT); if (V.id) V.sal(true); blanco = a; salio = null; pinta(true); E.vuela(a) }
  else if (op === 'tira') tira()
  else if (op === 'empieza') saltaEntrada()
  else if (op === 'guia') G.abre()
}
function suceso(id) {
  if (!SUCESOS.some((s) => s.id === id)) return
  if (E.S.mirador?.libre) saleCielo()
  sinAviso(); recuerda(); vivoAl = prestada = false; vel = 0; escalaN = 'interior'; E.S.verBurbuja = false
  const lista = pila[0]?.v === 'sucesos' || pila[0]?.v === 'mundos' ? pila[0] : null, deFicha = arriba()?.v === 'ficha' ? arriba() : null
  pila.length = 0; if (deFicha) pila.push(deFicha); else if (lista) pila.push(lista)
  pila.push({ v: 'suceso', id }); V.ve(id); pinta(); S1.toca(2, 0.05)
}
let cintaT = ''
function cinta(ya) { const b = document.querySelector('[data-ir="pausa"]'), a = $('avance'); if (a) a.value = V.avance; const k = `${V.fin}${V.pausa}`; if (b && (k !== cintaT || ya)) { cintaT = k; b.innerHTML = Fi.botonPausa(V.fin, V.pausa) } }

// ---------- la guía ----------
// El recorrido está en guia.js; aquí, lo que la sala hace para él.
let toco = 0
// La vista de llegada: nada abierto, la fecha de hoy y los planetas cercanos al frente.
function deInicio() {
  const { S } = E, c = cercaDelSol(); if (entrando) { saltaEntrada(); G.noInvita() } tipo = ''; if (pop) { pop = ''; mando() }
  if (pila.length) hasta(0); else if (V.id) V.sal(); if (S.verdad) S.verdad = false; if (!vivoAl || vel || !S.anda) aHoy()
  turno++; escalaN = 'interior'; S.verBurbuja = false; S.activas = new Set(); S.pin = null
  const [id, d] = E.vuelo ? [E.vuelo.id, E.vuelo.w1] : [E.cam.id, E.cam.dM]; if (id !== 'sol' || abs(Math.log(d / c.d)) > 0.25) E.vuela('sol', { ...c, dur: 2 })
  velocidad(); lugar(); marca()
}
const G = recorrido({
  ruta: (id) => (id === 'museo' ? portal : sala(id)), pdf: portal.replace('index.html', ''), calla: () => S1.corta(), cambia: () => { encuadra(); marca() }, inicio: deInicio,
  puede: () => !!E && !entrando && !yendo && !pila.length && !pop && !E.vuelo && !V.id && !V.saltando && vel === 0 && performance.now() - toco > 2500,
  haz: (o) => actua(o), manos: () => E.manos, arriba: () => arriba() ?? {}, vel: () => vel, foco: () => E.S.foco, cielo: () => !!E.S.mirador?.libre,
  // Sin los nombres no se puede tocar «Estás aquí».
  nombres() { if (!E.S.capas.nombres) { E.S.capas.nombres = true; mando() } },
})

// ---------- la dirección ----------
const direccion = () => { const x = arriba(); return !x ? '' : x.v === 'ficha' ? x.id : x.v === 'suceso' ? 'suceso/' + x.id : x.v === 'escala' ? x.id : x.v === 'cielo' ? 'cielo/' + ciudad : x.v }
// Una dirección mal copiada no rompe nada: se lee tal cual y no lleva a ningún lado.
const legible = (d) => { try { return decodeURIComponent(d) } catch { return d } }
function ve(d) {
  const [a, b] = legible(d).split('/'); if (a === 'guia') return G.abre()
  if (E.S.mirador && a !== 'cielo') saleCielo()
  if (!a) return hasta(0)
  if (a === 'suceso') return suceso(b)
  const hay = (o, k = a) => Object.hasOwn(o, k), seccion = NAV.some((x) => x[0] === a); if ((V.id || arriba()?.v === 'cielo') && (seccion || a === 'roca' || a === 'fecha')) { V.sal(true); pila.length = 0; pinta() }
  if (a === 'cielo') { if (CIUDADES.some((x) => x[0] === b)) ciudad = b; abre('cielo'); return entraCielo() }
  // El 31 de febrero se vuelve 3 de marzo si nadie lo revisa: solo vale una fecha que se lea igual de vuelta.
  if (a === 'fecha') { const t = Date.parse(b + 'T12:00:00Z'); if (!/^\d{4}-\d\d-\d\d$/.test(b) || !isFinite(t) || new Date(t).toISOString().slice(0, 10) !== b) return; vivoAl = false; vel = 1; return V.ir(jd(t), () => { E.S.anda = true; velocidad() }) }
  if (hay(TEMAS) || a === 'planetas') return escala(a)
  if (a === 'roca') { abre('experimentos'); return experimento('roca') }
  if (seccion) return abre(a)
  if (hay(TODOS) || hay(Fi.SONDAS)) return foco(a)
}

// ---------- etiquetas que no son mundos ----------
// En la noche de un mundo no se ve nada: un nombre ahí quedaría flotando en lo negro. La Tierra sí tiene luces.
const conSol = (id, p) => { const c = donde(id, E.S.j); return punt(resta(p, c), c) < largo(resta(p, c)) * largo(c) * 0.04 }
function extras(pon) {
  const { S, cam, base } = E, dg = largo(cam.p); void base
  if (S.afuera > 0.4) { pon('g0', 'Estás aquí', [0, 0, 0], { prio: 9, c: 'lugar aqui', ir: 'escala:interior', dx: 12 }); for (const [n, x, y] of GALAXIA) pon('g' + n, n, enGalaxia(x, y), { prio: 5, c: 'lugar' }); return }
  if (dg > 2e5 && dg < 3e7) for (const v of VECINAS) pon('v' + v[0], v[0], vecina(v), { prio: 6, c: 'lugar' })
  if (dg > 1500) pon('sol2', 'El Sol', [0, 0, 0], { prio: 9, c: 'sol', ir: 'foco:sol' })
  // El rayo de luz contesta cuánto tarda: al alcanzar a cada planeta, su tiempo queda escrito.
  if (V.clave === 'luz') { const t = (S.j - V.j0) * 173.1446, s = E.proyecta([0, 0, 0]); for (const id of PLANETAS) { const p = donde(id, S.j), l = largo(p), q = E.proyecta(p); if (t >= l && q && s && hypot(q.x - s.x, q.y - s.y) > 44) pon('t' + id, tarda(l), p, { prio: 24, c: 'lugar pin', dx: 8, dy: 12 }) } }
  if (S.pin) { const p = enSuelo(E, S.pin[0], S.pin[1], S.pin[2]); if (p) pon('pin', S.pin[3], p, { prio: 30, c: 'lugar pin' }) }
  const f = S.foco, b = TODOS[f]; if (b && cam.d < b.radio * 7.5 && !S.mirador && !V.id) for (const l of LUGARES) if (l[0] === f && l[3] !== S.pin?.[3]) { const p = enSuelo(E, f, l[1], l[2]); if (p && (f === 'tierra' || conSol(f, p))) pon('l' + l[3], l[3], p, { prio: 3, c: 'lugar', ir: l[4] ?? `lugar:${l[0]},${l[1]},${l[2]}`, dx: 5 }) }
  // Constelaciones y estrellas con nombre, si es de noche y están sobre el horizonte.
  if (S.mirador?.fov > 16 && S.noche > 0.4) {
    const m = S.mirador, va = (k, n, d, o) => { if (punt(d, m.arriba) > 0.06) pon(k, n, d.map((x, i) => cam.p[i] + x * 1e-3), o) }
    if (S.capas.figuras) for (const f of E.datos.figuras) va('c' + f.n, f.n, f.centro, { prio: S.figura === f.n ? 12 : 4, c: 'figura' + (S.figura === f.n ? ' una' : ''), dx: -f.n.length * 4, ir: m.libre ? 'figura:' + f.n : '' })
    E.datos.nombres.forEach((s, k) => va('e' + k, s.n, s.d, { prio: 3 - k * 0.02, c: 'estrella', dx: 5 }))
    if (S.radiante && S.t - S.radiante.t < 0.3) va('radio', 'Parecen salir de aquí', S.radiante.d, { prio: 25, c: 'lugar pin', dx: -70 })
  }
  if (S.mirador?.fov > 20) { const m = S.mirador; ['N', 'E', 'S', 'O'].forEach((n, k) => { const az = k * PI / 2; if (!m.norte) return; const es = [m.norte[1] * m.arriba[2] - m.norte[2] * m.arriba[1], m.norte[2] * m.arriba[0] - m.norte[0] * m.arriba[2], m.norte[0] * m.arriba[1] - m.norte[1] * m.arriba[0]]; pon('r' + n, ['Norte', 'Este', 'Sur', 'Oeste'][k], [0, 1, 2].map((i) => cam.p[i] + (m.norte[i] * Math.cos(az) + es[i] * Math.sin(az)) * 1e-3), { prio: 2, c: 'lugar', dx: -16 }) }) }
}
const vecP = {}, vecina = (v) => (vecP[v[0]] ??= ecliptica(v[1], v[2]).map((x) => x * v[3] * 63241.077))
// Estrellas vecinas: luces en su lugar verdadero. La Tierra guarda sus auroras para cuando llega una tormenta.
const fijos = [({ S, luzEn, resta: r, cam, dpr, suave: sv }) => { void sv; const dg = largo(cam.p), k = suave(2e4, 3e5, dg) * suave(4e7, 6e6, dg); if (k > 0 && !S.mirador) { for (const v of VECINAS) luzEn(r(vecina(v), cam.p), (12 + v[5] * 12) * dpr, [...v[4], 1.7 * k], 9); luzEn(r([0, 0, 0], cam.p), 26 * dpr, [1, 0.86, 0.6, 1.9 * k], 9) } }]

// ---------- las tormentas de todos los días ----------
const azar = (n) => { const x = Math.sin(n * 91.7 + 47.3) * 43758.5453; return x - Math.floor(x) }
let dia = NaN
function clima() {
  const { S } = E, d = Math.floor(S.j); if (d === dia) return; dia = d; const l = []
  for (let q = d; q > d - 6; q--) { const media = 0.14 + 2.36 * E.actividad(q).k; let n = 0, p = Math.exp(-media), a = p; const u = azar(q); while (u > a && n < 5) { n++; p *= media / n; a += p } for (let k = 0; k < n; k++) { const w = azar(q * 7 + k); l.push({ j: q + azar(q * 3 + k), az: azar(q * 5 + k) * 2 * PI, v: 280 + 1300 * w ** 3, k: 0.16 + 0.5 * w * w, ancho: 0.32 + 0.3 * w }) } }
  S.fondo = l.sort((a, b) => b.k - a.k).slice(0, 6)
}
// Cuánto tapa la Luna al Sol, visto desde donde está parada la cámara.
function eclipse() {
  const { S, cam } = E, m = S.mirador; if (!m) { S.corona = 1; S.tapado = 0; return }
  const s = resta([0, 0, 0], cam.p), l = resta(donde('luna', S.j), cam.p), a = TODOS.sol.radio / largo(s), b = TODOS.luna.radio / largo(l), d = acos(max(-1, min(1, punt(uno(s), uno(l))))); let f = 0
  if (d < abs(a - b)) f = b >= a ? 1 : (b / a) ** 2; else if (d < a + b) { const x = (d * d + a * a - b * b) / (2 * d * a), y = (d * d + b * b - a * a) / (2 * d * b); f = (a * a * acos(max(-1, min(1, x))) + b * b * acos(max(-1, min(1, y))) - 0.5 * sqrt(max(0, (-d + a + b) * (d + a - b) * (d - a + b) * (d + a + b)))) / (PI * a * a) }
  S.tapado = m.en === 'tierra' ? f : 0; S.corona = m.fov > 12 && f < 0.98 ? 0.15 : suave(0.965, 1, f)
}

// ---------- la entrada ----------
const cercaDelSol = () => ({ d: innerWidth / innerHeight < 0.8 ? 4.6 : 3.1, az: -1.1, al: 0.45 })
// Quien no quiere esperar también llega: el vuelo sale de una vez, o el que ya iba se apura.
function saltaEntrada() {
  if (!entrando) return; entrando = false; document.body.classList.remove('entra'); G.invita(3000)
  const v = E.vuelo; if (!v && E.cam.id === 'galaxia') E.vuela('sol', { ...cercaDelSol(), dur: 3.2 }); else if (v) v.dur = min(v.dur, 2.4 / max(0.02, 1 - v.s))
}
function entra(d) {
  const primera = (() => { try { const x = sessionStorage.getItem('espacio:entro'); sessionStorage.setItem('espacio:entro', 1); return !x } catch { return false } })()
  $('entrada')?.classList.add('sale'); setTimeout(() => $('entrada')?.remove(), 1200)
  const deMapa = /^(?:meridiano|tierra-lejos)(?:\/(-?[\d.]+),(-?[\d.]+))?$/.exec(d); if (deMapa) return sales(+(deMapa[1] ?? 20), +(deMapa[2] ?? -100))
  marca()
  if (d) { E.en('sol', d === 'guia' ? cercaDelSol() : { d: 9, az: -1.1 }); return ve(d) }
  if (!primera || calma) { E.en('sol', cercaDelSol()); G.invita(2600); return E.toca(3) }
  // La primera vez se llega desde fuera de la galaxia.
  entrando = true; document.body.classList.add('entra'); E.en('galaxia'); E.S.luz = 1
  setTimeout(() => { if (entrando) E.vuela('sol', { ...cercaDelSol(), dur: 7.5, luego: saltaEntrada }) }, 2600)
}

// ---------- entre Meridiano y Espacio ----------
// Al llegar, la Tierra ocupa el mismo lugar y el mismo tamaño que el globo del mapa, y de ahí te sales del mundo.
function sales(la, lo) {
  const interior = cercaDelSol(), dice = () => avisa('Ese punto azul es la Tierra. Tócala para volver.', 8), enseña = () => { document.documentElement.classList.remove('cruce'); history.replaceState(history.state, '', location.pathname + location.search); marca() }
  if (calma) { E.en('sol', interior); E.toca(3); enseña(); return dice() }
  const m = E.comoMapa(Math.max(-80, Math.min(80, la)), lo); E.en('tierra', m); E.cam.rol = E.cam.rolM = m.rol; E.S.relleno = E.S.lejosO = 1; E.toca(30); document.body.classList.add('cruza'); E.estorba(0, 0, true)
  // Si el navegador preparó la sala a escondidas, se dibuja a mano hasta que la Tierra queda lista y se espera a que alguien entre.
  const t0 = performance.now(), sal = () => {
    if (document.prerendering) { if (!E.lista('tierra')) { E.camara(0.016); E.dibuja() } return setTimeout(sal, 90) }
    if (!E.lista('tierra') && performance.now() - t0 < 6000) return setTimeout(sal, 50)
    enseña(); setTimeout(() => { E.cam.rolM = 0; cruce = 1; E.vuela('sol', { ...interior, dur: 6.5, luego: dice }) }, 800); setTimeout(() => { document.body.classList.remove('cruza'); encuadra() }, 2700)
  }
  sal()
}
let cruce = 0, yendo = false, empuje = 0, empujeT = 0, anuncio = 0, pedida = ''
// Hacia el mapa: la Tierra se acomoda como el globo de Meridiano y se abre esa sala, sin pantalla de carga.
function alMapa() {
  if (yendo) return; yendo = true; const p = pideMapa(), [la, lo] = p.split('/').pop().split(',').map(Number)
  const va = () => { location.href = p }; if (calma || E.cam.id !== 'tierra') return va()
  if (V.id) V.sal(true); const m = E.comoMapa(la, lo); document.body.classList.add('cruza'); encuadra(); cruce = 2; E.cam.rolM = m.rol; E.vuela('tierra', { ...m, dur: 0.9, fijo: true }); setTimeout(va, 950)
}
// El navegador prepara la sala de al lado solo cuando ya parece que alguien va para allá.
function pideMapa() {
  const c = E.cam.id === 'tierra' && !E.S.mirador ? E.sobre('tierra') : null, p = sala('meridiano', `espacio/${(c?.la ?? 20).toFixed(1)},${(c?.lo ?? -100).toFixed(1)}`)
  if (p !== pedida && !local && HTMLScriptElement.supports?.('speculationrules')) { pedida = p; $('pide')?.remove(); const s = document.createElement('script'); s.type = 'speculationrules'; s.id = 'pide'; s.textContent = JSON.stringify({ prerender: [{ urls: [p], eagerness: 'immediate' }] }); document.head.append(s) }
  return p
}
function tope(id, k) {
  if (id !== 'tierra' || V.id || yendo) return; const t = performance.now(); if (t - empujeT > 1500) empuje = 0; empujeT = t; empuje -= Math.log(k)
  if (empuje > 0.25 && t - anuncio > 9000) { anuncio = t; pideMapa(); avisa('Sigue acercándote y entras al mapa.', 5) }
  if (empuje > 1.5) alMapa()
}
// La luz pareja del mapa se va, o regresa, durante el cruce.
function aclara(dt) { if (!cruce) return; const { S } = E, m = cruce === 1 ? 0 : 1; S.relleno = (S.relleno ?? 0) + (m - (S.relleno ?? 0)) * (1 - Math.exp(-dt * (m ? 5 : 1.1))); S.lejosO = m ? S.relleno : S.relleno ** 0.7; if (!m && S.relleno < 0.005) { S.relleno = S.lejosO = 0; cruce = 0 } }
addEventListener('pageshow', (e) => { if (!e.persisted || !E) return; yendo = false; cruce = 0; empuje = 0; E.S.relleno = E.S.lejosO = 0; E.cam.rol = E.cam.rolM = 0; document.body.classList.remove('cruza'); encuadra(); if (E.cam.id === 'tierra') E.en('tierra'); E.anda(true); E.toca(3) })

// ---------- arranque ----------
const lienzo = $('lienzo'); let ultimoP = 0, sobreN = null
// Los mapas de los mundos van aparte y cada uno se pide al acercarse. Si no llega, se vuelve a pedir, cada vez con más calma.
const pedidos = {}, COMO = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }
// Desde un archivo en memoria la imagen se abre aparte y la pantalla no se detiene. Si el navegador no puede así, se abre como cualquier imagen.
const imagen = async (u) => { try { return await createImageBitmap(await (await fetch(u)).blob(), COMO) } catch { const i = new Image(); i.src = u; await i.decode(); return createImageBitmap(i, COMO) } }
const cuenta = (id) => { const x = arriba(); if (x?.v === 'ficha' && x.id === id) pinta(true) }
function sinFoto(id) { const antes = E.conFoto(id); E.foto(id, null); if (id === 'titan' && !E.S.capas.bruma) { E.S.capas.bruma = true; E.rehace(id); avisa('El mapa de Titán no llegó. Inténtalo otra vez en un momento.', 6) } if (antes !== null) cuenta(id) }
function pideFoto(id) {
  const m = (pedidos[id] ??= { va: false, espera: 0, n: 0 }), tierra = id === 'tierra'; if (m.va || performance.now() < m.espera) return; m.va = true
  const t = document.createElement('script'), falla = () => { m.va = false; t.remove(); m.espera = performance.now() + min(60000, 3000 * 2 ** m.n++); if (!tierra && m.n > 1) sinFoto(id); setTimeout(() => E.toca(1), m.espera - performance.now() + 50) }
  const h = tierra ? globalThis.HUELLA : globalThis.HUELLAM?.[id]; t.src = (tierra ? 'tierra.js' : `mapas/${id}.js`) + (h ? '?v=' + h : ''); t.onerror = falla
  t.onload = async () => { try { const d = tierra ? globalThis.TIERRA : globalThis.MAPAS[id], [color, alto, aro] = await Promise.all([d.color, d.alto, d.aro].map((u) => u && imagen(u))); if (tierra) globalThis.TIERRA = 2; else delete globalThis.MAPAS[id]; E.foto(id, { color, alto, aro, noche: tierra && (await luces(d.ciudades)) }); if (m.n > 1) cuenta(id); for (const x of [color, alto, aro]) x?.close() } catch { falla() } }
  document.head.append(t)
}
// La tarjeta gráfica puede soltar la página un momento, por ejemplo al despertar el equipo. Al volver, la sala se abre donde estaba.
function seFue() { const f = $('falla'); f.querySelector('h2').textContent = 'La imagen se detuvo un momento'; f.querySelector('p').textContent = 'Tu equipo necesitó la tarjeta gráfica para otra cosa. Casi siempre regresa sola en unos segundos.'; f.querySelector('a').outerHTML = '<button type="button" class="pide" id="reabre">Volver a abrir</button>'; $('reabre').onclick = () => location.reload(); f.hidden = false }
function volvio() { let n = 0; try { const [t, k] = JSON.parse(sessionStorage.getItem('espacio:volvio') ?? '[0,0]'); n = Date.now() - t < 60000 ? k : 0; sessionStorage.setItem('espacio:volvio', JSON.stringify([Date.now(), n + 1])) } catch { n = 9 } if (n < 3) location.reload() }
// Sin WebGL 2 se explica qué pasa, en lugar de dejar la pantalla de carga.
function sin3d() { document.documentElement.classList.remove('cruce'); document.body.classList.add('sin3d'); $('entrada')?.remove(); $('falla').hidden = false; for (const id of ['lienzo', 'cabeza', 'mando', 'muelle']) $(id).inert = true }
async function empieza() {
  cabeza(); riel(); reloj()
  const q = new URLSearchParams(location.search), chico = dedo() || innerWidth < 760, nivel = /^[012]$/.test(q.get('nivel')) ? +q.get('nivel') : chico ? ((navigator.hardwareConcurrency || 4) > 5 ? 1 : 0) : 2
  const cielo = await cargaCielo()
  try {
    E = await escena(lienzo, { nivel, quieto: calma, datos: { j: hoy, ...cielo }, al: {
      foco() { lugar(); encuadraRiel() }, mano() { toco = performance.now(); if (entrando) saltaEntrada() },
      foto: pideFoto, mirada: eclipse, falla: seFue, vuelve: volvio, oculto(id) { if (typeof id !== 'string') return; const j = V.destino ?? E.S.j, a = altura(id, j).h; if (a < 1) avisa(altura(id, j + 0.02).h > a ? 'Todavía no sale. Mueve la hora y espéralo.' : 'Ya se metió detrás del horizonte.', 5) },
      toque(e) { toque(e) }, pasa(e) { if (e.pointerType !== 'mouse') return; const id = R.letrero(e.clientX, e.clientY, true) ?? R.cual(e.clientX, e.clientY); if (id !== sobreN) { sobreN = id; lienzo.style.cursor = id || elige ? 'pointer' : '' } },
      zoom(d) {
        const id = E.cam.id, cierra = () => { if (arriba()?.v === 'escala') hasta(0); else lugar() }
        if (id === 'galaxia') { if (d < RG * 0.55) { E.vuela('sol', { d: 9e5, al: 0.5 }); escalaN = 'vecinas'; cierra() } }
        else if (id === 'sol') { if (d > 1.6e9) escala('galaxia'); else if (TEMAS[escalaN] && d < TEMAS[escalaN].d * 0.3) { escalaN = 'interior'; E.S.verBurbuja = false; cierra() } }
        // Muy lejos de un mundo ya se mira todo el Sistema Solar: se cierra su ficha y el nombre del lugar que se señalaba.
        else if (d > 0.6 * max(1, largo(donde(id, E.S.j)))) { E.vuela('sol', { d: max(3.1, d * 1.2) }); E.S.pin = null; escalaN = 'interior'; if (arriba()?.v === 'ficha') hasta(0) }
        velocidad()
      },
      tope,
      antes(dt) { aclara(dt); V.antes(dt); clima(); if (vivoAl && !V.id && !V.saltando && vel === 0 && E.S.anda) E.S.j = ahora(); const fin = TODOS[E.S.foco]?.hasta - 0.01; if (E.S.anda && !V.id && !V.saltando && E.S.j > fin && E.S.j < fin + 0.5) { E.S.j = fin; E.S.anda = false; avisa('Aquí termina su viaje.') } const j = max(2378497, min(2488434, E.S.j)); if (j !== E.S.j) { E.S.j = j; if (E.S.anda) { E.S.anda = vivoAl = false; vel = 0; lado = -lado; velocidad(); avisa('Hasta aquí llegan las cuentas: de 1800 a 2100.', 6) } } },
      despues(dt) { R.pone(dt); const t = performance.now(); if (t - ultimoP > (V.saltando || abs(E.S.v) > 0.5 ? 60 : 200)) { ultimoP = t; pintaFecha(); cinta(); vive(t); pintaCielo() } },
    } })
  } catch (e) { console.warn(e); return sin3d() }
  if (!E) return sin3d()
  V = viaje(E, { cambia() { dicho = ''; if (E) { lugar(); encuadraRiel(); const n = $('notaS'); if (n) n.textContent = V.nota ?? ''; if (V.fin && V.clave && DICE[V.clave]) avisa(DICE[V.clave], 12); if (V.fin && V.clave && V.clave !== 'roca') sigueVivo() } } })
  for (const id in TODOS) TODOS[id].corto = Fi.nombreDe(id)
  E.S.fijos = fijos; R = rotulos(E, $('rotulos'), { extras, toca: actua, evita: ['titulo', 'cuando', 'ceja', 'marca', 'nav', 'ajustes', 'mando', 'pop', 'ficha', 'riel', 'reloj'].map($) })
  const anota = regreso({ donde: direccion, capas: () => pila.length + (pop ? 1 : 0) + G.capas, encima: () => G.capas, sube: () => G.abre(), cierra(n) { if (G.capas) { G.cierra(); if (n >= pila.length + (pop ? 1 : 0)) return } if (pop) { pop = ''; mando() } if (n < pila.length) hasta(n) }, ve, ocupada: () => false })
  // Quien ya abrió algo no necesita que lo inviten.
  marca = () => { if (pila.length || pop) G.noInvita(); anota() }
  mando(); encuadra(); velocidad(); E.anda(true); pintaFecha()
  globalThis.espacio = { E, G, get V() { return V }, get R() { return R }, S1, actua, pila, ve, TODOS, donde, get listo() { return E.listo }, get entrando() { return entrando }, saltaEntrada, sombraEn }
  const d = legible(location.hash.slice(1)), listo = () => { if (E.listo) entra(d); else setTimeout(listo, 60) }; listo()
  document.addEventListener('visibilitychange', () => E.anda(!document.hidden))
  // Si la página quedó ampliada, el pellizco sobre la escena sirve para regresarla a su tamaño.
  globalThis.visualViewport?.addEventListener('resize', () => { lienzo.style.touchAction = visualViewport.scale > 1.01 ? 'auto' : '' })
  addEventListener('resize', () => encuadra())
}
function encuadraRiel() { for (const b of $('riel').children) { const si = b.dataset.ir === 'foco:' + E?.S.foco; b.setAttribute('aria-pressed', si); if (si && angosto()) $('riel').scrollTo({ left: b.offsetLeft - $('riel').clientWidth / 2 + 30, behavior: calma ? 'auto' : 'smooth' }) } }
let vivoT = 0
function vive(t) { if (t - vivoT < 700) return; vivoT = t; const mi = E.S.mirador; document.body.classList.toggle('dia', !!mi && mi.fov > 12 && mi.en === 'tierra' && punt(uno(E.cam.p), mi.arriba) < 0.087); const x = arriba(), v = $('vivo'); if (v && x?.v === 'ficha') { const l = Fi.vivo(x.id, E.S.j).filter((y) => y[1]), d = v.querySelectorAll('dd'); if (d.length !== l.length || v.querySelector('dt')?.textContent !== l[0][0]) v.innerHTML = Fi.filas(l); else l.forEach(([, y], k) => { if (d[k].textContent !== y) d[k].textContent = y }) } if (E.S.foco !== 'sol' && !V.id) velocidad() }
function toque(e) {
  if (entrando) return
  if (pop) { pop = ''; mando(); return marca() }
  if (elige && arriba()?.v === 'roca') { const p = E.sobre(blanco, e.clientX, e.clientY); if (p) return tira(p.la, p.lo) }
  // Con la cámara volando todo se mueve: se abriría algo que no se quiso tocar.
  if (E.vuelo?.s < 0.6 && !E.S.mirador) return
  const l = R.letrero(e.clientX, e.clientY); if (l) return actua(E.S.mirador?.libre ? l.replace('foco:', 'apunta:') : l)
  if (V.id) return
  const id = R.cual(e.clientX, e.clientY, e.pointerType === 'touch'); if (id && id !== E.S.mirador?.en) return E.S.mirador ? actua('apunta:' + id) : (id === arriba()?.id && id === E.S.foco ? null : foco(id))
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-ir]'); if (b && !b.closest('#rotulos')) { e.preventDefault(); actua(b.dataset.ir) } })
document.addEventListener('input', (e) => {
  const t = e.target
  if (t.id === 'busca') $('resultados').innerHTML = Fi.mundos(t.value)
  else if (t.id === 'peso') { $('pesoA').textContent = t.value; $('pesoB').textContent = num((t.value * t.dataset.g) / 9.82, 1) }
  // Mientras el dedo arrastra, el control no se vuelve a escribir: se soltaría.
  else if (t.id === 'tam') { clearTimeout(tiraT); tam = +t.value; salio = null; const g = $('ficha').querySelector('.elige.grande'), n = document.createElement('div'); n.innerHTML = Fi.roca(tam, blanco); const q = n.querySelector('.elige.grande'); g.querySelector('b').textContent = q.querySelector('b').textContent; g.querySelector('small').textContent = q.querySelector('small').textContent; $('ficha').querySelector('.res')?.remove() }
  else if (t.id === 'horaC') { t.dataset.mano = 1; V.para(); vivoAl = noche = false; vel = 0; E.S.anda = true; E.pon(aLas(+t.value, zona(), E.S.j)); velocidad(); pintaCielo(true); dicho = '' }
  else if (t.id === 'anio') { t.dataset.mano = 1; V.para(); prestada = false; if (V.id) { V.sal(); if (arriba()?.v === 'suceso') { pila.pop(); pinta(true) } } vivoAl = false; E.S.anda = false; E.pon(jd(new Date(new Date(ms(E.S.j)).getFullYear(), 0, 1).getTime()) + +t.value); dicho = '' }
})
document.addEventListener('change', (e) => {
  const t = e.target
  if (t.id === 'fecha' && t.value) { if (V.id) hasta(0); vivoAl = prestada = noche = false; vel = 0; V.ir(jd(new Date(t.value).getTime()), () => { E.S.anda = true; velocidad() }) }
  else if (t.id === 'ciudad') {
    // Una hora escogida a mano es la misma en la otra ciudad, y del mismo día.
    const h = !noche && !vivoAl && !V.saltando ? horaDe() : null, f = fechaZ(E.S.j, zona()); ciudad = t.value; guarda.pon('espacio:ciudad', ciudad)
    if (E.S.mirador) { Object.assign(E.S.mirador, enCielo()); if (h === null) ponHora(); else { const j = aLas(h, zona(), E.S.j); E.pon(j + ([0, 1, -1].find((k) => fechaZ(j + k, zona()) === f) ?? 0)) } } pinta(true)
  }
  else if (t.id === 'anio' || t.id === 'horaC') delete t.dataset.mano
})
$('reloj').addEventListener('click', (e) => { const l = e.target.closest('.fecha'); if (!l) return; const f = $('fecha'), d = new Date(ms(E.S.j)); f.value = new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); try { f.showPicker() } catch { f.focus() } })
addEventListener('keydown', (e) => {
  if (!E || e.metaKey || e.ctrlKey || e.altKey) return; toco = performance.now()
  const en = /INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName)
  if (e.key === 'Escape') { if (entrando) return saltaEntrada(); return cierraUna() }
  if (en) return
  if (e.key === '/') { e.preventDefault(); if (arriba()?.v !== 'mundos') actua('abre:mundos'); return $('busca').focus() }
  if (document.activeElement?.closest?.('#ficha') && /Arrow|Page|Home|End/.test(e.key)) return
  const g = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[e.key]
  if (g) { e.preventDefault(); E.gira(...g) } else if (e.key === '+' || e.key === '=') E.acerca(0.8); else if (e.key === '-') E.acerca(1.25)
  else if (e.key === ' ' && !document.activeElement?.closest('button,a')) { e.preventDefault(); actua(V.id ? 'pausa' : 'tiempo:pausa') }
})
// La ficha se sube o se baja con el dedo, desde su cabecera.
let asa = null
const altos = () => [innerHeight * 0.46, 210, innerHeight - 152]
$('ficha').addEventListener('pointerdown', (e) => { if (angosto() && e.target.closest('.tope') && !e.target.closest('.redondo')) asa = { y: e.clientY, h: $('ficha').offsetHeight, id: e.pointerId } })
addEventListener('pointermove', (e) => { if (!asa || e.pointerId !== asa.id) return; const d = asa.y - e.clientY; if (abs(d) > 6 || asa.va) { asa.va = 1; const f = $('ficha'); f.style.transition = 'none'; f.style.height = max(90, min(altos()[2], asa.h + d)) + 'px' } })
const sueltaAsa = (e) => {
  if (!asa || e.pointerId !== asa.id) return; const d = e.clientY - asa.y, h = asa.h - d, f = $('ficha'), va = asa.va; asa = null; f.style.transition = ''; void f.offsetHeight; f.style.height = ''; if (!va || e.type === 'pointercancel') return
  // Un tirón corto basta para pasar a la altura que sigue; si fue largo, se queda en la más cercana.
  const l = altos(), orden = [1, 0, 2], k = orden.indexOf(baja), cerca = orden.reduce((x, y) => (abs(l[y] - h) < abs(l[x] - h) ? y : x)); if (abs(d) < 28) return
  if (d > 0 && baja === 1) return hasta(0)
  baja = cerca !== baja ? cerca : orden[max(0, min(2, k + (d < 0 ? 1 : -1)))]; encuadra()
}
addEventListener('pointerup', sueltaAsa); addEventListener('pointercancel', sueltaAsa)
void hypot; void AU; void Search; void X; void Compass
empieza()
