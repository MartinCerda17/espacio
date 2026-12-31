// ¿Qué pasa si cae una roca? Cuentas de Collins, Melosh y Marcus (2005), «Earth Impact Effects Program»,
// simplificadas: piedra de 3,000 kg/m³, 20 km/s y 45°.
import { num } from './ui.js'
const DENS = 3000, V = 20000, SEN = Math.SQRT1_2
export function roca(m, en) {
  const energia = ((Math.PI / 6) * DENS * m ** 3 * V * V) / 2, kt = energia / 4.184e12, luna = en === 'luna', g = luna ? 1.62 : 9.8, blanco = luna ? 2700 : 2500
  // En la Tierra, las de piedra de menos de unos 60 m se rompen en el aire.
  const crater = luna || m > 60, dt = 1.161 * (DENS / blanco) ** (1 / 3) * m ** 0.78 * V ** 0.44 * g ** -0.22 * SEN ** (1 / 3), dc = luna ? 18000 : 3200, d = dt * 1.25 < dc ? dt * 1.25 : (1.17 * dt ** 1.13) / dc ** 0.13
  const mide = (x) => (x < 950 ? num(x < 100 ? Math.round(x) : Math.round(x / 10) * 10) + ' m' : num(x / 1000, x < 1e4 ? 1 : 0) + ' km')
  const fuerza = kt < 1 ? num(kt * 1000) + ' toneladas de dinamita' : kt < 1000 ? num(kt) + ' mil toneladas de dinamita' : kt < 1e6 ? num(kt / 1000) + ' millones de toneladas de dinamita' : kt < 1e9 ? num(kt / 1e6) + ' mil millones de toneladas de dinamita' : num(kt / 1e9) + ' billones de toneladas de dinamita'
  const texto = luna ? 'La Luna no tiene aire que la frene. Hasta una piedra pequeña llega al suelo y deja un cráter que dura millones de años.' : m <= 4 ? 'Se quema y se rompe en lo alto. Desde el suelo se ve una bola de fuego muy brillante, y a veces caen piedritas.' : m <= 30 ? 'Estalla en el aire. El destello brilla más que el Sol y el golpe de aire rompe ventanas en toda una ciudad.' : m <= 60 ? 'Estalla antes de tocar el suelo. El golpe de aire puede tumbar un bosque entero.' : m < 900 ? 'Atraviesa el aire y deja un cráter enorme. Destruiría toda una región.' : m < 5000 ? 'El polvo que levanta oscurecería el cielo de todo el planeta durante meses.' : 'Cambiaría la vida en toda la Tierra, como pasó hace 66 millones de años. No se conoce ninguna de este tamaño que venga hacia acá.'
  return { crater, ancho: crater ? d : 0, texto, filas: [['Energía', 'Como ' + fuerza], ['Cráter', crater ? `Unos ${mide(d)} de ancho` : 'No deja: estalla en el aire']] }
}
