// Las luces de la noche: una por cada ciudad de más de 90 mil habitantes, según su población. El brillo y los suburbios son un dibujo.
const { PI, sin, cos, max } = Math
export async function luces({ n: N, b64 }) {
  const s = atob(b64), a = new Uint8Array(s.length); for (let k = 0; k < s.length; k++) a[k] = s.charCodeAt(k); const u = new Uint16Array(a.buffer)
  const W = 2048, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'lighter'
  // Dos manchas ya hechas, para no crear miles de degradados: un núcleo claro y un halo naranja.
  const bola = (l) => { const x = document.createElement('canvas'); x.width = x.height = 64; const h = x.getContext('2d'), G = h.createRadialGradient(32, 32, 0, 32, 32, 32); for (const [p, k] of l) G.addColorStop(p, k); h.fillStyle = G; h.fillRect(0, 0, 64, 64); return x }
  const nucleo = bola([[0, 'rgba(255,240,214,1)'], [0.35, 'rgba(255,205,135,.55)'], [1, 'rgba(255,170,90,0)']]), halo = bola([[0, 'rgba(255,190,115,.5)'], [0.4, 'rgba(255,165,85,.16)'], [1, 'rgba(255,150,70,0)']])
  let n = 7; const r = () => ((n = (n * 16807) % 2147483647) / 2147483647)
  const pon = (im, la, lo, k, al) => { const x = ((lo + 180) / 360) * W, y = ((90 - la) / 180) * H, e = 1 / max(0.3, cos(la * PI / 180)); g.globalAlpha = al; g.drawImage(im, x - k * e, y - k, k * 2 * e, k * 2) }
  for (let i = 0; i < N; i++) {
    // Por partes, para que la pantalla no se detenga.
    if (i % 400 === 399) await new Promise((ok) => setTimeout(ok))
    const la = (u[i * 3] / 65535) * 180 - 90, lo = (u[i * 3 + 1] / 65535) * 360 - 180, m = max(0, u[i * 3 + 2] / 8000 - 4.95)
    pon(nucleo, la, lo, 1.1 + m * 1.5, 0.42 + m * 0.2); pon(halo, la, lo, 2.4 + m * 3, 0.13 + m * 0.12)
    for (let j = 0, q = 2 + m * 7; j < q; j++) { const t = r() * PI * 2, d = (0.35 + m * 0.75) * r() ** 0.7; pon(nucleo, la + sin(t) * d, lo + (cos(t) * d) / max(0.3, cos(la * PI / 180)), 0.7 + r() * 0.7, 0.18 + 0.3 * r()) }
  }
  return c
}
