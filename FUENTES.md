# De dónde sale lo que ves en Espacio

Hay tres clases de cosas en la sala: lo medido, lo calculado y lo dibujado. Aquí se dice cuál es cuál.

## Dónde está cada cosa

- **Planetas.** [Posiciones aproximadas de los planetas](https://ssd.jpl.nasa.gov/planets/approx_pos.html), de E. M. Standish, JPL. Sirven de 1800 a 2050 con la primera tabla y fuera de esos años con la segunda, menos exacta. A la escala de la sala el error no se nota.
- **La Luna.** Los términos principales de la serie de J. Meeus, *Astronomical Algorithms*, capítulo 47. Alcanza para que los eclipses caigan a su hora y en su lugar.
- **Lunas, cometas, asteroides y naves.** [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) y la [base de cuerpos pequeños de JPL](https://ssd-api.jpl.nasa.gov/doc/sbdb.html). Se guardan sus órbitas y, donde una elipse no alcanza, puntos de la trayectoria con su velocidad. Se consultaron el 30 de diciembre de 2026: lo que viene después es un pronóstico, y puede cambiar.
- **La nube de asteroides.** Son 7,600 cuerpos de verdad, los más grandes de cada grupo, de la [misma base de JPL](https://ssd-api.jpl.nasa.gov/doc/sbdb_query.html). Cada punto sigue su propia órbita. Existen muchísimos más.
- **Estrellas.** 6,948 estrellas del [catálogo Hipparcos](https://heasarc.gsfc.nasa.gov/W3Browse/all/hipparcos.html), de la ESA, consultado en el archivo HEASARC de la NASA. Son las que se alcanzan a ver sin telescopio, con su brillo y su color. Las líneas de las 29 constelaciones siguen las figuras más conocidas; hay otras maneras de unirlas.
- **Hacia dónde gira cada mundo.** El informe de la Unión Astronómica Internacional de 2015: B. A. Archinal y otros (2018), [*Celestial Mechanics and Dynamical Astronomy* 130:22](https://doi.org/10.1007/s10569-017-9805-5). La Tierra usa el ángulo de rotación del IERS.

[pruebas/efemerides.mjs](pruebas/efemerides.mjs) compara estas cuentas con Horizons en fechas que no se usaron para hacerlas.

## Lo que se lee

- **Mundos, objetos y naves.** Cada ficha y cada dato enlaza su fuente. Casi todas son páginas de la [NASA](https://science.nasa.gov/solar-system/), sus [hojas de datos planetarios](https://nssdc.gsfc.nasa.gov/planetary/factsheet/), JPL y la [ESA](https://www.esa.int/). Los textos están en `datos/mundos.json`, `datos/objetos.json` y `datos/sondas.json`.
- **Sucesos.** Los 56 llevan su fecha, su hora y su fuente en `datos/sucesos.json`: NASA, JPL, ESA, JAXA, NOAA, la Organización Internacional de Meteoros y prensa especializada cuando no había otra. Las pruebas vuelven a medir en la escena la distancia de 24 de ellos, y ninguna se aparta más de 5 % de lo que dice la ficha.
- **Lugares con nombre.** El [catálogo de nombres planetarios](https://planetarynames.wr.usgs.gov/) del USGS y la Unión Astronómica Internacional.
- **Las escalas grandes.** Cinturón de asteroides, Kuiper, burbuja del Sol, nube de Oort, estrellas vecinas y galaxia: cada dato enlaza su fuente, y están juntas en [src/temas.js](src/temas.js).
- **Tira una roca.** Las fórmulas de Collins, Melosh y Marcus (2005), [*Earth Impact Effects Program*](https://doi.org/10.1111/j.1945-5100.2005.tb00157.x), *Meteoritics & Planetary Science* 40, 817–840. Aquí están simplificadas: siempre es una roca de piedra, a 20 km/s y con una inclinación de 45°.

## Imágenes

- **La Tierra.** La textura NASA Blue Marble y el mapa de relieve del [ejemplo de three-globe](https://github.com/vasturiano/three-globe/tree/master/example/img), de Vasco Asturiano. Son las mismas que usa Meridiano, con la [licencia de three-globe](https://github.com/MartinCerda17/meridiano/blob/main/fuentes/three-globe-LICENSE).
- **Las luces de la noche.** 4,089 ciudades de más de 90 mil habitantes, con su lugar y su población, de [Wikidata](https://www.wikidata.org/wiki/Wikidata:Licensing), de dominio público (CC0). El brillo y los suburbios son un dibujo.
- **Los mapas de los mundos.** Diecisiete se visten con mapas públicos: catorce están hechos con fotos de las naves que los visitaron y tres son dibujos. Se bajaron el 31 de diciembre de 2026; la página, la licencia y el tamaño de cada uno están en [taller/mapas.json](taller/mapas.json), y su ficha en la sala enlaza el suyo. Los créditos completos van en [docs/licencias.txt](docs/licencias.txt).
  - Del [centro de astrogeología del USGS](https://astrogeology.usgs.gov/search): Mercurio, Marte y su relieve, Plutón, Caronte, Ío, Europa, Ganimedes, Calisto, Titán, Encélado, Tritón y Ceres. Los hicieron los equipos de las misiones MESSENGER, Viking, Mars Global Surveyor, New Horizons, Galileo, Voyager, Cassini y Dawn, de la NASA.
  - Del [Scientific Visualization Studio de la NASA](https://svs.gsfc.nasa.gov/4720): la Luna y su relieve, con datos de la sonda LRO.
  - De [NASA, JPL y Space Science Institute](https://science.nasa.gov/photojournal/cassinis-best-maps-of-jupiter-cylindrical-map/): Júpiter, visto por la Cassini en diciembre de 2000.
  - De [Solar System Scope](https://www.solarsystemscope.com/textures/), con licencia [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.es): Venus, Saturno con sus anillos y Neptuno. Son dibujos hechos a partir de imágenes de la NASA.
  - **Qué se les cambió.** Algunos se hicieron más chicos y a todos los de color se les cambió un poco. Las fotos en blanco y negro, y también las de Marte y Tritón, se tiñeron con colores aproximados. Lo que ninguna nave alcanzó a fotografiar se rellenó con un dibujo: una cuarta parte de Plutón, poco más de una cuarta parte de Caronte, poco más de una tercera parte de Tritón y un poco de los polos de Mercurio, Europa, Ganimedes y Calisto. Lo hace [taller/mapas.mjs](taller/mapas.mjs).
- Urano, el Sol, las demás lunas y los asteroides se pintan con código. El cielo y la Vía Láctea también.
- Iconos de Lucide y letras Fraunces y DM Sans: [licencias](docs/licencias.txt).

## Lo que es dibujo o aproximación

- **La superficie de los mundos.** En los que tienen mapa, lo grande es verdadero y los detalles más chicos son un dibujo. Las alturas de la Tierra, la Luna y Marte son medidas; en los demás, el relieve se calcula con lo claro y lo oscuro de la foto. En todos está exagerado para que se note. En los que no tienen mapa, el radio y los colores se acercan a los reales y los cráteres, las nubes y las bandas son inventados.
- **El suelo de Titán.** Desde afuera su bruma lo tapa. Al quitarla se ve el mapa que hizo la Cassini con luz infrarroja: el ojo no lo vería así, y el color es inventado.
- **El tamaño.** De lejos, los mundos y las naves se dibujan más grandes para que se vean. Al acercarte toman su tamaño verdadero. «Tamaños verdaderos» quita la ayuda.
- **Las formas.** Los asteroides, los cometas y las sondas son modelos sencillos: las naves llevan sus piezas principales, no todas. La del núcleo del 67P y la de Torifune son aproximadas.
- **Algunas naves cercanas.** La Estación Espacial, el Hubble y el Mars Reconnaissance Orbiter van en una órbita con su altura e inclinación, pero el punto exacto es de ejemplo. El SOHO se dibuja en su zona, entre la Tierra y el Sol.
- **El Sol y su viento.** Las corrientes, las erupciones de todos los días y la forma de las nubes de una tormenta son una recreación. En los sucesos con fecha, la nube llega a la hora que se registró.
- **Choques y bólidos.** El lugar y la hora son los reportados; si el lugar es aproximado, la ficha lo dice. El destello, el polvo y la huella que queda son un dibujo, más grande y más lento que lo verdadero. Chicxulub cae sobre la Tierra de hoy, aunque los continentes estaban en otra parte. DART chocó con Dimorfo, y aquí se ve sobre Dídimo.
- **La noche.** En las auroras y en los bólidos nocturnos hay una luz tenue, como de Luna, para que se distingan las costas. En los eclipses de Luna, la parte con Sol se ve clara y la sombra rojiza a la vez, como en una fotografía.
- **Lluvias de estrellas.** Los meteoros caen mucho más seguido que en la realidad.
- **La burbuja del Sol** se dibuja redonda. Su forma verdadera todavía se estudia.
- **La nube de Oort.** Nadie la ha visto directamente. Los puntos son un dibujo.
- **La Vía Láctea desde fuera.** Nadie la ha fotografiado así. La barra y los brazos siguen los mapas de M. J. Reid y otros (2019), [*The Astrophysical Journal* 885:131](https://doi.org/10.3847/1538-4357/ab4a11); las estrellas sueltas son inventadas.
- **El horizonte** de «El cielo» es un cerro cualquiera, no el paisaje de esa ciudad.

Si algo no cuadra, [cuéntalo aquí](https://github.com/MartinCerda17/espacio/issues/new) con el enlace a una fuente.
