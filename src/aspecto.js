// Cómo se pinta cada mundo. Radios en km (NASA, hojas de datos planetarios) y colores aproximados a los que vería el ojo.
// Los rasgos con nombre están en su lugar verdadero: [tipo, latitud, longitud este, tamaño en grados, color].
// tipo 0: mancha hundida · 1: cráter con rayos · 2: volcán · 3: casquete o zona clara
import { MAPAS } from './mapas.js'
const G = Math.PI / 180
export const punto = (la, lo) => [Math.cos(la * G) * Math.cos(lo * G), Math.cos(la * G) * Math.sin(lo * G), Math.sin(la * G)]
const aire = (r, g, b, w, alto, rojo = 1) => ({ c: [r, g, b, w], alto, rojo })
const MAR = '#5b5650', RAYO = '#d8d3ca'

export const ASPECTO = {
  sol: { r: 695700, tono: '#ffd9a0' },
  mercurio: { r: 2439.7, tono: '#c9bcae', roca: { claro: '#b3a99e', oscuro: '#6f675f', forma: [1.6, 0.55], semilla: 3, relieve: 1.5, rasgos: [[0, 31.7, 162, 18, '#a89c8c'], [1, -11.3, -31.2, 2.2, RAYO], [1, 27.6, 57.4, 1.6, RAYO], [1, -33.9, 12.5, 2.4, RAYO], [1, 57.8, 16.9, 1.6, RAYO], [0, -33, 87.5, 9, '#7d746b'], [0, 9, 88, 6, '#80776e']] } },
  venus: { r: 6051.8, tono: '#f4dfae', gas: { relieve: 0.30, forma: [0.9, 3.2, 0.20, 5], semilla: 5, bandas: [[-90, '#c2a062'], [-62, '#e6cf94'], [-38, '#d2ae6c'], [-15, '#ecd9a4'], [0, '#d9b97a'], [18, '#efdeac'], [40, '#cfa966'], [62, '#e8d298'], [90, '#bf9c60']] }, aire: aire(1.1, 0.86, 0.5, 0.75, 0.0045) },
  tierra: { r: 6378.1, achata: 0.00335, tono: '#8fc0ff', foto: 'tierra', roca: { claro: '#3b78b8', oscuro: '#1c4680', forma: [1.5, 0.05], semilla: 19, rasgos: [] }, relieve: 0.8, sombreado: 0.4, nubes: true, aire: aire(0.2, 0.5, 1.25, 0.36, 0.0052) },
  luna: { r: 1737.4, tono: '#d8d5cf', roca: { claro: '#aaa59d', oscuro: '#8b867f', forma: [1.4, 0.5], semilla: 11, relieve: 1.5, rasgos: [[0, 32.8, -15.6, 18.5, MAR], [0, 28, 17.5, 11, MAR], [0, 8.5, 31.4, 13, MAR], [0, 17, 59.1, 8, MAR], [0, -7.8, 51.3, 12, MAR], [0, -15.2, 35.5, 5.6, MAR], [0, -21.3, -16.6, 11, MAR], [0, -24.4, -38.6, 6.8, MAR], [0, -10, -23.1, 7, MAR], [0, 22, -58, 18, MAR], [0, 2, -50, 17, MAR], [0, 45, -48, 9, MAR], [0, 7.5, -30.9, 9, MAR], [0, 13.3, 3.6, 4.2, MAR], [0, 57, -10, 6, MAR], [0, 57, 10, 6, MAR], [0, 55, 28, 5, MAR], [0, 27.3, 147.9, 4.4, MAR], [0, -19.4, -92.8, 5, MAR], [0, -53, -169, 34, '#8c8780'], [0, 51.6, -9.4, 1.7, MAR], [1, -43.3, -11.4, 1.6, RAYO], [1, 9.6, -20.1, 1.6, RAYO], [1, 8.1, -38, 0.8, RAYO], [1, 23.7, -47.4, 0.9, '#efe9dc'], [1, 16.1, 46.8, 0.7, RAYO], [1, 35.9, 102.8, 0.7, RAYO], [1, -8.9, 61, 1.9, RAYO], [1, -58, -14, 3.4, '#a29d95']] } },
  marte: { r: 3396.2, achata: 0.00589, tono: '#ffb184', roca: { claro: '#cf8d5c', oscuro: '#9c5a37', forma: [1.5, 0.22], semilla: 7, relieve: 1.4, rasgos: [[0, 8.4, 69.5, 11, '#5a3b2c'], [0, 47, -22, 17, '#66453a'], [0, -4, 0, 7, '#5f4032'], [0, -25, -40, 17, '#6b4736'], [0, -33, 145, 22, '#6e4937'], [0, -20, 105, 17, '#6b4736'], [0, -28, -90, 8, '#6a4635'], [0, -38, -8, 14, '#6d4a39'], [0, 50, 110, 16, '#8a5a40'], [3, -42.4, 70.5, 17, '#dba274'], [3, -49.7, -44, 8, '#d99f72'], [2, 18.65, -133.8, 5.4, '#c98a5e'], [2, 11.9, -104.5, 3.8, '#c4855a'], [2, 1.5, -113, 3.4, '#c4855a'], [2, -8.3, -120.1, 4, '#c4855a'], [2, 25, 147.2, 4, '#c98c60'], [0, -7, -98, 4, '#6f4431'], [0, -7.5, -86, 3.2, '#6a3f2d'], [0, -10, -76, 3.6, '#64392a'], [0, -11.5, -68, 3.6, '#61372a'], [0, -13.5, -59, 3.2, '#64392a'], [0, -13, -49, 3.4, '#6a3f2d'], [0, -7, -40, 3.4, '#704632'], [3, 88, 0, 10, '#f4efe8'], [3, -87, -45, 6.5, '#f4efe8']] }, aire: aire(1.0, 0.68, 0.44, 0.075, 0.007, 0.2) },
  jupiter: { r: 71492, achata: 0.06487, tono: '#f0d9b8', gas: { relieve: 0.10, forma: [2.1, 1.15, 0.36, 23], semilla: 2, bandas: [[-90, '#7f7a78'], [-65, '#958b85'], [-53, '#ab9e92'], [-46, '#9d897a'], [-41, '#c6b6a2'], [-35, '#d8cbb7'], [-30, '#bfa386'], [-27, '#e8dfd0'], [-20.5, '#eae1d1'], [-18, '#ad7650'], [-14, '#925738'], [-10, '#b88058'], [-7.4, '#a26443'], [-5, '#e6d8bf'], [0, '#f1e7d2'], [5.5, '#e6d2ae'], [7, '#8a5134'], [12, '#9b5836'], [16.5, '#b28059'], [18.5, '#ede1cb'], [22.5, '#e2cdac'], [24, '#a97650'], [28, '#c9ad8d'], [32, '#ddccb2'], [38, '#b1987f'], [45, '#bcaa97'], [56, '#9d9087'], [70, '#898180'], [90, '#77726f']], rasgos: [[0, -22.4, -50, 6.6, '#bb5a37', 1], [0, -33, 20, 2.6, '#d49a78', 0.9], [0, -40.5, 80, 1.7, '#f1e9dc', 0.9], [0, -40.5, 104, 1.6, '#f1e9dc', 0.9], [0, -40.5, 131, 1.7, '#f1e9dc', 0.9], [0, -40.5, 158, 1.5, '#f1e9dc', 0.9], [0, 15, -120, 2.1, '#6d3f2b', 0.8], [0, 15, 65, 1.8, '#6d3f2b', 0.8]] }, aire: aire(0.75, 0.62, 0.48, 0.16, 0.0035, 0.5) },
  saturno: { r: 60268, achata: 0.09796, tono: '#f5e2b4', gas: { relieve: 0.07, forma: [2, 0.62, 0.17, 25], semilla: 9, bandas: [[-90, '#8d7a4e'], [-70, '#a8925f'], [-60, '#c4ad78'], [-52, '#ab935e'], [-45, '#d6c18c'], [-38, '#bfa56c'], [-30, '#e0cd9a'], [-22, '#c9b079'], [-16, '#e9d9ac'], [-9, '#d8c08a'], [-3, '#f6ebc9'], [4, '#f3e6bf'], [9, '#d3ba83'], [15, '#eadaac'], [22, '#c4a970'], [29, '#dec996'], [36, '#b99e68'], [44, '#cdb682'], [53, '#a8935f'], [62, '#b3a274'], [70, '#8f8a68'], [78, '#738476'], [90, '#536f74']] }, aire: aire(0.8, 0.7, 0.45, 0.16, 0.004, 0.4), anillo: { de: 69416, a: 141000, tipo: 'saturno' } },
  urano: { r: 25559, achata: 0.02293, tono: '#bfeef2', gas: { relieve: 0.012, forma: [1.2, 0.7, 0.02, 8], semilla: 4, bandas: [[-90, '#9fcfd6'], [-40, '#a4d6dc'], [0, '#a9dce1'], [38, '#b3e2e6'], [50, '#c6ebec'], [90, '#cdeeee']] }, aire: aire(0.45, 0.85, 1.0, 0.24, 0.005, 0.2), anillo: { de: 41000, a: 51800, tipo: 'urano' } },
  neptuno: { r: 24764, achata: 0.01708, tono: '#a5c8ff', gas: { relieve: 0.16, forma: [1.6, 1.2, 0.16, 12], semilla: 8, bandas: [[-90, '#4d7fc0'], [-62, '#6fa3dc'], [-42, '#5b90d0'], [-25, '#77abe2'], [-8, '#6399d8'], [8, '#7db0e4'], [28, '#6a9fda'], [50, '#5a8dcc'], [90, '#4c7cbb']], rasgos: [[0, -20, 30, 7, '#5b88bd', 0.7], [0, -27, 32, 3.4, '#dcecf8', 0.7], [0, -42, 90, 2.2, '#dcecf8', 0.6], [0, 28, -80, 2.4, '#dcecf8', 0.55]] }, aire: aire(0.35, 0.68, 1.25, 0.28, 0.005, 0.2), anillo: { de: 52800, a: 63300, tipo: 'neptuno' } },
  ceres: { r: 469.7, achata: 0.075, tono: '#b9b5af', roca: { claro: '#817d78', oscuro: '#5c5955', forma: [2.2, 0.6], semilla: 21, relieve: 1.7, rasgos: [[1, 19.8, -120.7, 5.5, '#f6f6f2'], [1, 42.5, 45.2, 4, '#9a968f'], [2, -10.5, -44, 2.6, '#a19d97'], [0, -23, 129, 16, '#6d6a65']] } },
  pluton: { r: 1188.3, tono: '#ecd6b8', roca: { claro: '#d2b592', oscuro: '#8d6248', forma: [1.4, 0.24], semilla: 13, relieve: 1.5, rasgos: [[3, 24, 178, 18, '#efe4d2'], [3, 6, 196, 17, '#ead9c0'], [0, -7, 112, 13, '#4c2f25'], [0, -9, 135, 14, '#4e3026'], [0, -5, 90, 12, '#51342a'], [0, -14, 60, 12, '#5a3b2f'], [3, 82, 0, 20, '#d9b78c']] }, aire: aire(0.4, 0.62, 1.1, 0.035, 0.016, 0) },
  caronte: { r: 606, tono: '#c9c4bd', roca: { claro: '#a8a29a', oscuro: '#7d7771', forma: [1.7, 0.4], semilla: 17, relieve: 1.6, rasgos: [[3, 82, 0, 24, '#875b49'], [0, -5, 0, 26, '#8f8983']] } },
  eris: { r: 1163, tono: '#eef0f2', roca: { claro: '#eceae6', oscuro: '#cfcac4', forma: [1.8, 0.25], semilla: 23, relieve: 1, rasgos: [] } },
  haumea: { r: 780, tono: '#e9ecef', roca: { claro: '#dfe2e4', oscuro: '#b9babb', forma: [2, 0.3], semilla: 24, relieve: 1.2, rasgos: [[0, 0, 60, 16, '#a5766a']] }, ejes3: [1.31, 1.0, 0.68] },
  makemake: { r: 715, tono: '#e8c7ae', roca: { claro: '#d9b096', oscuro: '#b0816a', forma: [1.8, 0.25], semilla: 25, relieve: 1, rasgos: [] } },
  sedna: { r: 498, tono: '#e39b7d', roca: { claro: '#b5644a', oscuro: '#824533', forma: [1.8, 0.35], semilla: 26, relieve: 1.2, rasgos: [] } },
  quaoar: { r: 545, tono: '#d8b7a4', roca: { claro: '#a58270', oscuro: '#75594c', forma: [1.8, 0.35], semilla: 27, relieve: 1.2, rasgos: [] } },
  fobos: { r: 11.1, tono: '#a89b8f', mesa: { claro: '#7a6d62', oscuro: '#544a42', semilla: 31, forma: [1.18, 1, 0.82] } },
  deimos: { r: 6.2, tono: '#b5a797', mesa: { claro: '#8d7f70', oscuro: '#655a4f', semilla: 32, forma: [1.25, 1, 0.85] } },
  io: { r: 1821.6, tono: '#f7e48c', roca: { claro: '#e2cd78', oscuro: '#b98a45', forma: [2.2, 0], grietas: -1, semilla: 41, relieve: 1.1, rasgos: [[0, -18, 105, 9, '#a4461f'], [0, -18, 105, 3.4, '#39291f'], [0, 13, 52, 4.4, '#3b2c22'], [0, 63, -145, 4, '#5a3a24'], [0, 0, 153, 4, '#6b4026'], [0, 20, 169, 3.6, '#4d3424'], [0, -12, -153, 3.4, '#56371f'], [3, -40, 20, 13, '#f3ecd0'], [3, 30, -40, 12, '#f1e9c8'], [3, 8, -110, 11, '#f0e5ba'], [0, 88, 0, 22, '#8a5a34'], [0, -88, 0, 22, '#875632'], [2, -10, -60, 2.4, '#dcb85c'], [2, 42, 80, 2, '#d6b25a']] } },
  europa: { r: 1560.8, tono: '#f3ead9', roca: { claro: '#e9e1d2', oscuro: '#cbb99f', mancha: '#8b5a3f', forma: [1.6, 0], semilla: 43, relieve: 0.8, grietas: 0.9, rasgos: [[1, -25, 89, 1.2, '#f5f1e8'], [0, 0, -100, 16, '#b99d80']] } },
  ganimedes: { r: 2631.2, tono: '#cfc2b0', roca: { claro: '#ab9e8d', oscuro: '#64594e', mancha: '#bdb2a4', forma: [1.5, 0.42], semilla: 45, relieve: 1.2, grietas: 0.45, rasgos: [[0, 45, -127, 27, '#5d5248'], [0, 38, 80, 18, '#61564b'], [1, -38, -166.4, 2.4, '#e6dfd3'], [1, 11, -27.3, 1.8, '#e6dfd3'], [3, 86, 0, 20, '#c2b8ab'], [3, -86, 0, 20, '#bcb2a5']] } },
  calisto: { r: 2410.3, tono: '#a89a88', roca: { claro: '#776b5e', oscuro: '#403831', forma: [2.1, 0.7], semilla: 47, relieve: 1.6, rasgos: [[3, 14, -56, 7, '#a69a8b'], [3, 30, -140, 5.5, '#978b7c'], [1, 59, 18, 1.6, '#d7cfc2'], [1, -1, 100, 1.5, '#d2c9bc']] } },
  mimas: { r: 198.2, tono: '#dad8d4', roca: { claro: '#c4c1bc', oscuro: '#97948f', forma: [2.4, 0.85], semilla: 51, relieve: 2.1, rasgos: [[1, -1.4, -111.8, 18, '#cdcac4']] } },
  encelado: { r: 252.1, tono: '#ffffff', roca: { claro: '#f5f8fa', oscuro: '#dbe4e9', mancha: '#8bb3c7', forma: [2, 0.2], semilla: 53, relieve: 1.1, grietas: 0.7, rasgos: [] } },
  tetis: { r: 531.1, tono: '#eceae6', roca: { claro: '#d8d6d2', oscuro: '#b3b0ab', forma: [2.2, 0.75], semilla: 55, relieve: 1.7, rasgos: [[1, 32.8, -128.9, 20, '#dedcd7']] } },
  dione: { r: 561.4, tono: '#dfddd8', roca: { claro: '#cbc9c4', oscuro: '#8d8a85', mancha: '#e9e8e4', forma: [1.9, 0.65], semilla: 57, relieve: 1.6, grietas: 0.55, rasgos: [] } },
  rea: { r: 763.8, tono: '#dbd8d2', roca: { claro: '#c6c3bc', oscuro: '#97938c', forma: [2, 0.7], semilla: 59, relieve: 1.6, rasgos: [[1, -12, -112, 2.6, '#e8e6e0']] } },
  titan: { r: 2574.7, tono: '#ffc46e', gas: { relieve: 0.05, forma: [1, 0.8, 0.05, 5], semilla: 61, bandas: [[-90, '#a8702c'], [-50, '#c98a3c'], [-15, '#d69a48'], [10, '#cf9242'], [35, '#bd8036'], [60, '#9c672a'], [90, '#7d5224']] }, aire: aire(1.1, 0.60, 0.22, 0.5, 0.020, 0.5) },
  japeto: { r: 734.5, tono: '#c9b9a4', roca: { claro: '#d9d1c4', oscuro: '#aaa093', forma: [1.9, 0.65], semilla: 63, relieve: 1.9, rasgos: [[0, 0, -90, 54, '#3a2b22'], [0, 2, -130, 30, '#3d2d24'], [0, 0, -48, 28, '#40302a']] } },
  miranda: { r: 235.8, tono: '#d7d8d9', roca: { claro: '#bfc0c0', oscuro: '#8b8c8d', mancha: '#6f7072', forma: [2.6, 0.55], semilla: 71, relieve: 2.4, grietas: 0.6, rasgos: [] } },
  ariel: { r: 578.9, tono: '#d6d3d0', roca: { claro: '#c0bdb9', oscuro: '#8f8c89', mancha: '#7b7876', forma: [2, 0.6], semilla: 73, relieve: 1.6, grietas: 0.4, rasgos: [] } },
  umbriel: { r: 584.7, tono: '#a4a2a0', roca: { claro: '#6f6d6b', oscuro: '#4d4b4a', forma: [2, 0.7], semilla: 75, relieve: 1.6, rasgos: [[1, -7.9, 86, 6, '#c9c7c4']] } },
  titania: { r: 788.9, tono: '#d0c7bf', roca: { claro: '#ada49c', oscuro: '#7e766f', forma: [2, 0.6], semilla: 77, relieve: 1.6, rasgos: [] } },
  oberon: { r: 761.4, tono: '#c9beb5', roca: { claro: '#9f948b', oscuro: '#70675f', forma: [2, 0.7], semilla: 79, relieve: 1.6, rasgos: [[1, -46, 46, 7, '#c7bdb3']] } },
  triton: { r: 1353.4, tono: '#f1dcd2', roca: { claro: '#d5c4ba', oscuro: '#a99b94', forma: [2.3, 0.1], semilla: 81, relieve: 1, grietas: 0.3, mancha: '#8f8580', rasgos: [[3, -80, 0, 48, '#ecd5cb']] }, aire: aire(0.5, 0.7, 1.1, 0.012, 0.01, 0) },
}
for (const id in MAPAS) if (id !== 'titan') ASPECTO[id].foto = id
// Rocas con forma propia: su tamaño sale de datos/cuerpos.json.
const mesa = (claro, oscuro, semilla, forma = [1.3, 1, 0.9], extra = {}) => ({ tono: claro, mesa: { claro, oscuro, semilla, forma, ...extra } })
export const ROCAS = {
  asteroide: mesa('#a3968a', '#5e554e', 90), cometa: mesa('#5c554f', '#2f2a27', 91, [1.5, 1, 0.85]), interestelar: mesa('#8d6a58', '#4a352b', 92, [1.4, 1, 0.9]),
  vesta: mesa('#b8aa9a', '#756a5e', 93, [1.07, 1.03, 0.86]), palas: mesa('#a6a6a4', '#6b6b6a', 94, [1.08, 1.02, 0.94]), eros: mesa('#b79a78', '#74604a', 95, [2.05, 0.82, 0.82]), psique: mesa('#a7a29b', '#625e59', 96, [1.24, 1, 0.8], { metal: 0.5 }),
  bennu: mesa('#6f6c69', '#3b3937', 97, [1, 1, 0.92], { trompo: 1 }), ryugu: mesa('#5f5c59', '#343230', 98, [1, 1, 0.9], { trompo: 1 }), didimo: mesa('#9b9288', '#5b544d', 99, [1.05, 1, 0.78], { trompo: 0.8 }), itokawa: mesa('#a5988a', '#625950', 100, [1.7, 0.92, 0.7], { doble: 0.6 }),
  apophis: mesa('#a89887', '#655a4e', 101, [1.35, 1, 0.92], { doble: 0.35 }), oumuamua: mesa('#a0644b', '#5d3527', 102, [3.4, 0.62, 0.42]), '67p': mesa('#5b554f', '#2c2825', 103, [1.35, 1, 0.8], { doble: 1 }), halley: mesa('#4b4540', '#25211e', 104, [1.9, 1, 0.95]),
}
export const NOMBRE = { sol: 'Sol', mercurio: 'Mercurio', venus: 'Venus', tierra: 'Tierra', luna: 'Luna', marte: 'Marte', jupiter: 'Júpiter', saturno: 'Saturno', urano: 'Urano', neptuno: 'Neptuno', pluton: 'Plutón', ceres: 'Ceres', eris: 'Eris', haumea: 'Haumea', makemake: 'Makemake', sedna: 'Sedna', quaoar: 'Quaoar', fobos: 'Fobos', deimos: 'Deimos', io: 'Ío', europa: 'Europa', ganimedes: 'Ganimedes', calisto: 'Calisto', mimas: 'Mimas', encelado: 'Encélado', tetis: 'Tetis', dione: 'Dione', rea: 'Rea', titan: 'Titán', japeto: 'Jápeto', miranda: 'Miranda', ariel: 'Ariel', umbriel: 'Umbriel', titania: 'Titania', oberon: 'Oberón', triton: 'Tritón', caronte: 'Caronte' }

const rgb = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16))
export const lineal = (h) => rgb(h).map((v) => (v / 255) ** 2.2)
// Las bandas de un gigante, como una tira de color de polo a polo.
export function tira(bandas) {
  const d = new Uint8Array(512 * 4)
  for (let k = 0, n = 0; k < 512; k++) {
    const la = (k / 511) * 180 - 90
    while (n < bandas.length - 2 && la > bandas[n + 1][0]) n++
    const [a, ca] = bandas[n], [b, cb] = bandas[n + 1], s = Math.max(0, Math.min(1, (la - a) / (b - a))), f = s * s * (3 - 2 * s), A = rgb(ca), B = rgb(cb)
    for (let c = 0; c < 3; c++) d[k * 4 + c] = A[c] + (B[c] - A[c]) * f
    d[k * 4 + 3] = 255
  }
  return d
}
// Los anillos de Saturno de adentro hacia afuera, con sus huecos: C, B, división de Cassini, A, Encke y F.
export function aro({ de, a, tipo }, N = 2048) {
  const d = new Uint8Array(N * 4); let s = 7
  const az = () => ((s = (s * 16807) % 2147483647) / 2147483647), olas = Array.from({ length: 60 }, () => [az() * 900 + 30, az() * 6.3, az()])
  const ruido = (u) => olas.reduce((n, [f, p, w]) => n + Math.sin(u * f + p) * w, 0) / 9
  const sube = (x, p, q) => { const t = Math.max(0, Math.min(1, (x - p) / (q - p))); return t * t * (3 - 2 * t) }
  for (let k = 0; k < N; k++) {
    const u = k / (N - 1), r = de + (a - de) * u, w = ruido(u); let o = 0, c = [214, 196, 164]
    if (tipo === 'saturno') {
      if (r < 74500) { o = 0.025; c = [150, 140, 126] }
      else if (r < 91975) { o = 0.12 + 0.18 * sube(r, 74500, 91000) + w * 0.13; c = [148, 134, 114] }
      else if (r < 117570) { o = 0.78 + 0.18 * sube(r, 92000, 101000) + w * 0.16; const q = 0.80 + 0.12 * sube(r, 92000, 108000) + w * 0.24; c = [236 * q, 214 * q, 178 * q] }
      else if (r < 122050) { o = 0.09 + w * 0.05 + 0.1 * sube(r, 118200, 120000); c = [150, 142, 130] }
      else if (r < 136770) { o = 0.62 - 0.1 * sube(r, 122100, 136000) + w * 0.09; const q = 0.92 + w * 0.12; c = [200 * q, 184 * q, 158 * q]; if (Math.abs(r - 133589) < 190) o = 0.01; if (Math.abs(r - 136505) < 45) o = 0.05 }
      else if (Math.abs(r - 140180) < 90) { o = 0.35; c = [200, 192, 180] }
      else o = 0
    } else if (tipo === 'urano') { c = [120, 122, 126]; for (const [q, g, m] of [[41837, 8, 0.4], [42234, 8, 0.4], [42571, 8, 0.4], [44718, 14, 0.5], [45661, 14, 0.5], [47176, 8, 0.4], [47627, 10, 0.45], [48300, 12, 0.45], [51149, 45, 0.85]]) if (Math.abs(r - q) < g + 6) o = Math.max(o, m) }
    else { c = [130, 134, 150]; if (Math.abs(r - 53200) < 40) o = 0.12; if (Math.abs(r - 62932) < 30) o = 0.2; if (r > 53200 && r < 57200) o = Math.max(o, 0.02) }
    for (let m = 0; m < 3; m++) d[k * 4 + m] = Math.max(0, Math.min(255, c[m])); d[k * 4 + 3] = Math.max(0, Math.min(1, o)) * 255
  }
  return d
}
