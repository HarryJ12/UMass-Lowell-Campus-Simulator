// Ground plans arrive clockwise on the map. Each wall frame runs along its
// edge, with positive offsets projecting toward the street.
export function libraryKit({ THREE, building, paint, mergeGeometries, material }) {
  const points = building.rings[0]
  const group = new THREE.Group()
  const parts = []
  const base = building.base
  group.position.y = base
  function add(geometry, color) {
    parts.push(
      paint(geometry.index ? geometry.toNonIndexed() : geometry, color).deleteAttribute('uv'),
    )
  }

  function slab(ring, bottom, top, color, holes = []) {
    const outline = new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z)))
    for (const hole of holes)
      outline.holes.push(new THREE.Path(hole.map(([x, z]) => new THREE.Vector2(x, -z))))
    const geometry = new THREE.ExtrudeGeometry(outline, {
      depth: top - bottom,
      bevelEnabled: false,
      steps: 1,
    })
    add(geometry.rotateX(-Math.PI / 2).translate(0, bottom, 0), color)
  }

  function wall(a, b) {
    const dx = b[0] - a[0],
      dz = b[1] - a[1]
    const length = Math.hypot(dx, dz)
    const angle = -Math.atan2(dz, dx)
    const x = (a[0] + b[0]) / 2,
      z = (a[1] + b[1]) / 2
    function box(u, y, offset, width, height, depth, color) {
      const part = new THREE.BoxGeometry(width, height, depth)
      add(part.translate(u, y, -offset).rotateY(angle).translate(x, 0, z), color)
    }
    function sign(name, width, y, offset, color = '#241e1b', u = 0) {
      const canvas = document.createElement('canvas')
      canvas.width = 1024
      canvas.height = 88
      const ctx = canvas.getContext('2d')
      ctx.font = '800 57px Barlow'
      ctx.textAlign = 'center'
      ctx.fillStyle = color
      ctx.fillText(name, 512, 65, 990)
      const map = new THREE.CanvasTexture(canvas)
      map.colorSpace = THREE.SRGBColorSpace
      map.anisotropy = 4
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(width, (width * canvas.height) / canvas.width),
        new THREE.MeshBasicMaterial({ map, alphaTest: 0.28 }),
      )
      mesh.position.set(x + (dz * offset + dx * u) / length, y, z + (dz * u - dx * offset) / length)
      mesh.rotation.y = angle + Math.PI
      group.add(mesh)
    }
    return {
      length,
      box,
      sign,
      at: (u, d) => [
        x + u * Math.cos(angle) - d * Math.sin(angle),
        z - u * Math.sin(angle) - d * Math.cos(angle),
      ],
    }
  }

  function finish() {
    const geometry = mergeGeometries(parts)
    geometry.computeBoundingSphere()
    group.add(new THREE.Mesh(geometry, material))
    return group
  }
  return { points, wall, slab, add, finish }
}
