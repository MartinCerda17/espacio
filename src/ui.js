// Piezas de interfaz que usan todas las partes de la sala.
export const $ = (id) => document.getElementById(id)
export const esc = (t) => String(t).replace(/[<>"'&]/g, (x) => '&#' + x.charCodeAt(0) + ';')
export const I = (ic, n = 20) => `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ic.map(([t, a]) => `<${t} ${Object.entries(a).map(([k, v]) => `${k}="${v}"`).join(' ')}/>`).join('')}</svg>`
export const btn = (ir, html, cls = '', nombre = '', activo = null) => `<button type="button" data-ir="${ir}" class="${cls}"${nombre ? ` aria-label="${esc(nombre)}" title="${esc(nombre)}"` : ''}${activo == null ? '' : ` aria-pressed="${activo}"`}>${html}</button>`
export const icono = (ir, ic, nombre, activo = null) => btn(ir, I(ic), 'redondo', nombre, activo)
const FLECHA = [['path', { d: 'M7 7h10v10' }], ['path', { d: 'M7 17 17 7' }]]
export const ext = ([nombre, url]) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(nombre)} ${I(FLECHA, 13)}</a>`
export const local = location.protocol === 'file:', museo = 'https://martincerda17.github.io/'
// En el museo publicado las salas son vecinas; desde un servidor de esta sala sola se va a la publicada.
const junto = /\/espacio\/(index\.html)?$/.test(location.pathname)
export const sala = (n, h = '') => (local ? '../../' + n[0].toUpperCase() + n.slice(1) + '/docs/index.html' : (junto ? '../' : museo) + n + '/') + (h ? '#' + h : '')
export const portal = local ? '../../MuseoDeMundos/docs/index.html' : junto ? '../' : museo
export const calma = matchMedia('(prefers-reduced-motion: reduce)').matches
export const dedo = () => matchMedia('(pointer: coarse)').matches
// La misma regla que usa el estilo: un celular parado, no uno acostado.
export const angosto = () => (innerWidth <= 760 && innerHeight > 480) || innerWidth / innerHeight < 9 / 11
// Memoria del navegador. Si está bloqueada, la visita sigue igual.
export const guarda = {
  lee(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } },
  pon(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* sin memoria */ } },
}
// ---------- números y fechas ----------
export const AU = 149597870.7, LUZ = 173.1446327 // km en una unidad astronómica, y unidades que recorre la luz en un día
export const num = (x, d = 0) => x.toLocaleString('es-MX', { maximumFractionDigits: d, minimumFractionDigits: d })
export function km(ua) {
  const k = ua * AU
  if (k < 1e4) return num(k) + ' km'
  if (k < 1e6) return num(Math.round(k / 100) * 100) + ' km'
  if (k < 1e9) return num(k / 1e6, k < 1e8 ? 2 : 1) + ' millones de km'
  if (ua > 2e4) return num(ua / 63241.077, 2) + ' años luz'
  return num(k / 1e6, 0) + ' millones de km'
}
export function tarda(ua) {
  let s = (ua / LUZ) * 86400
  if (s < 0.1) return 'Menos que un parpadeo'
  if (s < 90) return num(s, s < 10 ? 1 : 0) + ' segundos'
  // Primero se redondea y luego se parte: si no, sale «77 min 60 s».
  s = s < 5400 ? Math.round(s) : s < 172800 ? Math.round(s / 60) * 60 : s
  if (s < 5400) return `${num(Math.floor(s / 60))} min` + (s % 60 ? ` ${num(s % 60)} s` : '')
  if (s < 172800) return `${num(Math.floor(s / 3600))} h` + (s % 3600 ? ` ${num(Math.round((s % 3600) / 60))} min` : '')
  return num(s / 86400, 1) + ' días'
}
export const jd = (ms) => 2440587.5 + ms / 864e5, ms = (j) => (j - 2440587.5) * 864e5
const F = (o) => new Intl.DateTimeFormat('es-MX', o), LARGA = F({ day: 'numeric', month: 'long', year: 'numeric' }), CORTA = F({ day: 'numeric', month: 'short', year: 'numeric' }), HORA = F({ hour: 'numeric', minute: '2-digit' }), UTC = F({ day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }), UTCC = F({ day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
const zonas = {}, horaEn = (z) => (zonas[z] ??= F({ hour: 'numeric', minute: '2-digit', timeZone: z })), fechaEn = {}
export const fechaZ = (j, z) => (fechaEn[z] ??= F({ day: 'numeric', month: 'long', year: 'numeric', timeZone: z })).format(ms(j))
// A qué instante corresponde una hora del reloj de una ciudad, el mismo día que ahí se vive en ese momento.
export function aLas(h, zona, j) { const d = new Intl.DateTimeFormat('en-US', { timeZone: zona, hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23' }).formatToParts(ms(j)), v = (t) => +d.find((x) => x.type === t).value; return j + (h - v('hour') - v('minute') / 60 - v('second') / 3600) / 24 }
export const fechaL = (j) => LARGA.format(ms(j)), fechaC = (j) => CORTA.format(ms(j)), hora = (j, zona) => (zona ? horaEn(zona) : HORA).format(ms(j))
// Un suceso que pasó en otra parte se cuenta con la fecha y la hora de allá.
export const cuandoFue = (s, corta) => { if (!s.zona) return escrita(s.fecha, corta); const j = jd(Date.parse(s.fecha)); return corta ? new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', year: 'numeric', timeZone: s.zona }).format(ms(j)) : `${fechaZ(j, s.zona)}, ${hora(j, s.zona)} ${s.ahi}` }
// Las fechas escritas sin hora son del calendario: no cambian con la zona de quien mira.
export function escrita(t, corta) {
  if (/^\d{4}-\d\d$/.test(t)) return F({ month: 'long', year: 'numeric', timeZone: 'UTC' }).format(Date.parse(t + '-15T12:00:00Z'))
  if (!/^\d{4}-/.test(t)) return t[0].toUpperCase() + t.slice(1)
  return /T/.test(t) ? (corta ? CORTA : LARGA).format(Date.parse(t)) : (corta ? UTCC : UTC).format(Date.parse(t + 'T12:00:00Z'))
}
