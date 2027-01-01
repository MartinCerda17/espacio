// El recorrido de Espacio: nueve pasos para volar a un mundo, mover el tiempo y salir de la galaxia. La tarjeta y el pasaporte son de src/comun/guia.js.
import { guia } from './comun/guia.js'
import { dedo } from './ui.js'
// M da lo que la sala sabe hacer: inicio(), haz(orden), manos(), arriba(), vel(), foco(), cielo() y nombres().
// Lo que la tarjeta deja libre. En el celular no cabe todo: ahí se pone sobre la ficha o el reloj y no sobre lo que se vino a ver.
const LIBRE = '#cabeza, #donde, #centro, #pop, body:not(.angosto, .acostado) :is(#ficha, #mando, #muelle, #aviso)'
export function recorrido(M) {
  // Se señala lo primero de la lista que de verdad se ve: en el celular, una ficha abierta esconde la cámara, los mundos y el reloj.
  // Lo que está en una lista se acerca una sola vez: después manda quien la mueve, y si lo saca de la vista no se señala nada.
  let visto = null; const inicio = () => { visto = null; M.inicio() }
  const en = (...l) => {
    const e = l.map((q) => [...document.querySelectorAll(q)].find((x) => x.offsetWidth && getComputedStyle(x).visibility !== 'hidden')).find(Boolean), c = e?.closest('#ficha, #riel, #pop'); if (!c) return e
    if (e !== visto) { visto = e; e.scrollIntoView({ block: e.matches('.peso') ? 'nearest' : 'center', inline: 'center' }) }
    const r = e.getBoundingClientRect(), z = c.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2; return x > z.left && x < z.right && y > z.top && y < z.bottom ? e : null
  }
  // Quien abrió otra cosa a medio paso ve señalada la X que la quita. Con el celular acostado no está la fila de mundos: se llega por el menú.
  const X = '#ficha .tope [data-ir="cierra"]', fila = () => !!document.getElementById('riel').offsetWidth, ir = (id) => en(`#riel [data-ir="foco:${id}"]`, `#ficha [data-ir="foco:${id}"]`, fila() ? X : '#nav [data-ir="abre:mundos"]')
  const mundo = () => (M.arriba().v === 'ficha' ? M.arriba().id : ''), llega = { antes: inicio, mira: mundo, listo: (a, b) => !!b && a !== b, gesto: 'toca', en: () => ir('saturno'), evita: LIBRE + ', #reloj, #ficha .tope', ya: 'Ahí vas. Su ficha cuenta lo que se sabe.' }
  return guia({
    sala: 'espacio', nombre: 'Espacio', dura: 'dos minutos', evita: LIBRE + ', #ficha .tope',
    ruta: M.ruta, pdf: M.pdf, limpia: inicio, puede: M.puede, cambia: M.cambia, calla: M.calla,
    capitulos: [
      { id: 'vuela', titulo: 'Vuela', pasos: [
        { t: 'Gira el espacio', d: 'Así están los planetas en este momento. Míralos desde donde quieras.', haz: 'Arrastra hacia un lado', gesto: 'arrastra', antes: inicio, mira: () => M.manos().giro, listo: (a, b) => b - a > 0.25, ya: 'Eso. También hacia arriba y hacia abajo.' },
        { ...llega, si: fila, t: 'Vuela a Saturno', d: 'Cada mundo tiene su botón. Tócalo y llegas hasta ahí.', haz: 'Toca Saturno' },
        { ...llega, si: () => !fila(), t: 'Vuela a Saturno', d: 'En «Mundos» están todos: planetas, lunas, cometas y más.', haz: 'Toca Mundos y luego Saturno' },
        { t: 'Acércate a sus anillos', d: 'Miden 273,600 km de orilla a orilla y apenas unos 10 metros de grueso.', haz: `Toca + dos veces, o ${dedo() ? 'pellizca' : 'gira la rueda'}`, gesto: 'acerca', queda: true, en: () => en('#mando [data-ir="zoom:mas"]', X), antes() { if (M.foco() !== 'saturno') M.haz('foco:saturno'); if (M.arriba().v) M.haz('cierra') }, mira: () => M.manos().cerca, listo: (a, b) => b - a > 0.8, ya: 'De cerca se ven sus franjas y su sombra.' },
        { t: 'Tu peso en la Luna', d: 'La Luna te jala menos que la Tierra. Mira cuánto marcaría la báscula allá.', haz: 'Mueve el control hasta tu peso', gesto: 'desliza', queda: true, evita: LIBRE, en: () => (mundo() === 'luna' ? en('#ficha .peso') : ir('luna')), antes() { if (mundo() !== 'luna') M.haz('foco:luna') }, mira: () => mundo() === 'luna' && document.getElementById('peso').value, listo: (a, b) => !!b && a !== b, ya: 'Por eso allá se brinca tan alto.' },
      ] },
      { id: 'tiempo', titulo: 'Viaja en el tiempo', pasos: [
        { t: 'Acelera el tiempo', d: 'Cada toque va más rápido. La otra flecha lo lleva hacia atrás.', haz: 'Toca tres veces la flecha doble', gesto: 'toca', queda: true, evita: LIBRE + ', #reloj', en: () => en('#reloj [data-ir="tiempo:adelante"]', X), antes: inicio, mira: M.vel, listo: (a, b) => b >= 3, ya: 'Así corren los meses. Con «Hoy» regresas.' },
        { t: 'Vive un eclipse', d: 'En 1991 el día se hizo noche en México. El reloj te lleva a verlo.', haz: 'Toca Sucesos y luego el eclipse de 1991', gesto: 'toca', en: () => en('#ficha [data-ir="suceso:eclipse-mexico-1991"]', '#ficha [data-ir="tipo:"]', '#nav [data-ir="abre:sucesos"]'), antes: inicio, mira: () => (M.arriba().v === 'suceso' ? M.arriba().id : ''), listo: (a, b) => !!b && a !== b, ya: 'Míralo pasar. Al cerrarlo, vuelves a hoy.' },
      ] },
      { id: 'lejos', titulo: 'Más allá', pasos: [
        { t: 'Mira tu cielo', d: 'Son las estrellas y los planetas de esta noche. Puedes escoger tu ciudad.', haz: 'Toca Cielo', gesto: 'toca', en: '#nav [data-ir="abre:cielo"]', antes: inicio, mira: M.cielo, listo: (a, b) => b && !a, ya: 'Arrastra para mirar alrededor.' },
        { t: 'Sal de la galaxia', d: 'Pasas junto a las estrellas vecinas y llegas a ver la Vía Láctea completa.', haz: 'Toca la regla y luego Vía Láctea', gesto: 'toca', evita: LIBRE + ', #ficha .tope, #pop > *', en: () => en('#pop [data-ir="escala:galaxia"]', '#mando [data-ir="pop:escalas"]', X), antes: inicio, mira: M.foco, listo: (a, b) => b === 'galaxia' && a !== b, ya: 'Es un dibujo: nadie la ha visto desde fuera.' },
        { t: 'Vuelve a casa', d: 'Ahí está el Sol, con todos sus planetas. Desde aquí ni se alcanzan a ver.', haz: 'Toca «Estás aquí»', gesto: 'toca', en: () => en('#rotulos .aqui.ve', X), antes() { M.nombres(); if (M.foco() !== 'galaxia') M.haz('escala:galaxia'); if (M.arriba().v) M.haz('cierra') }, mira: M.foco, listo: (a, b) => a === 'galaxia' && b !== a, ya: 'Otra vez entre los planetas. Ahora sigue tú.' },
      ] },
    ],
    manejo: [
      ['Girar la vista', 'Arrastra', 'Arrastra con un dedo', 'Flechas'], ['Acercarte o alejarte', 'Rueda, o + y −', 'Dos dedos, o + y −', '+ y −'], ['Visitar un mundo', 'Clic en él o en su nombre', 'Toca el mundo o su nombre', 'Tab y Enter'], ['Buscar', 'Botón Mundos', 'Botón Mundos', '/'],
      ['Detener el tiempo', 'Botón de pausa', 'Botón de pausa', 'Espacio'], ['Escoger una fecha', 'Clic en la fecha', 'Toca la fecha', 'Tab hasta la fecha'], ['Cerrar lo abierto', 'La X', 'La X o el gesto de regresar', 'Esc'],
    ],
    ideas: [['Tirar una roca', '#roca'], ['Seguir a la Voyager 1', '#voyager-1'], ['Quitarle la bruma a Titán', '#titan']],
  })
}
