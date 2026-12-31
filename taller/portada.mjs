// Portada de la sala: docs/espacio.jpg (1200×630), para cuando se comparte el enlace.
import fs from 'node:fs'
import { abre, espera } from '../pruebas/base.mjs'
const { p, haz, cierra } = await abre('', { w: 1200, h: 630, q: '?nivel=2', quieto: true })
await p.addStyleTag({ content: '#cabeza,#donde,#mando,#muelle,#ficha,#rotulos,#aviso{opacity:0!important}' })
await haz('escala:interior', 200); await espera(5000)
await p.evaluate(() => Object.assign(espacio.E.cam, { alM: 0.44, dM: espacio.E.cam.dM * 0.94 })); await espera(2500)
const b = await p.screenshot({ type: 'jpeg', quality: 84 })
fs.writeFileSync(new URL('../docs/espacio.jpg', import.meta.url), b); console.log('docs/espacio.jpg', Math.round(b.length / 1000), 'kB')
await cierra(); process.exit(0)
