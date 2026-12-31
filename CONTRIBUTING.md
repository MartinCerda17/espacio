# Cómo contribuir a Espacio

Para sugerir un cambio basta con [abrir un issue](https://github.com/MartinCerda17/espacio/issues/new). Si encuentras un dato dudoso, di en qué mundo, nave o suceso está, cuál es el valor correcto y dónde se publicó. Si algo se ve mal, copia la dirección de la página, que ya dice dónde estabas, y agrega la fecha que marcaba la sala y tu navegador. Oculta la información personal en tus capturas.

## Cambios de código

1. Crea un fork y trabaja en una rama dedicada a tu cambio.
2. Usa Node.js 22 o superior e instala las dependencias con `npm ci`.
3. Edita `src` o `datos`. No edites a mano `docs/index.html`, `docs/cielo.js`, `docs/tierra.js` ni `docs/mapas`.
4. Ejecuta `npm run build` y `npm test`. Si solo cambiaste textos o fechas, `npm test -- datos sucesos` basta para empezar.
5. Mira el resultado en una ventana amplia y en una pantalla angosta.
6. Abre un pull request hacia `main` con el motivo y las pruebas. Comprueba que no incluya credenciales, rutas privadas ni archivos ajenos al proyecto.

`src/comun` y `src/vivo` son copias de [Botánica](https://github.com/MartinCerda17/botanica). Si el cambio va ahí, proponlo en esa sala.

Para material de terceros indica de dónde procede, quién es el autor y en qué condiciones se puede compartir.

## Criterios para los datos

- Una fuente por dato, con nombre y enlace `https`. Primero quien lo midió: JPL, la NASA, la ESA, la JAXA, la NOAA o el artículo original.
- Las horas van en tiempo universal: `2026-08-12T17:46Z`. Si solo se sabe el día o el mes, deja `2026-02-28` o `2027-01`.
- Un suceso lleva título, fecha, distancia si la hay, texto y fuente en `datos/sucesos.json`, y su puesta en `src/puestas.js`. La distancia que escribas se compara con la que mide la escena ese día: si no cuadran, la prueba lo dice.
- Lo que no se sabe se deja en `null` o se explica. No se inventa.
- Si algo se dibuja más grande, más rápido o en otro lugar, dilo en la `nota` de la puesta.
- Textos de tú, en español de México, con frases cortas y sin palabras en inglés.

## Que siga ligero

- La primera visita baja menos de 1.6 MB y el sitio completo pesa menos de 100 MB. La prueba `peso` lo vigila.
- Los mundos sin mapa se pintan con código. Una foto solo entra si no hay otra manera, en WebP y al tamaño en que se ve.
- Ningún cuadro pasa de 9 ms en computadora ni de 14 en celular. Si un tope se rebasa, se arregla la causa.

## Publicación

El sitio se sirve desde `/docs` de la rama `main`. Quien mantiene el repositorio revisa el código, compila de nuevo y mira la sala antes de publicar.
