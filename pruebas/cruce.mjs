// El cruce con Meridiano: en los dos sentidos la Tierra queda al centro y del tamaño del globo del mapa, también con una ficha abierta. Si no, se ve doble.
import { abre, assert, dice, espera } from './base.mjs'
const mal = [], exige = (ok, que) => { if (!ok) mal.push(que) }
const mide = () => { const { E } = espacio, q = E.proyecta(espacio.donde('tierra', E.S.j)), r = Math.tan(Math.asin(espacio.TODOS.tierra.radio / E.cam.d)) / E.pxAng / E.dpr; return { x: q.x - innerWidth / 2, y: q.y - innerHeight / 2, r, tope: innerWidth < innerHeight ? innerWidth * 0.3 : innerHeight * 0.17 } }
const igual = (n, m) => { exige(Math.hypot(m.x, m.y) < 5, `${n}: la Tierra queda a ${Math.round(Math.hypot(m.x, m.y))} px del centro`); exige(Math.abs(m.r / m.tope - 1) < 0.03, `${n}: mide ${m.r.toFixed(0)} px de radio y el globo del mapa, ${m.tope.toFixed(0)}`) }
await Promise.all([['computadora', { w: 1366, h: 768 }], ['celular', { w: 390, h: 844, movil: true }], ['celular acostado', { w: 740, h: 360, movil: true }]].map(async ([n, o]) => {
  // Con la computadora ocupada, la sala puede abrir cuando la Tierra ya se empezó a alejar: esa medida no sirve y se vuelve a abrir.
  let s; for (let k = 0; k < 4; k++) { s = await abre('meridiano/19.4,-99.1', { ...o, q: '?nivel=0', prisa: 0 }); if (await s.di(() => !espacio.E.vuelo && document.body.classList.contains('cruza'))) break; if (k < 3) await s.cierra() }
  try {
    igual(n + ', al llegar', await s.di(mide))
    await s.prisa(6); await s.hasta(() => !espacio.E.vuelo && espacio.E.S.foco === 'sol' && !document.body.classList.contains('cruza')); await s.haz('foco:tierra'); await s.llega(); await s.prisa(1)
    exige(await s.di(() => !document.getElementById('ficha').hidden), n + ': no se abre la ficha de la Tierra')
    // La salida se detiene antes de cambiar de página; importa cómo quedó la Tierra en el último instante.
    let va = '', fin = null; await s.p.exposeFunction('anota', (m) => (fin = m)); await s.p.setRequestInterception(true)
    s.p.on('request', (r) => { if (r.isNavigationRequest()) { va = r.url(); r.abort() } else r.continue() })
    await s.di((f) => { const m = new Function('return ' + f)(), ve = () => { anota(m()); setTimeout(ve, 40) }; ve(); espacio.actua('mapa') }, mide.toString())
    for (let k = 0; k < 60 && !va; k++) await espera(50); await espera(80)
    exige(/meridiano\/.*#espacio\/-?\d+\.\d,-?\d+\.\d$/i.test(va), `${n}: hacia el mapa va a «${va.slice(-60)}»`); igual(n + ', al irse', fin)
    assert.deepEqual(s.errores.filter((e) => !/ERR_|index.html#espacio/.test(e)), [])
  } finally { await s.cierra() }
}))
dice(mal, 'Meridiano y Espacio ponen la Tierra en el mismo lugar y del mismo tamaño, de ida y de regreso, en tres pantallas')
