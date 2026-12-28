import { surfaceMap, FINISH } from './surfaces.js'
import * as THREE from 'three'

export const palette = {
  // buildings (extruded OSM footprints)
  wall: '#ece6dc', // walls; each building jitters its value a little around this
  wallJitter: 0.05,
  roof: '#68727d', // flat roofs
  roofPitched: '#495366', // hipped and gabled roofs
  trim: '#e2d4ba', // parapet / cornice band
  base: '#8a827b', // base course along the ground
  glass: '#344e63', // window glass
  // ground paint
  ground: '#86aa67',
  grass: '#78a85f',
  park: '#a0c083',
  wood: '#86a56f',
  pitch: '#9cc47e',
  water: '#197995',
  path: '#d6c8b4',
  road: '#646976',
  steps: '#dcd8cf',
  paving: '#969598',
  // trees: crowns pick one of these, then jitter hue and value per tree
  crowns: ['#924724', '#bd722b', '#b3973a', '#426536', '#64793a', '#2e6143', '#914132'],
  conifer: '#275846',
  trunk: '#654737',
  // the player
  body: '#f0ebe2',
  accent: '#5b7fa8',
  // sky and light
  skyTop: '#86b6e8',
  skyMid: '#b2d3f0',
  horizon: '#e2ebf2',
  horizonSun: '#f4efe4',
  sun: '#fff7e2',
  sunElevation: 24,
  sunAzimuth: 251, // degrees; azimuth from north, clockwise
  sunTint: [1.0, 0.97, 0.92], // lit = albedo * sunTint
  shadeMul: [0.62, 0.68, 0.8], // shade = albedo * shadeMul (cool, borrowed from the sky)
  bounce: [0.08, 0.06, 0.04], // warm light bounced off the ground onto walls
  fog: [0.00048, 0.00024, 1 / 35, 0.9], // distance density, height density, height falloff (1/m), max fog
  fogDesat: 0.15,
}

const v3 = (a) => new THREE.Vector3(...a)
const lin = (hex) => new THREE.Color(hex)
const sunDir = () => {
  const e = THREE.MathUtils.degToRad(palette.sunElevation),
    a = THREE.MathUtils.degToRad(palette.sunAzimuth)
  return new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)) // -z is north
}

// Shared uniforms: every material spreads these in, so changing one value here changes the whole world.
export const U = {
  uEco: { value: false },
  uLamps: { value: null },
  uLampRect: { value: new THREE.Vector4(0, 0, 1, 1) },
  uFinish: { value: surfaceMap() },
  uSnow: { value: 0 },
  uTreeSnow: { value: 0 },
  uActors: { value: null },
  uActorTransform: { value: new THREE.Matrix4() },
  uActorStep: { value: 0 },
  uDepth: { value: null },
  uShadowTransform: { value: new THREE.Matrix4() },
  uShadowAmount: { value: 0 },
  uStep: { value: 0 },
  uMoon: { value: v3([0, 1, 0]) },
  uStars: { value: 0 },
  uClip: { value: -9999 },
  uGrade: { value: v3([1, 1, 1]) },
  uWind: { value: 1 },
  uCloud: { value: 0 },
  uSeason: { value: 0 },
  uWeather: { value: 0 },
  uNight: { value: 0 },
  uTime: { value: 0 },
  uSunDir: { value: sunDir() },
  uSunTint: { value: v3(palette.sunTint) },
  uShadeMul: { value: v3(palette.shadeMul) },
  uBounce: { value: v3(palette.bounce) },
  uHorizon: { value: lin(palette.horizon) },
  uHorizonSun: { value: lin(palette.horizonSun) },
  uFog: { value: new THREE.Vector4(...palette.fog) },
  uFogDesat: { value: palette.fogDesat },
  uSkyTop: { value: lin(palette.skyTop) },
  uSkyMid: { value: lin(palette.skyMid) },
  uSunColor: { value: lin(palette.sun) },
}

// Shared linear-light shading for terrain, facades and models.
export const LIGHT = /* glsl */ `
uniform float uTime, uNight,uWeather,uWind,uCloud; uniform vec3 uGrade;
uniform vec3 uSunDir, uSunTint, uShadeMul, uBounce;
uniform mat4 uShadowTransform;
uniform sampler2D uDepth,uLamps;
uniform vec4 uLampRect;
float lampPool(vec2 p){
  if(uNight<.01)return 0.;
  vec2 uv=(p-uLampRect.xy)/uLampRect.zw;
  return texture2D(uLamps,uv).r*uNight;
}
uniform bool uEco;
uniform float uSnow,uShadowAmount,uStep,uActorStep;
uniform mat4 uActorTransform;
uniform sampler2D uActors;
float penumbra(sampler2D depths,vec3 q,float texel){
  vec2 p=q.xy/texel-.5, f=fract(p+.5)-.5;
  vec2 base=(floor(p+.5)+.5)*texel;
  // Fractional box filter. Integrate nine depth comparisons with
  // fractional weights at the edges instead of stepping between texels.
  float s=0.;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
    vec2 offset=vec2(float(i),float(j));
    vec2 w=clamp(1.5-abs(offset-f),0.,1.);
    s+=w.x*w.y*step(q.z,texture2D(depths,base+offset*texel).r);
  }
  return s/4.;
}
float directSun(vec3 wp,vec3 n){
  if(uShadowAmount<.01)return 1.;
  vec3 coord=(uShadowTransform*vec4(wp+n*.085,1.)).xyz*.5+.5;
  float fade=1.-smoothstep(.35,.495,max(abs(coord.x-.5),abs(coord.y-.5)));
  if(fade<=0.)return 1.;
  float depth=coord.z-.00016-.00023*(1.-max(0.,dot(n,uSunDir)));
  coord.z=depth;
  float visible;
  if(uEco){
    vec2 f=fract(coord.xy/uStep-.5),base=coord.xy-f*uStep;
    vec2 tap=vec2(uStep,0.);
    visible=mix(mix(step(depth,texture2D(uDepth,base).r),step(depth,texture2D(uDepth,base+tap.xy).r),f.x),
      mix(step(depth,texture2D(uDepth,base+tap.yx).r),step(depth,texture2D(uDepth,base+tap.xx).r),f.x),f.y);
  }else visible=penumbra(uDepth,coord,uStep);
  if(uActorStep>0.){
    vec3 q=(uActorTransform*vec4(wp+n*.034,1.)).xyz*.5+.5;
    q.z-=.00055;
    float weight=1.-smoothstep(.36,.495,max(abs(q.x-.5),abs(q.y-.5)));
    if(weight>0.)visible=min(visible,mix(1.,penumbra(uActors,q,uActorStep),weight));
  }
  return mix(1.,visible,fade*uShadowAmount);
}
float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
vec3 twoTone(vec3 albedo, vec3 n, float shadow) {
  float ndl = dot(n, uSunDir);
  float lit = smoothstep(-.045,.225,ndl)*shadow*(1.-.68*uCloud);
  float wall = 1.0 - abs(n.y);
  vec3 sun = albedo * uSunTint;
  vec3 form = albedo * mix(uShadeMul, vec3(0.80, 0.80, 0.86), 0.6) + albedo * uBounce * wall; // turned away: sees sky
  vec3 castShade = albedo * uShadeMul + albedo * uBounce * wall * 0.5;                            // in a cast shadow
  vec3 shade = ndl < 0.0 ? form : castShade;
  shade *= min(1.0, 0.6 * luma(sun) / max(luma(shade), 1e-4));
  sun *= mix(1.0, mix(0.82, 1.0, clamp(ndl, 0.0, 1.0)), wall); // two sunlit faces of a box still differ
  shade*=mix(vec3(.77,.82,.89),vec3(1.),uCloud);
  sun*=.9+.22*max(0.,ndl);
  vec3 surface=mix(shade,sun,lit);
  surface*=.85+.15*smoothstep(-.8,.5,n.y);
  #if !defined(STUDENT) && !defined(CAR)
    surface=mix(surface,vec3(.81,.87,.96)*mix(uShadeMul,uSunTint,lit),smoothstep(.46,.98,n.y)*uSnow);
  #endif
  if(uWeather>1.5&&uWeather<2.5)surface*=mix(vec3(.8,.86,.91),vec3(.43,.54,.69),max(0.,n.y));
  return surface * mix(vec3(1.0),vec3(.16,.24,.44),uNight);
}`

// Fog to the horizon colour: exponential distance fog plus analytic height fog, capped so far silhouettes survive.
// The fog colour is the sky's horizon colour in the view direction, so terrain melts into the sky dome (sky.js).
export const FOG = /* glsl */ `
uniform float uClip; uniform vec3 uHorizon, uHorizonSun; uniform vec4 uFog; uniform float uFogDesat;
vec3 horizonColor(vec3 dir) {
  vec2 d = normalize(dir.xz + 1e-5), s = normalize(uSunDir.xz + 1e-5);
  vec3 horizon=mix(uHorizon, uHorizonSun, pow(max(dot(d, s), 0.0), 4.0));
  return mix(horizon,mix(vec3(.39,.47,.55),vec3(.051,.063,.11),uNight),uCloud*.89);
}
vec3 fog(vec3 col, vec3 wp) {
  if(wp.y<uClip)discard;
  vec3 v = wp - cameraPosition; float d = length(v), k = uFog.z;
  float fd = 1.0 - exp(-uFog.x * d);
  float hi = abs(v.y) > 0.01 ? (exp(-k * cameraPosition.y) - exp(-k * wp.y)) / (k * v.y) * d : exp(-k * cameraPosition.y) * d;
  float f = min(1.0 - (1.0 - fd) * exp(-uFog.y * max(hi, 0.0)), uFog.w);
  col = mix(col, vec3(dot(col, vec3(0.299, 0.587, 0.114))), uFogDesat * f);
  float edge=max(abs(wp.x)/(wp.x<0.?1689.62:1432.9),abs(wp.z)/1382.2);
  f=max(f,smoothstep(.76,1.,edge)*smoothstep(8.,85.,cameraPosition.y));
  return mix(col, horizonColor(v / max(d, 1e-3)), f)*uGrade;
}
${FINISH}`

// One shared material for anything coloured per vertex (trees, the player, hand-built landmarks). Instanced meshes
// with instance colours multiply them in where the vertex attribute aTint says so. Share it: a new ShaderMaterial
// per object costs a program switch.
export function solidMaterial(architecture = false) {
  return new THREE.ShaderMaterial({
    uniforms: { ...U },
    defines: architecture ? { ARCHITECTURE: 1 } : {},
    vertexColors: true,
    vertexShader: /* glsl */ `
      varying vec3 vCol, vN, vWorld;
      varying vec4 vLeaf;
      #ifdef BANK
        uniform sampler2D uFinish;
      #endif
      #if defined(CAR) && defined(USE_PAINT)
        uniform vec3 uPaint;
        attribute float aPaint;
      #endif
      #if defined(BOTANICAL) || defined(EVERGREEN)
        uniform float uTreeSnow;
        varying vec2 vUV;
      #endif
      #ifdef USE_INSTANCING_COLOR
      uniform float uSeason,uTime,uWind;
      attribute float aTint; // how much the per-instance colour applies (trees: crown 1, trunk 0)
      #endif
      void main() {
        mat4 m = modelMatrix;
        #ifdef USE_INSTANCING
        m = m * instanceMatrix;
        #endif
        vCol = color; vLeaf=vec4(0.);
        #ifdef USE_PAINT
          vCol=mix(color,uPaint,aPaint);
        #endif
        #if defined(CAR) || defined(SHUTTLE)
          vLeaf.xyz=position;
        #endif
        #ifdef USE_INSTANCING_COLOR
        vLeaf=vec4(position,aTint);
        vec3 tint=instanceColor;
        #ifndef EVERGREEN
        if(uSeason>.5){
          float q=clamp(instanceColor.r*1.6+.1,0.,1.);
          if(uSeason<1.5)tint=mix(vec3(.032,.094,.021),vec3(.19,.36,.066),q);
          else if(uSeason<2.5)tint=mix(vec3(.14,.32,.071),vec3(.79,.47,.46),smoothstep(.4,.86,q));
          else tint=mix(vec3(.019,.069,.054),vec3(.098,.145,.07),q);
        }
        #endif
        vCol *= mix(vec3(1.0), tint, min(aTint,1.));
        #if defined(BOTANICAL) || defined(EVERGREEN)
          vUV=uv;
        #endif
        #endif
        vec4 wp = m * vec4(position, 1.0);
        #ifdef USE_INSTANCING_COLOR
        wp.x+=aTint*uWind*.12*sin(wp.z*.32+uTime*1.6+wp.x*.1)*position.y/6.;
        #endif
        #ifdef BOTANICAL
          // Raise the snow line over each fork without adding another mesh.
          if(aTint<.5 && position.y>1.9 && normal.y>.04){
            float cap=uTreeSnow*smoothstep(.04,.58,normal.y);
            wp.xyz+=cap*(vec3(0.,.107,0.)+.072*normal);
          }
        #endif
        vN = normalize(mat3(m) * normal);
        #ifdef BANK
          // The two upper vertices of each shoreline section seal the cap.
          // Displace only the exposed stone face, never the walkable deck.
          float height=textureLod(uFinish,vec2(wp.x+wp.z,wp.y)*.24,0.).b;
          if(gl_VertexID%4==2)wp.xz+=vN.xz*(height-.5)*.28;
        #endif
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */ `${LIGHT}${FOG}
      varying vec3 vCol, vN, vWorld;
      varying vec4 vLeaf;
      #if defined(BOTANICAL) || defined(EVERGREEN)
        uniform float uTreeSnow;
        varying vec2 vUV;
      #endif
      #ifdef BOTANICAL
        uniform sampler2D uTwig;
        uniform float uSeason;
      #endif
      float fleck(vec3 cell){
        vec3 p=fract(cell*.1031);
        p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
      void main() {
        float density=1.;
        #ifdef BOTANICAL
          if(vLeaf.w>1.5){
            vec4 twig=texture2D(uTwig,vUV);
            if(twig.a<.42||uSeason>2.5)discard;
            density=.53+twig.r*1.03;
          }else if(vLeaf.w<.5){
            density=.69+.45*fleck(floor(vLeaf.xyz*vec3(31.,2.,31.)));
          }
        #endif
        vec3 n=normalize(vN);
        float sun=directSun(vWorld,n);
        vec3 col=twoTone(vCol,n,sun)*density;
        vec3 ray=normalize(cameraPosition-vWorld);
        float rim=pow(max(0.,1.-abs(dot(n,ray))),3.);
        #ifdef STUDENT
          // Softer fill across the face and fabric preserves details in shade.
          float key=.5+.5*dot(n,normalize(ray+vec3(-.38,.64,.07)));
          vec3 fill=vCol*(.34+.78*key)*mix(vec3(1.),vec3(.28,.37,.58),uNight);
          col=mix(col,fill,.51)+.076*rim*sqrt(vCol)*(1.-uNight*.7);
        #endif
        if(vLeaf.w>.5){
          float d=length(cameraPosition-vWorld);
          float l=fleck(floor(vLeaf.xyz*6.))+fleck(floor(vLeaf.xyz*2.))*.65;
          float near=1.-smoothstep(16.,76.,d);
          if(vLeaf.w<1.5&&l<(.26+.39*rim)*near)discard;
          col*=.79+.32*smoothstep(2.,6.,vLeaf.y)+near*(l-.825)*.67;
          col+=transmitted(vCol,ray,n,sun);
          col+=rim*.13*sqrt(vCol)*sun*(1.-uNight);
          col*=.89+.22*fleck(floor(vLeaf.xyz*13.))*near;
        }
        #if defined(BOTANICAL) || defined(EVERGREEN)
          if(uTreeSnow>0.){
            // Model-space grain follows the swaying boughs. Leave the
            // undersides dark and keep the trunks visible beneath the snow.
            float grain=fleck(floor(vLeaf.xyz*5.))-.5;
            float coat=smoothstep(.49-.52*uTreeSnow,.76-.52*uTreeSnow,n.y+.16*grain);
            if(vLeaf.w<.5)coat*=smoothstep(.045,.14,n.y);
            else coat=smoothstep(.45-.86*uTreeSnow,.74-.86*uTreeSnow,n.y+.28*grain);
            #ifdef EVERGREEN
              if(vLeaf.w>.5){
                float edge=.29-.275*uTreeSnow;
                coat=step(0.,n.y)*smoothstep(edge,edge+.13,vUV.y+.16*grain);
              }
            #endif
            vec3 powder=twoTone(vec3(.84,.91,1.)*(1.+grain*.12),n,sun);
            col=mix(col,powder,coat*smoothstep(0.,.36,uTreeSnow));
          }
        #endif
        #if defined(BANK) || defined(BRIDGE)
          col=finishSurface(col,n,vWorld,.88,.49,sun);
        #endif
        #ifdef BANK
          vec2 wall=vec2(vWorld.x+vWorld.z,vWorld.y)*vec2(1.65,3.3);
          wall.x+=.41*floor(wall.y);
          vec2 edge=abs(fract(wall)-.5);
          col*=.71+.31*fleck(floor(vec3(wall,0.)))+.22*fleck(floor(vWorld*17.));
          col*=1.-.39*smoothstep(.41,.5,max(edge.x,edge.y));
        #endif
        #ifdef BRIDGE
          vec2 panel=vec2(vWorld.x+vWorld.z,vWorld.y);
          float staining=.5*fleck(floor(vec3(panel*vec2(7.,.55),0.)))+.5*fleck(floor(vWorld*13.));
          col*=.89+.22*staining;
          col*=1.-.28*(1.-smoothstep(.0,.028,abs(fract(vWorld.y/1.48)-.5)));
          col*=mix(.65,1.,smoothstep(-.75,0.,n.y));
        #endif
        #ifdef SHUTTLE
          vec3 lamp=vLeaf.xyz;
          if(abs(lamp.x)>.63&&abs(lamp.x)<1.1){
            if(lamp.z< -4.06&&lamp.y>.70&&lamp.y<.94&&vCol.r>.95)col+=vec3(3.5,2.94,1.87)*uNight;
            if(lamp.z>4.075&&lamp.y>.65&&lamp.y<1.19&&vCol.r>vCol.g*3.)col+=vec3(2.,.056,.02)*uNight;
          }
        #endif
        #ifdef CAR
          vec3 local=vLeaf.xyz;
          #ifndef USE_INSTANCING
            if(abs(local.x)>.28&&abs(local.x)<.68&&local.y>.67&&local.y<.83){
              if(local.z< -2.074&&vCol.r>.95)col+=vec3(3.8,3.37,2.54)*uNight;
              if(local.z>2.074&&vCol.r>vCol.g*2.)col+=vec3(2.35,.086,.022)*uNight;
            }
          #endif
          vec3 reflected=reflect(-ray,n);
          vec3 env=mix(vec3(.035,.054,.067),horizonColor(reflected),
            smoothstep(-.05,.45,reflected.y+.11*sin(reflected.x*27.)));
          if(vCol.b>vCol.r*3. && local.y>.94){
            float bars=(1.-smoothstep(.033,.061,abs(local.z-.29)))*step(.6,abs(local.x));
            col=mix(col,env,.31+.44*rim);
            col+=uSunTint*pow(max(0.,dot(reflected,uSunDir)),42.)*.36*(1.-uNight);
            col*=1.-.72*bars;
          }else if(local.y>.47){
            col+=env*(.069+.31*rim)*(1.-uNight*.85);
            col+=vec3(.46,.39,.27)*pow(max(0.,dot(reflected,uSunDir)),90.)*(1.-uNight);
            if(abs(local.x)>.89&&local.y<.88){
              float groove=min(abs(local.z-.29),abs(abs(local.z-.29)-1.076));
              col*=1.-.47*(1.-smoothstep(.004,.016,groove));
              col*=.89+.18*smoothstep(.51,.78,local.y);
            }
          }
          if(abs(local.x)>.953&&local.y<.56){
            vec2 wheel=vec2(abs(local.z)-1.37,local.y-.33);
            float d=length(wheel);
            if(d<.205){
              float spokes=step(.2,cos(7.*atan(wheel.x,wheel.y)));
              col*=mix(.19,1.1,max(spokes,1.-smoothstep(.03,.05,d)));
              if(d>.16)col=vec3(.37,.39,.4)*(1.-uNight*.86);
            }
          }
        #endif
        #ifdef ARCHITECTURE
          vec2 wall=vec2(dot(vWorld.xz,vec2(n.z,-n.x)),vWorld.y);
          float dist=length(cameraPosition-vWorld);
          // McGauvran's occupied lounge windows. Keep the existing masonry
          // material and use the same camera-relative parallax as other glass.
          bool lounge=all(lessThan(abs(vCol-vec3(.02029,.09306,1.)),vec3(.0005)));
          if(abs(n.y)<.2 && (lounge||(vCol.b>vCol.r*1.25 && vCol.b<.65))){
            vec3 ref=reflect(-ray,n);
            float band=smoothstep(-.04,.06,ref.y+.062*sin(28.*ref.x)+.029*sin(55.*ref.z));
            vec3 sky=mix(vec3(.019,.046,.063),mix(vec3(.18,.44,.68),uHorizon,.36),band);
            vec2 pane=wall/vec2(2.63,3.55);
            float room=fleck(vec3(floor(pane),.3));
            vec2 dir=vec2(dot(ray.xz,vec2(n.z,-n.x)),ray.y)/max(.19,abs(dot(n,ray)));
            // Parallax back wall, louvres and ceiling luminaires behind the glass.
            vec2 roomUV=fract(pane-dir*vec2(.68,.51));
            float edge=min(roomUV.x,1.-roomUV.x);
            float interior=smoothstep(.023,.17,edge)*(.35+.65*roomUV.y);
            float office=smoothstep(.38,.44,room);
            float strip=step(.27,edge)*(1.-smoothstep(.009,.042,abs(roomUV.y-.815)));
            float blinds=step(.74,room)*smoothstep(.49,.51,fract(pane.y));
            float strength=1.-smoothstep(42.,132.,dist);
            vec3 inside=col*(.47+interior*.69+room*.15);
            inside+=vec3(.11,.095,.067)*blinds*strength*(1.-uNight);
            inside+=vec3(1.,.59,.24)*office*(.03+uNight*.54)*(.13+interior+strip*strength);
            col=mix(inside,sky*(1.-uNight*.89),.17+.45*rim+.081*room);
            col+=vec3(.99,.84,.61)*pow(max(0.,dot(ref,uSunDir)),245.)*(1.-uNight)*(1.-uCloud);
            if(lounge){
              vec3 reflected=mix(sky,vec3(.09,.15,.19),.42)*(1.-.79*uNight);
              float windowLight=.19+.61*uNight;
              vec3 lobby=vec3(1.,.63,.25)*windowLight*(.51+interior*.51+room*.25);
              lobby+=vec3(1.,.86,.61)*strip*(.31+.72*uNight);
              col=mix(lobby+reflected*.38,reflected,.12+.49*rim);
            }
            col*=.87+.13*smoothstep(.01,.14,fract(pane.y));
            col+=vec3(1.65,.92,.41)*strip*office*strength*uNight;
          }else{
            col=finishSurface(col,n,vWorld,vCol.r>vCol.g*1.55?.9:.74,.55,sun);
          }
          if(vCol.r>.29 && abs(n.y)<.1){
            float stone=fleck(floor(vec3(wall*vec2(13.,1.55),0.)));
            float grain=fleck(floor(vWorld*45.));
            col*=1.+(.071*(stone-.5)+.14*(grain-.5))*(1.-smoothstep(14.,42.,dist));
          }
          if(vCol.r>vCol.g*1.55 && abs(n.y)<.1){
            vec2 brick=wall*vec2(3.6,10.);
            brick.x+=.5*mod(floor(brick.y),2.);
            float shade=fract(sin(dot(floor(brick),vec2(31.7,3.4)))*312.7);
            vec2 mortar=abs(fract(brick)-.5);
            float joint=smoothstep(.41,.493,max(mortar.x,mortar.y));
            col*=1.+(.18*(shade-.5)+.22*joint)*(1.-smoothstep(12.,52.,dist));
          }
        #else
          col*=.9+.21*max(0.,n.y)+.12*rim;
          col+=vec3(.05,.037,.021)*rim*(1.-uNight);
        #endif
        #if defined(CAR) || defined(STUDENT) || defined(SHUTTLE)
          col+=vec3(.84,.54,.32)*vCol*lampPool(vWorld.xz)*(.52+.42*n.y);
        #endif
        gl_FragColor = vec4(fog(col, vWorld), 1.0);
        #include <colorspace_fragment>
      }`,
  })
}

// Paint a geometry with one colour as a vertex attribute (so differently coloured parts can be merged into one mesh).
export function paint(geo, hex) {
  const c = new THREE.Color(hex),
    n = geo.attributes.position.count,
    a = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3)
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3))
  return geo
}
