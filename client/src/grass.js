import * as T from 'three'
import { LIGHT, FOG } from './look.js'

// Two player-centered grids in one draw. Absolute cell coordinates keep every tuft fixed
// to the same spot as the camera moves, including across map teleports.
export function lawnBlades(field, positions, uniforms, focus) {
  const { sx, sz, cx, cz } = field
  const h = new Float32Array((sx + 1) * (sz + 1))
  for (let i = 0; i < h.length; i++) h[i] = positions[3 * i + 1]
  const relief = new T.DataTexture(h, sx + 1, sz + 1, T.RedFormat, T.FloatType)
  relief.needsUpdate = true
  const patchGrid = field.patch
  const detail = patchGrid
    ? new T.DataTexture(patchGrid.h, patchGrid.nx, patchGrid.nz, T.RedFormat, T.FloatType)
    : relief
  detail.needsUpdate = true
  const edge = patchGrid
    ? new T.Vector4(patchGrid.px, patchGrid.pz, patchGrid.dx, patchGrid.dz)
    : new T.Vector4(1e5, 1e5, 1, 1)
  // Keep the same world-space spacing on both quality tiers. The outer
  // layer has fewer, broader tufts and overlaps the dense layer's fade.
  const pitch = matchMedia('(pointer:coarse)').matches ? 0.16 : 0.117
  const geo = new T.InstancedBufferGeometry()
  // Four tapered blades, splayed in opposite directions at the tips.
  geo.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [
        -0.016, 0, -1, 0.016, 0, -1, 0, 1, -1, -0.015, 0, 1, 0.015, 0, 1, 0, 0.82, 1, -0.015, 0, 3,
        0.015, 0, 3, 0, 0.67, 3, -0.014, 0, 0.1, 0.014, 0, 0.1, 0, 0.94, 0.1,
      ],
      3,
    ),
  )
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: {
      ...uniforms,
      uFocus: { value: new T.Vector2() },
      uCells: { value: 0 },
      uOuter: { value: 0 },
      uPitch: { value: pitch },
      uRelief: { value: relief },
      uFine: { value: detail },
      uEdgeGrid: { value: edge },
      uCell: { value: new T.Vector2(cx, cz) },
    },
    vertexShader: `
      uniform sampler2D uLocal,uRelief,uFine,uMask;
      uniform vec4 uEdgeGrid;
      uniform vec2 uCenter,uCell,uFocus;
      uniform vec4 uRect;
      uniform int uCells,uOuter;
      uniform float uTime,uWind,uSeason,uSnow,uPitch;
      uniform sampler2D uFinish;
      varying vec3 vColor,vWorld;
      vec3 seed(vec2 p){
        vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
        q+=dot(q,q.yzx+19.19);
        return fract((q.xxy+q.yzz)*q.zyx);
      }
      // Match the diagonal used by the ground mesh and player collision.
      float sampleGrid(sampler2D source,vec2 q){
        ivec2 base=ivec2(floor(q));
        vec2 f=fract(q);
        float b=texelFetch(source,base+ivec2(1,0),0).r;
        float c=texelFetch(source,base+ivec2(0,1),0).r;
        if(f.x+f.y<=1.)return (1.-f.x-f.y)*texelFetch(source,base,0).r+f.x*b+f.y*c;
        return (f.x+f.y-1.)*texelFetch(source,base+ivec2(1),0).r+(1.-f.x)*c+(1.-f.y)*b;
      }
      float height(vec2 p){
        vec2 q=(p-uEdgeGrid.xy)/uEdgeGrid.zw;
        if(all(greaterThanEqual(q,vec2(0.)))&&all(lessThan(q,vec2(textureSize(uFine,0))-1.)))
          return sampleGrid(uFine,q);
        return sampleGrid(uRelief,(p-uRect.xy)/uCell);
      }
      void main(){
        gl_Position=vec4(2.,2.,2.,1.);
        int split=uCells*uCells;
        bool outer=gl_InstanceID>=split;
        int id=outer?gl_InstanceID-split:gl_InstanceID;
        int size=outer?uOuter:uCells;
        float pitch=outer?uPitch*3.5:uPitch;
        vec2 cell=floor(uFocus/pitch)+vec2(id%size,id/size)-float(size/2);
        vec3 r=seed(cell+(outer?vec2(43.,71.):vec2(0.)));
        vec2 p=(cell+r.xy)*pitch;
        float reach=float(size/2)*pitch-pitch;
        float d=distance(p,uFocus);
        if(d>=reach)return;
        float fade=1.-smoothstep(reach*(.68+.12*r.z),reach,d);
        vec2 st=.5+(p-uCenter)*vec2(1.,-1.)/144.;
        if(any(lessThan(st,vec2(.01)))||any(greaterThan(st,vec2(.99)))||
           any(lessThan(p,uRect.xy))||any(greaterThanEqual(p,uRect.xy+uRect.zw)))return;
        if(textureLod(uMask,(p-uRect.xy)/ceil(uRect.zw),0.).r>.1)return;
        vec3 grass=textureLod(uLocal,st,0.).rgb;
        if(grass.g-grass.r<.052||grass.g-grass.b<.048)return;
        vec3 root=vec3(p.x,height(p),p.y);
        float angle=r.x*6.283+position.z*.97;
        float bend=.022*uWind*sin(2.25*uTime+dot(p,vec2(1.2,.45)));
        float relief=textureLod(uFinish,p*.39,0.).b;
        float tip=position.y*fade*(.75+.62*relief)*(1.-uSnow*.68);
        vWorld=root;
        // Bend across the blade's width so it has a silhouette from above.
        vec2 across=vec2(cos(angle),sin(angle));
        vec2 lean=vec2(-across.y,across.x)*(.062+.071*r.y);
        vWorld.xz+=(across*position.x+lean*tip)*(outer?1.65:1.)+vec2(bend,.4*bend)*tip;
        vWorld.y+=tip*(.128+.165*r.z)-.009;
        vColor=grass*mix(vec3(.35,.51,.38),vec3(1.39,1.29,.83),position.y)*(.65+.58*r.y+.14*relief);
        if(uSeason>2.5)vColor*=vec3(1.23,.79,.68);
        gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
      }`,
    fragmentShader: `${LIGHT}${FOG}
      varying vec3 vColor,vWorld;
      void main(){
        vec3 up=normalize(vec3(.21*sin(vWorld.x*8.),1.,.2*cos(vWorld.z*7.)));
        float sun=directSun(vWorld,up);
        vec3 lit=twoTone(vColor,up,sun)+transmitted(vColor,normalize(cameraPosition-vWorld),up,sun);
        lit+=vColor*vec3(.84,.56,.25)*lampPool(vWorld.xz);
        gl_FragColor=vec4(fog(lit,vWorld),1.);
        #include <colorspace_fragment>
      }`,
  })
  const patch = new T.Mesh(geo, material)
  patch.name = 'Lawn blades'
  patch.frustumCulled = false
  patch.onBeforeRender = (_renderer, _scene, camera) => {
    const { x, y, z } = camera.position
    const target = focus ?? camera.position
    material.uniforms.uFocus.value.set(target.x, target.z)
    // Stay within the old limits of 112² and 178² instances.
    const near = uniforms.uEco.value ? 94 : 150,
      far = uniforms.uEco.value ? 60 : 94
    material.uniforms.uCells.value = near
    material.uniforms.uOuter.value = far
    geo.instanceCount =
      Math.abs(y - field.heightAt(x, z)) < far * pitch * 1.75 && uniforms.uSnow.value < 0.74
        ? near * near + far * far
        : 0
  }
  return patch
}
