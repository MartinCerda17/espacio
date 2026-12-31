// Lo mínimo para dibujar con WebGL 2: programas, texturas, lienzos fuera de pantalla y mallas.
const { max } = Math
const CAB = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2DShadow;\n' +
  // Una potencia con base negativa da un valor inválido en muchas tarjetas: estas dos nunca lo dan.
  'float cuad(float x){return x*x;}float elev(float a,float b){return pow(max(a,0.),b);}vec3 elev(vec3 a,vec3 b){return pow(max(a,vec3(0.)),b);}\n'
export function abreGL(lienzo) {
  const gl = lienzo.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' })
  if (!gl) return null
  const flota = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')
  const fino = gl.getExtension('EXT_texture_filter_anisotropic'), junto = gl.getExtension('KHR_parallel_shader_compile')
  gl.getExtension('OES_texture_float_linear')
  const g = { gl, flota: !!flota, tam: [1, 1], programa, listo, textura, cubo, tela, lisa, sombra, malla, usa, todo, limpia }
  const vivos = new Set()
  // Cada programa se compila una vez. Mientras la tarjeta lo prepara, «listo» dice que no y no se dibuja con él.
  function programa(vs, fs) {
    const p = gl.createProgram(), s = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([t, c]) => { const x = gl.createShader(t); gl.shaderSource(x, CAB + c); gl.compileShader(x); gl.attachShader(p, x); return x })
    gl.linkProgram(p)
    const o = { p, s, u: null, unidad: {} }
    vivos.add(o)
    return o
  }
  function listo(o, espera) {
    if (o.u) return true
    if (!espera && junto && !gl.getProgramParameter(o.p, junto.COMPLETION_STATUS_KHR)) return false
    if (!gl.getProgramParameter(o.p, gl.LINK_STATUS)) throw Error('Programa: ' + o.s.map((x) => gl.getShaderInfoLog(x)).join('\n') + gl.getProgramInfoLog(o.p))
    o.u = {}
    let n = 0
    for (let k = 0; k < gl.getProgramParameter(o.p, gl.ACTIVE_UNIFORMS); k++) {
      const { name, type, size } = gl.getActiveUniform(o.p, k), l = gl.getUniformLocation(o.p, name), id = name.replace('[0]', '')
      if ([gl.SAMPLER_2D, gl.SAMPLER_CUBE, gl.SAMPLER_2D_SHADOW].includes(type)) { const i = n++, d = type === gl.SAMPLER_CUBE ? gl.TEXTURE_CUBE_MAP : gl.TEXTURE_2D; o.u[id] = (t) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(d, t); gl.uniform1i(l, i) } }
      else o.u[id] = { [gl.FLOAT]: size > 1 ? (v) => gl.uniform1fv(l, v) : (v) => gl.uniform1f(l, v), [gl.INT]: (v) => gl.uniform1i(l, v), [gl.FLOAT_VEC2]: (v) => gl.uniform2fv(l, v), [gl.FLOAT_VEC3]: (v) => gl.uniform3fv(l, v), [gl.FLOAT_VEC4]: (v) => gl.uniform4fv(l, v), [gl.FLOAT_MAT3]: (v) => gl.uniformMatrix3fv(l, false, v) }[type]
    }
    o.s.forEach((x) => gl.deleteShader(x))
    return true
  }
  // Activa un programa y le pasa sus valores. Los que no usa se ignoran.
  function usa(o, v = {}) {
    if (!listo(o, true)) return
    gl.useProgram(o.p)
    for (const k in v) o.u[k]?.(v[k])
    return o
  }
  function ajusta(t, { repite, mapas, cerca } = {}) {
    gl.texParameteri(t, gl.TEXTURE_WRAP_S, repite ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(t, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(t, gl.TEXTURE_MAG_FILTER, cerca ? gl.NEAREST : gl.LINEAR); gl.texParameteri(t, gl.TEXTURE_MIN_FILTER, mapas ? gl.LINEAR_MIPMAP_LINEAR : cerca ? gl.NEAREST : gl.LINEAR)
    if (mapas) { gl.generateMipmap(t); if (fino) gl.texParameterf(t, fino.TEXTURE_MAX_ANISOTROPY_EXT, 8) }
  }
  function textura(d, { w, h, srgb, ...o } = {}) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    const f = srgb ? gl.SRGB8_ALPHA8 : gl.RGBA8
    if (w) gl.texImage2D(gl.TEXTURE_2D, 0, f, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); else gl.texImage2D(gl.TEXTURE_2D, 0, f, gl.RGBA, gl.UNSIGNED_BYTE, d)
    ajusta(gl.TEXTURE_2D, o)
    return t
  }
  // Un mapa que envuelve una esfera: seis caras que pinta un programa. Una sola vez, no en cada cuadro.
  function cubo(n, o, valores) {
    const t = gl.createTexture(), f = gl.createFramebuffer()
    gl.bindTexture(gl.TEXTURE_CUBE_MAP, t); gl.texStorage2D(gl.TEXTURE_CUBE_MAP, Math.floor(Math.log2(n)) + 1, gl.SRGB8_ALPHA8, n, n)
    usa(o, valores); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, n, n); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST)
    for (let k = 0; k < 6; k++) { gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + k, t, 0); o.u.cara?.(k); todo() }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f)
    gl.bindTexture(gl.TEXTURE_CUBE_MAP, t); ajusta(gl.TEXTURE_CUBE_MAP, { mapas: true })
    return t
  }
  function tela(w, h, { hondo, formato, mapas } = {}) {
    const t = gl.createTexture(), f = gl.createFramebuffer(), i = formato ?? (flota ? gl.RGBA16F : gl.RGBA8)
    gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, mapas ? Math.floor(Math.log2(max(w, h))) + 1 : 1, i, w, h); ajusta(gl.TEXTURE_2D)
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0)
    let d
    if (hondo) { d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d) }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    return { t, f, w, h, mapas() { gl.bindTexture(gl.TEXTURE_2D, t); ajusta(gl.TEXTURE_2D, { mapas: true }) }, suelta() { gl.deleteTexture(t); gl.deleteFramebuffer(f); if (d) gl.deleteRenderbuffer(d) } }
  }
  // Una tela con varias muestras por pixel, para que las orillas de una nave salgan lisas. «pasa» la deja en una textura.
  function lisa(w, h, n) {
    const hay = gl.getInternalformatParameter(gl.RENDERBUFFER, flota ? gl.RGBA16F : gl.RGBA8, gl.SAMPLES), s = Math.min(n, hay?.[0] ?? 0); if (!s) return null
    const f = gl.createFramebuffer(), r = [[flota ? gl.RGBA16F : gl.RGBA8, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]].map(([i, a]) => { const x = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, x); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, s, i, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, a, gl.RENDERBUFFER, x); return x }), t = tela(w, h)
    return { f, w, h, t: t.t, pasa() { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, t.f); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST) }, suelta() { t.suelta(); gl.deleteFramebuffer(f); r.forEach((x) => gl.deleteRenderbuffer(x)) } }
  }
  // Lo que se ve desde el Sol: solo distancias. Con eso se sabe qué pieza le hace sombra a otra.
  function sombra(n) {
    const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, n, n); ajusta(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL)
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    return { t, f, n }
  }
  // campos: [[datos, cuántos números por punto, avance entre copias]]
  function malla(campos, indices) {
    const v = gl.createVertexArray(); gl.bindVertexArray(v)
    const b = campos.map(([d, n, copia], k) => {
      const x = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, x); gl.bufferData(gl.ARRAY_BUFFER, d, typeof d === 'number' ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW)
      gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, n, gl.FLOAT, false, 0, 0); if (copia) gl.vertexAttribDivisor(k, copia)
      return x
    })
    if (indices) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW) }
    gl.bindVertexArray(null)
    return { v, b, n: indices?.length, cambia(k, d) { gl.bindBuffer(gl.ARRAY_BUFFER, b[k]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d) } }
  }
  // Un triángulo que cubre toda la pantalla.
  let vacia
  function todo() { gl.bindVertexArray((vacia ??= gl.createVertexArray())); gl.drawArrays(gl.TRIANGLES, 0, 3) }
  function limpia() { for (const o of vivos) gl.deleteProgram(o.p) }
  return g
}
export const TODO = 'out vec2 uv;void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(uv*2.-1.,0.,1.);}'
