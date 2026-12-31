// Los mundos que se visten con fotos de verdad. Cada mapa va en docs/mapas y solo se pide al acercarse a su mundo.
// al: qué longitud queda al centro del mapa · alto: cuánto sube lo claro · crater y grano: el detalle dibujado, más chico que las fotos · relieve: qué tanto se marca
// sombra: qué tan altos se toman los montes para la sombra que echan. Las fotos ya traen las suyas, así que ahí es poca.
// medido: sus alturas también son datos · cc: la licencia CC BY 4.0 pide decir qué se cambió
// tope: aplana las laderas más paradas, que con el relieve medido saldrían negras
// nave y fuente: de dónde salió · nota: qué parte es dibujo
const USGS = (n, s) => ['USGS: ' + n, 'https://astrogeology.usgs.gov/search/map/' + s], SSS = ['Solar System Scope', 'https://www.solarsystemscope.com/textures/'], SVS = ['NASA SVS: mapa de la Luna', 'https://svs.gsfc.nasa.gov/4720']
const GRIS = 'Las fotos son en blanco y negro y el color es aproximado.'
export const MAPAS = {
  mercurio: { alto: 0.5, crater: 0.5, grano: 0.5, relieve: 1.1, nave: 'la sonda MESSENGER', fuente: USGS('mosaico de Mercurio', 'mercury_messenger_mdis_global_color_mosaic_665m'), nota: 'Los colores se suavizaron para acercarlos a lo que vería el ojo. Un poco del polo norte es dibujo.' },
  venus: { cc: true, alto: 0.25, relieve: 0.3, texto: 'Las nubes son un dibujo hecho a partir de imágenes de la NASA. Tapan todo el suelo.', fuente: SSS },
  luna: { medido: true, crater: 0.42, grano: 0.4, relieve: 1.3, sombra: 0.025, tope: 1, nave: 'la sonda LRO', fuente: SVS, nota: 'Las alturas también son medidas.' },
  marte: { medido: true, crater: 0.16, grano: 0.45, relieve: 1.25, sombra: 0.015, tope: 1, nave: 'las naves Viking', fuente: USGS('mosaico de Marte', 'mars_viking_colorized_global_mosaic_232m'), nota: 'El relieve lo midió la Mars Global Surveyor. El color es aproximado: sale de lo claro y lo oscuro de las fotos.' },
  jupiter: { al: 1.8, alto: 0.35, relieve: 0.12, nave: 'la Cassini en el año 2000', fuente: ['NASA: mapa de Júpiter', 'https://science.nasa.gov/photojournal/cassinis-best-maps-of-jupiter-cylindrical-map/'], nota: 'Sus nubes cambian: hoy no están igual.' },
  saturno: { cc: true, alto: 0.3, relieve: 0.07, texto: 'Las franjas y los anillos son un dibujo hecho a partir de imágenes de la NASA.', fuente: SSS },
  neptuno: { cc: true, alto: 0.4, relieve: 0.14, texto: 'Las nubes son un dibujo hecho a partir de imágenes de la Voyager 2, de 1989. La mancha oscura de entonces ya no existe.', fuente: SSS },
  ceres: { alto: 0.35, crater: 0.4, grano: 0.5, relieve: 1.1, nave: 'la sonda Dawn', fuente: USGS('mosaico de Ceres', 'ceres_dawn_fc_global_mosaic_140m'), nota: GRIS },
  pluton: { al: 180, alto: 0.22, crater: 0.1, grano: 0.4, relieve: 1, nave: 'la New Horizons', fuente: USGS('mosaico de Plutón', 'pluto_new_horizons_lorri_mvic_global_mosaic_300m'), nota: GRIS + ' Su sur estaba a oscuras cuando pasó la nave: esa parte es un dibujo.' },
  caronte: { alto: 0.3, crater: 0.25, grano: 0.45, relieve: 1.1, nave: 'la New Horizons', fuente: USGS('mosaico de Caronte', 'charon_new_horizons_lorri_mvic_global_mosaic_300m'), nota: GRIS + ' Su sur estaba a oscuras cuando pasó la nave: esa parte es un dibujo.' },
  io: { alto: 0.16, grano: 0.35, relieve: 0.9, nave: 'las naves Galileo y Voyager', fuente: USGS('mosaico de Ío', 'io_galileo_ssi_voyager_color_merged_global_mosaic_1km'), nota: 'Los colores se suavizaron para acercarlos a lo que vería el ojo.' },
  europa: { al: 180, alto: 0.13, grano: 0.25, relieve: 0.7, nave: 'las naves Galileo y Voyager', fuente: USGS('mosaico de Europa', 'europa_voyager_galileo_ssi_global_mosaic_500m'), nota: GRIS + ' Un poco del polo sur es dibujo.' },
  ganimedes: { al: 180, alto: 0.35, crater: 0.22, grano: 0.45, relieve: 1.1, nave: 'las naves Galileo y Voyager', fuente: USGS('mosaico de Ganimedes', 'ganymede_voyager_galileo_ssi_color_global_mosaic_1_4km'), nota: 'Los cortes rectos son uniones entre fotos y un poco de los polos es dibujo.' },
  calisto: { al: 180, alto: 0.25, crater: 0.42, grano: 0.5, relieve: 1.2, nave: 'las naves Galileo y Voyager', fuente: USGS('mosaico de Calisto', 'callisto_galileo_voyager_global_mosaic_1km'), nota: GRIS + ' Un poco de los polos es dibujo.' },
  titan: { al: 180, grano: 0.25, alto: 0.03, relieve: 0.6, nave: 'la Cassini', fuente: USGS('mosaico de Titán', 'titan_cassini_iss_global_mosaic_4005m'), nota: 'Los cortes rectos son uniones entre fotos. Una parte del norte no tiene foto: ahí es dibujo.' },
  encelado: { alto: 0.16, grano: 0.25, relieve: 0.9, nave: 'la Cassini', fuente: USGS('mosaico de Encélado', 'enceladus_cassini_global_mosaic_110m'), nota: GRIS },
  triton: { alto: 0.2, grano: 0.3, relieve: 0.9, nave: 'la Voyager 2', fuente: USGS('mosaico de Tritón', 'triton_voyager_2_global_color_mosaic_600m'), nota: 'Casi todo su norte estaba a oscuras cuando pasó la nave: esa parte es un dibujo. El color es aproximado.' },
}
