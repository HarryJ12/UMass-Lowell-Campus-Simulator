import * as T from 'three'
import { rng } from './geom.js'
import { U } from './look.js'

// The menu distinguishes intensity. Surface shaders share one mode per
// precipitation type so light snow also settles and drizzle wets pavement.
export const conditions = [
  { mode: 0, cloud: 0 }, // Clear
  { mode: 1, cloud: 0.85, fog: 0.008 }, // Fog
  { mode: 2, cloud: 0.73, fog: 0.0025, count: 1480 }, // Rain
  { mode: 3, cloud: 0.78, fog: 0.004, count: 1480, cover: 0.84 }, // Snow
  { mode: 3, cloud: 0.52, fog: 0.0012, count: 245, cover: 0.13, light: true }, // Light snow
  { mode: 1, cloud: 0.62, fog: 0.0007 }, // Cloudy
  { mode: 2, cloud: 0.68, fog: 0.0014, count: 410, light: true }, // Drizzle
]

// Branches retain a winter base coat even between snow showers.
export function treeCover(season, preset) {
  const winter = season === 3
  if (preset.mode !== 3) return winter ? 0.42 : 0
  return preset.light ? (winter ? 0.68 : 0.38) : 1
}

// Absolute world space with a wrapping volume for the local precipitation.
// Wind integration is independent of the camera and of the real-time clock.
export function airEffects(scene, field, prefs) {
  const random = rng(111)
  function cloud(count, spray) {
    const geo = new T.BufferGeometry()
    const points = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      if (!spray) points.set([random() * 40, random() * 30, random() * 40], i * 3)
      else {
        const x = -1062 + 123 * random(),
          z = (x < -1043 ? 10.6 - (x + 1090) * 0.606 : -17.9 - (x + 1043) * 0.389) - random() * 9
        points.set([x, field.level(x, z), z], i * 3)
      }
    }
    geo.setAttribute('position', new T.BufferAttribute(points, 3))
    const material = new T.ShaderMaterial({
      uniforms: { ...U, drift: { value: 0 }, lightPrecip: { value: 0 } },
      defines: spray ? { SPRAY: 1 } : {},
      transparent: true,
      depthWrite: false,
      vertexShader: `
        uniform float uTime,uWeather,uSeason,uWind,uNight,uClip,drift,lightPrecip;
        varying vec4 shade;
        varying float slant,mode;
        void main(){
          float seed=fract(dot(position,vec3(.131,.543,.725)));
          float phase=seed*6.283+uTime;
          vec3 p=position;
          float size,alpha;
          vec3 color;
          #ifdef SPRAY
            float age=fract(seed+.39*uTime);
            p+=vec3(age*uWind,age*(1.9+seed),-age*3.);
            size=1.15+age*1.75;color=vec3(.84,.94,1.);
            alpha=.125*sin(age*3.14159);mode=4.;
          #else
            bool rain=uWeather==2.,snow=uWeather==3.,leaf=uSeason<.5;
            mode=rain?1.:snow?2.:leaf?3.:0.;
            float fall=rain?mix(14.,9.,lightPrecip):snow?mix(1.45,.83,lightPrecip):leaf?.83:.12;
            p.y-=uTime*fall*(.91+seed*.18);
            p.x+=drift*(rain?1.:.57);
            if(!rain)p.xz+=vec2(sin(phase),cos(phase*.8))*.43;
            vec3 box=vec3(40.,30.,40.);
            p=cameraPosition+mod(p-cameraPosition+box*.5,box)-box*.5;
            alpha=(1.-smoothstep(12.,19.,distance(p,cameraPosition)))*(rain?.64:snow?.88:leaf?.86:.47);
            size=rain?.22:snow?.082:leaf?.131:.039;
            size*=1.-.26*lightPrecip;
            alpha*=1.-.21*lightPrecip;
            color=rain?vec3(.54,.72,.87):snow?vec3(.92,.96,1.):leaf?
              mix(vec3(.59,.065,.014),vec3(.99,.54,.083),seed):vec3(1.,.92,.59);
          #endif
          vec4 eye=viewMatrix*vec4(p,1.);
          gl_Position=projectionMatrix*eye;
          gl_PointSize=clamp(size*460./max(.5,-eye.z),1.7,72.);
          slant=mode==1.?uWind*.065*viewMatrix[0].x:phase*1.45;
          alpha*=step(uClip,p.y)*smoothstep(.42,1.6,-eye.z);
          #ifndef SPRAY
            if(uClip> -999.)alpha=0.;
          #endif
          shade=vec4(color*(1.-.68*uNight),alpha);
        }`,
      fragmentShader: `
        varying vec4 shade;
        varying float slant,mode;
        void main(){
          vec2 q=gl_PointCoord*2.-1.;
          q=mat2(cos(slant),sin(slant),-sin(slant),cos(slant))*q;
          if(mode==1.)q.x*=5.;
          if(mode==3.)q.x*=1.6+.51*sin(slant);
          float mask=1.-smoothstep(mode==4.?0.:.36,1.,length(q));
          gl_FragColor=vec4(shade.rgb,shade.a*mask);
          #include <colorspace_fragment>
        }`,
    })
    const obj = new T.Points(geo, material)
    obj.frustumCulled = false
    scene.add(obj)
    return obj
  }
  const local = cloud(1480, false)
  const spray = field.level && field.wet?.(-1000, -43) ? cloud(310, true) : null
  return (dt, camera) => {
    const preset = conditions[prefs.weather],
      lean = prefs.quality === 2,
      season = U.uSeason.value
    const count = preset.count ?? (season === 3 ? 0 : season === 0 ? 112 : 74)
    local.visible = count > 0 && U.uClip.value < -999
    local.geometry.setDrawRange(0, lean ? count >> 1 : count)
    local.material.uniforms.drift.value += dt * U.uWind.value
    local.material.uniforms.lightPrecip.value = preset.light ? 1 : 0
    if (spray) spray.visible = Math.hypot(camera.position.x + 1000, camera.position.z + 43) < 190
    U.uTreeSnow.value = T.MathUtils.damp(U.uTreeSnow.value, treeCover(season, preset), 0.85, dt)
    U.uSnow.value = T.MathUtils.damp(
      U.uSnow.value,
      preset.cover ?? 0,
      preset.mode === 3 ? 0.18 : 0.52,
      dt,
    )
  }
}
