// Lo que comparten todas las pruebas: abrir la sala en un Chrome de verdad y cerrarlo siempre.
import puppeteer from 'puppeteer-core'
import { rmSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { strict as assert } from 'node:assert'
export { assert }
export const espera = (n) => new Promise((r) => setTimeout(r, n))
export const direccion = process.env.URL || pathToFileURL(process.cwd() + '/docs/index.html').href
// Una prueba atorada no se queda viva: se cierra sola, y con ella su navegador.
const LIMITE = 80; setTimeout(() => { console.log(`No terminó en ${LIMITE} segundos.`); process.exit(1) }, LIMITE * 1000).unref()
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => process.exit(1))

// El reloj de los cuadros. Con prisa 1 es el de siempre. Con prisa N da N pasos cortos por cada cuadro de la pantalla,
// para ver completo en un momento lo que dura veinte segundos. Con prisa 0 se detiene y solo avanza con «da».
function reloj() {
  const real = requestAnimationFrame.bind(window), CORTO = 20; let cola = [], n = 0, va = false, t = 0, antes = 0
  const corre = (ms) => { t += ms; const l = cola; cola = []; for (const [, f] of l) f(t) }
  const vuelta = (ms) => { va = false; const pasa = antes && ms - antes < 500 ? ms - antes : 16.7; antes = ms; if (!t) t = ms; const k = globalThis.reloj.prisa; if (k === 1) corre(pasa); else for (let i = 0; i < k; i++) corre(CORTO); pide() }
  const pide = () => { if (!va && cola.length && globalThis.reloj.prisa) { va = true; real(vuelta) } }
  globalThis.reloj = { prisa: 1, pon(k) { this.prisa = k; antes = 0; pide() }, da(pasos = 1, ms = 16.7) { for (let i = 0; i < pasos; i++) corre(ms) } }
  window.requestAnimationFrame = (f) => { cola.push([++n, f]); pide(); return n }
  window.cancelAnimationFrame = (id) => { cola = cola.filter((x) => x[0] !== id) }
}

export async function abre(ruta = '', { w = 1280, h = 768, dpr = 1, movil = false, q = '?nivel=1', quieto = false, primera = false, antes = null, prisa = 1, sin3d = false, guia = false } = {}) {
  const chrome = await puppeteer.launch({ headless: true, executablePath: process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--no-first-run', '--mute-audio', '--disable-background-networking', '--ignore-gpu-blocklist', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required'] })
  // Pase lo que pase con la prueba, el navegador se cierra con ella: él y sus procesos auxiliares, que son su mismo grupo.
  const proceso = chrome.process()
  // El perfil temporal de Chrome pesa unos 20 MB y, al cerrarlo a la fuerza, nadie lo borraría.
  const perfil = proceso.spawnargs.find((a) => a.startsWith('--user-data-dir='))?.slice(16)
  const limpia = () => { try { if (/puppeteer_dev_chrome_profile/.test(perfil)) rmSync(perfil, { recursive: true, force: true, maxRetries: 5, retryDelay: 60 }) } catch { /* si Chrome aún lo ocupa, el sistema lo borra después */ } }
  const mata = () => { try { process.kill(-proceso.pid, 'SIGKILL') } catch { proceso.kill('SIGKILL') } proceso.stdout?.destroy(); proceso.stderr?.destroy(); limpia() }
  process.on('exit', mata)
  const p = await chrome.newPage(), errores = []
  // Las pruebas entran sin la llegada desde la galaxia y sin la invitación al recorrido, salvo las que las revisan.
  await p.evaluateOnNewDocument((si, guia) => { try { sessionStorage.setItem('museo:saludos', 'no'); if (!si) sessionStorage.setItem('espacio:entro', '1'); if (!guia) localStorage.setItem('museo:guia', '{"no":1}') } catch { /* sin memoria */ } }, primera, guia)
  await p.evaluateOnNewDocument(reloj)
  if (sin3d) await p.evaluateOnNewDocument(() => { const f = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return /webgl/.test(k) ? null : f.call(this, k, ...a) } })
  await p.setViewport({ width: w, height: h, deviceScaleFactor: dpr, isMobile: movil, hasTouch: movil })
  if (quieto) await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  p.on('pageerror', (e) => { errores.push(e.message); console.log('error', e.message.slice(0, 300), (e.stack || '').split('\n')[1]) })
  p.on('console', (m) => { if (['error', 'warning', 'warn'].includes(m.type()) && !/GPU stall|swiftshader/i.test(m.text())) { errores.push(m.text()); console.log(m.text().slice(0, 600)) } })
  p.on('requestfailed', (r) => { if (!/ERR_ABORTED/.test(r.failure()?.errorText)) errores.push('no cargó ' + r.url().slice(-70)) })
  if (antes) await p.goto(antes)
  await p.goto(direccion + q + (ruta ? '#' + ruta : ''), { waitUntil: 'domcontentloaded', timeout: 60000 })
  const s = {
    p, errores,
    // Chrome a veces se queda esperando a la tarjeta gráfica: por eso también se cierra el proceso.
    async cierra() { await Promise.race([chrome.close().catch(() => {}), espera(1500)]); mata() },
    // La sala terminó de abrir. Si la página truena, no tiene caso esperar.
    async lista() { const alto = Date.now() + 20000; while (!(await p.evaluate(() => !!globalThis.espacio?.listo && !document.querySelector('#entrada:not(.sale)')).catch(() => false))) { if (errores.length || Date.now() > alto) { mata(); throw new Error('la sala no abrió: ' + (errores[0] ?? 'tardó más de 20 segundos')) } await espera(60) } },
    async haz(orden, ms = 0) { await p.evaluate((k) => espacio.actua(k), orden); if (ms) await espera(ms) },
    async toca(orden, ms = 0) {
      const ok = await p.evaluate((k) => { const b = [...document.querySelectorAll(`[data-ir="${k}"]`)].find((x) => x.offsetWidth); b?.click(); return !!b }, orden)
      assert(ok, 'no está el botón ' + orden); if (ms) await espera(ms)
    },
    prisa: (k) => p.evaluate((x) => reloj.pon(x), k),
    // Espera a que la cámara llegue y el tiempo deje de saltar.
    llega: () => p.waitForFunction(() => !espacio.E.vuelo && !espacio.V.saltando && !espacio.E.S.velo, { timeout: 15000 }),
    hasta: (f, ...a) => p.waitForFunction(f, { timeout: 15000 }, ...a),
    di: (f, ...a) => p.evaluate(f, ...a),
  }
  if (!sin3d) { await s.lista(); if (prisa !== 1) await s.prisa(prisa) }
  return s
}

// El final de una prueba: todas las quejas juntas, o una línea de que salió bien.
export function dice(quejas, bien) { console.log(quejas.length ? quejas.join('\n') + `\n${quejas.length} ${quejas.length === 1 ? 'queja' : 'quejas'}` : bien + ' OK'); process.exit(quejas.length ? 1 : 0) }

// Trae a Node el código de la sala tal como está en src, con sus datos, para revisarlo sin navegador.
export async function deSrc(codigo) {
  const { build } = await import('esbuild')
  const nada = 'globalThis.location ??= { protocol: "https:", search: "", hash: "" }; globalThis.matchMedia ??= () => ({ matches: false });'
  const r = await build({ stdin: { contents: codigo, resolveDir: process.cwd() + '/src', loader: 'js' }, bundle: true, format: 'esm', write: false, target: 'es2022', banner: { js: nada }, legalComments: 'none' })
  return import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].contents).toString('base64'))
}
