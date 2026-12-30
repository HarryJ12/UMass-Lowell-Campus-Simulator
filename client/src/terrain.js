import { buildNormals } from './normals.js'
import { yieldIfBusy } from './startup.js'
import { driveGrade } from './cushing.js'
// terrain.js: the ground mesh and heightAt(x, z), which must agree exactly.
//
// The two 481² grids store elevations in the same local frame. Reuse the
// rendered diagonal for collision, navigation, structures and test sections.
import { millCutout } from './villageWalk.js'
import { footbridge } from './eastWalks.js'
import { canal, pavedDecks, schoolDecks } from './bridgeDecks.js'
import { dx as howeX, dz as howeZ, edge as howeEdge, span as howeSpan } from './howe.js'
import { lawnBlades } from './grass.js'
import { rng } from './geom.js'
import * as THREE from 'three'
import { U, LIGHT, FOG, palette } from './look.js'

export function makeHeightField(t) {
  const { x0, z0, dx, dz, nx, nz, h } = t
  const grid = (x, z) => {
    // bilinear on the data grid, clamped at the edges
    const fx = Math.min(Math.max((x - x0) / dx, 0), nx - 1.0001),
      fz = Math.min(Math.max((z - z0) / dz, 0), nz - 1.0001)
    const i = fx | 0,
      j = fz | 0,
      u = fx - i,
      v = fz - j,
      k = j * nx + i
    return (h[k] * (1 - u) + h[k + 1] * u) * (1 - v) + (h[k + nx] * (1 - u) + h[k + nx + 1] * u) * v
  }
  const W = dx * (nx - 1),
    D = dz * (nz - 1)
  const sx = nx - 1,
    sz = nz - 1,
    cx = W / sx,
    cz = D / sz
  const heightAt = (x, z) => {
    const fx = Math.min(Math.max((x - x0) / cx, 0), sx - 1e-4),
      fz = Math.min(Math.max((z - z0) / cz, 0), sz - 1e-4)
    const i = fx | 0,
      j = fz | 0,
      u = fx - i,
      v = fz - j
    const k = j * nx + i,
      a = h[k],
      b = h[k + 1],
      c = h[k + nx],
      d = h[k + nx + 1]
    return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v)
  }
  const field = { heightAt, grid, x0, z0, W, D, sx, sz, cx, cz }
  if (t.cushingDrive) {
    // Align the boundary to the parent grid, keeping its edge heights.
    // Only this narrow bank needs sub-metre terrain samples.
    const i0 = Math.floor((-441 - x0) / cx),
      j0 = Math.floor((-1030 - z0) / cz)
    const i1 = Math.ceil((-369 - x0) / cx),
      j1 = Math.ceil((-836 - z0) / cz)
    const n = 7,
      px = x0 + i0 * cx,
      pz = z0 + j0 * cz,
      dx = cx / n,
      dz = cz / n
    const nx = (i1 - i0) * n + 1,
      nz = (j1 - j0) * n + 1,
      h = new Float32Array(nx * nz)
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const x = px + i * dx,
          z = pz + j * dz
        h[j * nx + i] = driveGrade(x, z, heightAt(x, z))
      }
    const fine = makeHeightField({ x0: px, z0: pz, dx, dz, nx, nz, h })
    field.patch = { i0, j0, i1, j1, nx, nz, px, pz, dx, dz, h }
    field.heightAt = (x, z) =>
      x >= px && x < px + fine.W && z >= pz && z < pz + fine.D
        ? fine.heightAt(x, z)
        : heightAt(x, z)
  }
  return field
}

// The terrain mesh, textured with the painted ground canvas (ground.js) in world space, plus an apron out to the
// horizon so the edge of the data never shows as a cliff against the sky.
// A seamless patch of short clustered blades. R holds brightness, GB
// carry blade direction for grazing light. Mipmaps filter the sloping lawn.
async function turf() {
  const N = 512,
    c = document.createElement('canvas'),
    r = rng(2451)
  c.width = c.height = N
  const brush = c.getContext('2d')
  brush.fillStyle = '#627f7f'
  brush.fillRect(0, 0, N, N)
  for (let i = 0; i < 9200; i++) {
    if (i % 1024 === 0) await yieldIfBusy()
    const x = r() * N,
      y = r() * N,
      angle = r() * 6.283,
      light = 65 + 110 * r()
    for (let j = 0; j < 4; j++) {
      const a = angle + (r() - 0.5) * 2.6,
        u = Math.sin(a),
        v = Math.cos(a)
      const length = 3 + 11 * r(),
        w = 0.45 + r() * 1.1
      brush.fillStyle =
        'rgb(' +
        Math.round(light + 90 * r() - 38) +
        ',' +
        Math.round(127 + u * 110) +
        ',' +
        Math.round(127 + v * 110) +
        ')'
      for (const dx of x < 16 ? [0, N] : x > N - 16 ? [0, -N] : [0])
        for (const dy of y < 16 ? [0, N] : y > N - 16 ? [0, -N] : [0]) {
          const X = x + dx,
            Y = y + dy
          brush.beginPath()
          brush.moveTo(X - w * v, Y + w * u)
          brush.lineTo(X + length * u, Y + length * v)
          brush.lineTo(X + w * v, Y - w * u)
          brush.fill()
        }
    }
  }
  const texture = new THREE.CanvasTexture(c)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.anisotropy = 4
  return texture
}

export async function terrainGeometry(field) {
  const { grid, x0, z0, W, D, sx, sz, cx, cz } = field
  // The grid, refined patch and horizon apron all have known sizes.
  // Write directly into GPU-ready buffers instead of copying growing JS arrays.
  const row = sx + 1,
    patch = field.patch
  const rim = 2 * (sx + sz)
  const extra = patch ? patch.nx * patch.nz : 0
  const refined = patch
    ? (patch.nx - 1) * (patch.nz - 1) - (patch.i1 - patch.i0) * (patch.j1 - patch.j0)
    : 0
  const pos = new Float32Array(3 * (row * (sz + 1) + extra + rim))
  const idx = new Uint32Array(6 * (sx * sz + refined + rim))
  let vertex = 0,
    index = 0
  function point(x, y, z) {
    pos[vertex++] = x
    pos[vertex++] = y
    pos[vertex++] = z
  }
  function quad(a, b, c, d) {
    idx[index++] = a
    idx[index++] = b
    idx[index++] = c
    idx[index++] = b
    idx[index++] = d
    idx[index++] = c
  }
  for (let j = 0; j <= sz; j++) {
    if (j % 32 === 0) await yieldIfBusy()
    for (let i = 0; i <= sx; i++) {
      const x = x0 + i * cx,
        z = z0 + j * cz
      point(x, grid(x, z), z)
    }
  }
  await yieldIfBusy()
  for (let j = 0; j < sz; j++) {
    if (j % 32 === 0) await yieldIfBusy()
    for (let i = 0; i < sx; i++) {
      if (patch && i >= patch.i0 && i < patch.i1 && j >= patch.j0 && j < patch.j1) continue
      const a = j * row + i,
        b = a + 1,
        c = a + row,
        d = c + 1
      quad(a, c, b, d) // diagonal c-b: heightAt() splits the same way
    }
  }
  if (patch) {
    const { nx, nz, px, pz, dx, dz, h } = patch,
      start = vertex / 3
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const k = j * nx + i,
          a = start + k
        point(px + i * dx, h[k], pz + j * dz)
        if (i < nx - 1 && j < nz - 1) quad(a, a + nx, a + 1, a + nx + 1)
      }
  }
  // apron: every border vertex is pushed 8 km straight out at its own height, so the ground runs on to the horizon
  // with no seam or gap (outside the data it takes the plain ground colour)
  const ring = []
  for (let i = 0; i <= sx; i++) ring.push(i)
  for (let j = 1; j <= sz; j++) ring.push(j * row + sx)
  for (let i = sx - 1; i >= 0; i--) ring.push(sz * row + i)
  for (let j = sz - 1; j >= 1; j--) ring.push(j * row)
  const base = vertex / 3,
    mx = x0 + W / 2,
    mz = z0 + D / 2
  ring.forEach((v) => {
    const x = pos[v * 3],
      z = pos[v * 3 + 2]
    const ox = Math.abs(x - mx) > W / 2 - 0.01 ? Math.sign(x - mx) : 0,
      oz = Math.abs(z - mz) > D / 2 - 0.01 ? Math.sign(z - mz) : 0
    point(x + ox * 8000, pos[v * 3 + 1], z + oz * 8000)
  })
  ring.forEach((v, k) => {
    const w = ring[(k + 1) % ring.length],
      s0 = base + k,
      s1 = base + ((k + 1) % ring.length)
    quad(v, w, s0, s1)
  })

  await yieldIfBusy()
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  geo.setIndex(new THREE.BufferAttribute(idx, 1))
  await buildNormals(geo)
  return geo
}

export async function buildTerrain(field, ground, lawnFocus) {
  const { x0, z0, W, D, sx, sz, cx, cz } = field,
    row = sx + 1
  const geo = await terrainGeometry(field)
  await yieldIfBusy()
  const revision = new URL(import.meta.url).search
  const surface = new THREE.TextureLoader().load('data/surface.png' + revision)
  surface.wrapS = surface.wrapT = THREE.RepeatWrapping
  surface.anisotropy = 4
  const mat = new THREE.ShaderMaterial({
    defines: { uPass: '0.0' },
    uniforms: {
      ...U,
      uTurf: { value: await turf() },
      uSurface: { value: surface },
      uMirror: { value: null },
      uMirrorStrength: { value: 0 },
      uPlane: { value: 0 },
      uMirrorMatrix: { value: new THREE.Matrix4() },
      uTone: { value: new THREE.TextureLoader().load('data/tone.png' + revision) },
      uMask: { value: field.channel },
      uMap: { value: ground.texture },
      uLocal: { value: ground.local },
      uCenter: { value: ground.center },
      uRect: { value: new THREE.Vector4(x0, z0, W, D) },
      uEdge: { value: new THREE.Color(palette.ground) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorld, vN;
      void main() { vWorld = position; vN = normal; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `${LIGHT}${FOG}
      uniform sampler2D uMirror;uniform float uMirrorStrength,uPlane;uniform mat4 uMirrorMatrix;
      uniform float uSeason;
      uniform sampler2D uTurf,uSurface,uTone,uMap,uLocal,uMask; uniform vec2 uCenter;
      // Two offset advection cycles avoid a visible reset at long runtimes.
      vec3 current(vec2 p,vec2 velocity,float phase){
        vec2 q=p-velocity*(phase-.5)*4.;
        vec3 wave=texture2D(uFinish,q*.16).rgb-.5;
        wave+=.42*(texture2D(uFinish,q*.49+wave.xy*.027).rgb-.5);
        return wave;
      }
      float grain(vec2 p){
        vec3 q=fract(vec3(p.xyx)*.1031);
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float rainRing(vec2 p){
        if(uWeather!=2.)return 0.;
        vec2 cell=floor(p);
        float cycle=fract(uTime*1.51+grain(cell));
        vec2 center=.25+.5*vec2(grain(cell+24.),grain(cell+15.));
        float d=length(fract(p)-center)-cycle*.24;
        return (1.-smoothstep(.0,.021,abs(d)))*(1.-cycle);
      }
      uniform vec4 uRect; uniform vec3 uEdge;
      varying vec3 vWorld, vN;
      void main() {
        vec2 uv = (vWorld.xz - uRect.xy) / uRect.zw;
        bool off = any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)));
        vec4 channel=off?vec4(0.):texture2D(uMask,uv*uRect.zw/ceil(uRect.zw));
        vec3 hydro=channel.rgb;
        if(uPass==0. && abs(vWorld.x-381.4)<14. && abs(vWorld.z+314.8)<14.){
          vec2 qMill=vWorld.xz;
          ${millCutout}
        }
        // Analytic rail-to-rail pavement avoids the jagged water mask and
        // dark strips of canal bed along the edges of the East footbridge.
        vec2 span=vec2(${footbridge[2].toFixed(4)},${footbridge[3]})-vec2(${footbridge[0]},${footbridge[1]});
        vec2 bank=vWorld.xz-vec2(${footbridge[0]},${footbridge[1]});
        float along=dot(bank,normalize(span));
        float across=abs(dot(bank,normalize(vec2(-span.y,span.x))));
        bool onFootbridge=along>=0. && along<=length(span) && across<=1.82;
        bool eastWalk=false,schoolWalk=false;
        ${pavedDecks
          .map(
            (d) => `{
          vec2 r=vWorld.xz-vec2(${d.x},${d.z});
          vec2 axis=vec2(${d.dx},${d.dz});
          float t=dot(r,axis),n=dot(r,vec2(-axis.y,axis.x));
          if(t>=0. && t<=${d.length} && n>=${d.left} && n<=${d.right} && abs(n)>=${d.curb}){
            ${schoolDecks.includes(d) ? 'schoolWalk' : 'eastWalk'}=true; along=t;
          }
        }`,
          )
          .join('\n')}
        if(uPass==0. && !onFootbridge && !eastWalk && !schoolWalk && hydro.r>.5){
          vec2 q=vWorld.xz-vec2(-453.2,-397.2);
          vec2 axis=vec2(${howeX},${howeZ});
          float t=dot(q,axis),n=abs(dot(q,vec2(-axis.y,axis.x)));
          if(t>0. && t<${howeSpan} && n<14.){
            if(n>${howeEdge})discard;
          }else{
            q=vWorld.xz-vec2(${canal.x},${canal.z});
            axis=vec2(${canal.dx},${canal.dz});
            t=dot(q,axis);n=dot(q,vec2(-axis.y,axis.x));
            if(t> -2. && t<${canal.length} && abs(n)<8.){
              if(n<${canal.left} || n>${canal.right})discard;
            }else if(hydro.b<.5)discard;
          }
        }
        if(uPass>0. && hydro.r<.49)discard;
        vec3 albedo = off ? uEdge : texture2D(uMap, vec2(uv.x, 1.0 - uv.y)).rgb;
        vec2 p=vWorld.xz, local=p-uCenter;
        float fade=1.-smoothstep(40.,70.,max(abs(local.x),abs(local.y)));
        albedo=mix(albedo,texture2D(uLocal,.5+local*vec2(1.,-1.)/144.).rgb,fade);
        // Use the ordinary sidewalk material, including its grain and snow response.
        if(schoolWalk)albedo=vec3(${new THREE.Color(palette.path).toArray().join(',')});
        vec3 view=cameraPosition-vWorld;
        float dist=length(view);
        float nearMask=1.-smoothstep(14.,46.,dist);
        vec3 micro=texture2D(uSurface,p*.27).rgb-.5;
        vec3 coarse=texture2D(uSurface,mat2(.032,.043,-.043,.032)*p).rgb-.5;
        float mottling=texture2D(uSurface,p*.0083).g-.5;
        float noise=micro.b+.5;
        float green=smoothstep(.03,.095,albedo.g-albedo.r);
        float walk=smoothstep(.035,.12,albedo.r-albedo.b)*(1.-green);
        float asphalt=(1.-green)*(1.-walk)*(1.-smoothstep(.19,.4,albedo.r));
        if(!off)albedo*=1.+(texture2D(uTone,vec2((p.x+1432.9)/2865.8,1.-uv.y)).r-.5)*1.05;
        float dry=clamp(.24+coarse.g*.85+mottling*1.2+micro.g*.25,0.,1.);
        if(uSeason>2.5)dry=.82+.18*dry;
        else if(uSeason>.5)dry*=.32;
        albedo*=mix(vec3(1.),mix(vec3(.66,.94,.82),vec3(1.21,.84,.64),dry),green);
        albedo*=1.+micro.b*.38+coarse.b*.13+coarse.g*.24+green*(micro.r*.69+mottling*.38);
        vec2 grassNormal=vec2(0.);
        if(uPass<.5 && green>.001){
          vec3 turf=texture2D(uTurf,p*.224).rgb-.5;
          vec3 thatch=texture2D(uTurf,mat2(.081,.105,-.105,.081)*p).rgb-.5;
          // Uneven bands from mowing across a second layer of fine thatch.
          float cut=sin(dot(p,vec2(1.05,.66))+.21*mottling);
          float fleck=texture2D(uTurf,mat2(-.41,.18,-.18,-.41)*p).r-.5;
          float tufts=texture2D(uSurface,p*.84).g-.5;
          float swath=smoothstep(-.28,.28,cut)-.5;
          float blades=nearMask*(turf.r*1.6+thatch.r*.99+fleck*.95+tufts*.61);
          float patches=clamp(micro.g*1.6+coarse.r*.75+mottling,-.5,.5);
          vec3 speckle=vec3(.27,.16,-.13)*patches+vec3(blades+.14*swath);
          albedo*=max(vec3(.34),1.+green*speckle);
          grassNormal=(turf.gb+.64*thatch.gb)*green*nearMask*1.94;
        }
        // Leave concrete continuous across path junctions. The actual
        // court and bridge joints are drawn in their own local frames.
        float repair=smoothstep(.12,.17,coarse.g+.29*micro.g);
        albedo*=1.-asphalt*(repair*.19-micro.b*.23);
        if(onFootbridge||eastWalk){
          float joint=smoothstep(.0,.018,abs(fract(along/1.77+.5)-.5));
          albedo=vec3(.94,.935,.915)*(.9+.1*joint+.045*micro.b);
          grassNormal=vec2(0.); green=0.;
        }
        vec3 lit=vec3(0.);
        if(uPass<.5){
          vec3 n=normalize(vN+vec3(grassNormal.x,0.,grassNormal.y)*.46);
          float sun=directSun(vWorld,n);
          lit=twoTone(albedo,n,sun);
          // Keep cleared travel surfaces distinguishable as snow settles.
          if(uSnow>.01){
            float clear=max(asphalt,walk*.73)*smoothstep(-.21,.16,coarse.b+mottling+.11);
            vec3 pavement=albedo*mix(uShadeMul,uSunTint,sun)*(1.-.72*uNight);
            lit=mix(lit,pavement,clear*uSnow*.82);
          }
          float pool=lampPool(p);
          lit+=vec3(1.,.62,.29)*pool*(albedo*.8+.034);
          if(dist<84. && green<.95){
            float rough=mix(.76,.92,asphalt);
            lit=mix(finishSurface(lit,n,vWorld,rough,.72,sun),lit,green);
          }
        }
        if(uPass>1.5)lit=vec3(.064,.051,.035)*(.85+.3*noise);
        else if(uPass>.5){
          float ripple=sin(p.x*.84+sin(p.y*1.2)-uTime*1.6)*sin(p.y*2.7+uTime*.74)+.47*sin(p.y*5.+p.x*.8-uTime*2.);
          float angle=(channel.a-.5)*6.283185;
          vec2 velocity=vec2(cos(angle),sin(angle))*(.29+.68*hydro.g+.18*uWind);
          float phase=fract(uTime*.25);
          vec3 waves=mix(current(p,velocity,phase),current(p,velocity,fract(phase+.5)),abs(phase*2.-1.));
          float rain=rainRing(p*1.55)*nearMask;
          ripple=.54*ripple+waves.b*2.;
          vec2 tilt=waves.xy*(.13+.11*uWind)+vec2(.052*ripple,.034*sin(p.x+ripple*3.));
          vec3 V=normalize(view),N=normalize(vec3(tilt.x,1.,tilt.y));
          float fres=.035+.75*pow(1.-abs(dot(N,V)),4.);
          vec3 river=mix(vec3(.11,.29,.24),vec3(.009,.085,.127),1.-exp(-hydro.g*3.));
          float sunlight=directSun(vWorld,N)*(1.-uNight)*(1.-uCloud);
          float glint=pow(max(0.,dot(reflect(-V,N),uSunDir)),114.)*sunlight;
          // Localised refracted light on the shallow shelf. The shoreline
          // distance is a depth proxy, not a surveyed riverbed.
          vec2 lens=p*2.7+waves.xy*1.32+tilt*.66;
          float folds=sin(lens.x+sin(lens.y+uTime*.8))+cos(lens.y*1.35+uTime*.57);
          float caustic=pow(max(0.,1.-abs(folds)),6.)*exp(-hydro.g*5.)*sunlight;
          river+=vec3(.14,.22,.15)*caustic*(1.-smoothstep(18.,64.,dist));
          vec3 reflected=mix(vec3(.057,.19,.29),horizonColor(-V),.24);
          if(uMirrorStrength>.5){
            vec4 projected=uMirrorMatrix*vec4(vWorld.x,uPlane,vWorld.z,1.);
            vec2 q=projected.xy/max(.01,projected.w)*.5+.5;
            q+=N.xz*vec2(.055,.115);
            vec2 edge=min(q,1.-q);
            float weight=smoothstep(0.,.045,min(edge.x,edge.y))*(1.-smoothstep(.8,3.,abs(uPlane-vWorld.y)));
            reflected=mix(reflected,texture2D(uMirror,q).rgb,weight);
            fres=mix(fres,.19+.78*fres,weight);
          }
          float foam=(1.-smoothstep(.04,.17,hydro.g))*smoothstep(.1,.9,ripple);
          float shade=texture2D(uMask,uv+uSunDir.xz*.004/max(.38,uSunDir.y)).b;
          float wakes=smoothstep(.08,.85,abs(ripple))*shade;
          lit=(mix(river,reflected,fres)+.008*ripple+glint*1.46+foam*.35+wakes*.023+rain*.21)*(1.-.57*shade)*(1.-uNight*.75);
          // Pawtucket Dam. The mapped pool boundary and 2023 aerial locate the spill.
          if(p.x>-1096.&&p.x< -892.&&p.y<20.&&p.y> -165.){
            float crest=p.x< -1043.?10.6-(p.x+1090.)*.606:
              p.x< -920.?-17.9-(p.x+1043.)*.389:-65.8-(p.x+920.)*.97;
            float drop=crest-p.y;
            float extent=smoothstep(-1096.,-1065.,p.x)*(1.-smoothstep(-939.,-892.,p.x));
            vec2 along=vec2(p.x+.37*drop,drop-uTime*3.);
            float bands=sin(along.x*.7+sin(along.y*.8)+sin(p.x*1.63))+sin(along.x*.28+cos(along.y*.27));
            float spray=grain(floor(vec2(p.x+.29*drop,drop-uTime*6.)*2.7));
            float flow=smoothstep(-4.,1.,drop)*(1.-smoothstep(3.,49.+10.*sin(p.x*.14),drop));
            float foamMask=clamp(flow*(1.+bands*.42+.23*ripple+spray*.25),0.,1.);
            lit=mix(lit,vec3(.75,.85,.84)*(.66+.35*spray)*(1.-.79*uNight),foamMask*extent);
          }
          lit+=uNight*vec3(.22,.11,.045)*pow(max(0.,sin(p.x*.5+ripple*.25)),18.)*exp(-hydro.g*4.);
        }else if(uWeather>1.5&&uWeather<2.5){
          float wet=(1.-green)*smoothstep(-.23,.12,coarse.g+micro.g*.36+mottling*.57);
          vec3 n=normalize(vN+vec3(micro.b,0.,micro.r)*(.12-.095*wet));
          float gleam=pow(max(0.,dot(reflect(-normalize(view),n),uSunDir)),112.);
          lit+=vec3(.35,.21,.09)*lampPool(p)*wet*wet;
          lit+=vec3(.13,.15,.18)*wet*nearMask*rainRing(p*1.6);
          lit+=uSunTint*gleam*.32*wet*(1.-uNight)*directSun(vWorld,n);
          lit=mix(lit,horizonColor(-view),wet*.38*pow(1.-abs(normalize(view).y),3.));
        }
        gl_FragColor = vec4(fog(lit,vWorld),1.);
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new THREE.Mesh(geo, mat)
  const group = new THREE.Group()
  group.add(mesh)
  // Water fragments only occur in cells touching the explicit mask.
  await yieldIfBusy()
  const wet = [],
    tw = field.channel.image.width,
    buf = field.channel.image.data
  for (let j = 0; j < sz; j++) {
    if (j % 32 === 0) await yieldIfBusy()
    for (let i = 0; i < sx; i++) {
      let found = false
      for (let z = Math.floor(j * cz); z <= Math.ceil((j + 1) * cz) && !found; z++)
        for (let x = Math.floor(i * cx); x <= Math.ceil((i + 1) * cx); x++)
          if (buf[(z * tw + x) * 4]) {
            found = true
            break
          }
      if (found) {
        const a = j * row + i
        wet.push(a, a + row, a + 1, a + row, a + row + 1, a + 1)
      }
    }
  }
  // Remap the wet cells to a dense vertex buffer. Neither the river nor
  // its bed needs to upload the full land grid, bank patch and apron.
  await yieldIfBusy()
  const source = []
  const remap = new Int32Array(row * (sz + 1)).fill(-1)
  for (let k = 0; k < wet.length; k++) {
    const i = wet[k]
    if (remap[i] < 0) remap[i] = source.push(i) - 1
    wet[k] = remap[i]
  }
  const indices = source.length < 65535 ? new Uint16Array(wet) : new Uint32Array(wet)
  const waterIndex = new THREE.BufferAttribute(indices, 1)
  const surfacePositions = new THREE.BufferAttribute(new Float32Array(source.length * 3), 3)
  const bedPositions = new THREE.BufferAttribute(new Float32Array(source.length * 3), 3)
  const normals = new THREE.BufferAttribute(new Float32Array(source.length * 3), 3)
  for (let k = 0; k < source.length; k++) {
    if (k % 8192 === 0) await yieldIfBusy()
    const i = source[k]
    const x = geo.attributes.position.getX(i),
      z = geo.attributes.position.getZ(i)
    const level = field.level(x, z)
    surfacePositions.setXYZ(k, x, level, z)
    bedPositions.setXYZ(k, x, level - 5.5, z)
    normals.copyAt(k, geo.attributes.normal, i)
  }
  for (const pass of [1, 2]) {
    await yieldIfBusy()
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', pass === 1 ? surfacePositions : bedPositions)
    g.setAttribute('normal', normals)
    g.setIndex(waterIndex)
    const m = new THREE.ShaderMaterial({
      defines: { uPass: pass.toFixed(1) },
      uniforms: { ...mat.uniforms },
      vertexShader: mat.vertexShader,
      fragmentShader: mat.fragmentShader,
      side: THREE.DoubleSide,
    })
    group.add(new THREE.Mesh(g, m))
  }
  await yieldIfBusy()
  group.add(lawnBlades(field, geo.attributes.position.array, mat.uniforms, lawnFocus))
  return group
}
