# Espacio: guía para agentes

El Sistema Solar como está en este momento, y la Vía Láctea alrededor. Se puede ir a la fecha de un suceso y ver cómo pasó. Lee primero el [estándar de desarrollo](https://github.com/MartinCerda17/MartinCerda17.github.io/blob/main/ESTANDAR.md). Si las salas están juntas en tu computadora, es `../MuseoDeMundos/ESTANDAR.md`.

## Reglas que no cambian

- Trabaja en esta carpeta. No hagas copias, versiones paralelas ni respaldos.
- No hagas commit, no publiques y no gastes créditos sin permiso de quien mantiene el museo, cada vez.
- Edita `src`, nunca `docs/index.html`. Después: `npm run build`, `npm test` y mirar capturas en computadora y celular.
- Si cambió algo que se ve, se cuenta o se maneja, pon al día la Guía y el Cuaderno: `npm run guias`, en `../MuseoDeMundos`. Ahí mismo, `GUIAS.md` dice qué corregir a mano.
- Ocupa poco y gasta poco: genera con código antes que agregar archivos, carga lo pesado cuando se pida y no dibujes si nada cambia.
- Cada dato lleva una fuente que se pueda abrir. Lo imaginado se aclara en pantalla.
- Textos en español de México, de tú y con frases cortas.

## Lo propio de esta sala

- **El tiempo** es un número: el día juliano, en `E.S.j`. Lo que se mueve depende de esa fecha y no del reloj de la pantalla; por eso se puede regresar. La hora de los relojes (UT) se vuelve la de los planetas con `deltaT`, en `src/orbitas.js`.
- **Dónde está cada cosa** lo dice `donde(id, j)`, en `src/cuerpos.js`: siempre en unidades astronómicas, con el Sol en el origen y en el plano de la eclíptica J2000. Para poner algo nuevo en la escena, agrégalo ahí con `pon`.
- `src/orbitas.js` son las cuentas, `src/escena.js` la cámara y el orden de dibujo, `src/pinceles.js` los programas de la tarjeta gráfica, `src/aspecto.js` cómo se pinta cada mundo y `src/mallas.js` las sondas y las rocas. Una nave o una roca de cerca se pinta aparte, con su propia sombra y orillas lisas (`roca`, en `src/escena.js`); de lejos se dibuja como antes.
- **Un suceso** son dos piezas: su texto y su fuente en `datos/sucesos.json`, y su puesta en escena en `src/puestas.js`. La puesta dice qué mira la cámara (`actos`), quién aparece (`activas`) y qué pasa (`efectos`). `src/viaje.js` la corre y al salir la recoge toda. Un choque deja su huella con `mancha`, y se borra al salir. Si en una pantalla vertical la toma no cabe, `alto` cambia solo lo necesario (por ejemplo `alto: { d: 1.5 }`).
- Si un suceso pasó en un lugar de la Tierra, su `zona` da la hora de ahí y su `ahi` el nombre que se lee junto a la hora.
- El momento más importante de un suceso cae dentro de uno de sus actos, y lo que hay que ver queda en la parte libre de la pantalla, también en celular. `pruebas/sucesos.mjs` los corre todos y lo revisa.
- Los mundos se dibujan más grandes de lejos, para que se vean, y toman su tamaño verdadero al acercarse. Con «Tamaños verdaderos» se quita esa ayuda.
- Lo que se abre se apila en `pila` y se cierra con `hasta`, en `src/main.js`. De ahí sale lo que hace «atrás» y lo que dice la dirección. Un suceso o una nave que ya terminó prestan su fecha: al dejarlos, el reloj vuelve a hoy. Un vuelo que espera a que cambie la fecha revisa `turno`, para no llevarse la cámara si ya escogiste otra cosa.
- Las posiciones vienen de JPL: `npm run datos` las vuelve a pedir, y `node taller/efemerides.mjs muestras` renueva los puntos de comprobación. Los `.json` que genera no se editan a mano. Los que se leen en pantalla sí: `mundos`, `objetos`, `sondas` y `sucesos`.
- Las estrellas y los asteroides van en `docs/cielo.js`; el mapa de la Tierra, en `docs/tierra.js`, y solo se pide cuando la Tierra se ve de cerca.
- **Los mapas de los mundos** van en `docs/mapas`, uno por mundo, y cada uno se pide al acercarse. Se preparan con `node taller/mapas.mjs <carpeta de originales>`, que los deja en `fuentes/mapas`; `src/mapas.js` dice cómo se pinta cada uno, de dónde salió y qué parte es dibujo. Si un mapa no llega, el mundo se queda con su dibujo hecho con código, igual que los que no tienen mapa.
- `src/vivo/ritmo.js` y `src/comun` (música, voz y botón «atrás») son copias de Botánica. Se cambian allá y se reparten con `npm run motor`.
- De Meridiano se llega con `#meridiano/latitud,longitud`: la Tierra aparece del mismo tamaño y en el mismo lugar que el globo del mapa. Si cambias la cámara de una sala, revisa la otra.
- Al mirar el cielo o el Sol desde el suelo manda `E.S.mirador`; no hay ficha de un mundo ni zoom libre mientras está puesto.
- **La guía** es un recorrido que se hace tocando la sala. Sus pasos están en `src/guia.js`; la tarjeta, la hoja y el pasaporte son de `src/comun/guia.js`, que es copia. `antes` deja la sala lista para cada paso, casi siempre como al llegar (`deInicio`, en `src/main.js`), así que funciona en orden, de regreso o suelto. Girar y acercar se cuentan en `E.manos`, que solo cambia cuando alguien mueve la cámara. `#centro` marca la parte de la pantalla que la tarjeta procura no tapar, y con el recorrido abierto en un celular la vista se corre a lo que queda libre (`encuadra`). Lo que se señala se busca con `en(…)`, que da lo primero que de verdad se ve: si alguien abrió otra cosa, señala la X que la cierra. `#guia` abre la hoja.
- Topes: 1.6 MB la primera visita, 100 MB el sitio, 9 ms por cuadro en computadora y 14 ms en celular. Sin nadie tocando, 30 cuadros por segundo o menos; en pausa y con movimiento reducido, ninguno.
- En la consola, `espacio` da acceso a la escena (`E`), el viaje (`V`), los nombres (`R`), el sonido (`S1`), la guía (`G`) y las órdenes (`actua`). `espacio.actua('suceso:apophis-2029')` hace lo mismo que tocar ese botón, y `espacio.V.brinca(acto, fracción)` salta dentro de un suceso.

## Las pruebas

- `pruebas/base.mjs` abre la sala sin entrada, sin sonido y con un reloj que se puede adelantar: `prisa: 8` da ocho pasos por cuadro y `reloj.da(pasos, ms)` avanza a mano.
- Una sola: `npm test -- tamanos`. Un solo suceso: `node pruebas/sucesos.mjs apophis-2029`, con `VER=1` para leer los números y `FOTOS=carpeta` para guardar su mejor momento.
- `pruebas/mapas.mjs` revisa que cada mapa diga su origen y que los lugares con nombre caigan en su sitio de la foto.
- Las largas van en partes (`sucesos 0/4`, `tamanos 1/2`, `recorrido vuelos`, `guia 390`) y ninguna pasa de 80 segundos. `npm test -- sucesos` corre todas las suyas.
- `pruebas/guia.mjs` hace el recorrido completo con ratón y con dedo en cuatro pantallas (`guia 1366`, `guia 390`, `guia 320`, `guia 844`) y revisa que ningún paso se cumpla solo; `guia invita` ve la invitación, Escape y «atrás», `guia desorden` abre otras cosas a medio paso y revisa que el aro diga cómo regresar, y `guia teclado` hace pasos sin ratón. Si agregas un paso, agrega ahí cómo se hace.
- `pruebas/detalles.mjs` cuida los errores que alguien encontró a ojo: agrega ahí el siguiente.
- Que pasen no basta. Mira tú las capturas.
