// sky.js: a painted gradient sky dome. Horizon -> mid -> zenith, a little deeper on the side away from the sun, a
// soft halo and a sun disc. The horizon uses the same horizonColor() as the fog (look.js), so terrain and buildings
// melt into the sky with no seam. It follows the camera, so it never gets closer.
import * as THREE from 'three'
import { U, LIGHT, FOG } from './look.js'

export function buildSky() {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(7000, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { ...U },
      vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() { vDir = position; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `${LIGHT}${FOG}
      uniform vec3 uMoon;uniform float uStars;
      uniform vec3 uSkyTop, uSkyMid, uSunColor;
      varying vec3 vDir;
      float hashSky(vec2 p){return fract(sin(dot(p,vec2(135.2,317.1)))*3245.34);}
      float cloudNoise(vec2 p){
        vec2 a=floor(p),w=fract(p); w=w*w*(3.-2.*w);
        return mix(mix(hashSky(a),hashSky(a+vec2(1.,0.)),w.x),
          mix(hashSky(a+vec2(0.,1.)),hashSky(a+1.),w.x),w.y);
      }
      void main() {
        vec3 d = normalize(vDir);
        float h = clamp(d.y, -0.2, 1.0), sd = max(dot(d, uSunDir), 0.0);
        vec3 hor = horizonColor(d);
        vec3 sky = h < 0.18 ? mix(hor, uSkyMid, smoothstep(0.0, 0.18, h)) : mix(uSkyMid, uSkyTop, smoothstep(0.18, 0.85, h));
        sky *= mix(0.92, 1.0, 0.5 + 0.5 * dot(normalize(d.xz + 1e-5), normalize(uSunDir.xz + 1e-5))); // deeper away from the sun
        sky += uSunColor * (0.25 * pow(sd, 16.0) + smoothstep(0.9993, 0.9996, sd));                 // halo and disc
        vec2 cloudUV=d.xz/max(.035,d.y+.065);
        vec2 p=cloudUV*vec2(.8,1.3)+vec2(uTime*uWind*.011,.0);
        float cloud=cloudNoise(p)*.56+cloudNoise(p*2.4)*.27+cloudNoise(p*5.4)*.12+cloudNoise(p*11.)*.05;
        float clouds=smoothstep(.48,.74,cloud)*smoothstep(.015,.18,h)*(1.-smoothstep(.52,.93,h));
        sky=mix(sky,mix(uHorizonSun,vec3(1.),.25*(1.-uNight)),clouds*.72);
        vec3 pole=vec3(0.,.6775,-.7355);
        vec3 spin=d*cos(uStars)+cross(pole,d)*sin(uStars)+pole*dot(pole,d)*(1.-cos(uStars));
        vec2 stars=vec2(atan(spin.z,spin.x),asin(clamp(spin.y,-1.,1.)))*136.;
        float separation=length(d-uMoon);
        vec3 lunarUV=(d-uMoon)*78.;
        vec3 normal=normalize(lunarUV-uMoon*sqrt(max(.001,1.-dot(lunarUV,lunarUV))));
        float disc=1.-smoothstep(.011,.013,separation);
        float phase=smoothstep(-.085,.09,dot(normal,uSunDir));
        sky+=vec3(.83,.92,1.)*(disc*(phase*.85+.05)+.075*exp(-separation*28.))*uNight*smoothstep(-.03,.03,h);
        float star=step(.995,hashSky(floor(stars)))*(1.-smoothstep(.015,.21,length(fract(stars)-.5)));
        sky+=vec3(.83,.9,1.)*star*uNight*smoothstep(.1,.3,h);
        sky=mix(sky,mix(vec3(.39,.47,.55),vec3(.051,.063,.11),uNight),uCloud*.9);
        gl_FragColor = vec4(sky*uGrade, 1.0);
        #include <colorspace_fragment>
      }`,
    }),
  )
  mesh.renderOrder = 100 // Run the sky shader only behind opaque geometry.
  mesh.frustumCulled = false
  return { mesh, update: (cam) => mesh.position.copy(cam) }
}
