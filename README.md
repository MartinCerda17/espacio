# Espacio

**[Entrar al Sistema Solar](https://martincerda17.github.io/espacio/)** · [Saturno](https://martincerda17.github.io/espacio/#saturno) · [El eclipse de 1991 en México](https://martincerda17.github.io/espacio/#suceso/eclipse-mexico-1991) · [El cielo de esta noche](https://martincerda17.github.io/espacio/#cielo) · [Nuestra galaxia](https://martincerda17.github.io/espacio/#galaxia) · [Museo de Mundos](https://martincerda17.github.io/)

El Sistema Solar como está en este momento. Cada planeta, luna, cometa, asteroide y nave aparece en su lugar verdadero de hoy, y se puede ir a la fecha de un eclipse, de un cometa o de una tormenta solar para ver cómo pasó. Catorce mundos, como Marte, la Luna y Plutón, llevan mapas hechos con fotos de las naves que los visitaron. Se abre en el navegador.

![El Sistema Solar en Espacio](docs/espacio.jpg)

## Qué se puede hacer

- **Viajar de un mundo a otro.** El Sol, los planetas, los enanos, 21 lunas, cometas y asteroides. De cerca se ven sus nubes, sus cráteres y sus anillos, y a Titán se le puede quitar la bruma; la ficha dice a qué distancia están ahora y cuánto tarda su luz.
- **Mover el tiempo.** De 1800 a 2100, hacia adelante, hacia atrás o en pausa. «Hoy» regresa al presente.
- **Vivir un suceso.** Son 56: el eclipse de 1991 en México, el bólido de Cheliábinsk, la llegada a Plutón, la tormenta solar de mayo de 2024, lo que pasó en 2026 y lo que viene, como el paso de Apophis en 2029.
- **Seguir a las naves.** Las Voyager, New Horizons, Parker, JUICE y otras, por su camino verdadero.
- **Mirar el cielo.** Desde Ciudad de México y otras ciudades, ahora o a las nueve de la noche, con sus constelaciones y los planetas que se alcanzan a ver.
- **Alejarse.** Del cinturón de asteroides a la burbuja del Sol, las estrellas vecinas y la Vía Láctea.
- **Experimentar.** Soltar un rayo de luz, lanzar una tormenta solar, ver los tamaños verdaderos o tirar una roca en la Tierra y en la Luna.
- **Aprender a usarla.** El botón «Guía» enseña la sala en dos minutos: vuelas a Saturno, pruebas tu peso en la Luna, aceleras el tiempo, ves el eclipse de 1991 y sales de la galaxia. También dice cómo se maneja con ratón, dedo o teclado.
- **Escuchar.** Música tranquila que empieza con el primer toque. El botón de la bocina la apaga y el navegador lo recuerda.

Los enlaces se pueden compartir: `#titan`, `#voyager-1`, `#suceso/apophis-2029`, `#cielo/monterrey`, `#fecha/2027-08-02`, `#galaxia`, `#guia`.

## Criterios y fuentes

Las posiciones salen de JPL, el laboratorio de la NASA que calcula las rutas de las naves. Cada dato de las fichas enlaza su fuente. En [FUENTES.md](FUENTES.md) está de dónde viene cada cosa, qué tan exacta es y qué parte es una recreación.

Lo que es un dibujo se dice en pantalla: los puntos de la nube de Oort, la galaxia vista desde fuera, las nubes de una tormenta solar o el tamaño de un destello.

Para proponer una corrección, lee [cómo contribuir](CONTRIBUTING.md).

## Desarrollo

`docs/index.html` se abre con doble clic en un navegador con WebGL 2, sin conexión. Si llevas la sala a otra computadora, copia `docs` completa. Con Node.js 22 y Chrome instalados: `npm ci`, `npm run build` y `npm test`. Si Chrome está en otra ruta, define `CHROME_PATH`.

| Orden | Para qué |
| --- | --- |
| `npm run build` | Compila `src` en `docs/index.html` |
| `npm test` | Datos, posiciones, peso, mapas, sonido, los 56 sucesos, tamaños de pantalla, recorrido, la guía paso por paso, teclado y contraste, botón «atrás» y fluidez. Tarda alrededor de cinco minutos |
| `npm test -- peso tamanos` | Solo las que nombres |
| `npm run datos` | Vuelve a pedir las posiciones a JPL y las guarda en `datos`. Necesita internet |

- `datos` son las fichas, los sucesos y las posiciones. `src/puestas.js` dice cómo se ve cada suceso.
- `src/cuerpos.js` y `src/orbitas.js` calculan dónde está cada cosa en cada fecha.
- `src/escena.js` y `src/pinceles.js` dibujan. `src/main.js` junta la escena con lo que se lee y se toca.
- `src/guia.js` tiene los pasos del recorrido y `src/comun/guia.js` la tarjeta que los muestra.
- `src/mapas.js` dice de dónde salió el mapa de cada mundo; las imágenes están en `fuentes/mapas`.
- `taller` tiene los programas que preparan los datos y los mapas.

El [estándar de desarrollo](https://github.com/MartinCerda17/MartinCerda17.github.io/blob/main/ESTANDAR.md) explica cómo se construyen las salas.

Los topes que cuidan las pruebas: la primera visita baja menos de 1.6 MB, un cuadro se dibuja en menos de 9 ms en computadora y cuando nadie toca nada se dibuja a la mitad o menos.

Licencias de los mapas, Lucide, Fraunces y DM Sans en [docs/licencias.txt](docs/licencias.txt).
