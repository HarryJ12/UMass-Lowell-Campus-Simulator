import * as T from 'three'

// Tileable value noise. Pack tangent slopes, relief and roughness in one
// linear texture so shading and vertex relief see the same surface.
export function surfaceMap(size = 256) {
  const h = new Float32Array(size * size),
    data = new Uint8Array(h.length * 4)
  const smooth = (x) => x * x * (3 - 2 * x)
  let seed = 9137
  for (let cells = 4, amp = 0.32; cells <= size; cells *= 2, amp *= 0.71) {
    const grid = Float32Array.from({ length: cells * cells }, () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      return seed / 4294967296 - 0.5
    })
    const sample = (x, y) => grid[(y % cells) * cells + (x % cells)]
    for (let i = 0; i < h.length; i++) {
      const u = ((i % size) * cells) / size,
        v = (Math.floor(i / size) * cells) / size
      const x = Math.floor(u),
        y = Math.floor(v),
        a = smooth(u - x),
        b = smooth(v - y)
      const row = (j) => sample(x, j) * (1 - a) + sample(x + 1, j) * a
      h[i] += amp * (row(y) * (1 - b) + row(y + 1) * b)
    }
  }
  const at = (x, y) => h[((y + size) % size) * size + ((x + size) % size)]
  const byte = (x) => Math.round(T.MathUtils.clamp(x, 0, 1) * 255)
  for (let i = 0; i < h.length; i++) {
    const x = i % size,
      y = Math.floor(i / size)
    const dx = at(x - 1, y) - at(x + 1, y),
      dy = at(x, y - 1) - at(x, y + 1)
    data[i * 4] = byte(0.5 + dx * 4)
    data[i * 4 + 1] = byte(0.5 + dy * 4)
    data[i * 4 + 2] = byte(0.5 + h[i])
    data[i * 4 + 3] = byte(0.44 - h[i] * 1.35 + Math.hypot(dx, dy) * 2)
  }
  const tex = new T.DataTexture(data, size, size)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.generateMipmaps = true
  tex.needsUpdate = true
  return tex
}

export const FINISH = `
uniform sampler2D uFinish;
vec3 finishSurface(vec3 col,vec3 n,vec3 world,float matte,float freq,float sun){
  vec3 eye=cameraPosition-world;
  float detail=1.-smoothstep(18.,84.,length(eye));
  if(detail<=0.)return col;
  vec3 t=normalize(cross(abs(n.y)>.9?vec3(0.,0.,-1.):vec3(0.,1.,0.),n));
  vec3 b=cross(n,t);
  vec2 uv=(abs(n.y)>.9?vec2(world.x,-world.z):vec2(dot(world,t),world.y))*freq;
  vec4 grain=texture2D(uFinish,uv);
  vec4 patchMap=texture2D(uFinish,mat2(.136,.095,-.095,.136)*uv);
  float wet=step(1.5,uWeather)*(1.-step(2.5,uWeather))*max(.14,n.y);
  float rough=clamp(matte+.42*(grain.a-.5)+.24*(patchMap.a-.5)-wet*.45,.13,1.);
  vec2 slope=grain.rg*2.-1.;
  vec3 micro=normalize(n+(slope.x*t+slope.y*b)*(.09+.24*rough));
  vec3 v=normalize(eye),r=reflect(-v,micro);
  float rim=pow(clamp(1.-abs(dot(v,micro)),0.,1.),5.);
  float shine=pow(max(0.,dot(r,uSunDir)),mix(180.,9.,rough*rough));
  float power=sun*(1.-uCloud)*(1.-uNight);
  vec3 spec=uSunTint*shine*power*.42+horizonColor(r)*(.018+.24*rim)*smoothstep(-.1,.4,r.y);
  float relief=.41*(grain.b-.5)+.26*(patchMap.b-.5)+.49*dot(micro-n,uSunDir)*power;
  return max(vec3(0.),col+detail*(col*relief*matte+spec*(1.-rough)*(1.-rough)));
}
// Thin-leaf transmission, with forward scattering strongest against the sun.
vec3 transmitted(vec3 albedo,vec3 view,vec3 n,float visibility){
  float back=pow(max(0.,dot(-view,uSunDir)),3.);
  return sqrt(max(albedo,vec3(0.)))*vec3(1.,.86,.39)*back*(.15+.18*max(0.,-dot(n,uSunDir)))
    *(.28+.72*visibility)*(1.-uCloud)*(1.-uNight);
}
`

// One scalar irradiance atlas for the fixed campus lights. Its world-space
// footprint follows the ground even on steep approaches and curved walks.
export function lampAtlas(field, emitters) {
  const { x0, z0, W, D } = field,
    w = Math.ceil(W / 2),
    h = Math.ceil(D / 2)
  const data = new Uint8Array(w * h)
  for (let i = 0; i < emitters.length; i += 3) {
    const x = ((emitters[i] - x0) * w) / W,
      z = ((emitters[i + 2] - z0) * h) / D
    for (let j = Math.max(0, Math.floor(z) - 4); j <= Math.min(h - 1, z + 4); j++)
      for (let k = Math.max(0, Math.floor(x) - 4); k <= Math.min(w - 1, x + 4); k++) {
        const r2 = (k + 0.5 - x) ** 2 + (j + 0.5 - z) ** 2
        data[j * w + k] = Math.min(255, data[j * w + k] + Math.round(239 * Math.exp(-r2 * 0.29)))
      }
  }
  const texture = new T.DataTexture(data, w, h, T.RedFormat)
  texture.magFilter = texture.minFilter = T.LinearFilter
  texture.needsUpdate = true
  return texture
}
