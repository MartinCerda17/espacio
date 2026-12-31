// La Vía Láctea vista desde afuera: puntos de luz, nubes de gas y polvo.
// Nadie la ha fotografiado así. La barra y los brazos siguen los mapas de M. Reid y colegas (2019, ApJ 885:131);
// las estrellas sueltas son inventadas. Un disco de radio 1 mide 50,000 años luz y el Sol está en (-0.534, 0, 0).
const { PI, sin, cos, exp, sqrt, log, floor, abs, max, min, tan } = Math, G = PI / 180, KPC = 1 / 15.33
// Cada brazo: a qué distancia del centro pasa y con qué ángulo respecto al Sol, cuánto se abre y qué tan marcado es.
const BRAZOS = [[4.46, 18, 13, 0.75], [4.91, 23, 13.2, 1.25], [6.04, 24, 12.6, 0.85], [8.87, 40, 10.6, 1.2], [12.24, 18, 9.4, 0.6]]
const LOCAL = [8.26, 9, 11.4, 0.5]
export async function galaxia(n) {
  let s = 20261230
  const az = () => ((s = (s * 16807) % 2147483647) / 2147483647), nor = () => sqrt(-2 * log(1 - az() * 0.999999)) * cos(2 * PI * az())
  const a = new Float32Array(n * 4), b = new Float32Array(n * 4)
  const enBrazo = (B, ancho) => {
    // Hacia afuera el brazo se atrasa: por eso se abre en espiral.
    const r = 3 + 11.5 * az() ** 0.75, t = PI - (B[1] - log(r / B[0]) / tan(B[2] * G) / G) * G, w = nor() * ancho * (0.5 + r * 0.075)
    return [(r + w) * cos(t) * KPC, (r + w) * sin(t) * KPC, r]
  }
  const elige = () => { let x = az() * 5.15; for (const B of BRAZOS) if ((x -= B[3]) < 0) return B; return LOCAL }
  const A = -28 * G + PI
  const barra = (l, w, h) => { const x = nor() * l, y = nor() * w; return [(x * cos(A) - y * sin(A)) * KPC, (x * sin(A) + y * cos(A)) * KPC, nor() * h * KPC] }
  const nube = floor(n * 0.07), polvo = 0
  for (let k = 0; k < n; k++) {
    let x, y, z, tam, c, f, al = 0
    if (k < nube) {
      // Primero el resplandor: muchas manchas grandes y muy tenues.
      const u = az()
      if (u < 0.6) { [x, y, z] = barra(1.1, 0.6, 0.42); tam = 0.05 + az() * 0.09; c = [1, 0.74, 0.46]; f = 0.016 }
      else if (u < 0.8) { const r = 4.6 * -log(1 - az() * 0.96), t = az() * 2 * PI; x = r * cos(t) * KPC; y = r * sin(t) * KPC; z = nor() * 0.12 * KPC; tam = 0.09 + az() * 0.10; c = [0.85, 0.72, 0.62]; f = 0.008 }
      else { const B = elige(); let r; [x, y, r] = enBrazo(B, 0.34); z = nor() * 0.07 * KPC; tam = 0.022 + az() * 0.05; const q = min(1, r / 11); c = [0.80 - q * 0.38, 0.72 - q * 0.10, 0.70 + q * 0.32]; f = 0.014 * (1.25 - q * 0.6) }
    } else if (k < nube + polvo) {
      // Polvo por el lado de adentro de cada brazo, y dos carriles en la barra.
      if (az() < 0.12) { const l = (az() * 2 - 1) * 3.6, w = 0.55 * Math.sign(l) + nor() * 0.12; x = (l * cos(A) - w * sin(A)) * KPC; y = (l * sin(A) + w * cos(A)) * KPC } else { const B = elige(), v = enBrazo(B, 0.13), r = Math.hypot(v[0], v[1]), q = 1 - 0.36 * KPC / max(0.05, r); x = v[0] * q; y = v[1] * q }
      z = nor() * 0.03 * KPC; tam = 0.008 + az() * az() * 0.030; c = [0, 0, 0]; f = 1; al = -(0.10 + az() * 0.20)
    } else {
      const u = az()
      if (u < 0.17) { [x, y, z] = barra(1.9, 0.7, 0.38); c = [1, 0.80 + az() * 0.1, 0.55 + az() * 0.15]; f = 0.35 + az() * 0.5; tam = 0.0017 + az() * 0.0016 }
      else if (u < 0.36) { const r = 4.4 * -log(1 - az() * 0.97), t = az() * 2 * PI; x = r * cos(t) * KPC; y = r * sin(t) * KPC; z = nor() * 0.16 * KPC; c = [1, 0.86, 0.70]; f = 0.18 + az() * 0.3; tam = 0.0016 + az() * 0.0014 }
      else if (u < 0.39) { const v = enBrazo(elige(), 0.10); x = v[0]; y = v[1]; z = nor() * 0.03 * KPC; c = [1, 0.30, 0.42]; f = 0.42 + az() * 0.6; tam = 0.004 + az() * 0.006 }
      else { const v = enBrazo(elige(), 0.22); x = v[0]; y = v[1]; z = nor() * 0.05 * KPC; const t = az(); c = t < 0.75 ? [0.60 + t * 0.2, 0.76 + t * 0.12, 1] : [1, 0.86, 0.72]; f = 0.35 + az() ** 5 * 2.6; tam = 0.0016 + az() * 0.0016 }
    }
    a[k * 4] = x; a[k * 4 + 1] = y; a[k * 4 + 2] = z; a[k * 4 + 3] = tam
    b[k * 4] = c[0] * f; b[k * 4 + 1] = c[1] * f; b[k * 4 + 2] = c[2] * f; b[k * 4 + 3] = al
    // De a poco, para no detener la página.
    if (k % 9000 === 8999) await new Promise((r) => setTimeout(r))
  }
  return { a, b, n }
}
