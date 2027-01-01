// La sala se usa con teclado y con lector de pantalla, se lee con buen contraste, respeta a quien pidió menos movimiento, y sin 3D lo explica.
//   node pruebas/accesible.mjs uso|contraste   una sola parte: juntas rozan el límite de tiempo cuando la computadora está ocupada
import { abre, assert, dice, espera } from './base.mjs'
const parte = process.argv[2], uso = parte !== 'contraste', quejas = [], exige = (ok, que) => { if (!ok) quejas.push(que) }

// ---------- teclado ----------
if (uso) {
  const s = await abre('', { w: 1366, h: 768, q: '?nivel=0', quieto: true }), { p, di, haz } = s, tecla = async (k, ms = 120) => { await p.keyboard.press(k); await espera(ms) }
  const foco = () => di(() => {
    const e = document.activeElement; if (!e || e === document.body) return null; const r = e.getBoundingClientRect(), g = getComputedStyle(e), en = (x, y) => { const z = document.elementFromPoint(Math.min(innerWidth - 2, Math.max(1, x)), Math.min(innerHeight - 2, Math.max(1, y))); return e.contains(z) || !!z?.closest('label,#regla')?.contains(e) }
    return { n: e.dataset.ir || e.id || e.className || e.tagName, que: getComputedStyle(e.closest('label') ?? e).outline, en: e.closest('#cabeza,#mando,#riel,#reloj,#ficha,#pop')?.id ?? e.id, aro: [e, e.closest('label')].some((x) => { const g = x && getComputedStyle(x); return g && ((g.outlineStyle !== 'none' && parseFloat(g.outlineWidth) >= 1.5) || g.boxShadow !== 'none') }), ve: r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth && [0.5, 0.2, 0.8].some((k) => en(r.left + r.width * k, r.top + r.height / 2)) }
  })
  try {
    // Con Tab se llega a todo, se ve dónde vas, y no se pasa por botones escondidos.
    const paso = [], partes = new Set(); for (let i = 0; i < 60; i++) { await p.keyboard.press('Tab'); const f = await foco(); if (!f) break; if (paso.includes(f.n) && f.n === paso[0]) break; paso.push(f.n); partes.add(f.en); if (f.n !== 'lienzo') exige(f.aro, `con Tab no se nota que estás en ${f.n} (${f.que})`); exige(f.ve, `con Tab llegas a ${f.n}, que no se ve`) }
    for (const x of ['lienzo', 'cabeza', 'mando', 'riel', 'reloj']) exige(partes.has(x), `con Tab no se llega a ${x}`)
    // Entrar abre, el foco se queda en un lugar útil, y Escape cierra sin perderlo.
    await di(() => document.querySelector('[data-ir="abre:mundos"]').focus()); await tecla('Enter', 250); exige(await di(() => espacio.pila[0]?.v === 'mundos'), 'Entrar no abre la sección'); let f = await foco(); exige(f, 'al abrir una sección se pierde el foco')
    await tecla('Tab'); f = await foco(); exige(f && (f.en === 'ficha' || f.en === 'cabeza'), `después de abrir Mundos, Tab lleva a ${f?.n}`)
    await di(() => document.querySelector('#ficha [data-ir="foco:marte"]').focus()); await tecla('Enter', 300); exige(await di(() => espacio.E.S.foco === 'marte'), 'Entrar no lleva a Marte'); f = await foco(); exige(f?.en === 'ficha', `al abrir la ficha de Marte el foco queda en ${f?.n ?? 'nada'}`)
    await tecla('Escape', 250); f = await foco(); exige(f, 'Escape cierra la ficha y pierde el foco'); await tecla('Escape', 250); exige(await di(() => !espacio.pila.length), 'Escape no cierra la lista'); f = await foco(); exige(f, 'al cerrar todo se pierde el foco')
    // La cámara también se mueve sin ratón.
    await di(() => document.getElementById('lienzo').focus()); const cam = () => di(() => [espacio.E.cam.az, espacio.E.cam.al, espacio.E.cam.d]), a = await cam(); await tecla('ArrowRight', 300); const b = await cam(); exige(Math.abs(b[0] - a[0]) > 0.02, 'las flechas no giran la cámara'); await tecla('ArrowUp', 300); exige(Math.abs((await cam())[1] - b[1]) > 0.02, 'las flechas no suben la cámara'); await tecla('+', 400); const c = await cam(); exige(c[2] < b[2], 'el signo más no acerca'); await tecla('-', 400); exige((await cam())[2] > c[2], 'el signo menos no aleja')
    const anda = await di(() => espacio.E.S.anda); await tecla('Space'); exige((await di(() => espacio.E.S.anda)) !== anda, 'la barra espaciadora no detiene el tiempo'); await haz('tiempo:hoy', 100)
    // La diagonal abre el buscador; lo que se escribe no mueve la sala.
    await tecla('/', 250); exige((await foco())?.n === 'busca', 'la diagonal no lleva al buscador'); await p.keyboard.type('titan'); await espera(150); exige(await di(() => /Titán/.test(document.getElementById('resultados').innerText)), 'escribir no busca'); await tecla('Escape', 200)

    // ---------- nombres ----------
    const c2 = await p.createCDPSession(), PAPEL = ['button', 'link', 'textbox', 'searchbox', 'combobox', 'slider', 'checkbox', 'radio', 'progressbar']
    for (const [n, orden] of [['inicio', []], ['Mundos', ['abre:mundos']], ['Saturno', ['foco:saturno']], ['Marte', ['foco:marte']], ['Sucesos', ['cierra', 'abre:sucesos']], ['un suceso', ['suceso:apophis-2029']], ['Cielo', ['cierra', 'abre:cielo']], ['la roca', ['cierra', 'abre:experimentos', 'exp:roca']], ['Distancias', ['cierra', 'pop:escalas']], ['Qué se dibuja', ['pop:capas']]]) {
      for (const o of orden) await haz(o, 120); const { nodes } = await c2.send('Accessibility.getFullAXTree'), solos = nodes.filter((x) => !x.ignored && PAPEL.includes(x.role?.value) && !x.name?.value?.trim()); exige(!solos.length, `${n}: ${solos.length} controles sin nombre para el lector (${[...new Set(solos.map((x) => x.role.value))].join(', ')})`)
      const t = await di(() => ({ h1: document.querySelectorAll('h1').length, dobles: [...document.querySelectorAll('[id]')].map((e) => e.id).filter((x, i, l) => l.indexOf(x) !== i), idioma: document.documentElement.lang, foto: [...document.querySelectorAll('img:not([alt])')].length, salto: (() => { let a = 1; for (const h of document.querySelectorAll('#ficha h1,#ficha h2,#ficha h3,#ficha h4')) { if (!h.offsetWidth) continue; const k = +h.tagName[1]; if (k > a + 1) return h.textContent; a = k } return '' })() }))
      exige(t.h1 === 1, `${n}: hay ${t.h1} títulos principales`); exige(!t.dobles.length, `${n}: id repetido ${t.dobles}`); exige(t.idioma.startsWith('es'), 'la página no dice que está en español'); exige(!t.foto, `${n}: imágenes sin descripción`); exige(!t.salto, `${n}: el título «${t.salto}» se salta un nivel`)
    }
    assert.deepEqual(s.errores, [])
  } finally { await s.cierra() }
}

// ---------- contraste ----------
// Se toma una foto sin las letras y se mide lo que de verdad hay detrás de cada una. AA: 4.5 en texto normal y 3 en el grande.
let medidos = 0, peor = [99, '']
if (parte !== 'uso') for (const [w, h, movil] of [[1366, 768, false], [390, 844, true]]) {
  const s = await abre('', { w, h, movil, q: '?nivel=1', quieto: true }), { p, di, haz } = s
  try {
    for (const [n, orden] of [['inicio', ['tiempo:pausa']], ['Tierra', ['foco:tierra']], ['Saturno', ['foco:saturno']], ['Sol', ['foco:sol']], ['Venus', ['foco:venus']], ['Sucesos', ['cierra', 'abre:sucesos']], ['un suceso', ['suceso:tormenta-mayo-2024', 'pausa']], ['Cielo', ['cierra', 'abre:cielo']], ['la roca', ['cierra', 'abre:experimentos', 'exp:roca']], ['galaxia', ['cierra', 'escala:galaxia']], ['Qué se dibuja', ['pop:capas']]]) {
      for (const o of orden) await haz(o, 120); await s.llega().catch(() => {}); await espera(700)
      const L = await di(() => {
        const P = ['#pop', '#ficha'].map((q) => document.querySelector(q)).filter((e) => e.offsetWidth), bajo = (e, r) => P.some((x) => { const z = x.getBoundingClientRect(); return !x.contains(e) && r.left < z.right && r.right > z.left && r.top < z.bottom - 2 && r.bottom > z.top + 2 }), caja = document.createRange(), l = []; for (const e of document.querySelectorAll('body *')) {
          const t = [...e.childNodes].filter((x) => x.nodeType === 3 && x.data.trim()); if (!t.length || !e.offsetWidth || e.closest('#rotulos,#entrada,#falla,option,script,style,svg')) continue
          caja.setStartBefore(t[0]); caja.setEndAfter(t.at(-1)); const r = caja.getBoundingClientRect(), g = getComputedStyle(e); let k = 1; for (let x = e; x; x = x.parentElement) { const q = getComputedStyle(x); k *= +q.opacity; if (q.visibility === 'hidden') k = 0 } if (k < 0.1 || bajo(e, r) || r.bottom < 4 || r.top > innerHeight - 4 || r.right < 4 || r.left > innerWidth - 4) continue
          const z = document.elementFromPoint(Math.min(innerWidth - 2, Math.max(1, r.left + r.width / 2)), Math.min(innerHeight - 2, Math.max(1, r.top + r.height / 2))); if (z && z !== e && !e.contains(z) && !z.contains(e) && getComputedStyle(e).pointerEvents !== 'none' && z.id !== 'lienzo') continue
          l.push({ t: e.textContent.trim().slice(0, 26), c: g.color, k, px: parseFloat(g.fontSize), fuerte: +g.fontWeight >= 600, r: [r.left, r.top, r.right, r.bottom] })
        } return l
      })
      const quita = await p.addStyleTag({ content: '*,*::before,*::after{color:transparent!important;-webkit-text-fill-color:transparent!important;transition:none!important}#rotulos,svg{visibility:hidden!important}' }), foto = await p.screenshot({ encoding: 'base64' }); await quita.evaluate((e) => e.remove())
      const r = await di(async (foto, L) => {
        const i = new Image(); await new Promise((ok) => { i.onload = ok; i.src = 'data:image/png;base64,' + foto }); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0); const lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), lum = (q) => 0.2126 * lin(q[0]) + 0.7152 * lin(q[1]) + 0.0722 * lin(q[2])
        return L.map((e) => {
          const [a, b, d, f] = e.r.map(Math.round), X = Math.max(0, a), Y = Math.max(0, b), W = Math.min(c.width, d) - X, H = Math.min(c.height, f) - Y; if (W < 2 || H < 2) return null; const D = x.getImageData(X, Y, W, H).data, m = e.c.match(/[\d.]+/g).map(Number), al = (m[3] ?? 1) * e.k, R = []
          for (let q = 0; q < D.length; q += 4 * 3) { const F = [D[q], D[q + 1], D[q + 2]], u = lum([0, 1, 2].map((k) => m[k] * al + F[k] * (1 - al))), v = lum(F); R.push((Math.max(u, v) + 0.05) / (Math.min(u, v) + 0.05)) }
          R.sort((p, q) => p - q); return { ...e, x: R[Math.floor(R.length * 0.06)] } // el peor lugar, sin contar una estrella suelta
        }).filter(Boolean)
      }, foto, L)
      const malos = r.filter((e) => e.x < (e.px >= 24 || (e.px >= 18.6 && e.fuerte) ? 3 : 4.5)); medidos += r.length; for (const e of r) if (e.x < peor[0]) peor = [e.x, `«${e.t}» en ${n}`]
      exige(r.length > 8, `${n}: solo se midieron ${r.length} textos`); if (malos.length) quejas.push(`contraste, ${n} ${w}×${h}: ` + malos.slice(0, 5).map((e) => `«${e.t}» ${e.x.toFixed(1)}`).join(', ') + (malos.length > 5 ? ` y ${malos.length - 5} más` : ''))
    }
  } finally { await s.cierra() }
}

// ---------- menos movimiento ----------
if (uso) {
  const s = await abre('', { w: 1100, h: 700, q: '?nivel=0', quieto: true, primera: true }), { di, haz } = s
  try {
    exige(await di(() => !espacio.entrando && espacio.E.S.foco !== 'galaxia'), 'con movimiento reducido la entrada vuela desde la galaxia')
    for (const o of ['foco:saturno', 'escala:galaxia', 'foco:pluton', 'escala:interior', 'suceso:artemis-2-luna']) { await haz(o, 90); const v = await di(() => [...espacio.E.cam.p]); await espera(300); exige(await di((v) => !espacio.E.vuelo && (!!espacio.V.id || Math.hypot(...espacio.E.cam.p.map((x, k) => x - v[k])) < 0.02 * espacio.E.cam.d + 1e-3 * Math.hypot(...v)), v), `${o}: la cámara vuela aunque se pidió menos movimiento`) }
    await haz('cierra', 200); const vueltas = await di(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect.getComputedTiming().iterations === Infinity).map((a) => a.animationName)); exige(!vueltas.length, 'siguen animaciones sin fin: ' + vueltas); exige(await di(() => { const m = [...document.querySelectorAll('#ficha,#nav button,#aviso,#riel button')].map((e) => Math.max(...getComputedStyle(e).transitionDuration.split(',').map(parseFloat))); return Math.max(...m) <= 0.2 }), 'los paneles se siguen deslizando')
    const a = await di(() => [...espacio.E.cam.p]); await espera(700); exige((await di((a) => Math.hypot(...espacio.E.cam.p.map((x, k) => x - a[k])) / Math.hypot(...a), a)) < 0.002, 'la cámara se mueve sola'); assert.deepEqual(s.errores, [])
  } finally { await s.cierra() }
}

// ---------- sin 3D ----------
if (uso) for (const ruta of ['', 'saturno']) {
  const s = await abre(ruta, { w: 390, h: 844, movil: true, sin3d: true, q: '?nivel=1' })
  try {
    await espera(2200); const r = await s.di(() => { const f = document.getElementById('falla'), z = f.getBoundingClientRect(), e = document.getElementById('entrada'), t = document.elementFromPoint(innerWidth / 2, z.top + z.height / 2); return { ve: !f.hidden && z.height > 60 && z.left >= 0 && z.right <= innerWidth && z.bottom <= innerHeight, t: f.innerText, liga: f.querySelector('a')?.href, tapa: !!e && getComputedStyle(e).visibility !== 'hidden' && +getComputedStyle(e).opacity > 0.1, encima: !!t && f.contains(t), hay: [...document.querySelectorAll('#nav button,#riel button,#mando button')].filter((x) => x.offsetWidth).length } })
    exige(r.ve && r.encima && /WebGL/.test(r.t) && r.liga?.startsWith('https:'), `sin 3D${ruta ? ' con enlace directo' : ''}: no se explica qué pasa`); exige(!r.tapa, `sin 3D${ruta ? ' con enlace directo' : ''}: la pantalla de carga se queda para siempre`); exige(!s.errores.some((e) => /is not|Cannot|undefined|null/.test(e)), `sin 3D: truena: ${s.errores[0]?.slice(0, 90)}`); if (process.env.FOTOS && !ruta) await s.p.screenshot({ path: process.env.FOTOS + '/sin3d-390x844.jpg', type: 'jpeg', quality: 80 })
    // Lo que quedó detrás del aviso no se puede usar: tampoco se llega ahí con el teclado, ni truena.
    const fuera = new Set(); for (let i = 0; i < 12; i++) { await s.p.keyboard.press('Tab'); const x = await s.di(() => { const e = document.activeElement; return e && e !== document.body && !e.closest('#falla') ? e.dataset.ir || e.id || e.tagName : '' }); if (x) { fuera.add(x); await s.p.keyboard.press('Enter') } } exige(!fuera.size, `sin 3D, con Tab se llega a lo que quedó detrás: ${[...fuera].slice(0, 4)}`); exige(!s.errores.some((e) => /is not|Cannot|undefined|null/.test(e)), `sin 3D, con teclado truena: ${s.errores[0]?.slice(0, 90)}`)
  } finally { await s.cierra() }
}
dice(quejas, [uso && 'Teclado, nombres para el lector, menos movimiento y sin 3D', medidos && `${medidos} textos con contraste AA (el más justo ${peor[0].toFixed(1)}: ${peor[1]})`].filter(Boolean).join('; '))
