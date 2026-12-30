import { yieldIfBusy } from './startup.js'
import * as T from 'three'
import { U } from './look.js'

const vertexShader = `varying vec2 uvScene;
void main(){uvScene=uv;gl_Position=vec4(position.xy,0.,1.);}`

// Gather occlusion and in-scattered light on a smaller buffer. Depth
// reconstruction also works for the tiled, off-axis photo cameras.
const gather = `
varying vec2 uvScene;
uniform sampler2D hdr,zScene,uDepth,uFinish;
uniform mat4 invProjection,eyeWorld,uShadowTransform;
uniform float uShadowAmount,uNight,uCloud,uTime,uWind;
uniform vec3 uSunDir,uSunTint;
uniform vec4 uFog;
uniform vec2 pixel;
vec3 eyeAt(vec2 uv){
  vec4 q=invProjection*vec4(uv*2.-1.,texture2D(zScene,uv).x*2.-1.,1.);
  return q.xyz/q.w;
}
float occlusion(vec3 p){
  vec3 n=normalize(cross(dFdx(p),dFdy(p))+vec3(0.,0.,1e-8));
  if(-p.z>72.)return 0.;
  vec2 offset=vec2(.8,.6);
  float ao=0.;
  for(int i=0;i<8;i++){
    float radius=(.31+float(i)*.077)*clamp(.39/(-p.z*invProjection[1][1]),.002,.048);
    vec3 d=eyeAt(uvScene+offset*radius*vec2(invProjection[1][1]/invProjection[0][0],1.))-p;
    ao+=max(dot(n,d)/max(.001,length(d))-.12,0.)*(1.-smoothstep(.08,1.05,length(d)));
    offset=mat2(-.737,.676,-.676,-.737)*offset;
  }
  return min(.39,ao*.143)*(1.-smoothstep(36.,72.,-p.z));
}
vec3 atmosphere(vec3 eye){
  float haze=smoothstep(.0006,.006,uFog.x);
  if(uShadowAmount<.01&&haze<.01)return vec3(0.);
  vec3 dir=mat3(eyeWorld)*normalize(eye);
  float reach=min(96.,length(eye));
  float ray=pow(max(0.,dot(dir,uSunDir)),7.);
  float scatter=0.,mist=0.;
  for(int j=0;j<8;j++){
    vec3 w=eyeWorld[3].xyz+dir*reach*((float(j)+.5)/8.);
    vec3 q=(uShadowTransform*vec4(w,1.)).xyz*.5+.5;
    float inside=1.-smoothstep(.41,.5,max(abs(q.x-.5),abs(q.y-.5)));
    float density=exp(-.035*max(0.,w.y))* (.57+texture2D(uFinish,w.xz*.009+vec2(uTime*.002*uWind,w.y*.004)).b);
    mist+=density;
    if(uShadowAmount>.01)scatter+=density*inside*step(q.z-.0001,texture2D(uDepth,q.xy).r);
  }
  vec3 shafts=uSunTint*scatter*(.00039+.00142*ray+.00081*haze)*uShadowAmount*(1.-uCloud*.58);
  return (shafts+vec3(.0009,.001,.0012)*mist*haze)*(reach/8.)*(1.-uNight*.91);
}
void main(){
  vec3 e=eyeAt(uvScene);
  vec3 light=vec3(0.);
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
    vec3 c=texture2D(hdr,uvScene+vec2(float(i),float(j))*pixel*2.2).rgb;
    float peak=max(max(c.r,c.g),c.b);
    light+=c*smoothstep(.76,1.45,peak);
  }
  gl_FragColor=vec4(atmosphere(e)+light*.027,occlusion(e));
}`

const composite = `
#include <tonemapping_pars_fragment>
uniform sampler2D hdr,lighting;
uniform vec2 pixel;
uniform float exposure;
varying vec2 uvScene;
float luma(vec3 rgb){return dot(rgb,vec3(.299,.587,.114));}
vec3 resolveEdges(){
  vec3 center=texture2D(hdr,uvScene).rgb;
  float n=luma(texture2D(hdr,uvScene+vec2(0.,pixel.y)).rgb);
  float s=luma(texture2D(hdr,uvScene-vec2(0.,pixel.y)).rgb);
  float e=luma(texture2D(hdr,uvScene+vec2(pixel.x,0.)).rgb);
  float w=luma(texture2D(hdr,uvScene-vec2(pixel.x,0.)).rgb);
  float low=min(min(n,s),min(e,w)),high=max(max(n,s),max(e,w));
  if(high-low<max(.026,.19*high))return center;
  vec2 dir=vec2(s-n,e-w);
  vec2 span=dir*pixel*.72/max(.01,length(dir));
  vec3 along=.5*(texture2D(hdr,uvScene+span).rgb+texture2D(hdr,uvScene-span).rgb);
  return mix(center,along,.52);
}
void main(){
  vec3 c=resolveEdges();
  #ifndef LITE
    vec4 center=texture2D(lighting,uvScene);
    vec4 haze=vec4(0.);
    for(int i=-1;i<=1;i+=2)for(int j=-1;j<=1;j+=2){
      haze+=texture2D(lighting,uvScene+vec2(float(i),float(j))*pixel*3.4)*.25;
    }
    c=c*(1.-mix(center.a,haze.a,.18))+mix(center.rgb,haze.rgb,.66);
  #endif
  c=ACESFilmicToneMapping(max(vec3(0.),c)*exposure);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`

export function display({ renderer, scene, camera }, prefs) {
  const gl = renderer.getContext(),
    hdr = !!gl.getExtension('EXT_color_buffer_float')
  const size = new T.Vector2(),
    quadCamera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const target = new T.WebGLRenderTarget(1, 1, {
    type: hdr ? T.HalfFloatType : T.UnsignedByteType,
    depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
  })
  const effects = new T.WebGLRenderTarget(1, 1, { depthBuffer: false })
  const uniforms = {
    ...U,
    hdr: { value: target.texture },
    zScene: { value: target.depthTexture },
    lighting: { value: effects.texture },
    invProjection: { value: camera.projectionMatrixInverse },
    eyeWorld: { value: camera.matrixWorld },
    pixel: { value: new T.Vector2() },
    exposure: { value: 1 },
    toneMappingExposure: { value: 1 },
  }
  const material = (fragmentShader, defines = {}) =>
    new T.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms,
      defines,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    })
  const light = material(gather),
    full = material(composite),
    lite = material(composite, { LITE: 1 })
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), full)
  quad.frustumCulled = false
  async function warmView() {
    // Upload large static textures in batches before the first scene draw.
    scene.updateMatrixWorld()
    camera.updateMatrixWorld()
    const frustum = new T.Frustum().setFromProjectionMatrix(
      new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
    const textures = new Set()
    const objects = []
    scene.traverseVisible((object) => {
      const material = object.material
      if (!material || (!object.isMesh && !object.isPoints)) return
      if (object.frustumCulled && !frustum.intersectsObject(object)) return
      if (!camera.layers.test(object.layers)) return
      objects.push(object)
      if (material.map) textures.add(material.map)
      for (const uniform of Object.values(material.uniforms || {})) {
        if (uniform.value?.isTexture) textures.add(uniform.value)
      }
    })
    for (const texture of textures) {
      const image = texture.image
      if (
        !texture.isTexture ||
        texture.isRenderTargetTexture ||
        texture.isDepthTexture ||
        !image ||
        !texture.version ||
        image.width * image.height < 65536 ||
        image.complete === false
      )
        continue
      await yieldIfBusy()
      renderer.initTexture(texture)
    }

    // The HDR target is still 1 x 1. Use it to let the GPU prepare small
    // batches of visible geometry without ever presenting a partial frame.
    // Restore all render state before the browser gets control back.
    const previewLayer = 31
    for (let first = 0; first < objects.length;) {
      await yieldIfBusy()
      const start = first
      let vertices = 0
      while (first < objects.length && first - start < 8 && vertices < 60000) {
        vertices += objects[first++].geometry.attributes.position?.count || 0
      }
      const batch = objects.slice(start, first)
      const masks = batch.map((object) => object.layers.mask)
      const view = camera.layers.mask
      const previous = renderer.getRenderTarget()
      try {
        camera.layers.set(previewLayer)
        for (const object of batch) object.layers.enable(previewLayer)
        renderer.setRenderTarget(target)
        renderer.render(scene, camera)
      } finally {
        renderer.setRenderTarget(previous)
        camera.layers.mask = view
        batch.forEach((object, i) => (object.layers.mask = masks[i]))
      }
    }
  }

  function draw() {
    renderer.getDrawingBufferSize(size)
    const lean = prefs.quality === 2 || prefs.quality === 4
    target.setSize(size.x, size.y)
    uniforms.pixel.value.set(1 / size.x, 1 / size.y)
    uniforms.exposure.value = 0.76 + 0.46 * U.uNight.value
    const previous = renderer.getRenderTarget(),
      auto = renderer.info.autoReset
    try {
      renderer.setRenderTarget(target)
      renderer.render(scene, camera)
      renderer.info.autoReset = false
      if (!lean) {
        effects.setSize(Math.ceil(size.x / 3), Math.ceil(size.y / 3))
        renderer.setRenderTarget(effects)
        quad.material = light
        renderer.render(quad, quadCamera)
      }
      renderer.setRenderTarget(previous)
      quad.material = lean ? lite : full
      renderer.render(quad, quadCamera)
    } finally {
      renderer.info.autoReset = auto
      renderer.setRenderTarget(previous)
    }
  }
  return { draw, warmView }
}
