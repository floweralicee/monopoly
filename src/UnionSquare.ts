import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { tiles } from './rules'

const tau = Math.PI * 2
const ink = 0x253755, gold = 0xffbf42, scarlet = 0xed393b, cream = 0xfff5d8

// Bake the small painted parts of each rigid object into a single draw call.
function model() {
  const parts: T.BufferGeometry[] = []
  function add(shape: T.BufferGeometry, color: number, x: number, y: number, z: number) {
    const g = shape.index ? shape.toNonIndexed() : shape
    g.deleteAttribute('uv')
    const colors = new Float32Array(g.getAttribute('position').count * 3)
    const paint = new T.Color(color)
    for (let i = 0; i < colors.length; i += 3) paint.toArray(colors, i)
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    parts.push(g.translate(x, y, z))
  }
  function box(c: number, x: number, y: number, z: number, w: number, h: number, d: number, r = 0) {
    add(r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d), c, x, y, z)
  }
  function ball(c: number, x: number, y: number, z: number, r: number) {
    add(new T.SphereGeometry(r, 10, 7), c, x, y, z)
  }
  function disc(c: number, x: number, y: number, z: number, radius: number, h: number, n = 48) {
    add(new T.CylinderGeometry(radius, radius, h, n), c, x, y, z)
  }
  function rod(c: number, a: number[], b: number[], r: number) {
    const start = new T.Vector3(...a), end = new T.Vector3(...b)
    const delta = end.clone().sub(start)
    const g = new T.CylinderGeometry(r, r, delta.length(), 8)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), delta.normalize()))
    const center = start.lerp(end, .5)
    add(g, c, center.x, center.y, center.z)
  }
  function finish(lit = true) {
    const material = lit ? new T.MeshStandardMaterial({ vertexColors: true, roughness: .83 })
      : new T.MeshBasicMaterial({ vertexColors: true })
    const mesh = new T.Mesh(mergeGeometries(parts), material)
    parts.length = 0
    mesh.castShadow = mesh.receiveShadow = lit
    return mesh
  }
  return { add, box, ball, disc, rod, finish }
}

function evergreen(m: ReturnType<typeof model>, lights: ReturnType<typeof model>) {
  m.disc(ink, 0, .16, 0, 1.14, .16)
  m.disc(cream, 0, .26, 0, 1.1, .08)
  m.disc(0x793c2b, 0, .57, 0, .22, .6)
  const colors = [0x046052, 0x08735b, 0x068269, 0x149574, 0x1c9d77]
  for (let j = 0; j < 5; j++) {
    const radius = 1.36 - j * .216, y = .68 + j * .62
    const height = j === 4 ? 1.36 : 1.55
    // A scalloped skirt on each layer of boughs.
    const tier = new T.ConeGeometry(radius, height, 24)
    const pos = tier.getAttribute('position')
    for (let k = 0; k < pos.count; k++) {
      if (pos.getY(k) > 0) continue
      const angle = Math.atan2(pos.getX(k), pos.getZ(k))
      if (Math.cos(angle * 12) < 0) pos.setXYZ(k, pos.getX(k) * .89, pos.getY(k) + .12, pos.getZ(k) * .89)
    }
    tier.computeVertexNormals()
    m.add(tier.rotateY(j * .25), colors[j], 0, y + height / 2, 0)
    const n = 12 - j * 2
    const point = (i: number) => {
      const angle = tau * i / n + .43 * j
      const lift = .26 + .115 * Math.cos(angle * 5)
      const r = radius * (1 - lift / height) + .018
      return [Math.cos(angle) * r, y + lift, Math.sin(angle) * r]
    }
    for (let i = 0; i < n * 4; i++) {
      const a = point(i / 4), b = point((i + 1) / 4)
      m.rod(gold, a, b, .019)
      if (i % 4 === 0) {
        m.ball([scarlet, gold, 0xff757e, 0xffdc56][(i / 4 + j) % 4], a[0], a[1] - .035, a[2], .12 - j * .006)
      } else if (i % 2) lights.ball(0xfff7ad, a[0], a[1], a[2], .049)
    }
  }
  for (let i = 0; i < 8; i++) {
    const x = Math.sin(i * tau / 8) * .84, z = Math.cos(i * tau / 8) * .84
    const h = i % 2 ? .26 : .36
    m.box([scarlet, 0x0b9da1, gold][i % 3], x, .3 + h / 2, z, .38, h, .35)
    m.box(cream, x, .31 + h / 2, z, .07, h, .36)
    m.box(cream, x, .31 + h, z, .39, .02, .07)
  }
}

function treeTop() {
  const star = new T.Shape()
  for (let i = 0; i < 10; i++) {
    const a = i * tau / 10, r = i % 2 ? .195 : .43
    const x = r * Math.sin(a), y = r * Math.cos(a)
    if (!i) star.moveTo(x, y)
    else star.lineTo(x, y)
  }
  star.closePath()
  const shape = new T.ExtrudeGeometry(star, { depth: .1, bevelThickness: .055, bevelSize: .045, bevelSegments: 1 })
  const topper = new T.Mesh(shape.center(), new T.MeshStandardMaterial({ color: 0xffc12c, emissive: 0xee7400, emissiveIntensity: .5 }))
  topper.position.y = 4.84
  return topper
}

function plaza(centers: T.Vector3[]) {
  const m = model(), bulbs = model()
  m.box(ink, 0, -.55, 0, 12.22, .52, 12.22, .18)
  m.box(0xffc46e, 0, -.47, 0, 12.24, .08, 12.24, .04)
  m.box(0x38465e, 0, -.26, 0, 12.18, .28, 12.18, .14)
  centers.forEach(({ x, z }, i) => {
    const kind = tiles[i][1]
    const color = { gold: 0xffdb81, red: 0xff9889, waymo: 0xc2d8eb, go: 0xfffbeb }[kind]
    m.box(color, x, -.094, z, 1.952, .3, 1.952, .085)
  })
  m.box(0xffebc6, 0, -.095, 0, 7.95, .2, 7.95, .09)
  // Concentric bands form the boards, ice and skate marks.
  m.disc(ink, 0, .10, 0, 3.57, .2, 96)
  m.disc(cream, 0, .21, 0, 3.54, .14, 96)
  m.disc(scarlet, 0, .29, 0, 3.56, .065, 96)
  m.disc(0x78b9d8, 0, .245, 0, 3.47, .16, 96)
  m.disc(0xbcecff, 0, .329, 0, 3.37, .016, 96)
  for (let i = 0; i < 18; i++) {
    const arc = new T.TorusGeometry(1.44 + (i * .37) % 1.84, .013, 4, 24, .73 + i % 4 * .19)
    m.add(arc.rotateX(-Math.PI / 2).rotateY(i * 3.7), 0xf0ffff, 0, .338, 0)
  }
  for (let i = 0; i < 44; i++) {
    const a = tau * i / 44
    bulbs.ball(0xfff6cb, 3.52 * Math.cos(a), .345, 3.52 * Math.sin(a), .045)
  }
  for (const x of [-2.96, 2.96]) {
    for (const z of [-2.96, 2.96]) {
      m.disc(ink, x, .13, z, .28, .23)
      m.disc(ink, x, .54, z, .066, .8, 10)
      m.disc(gold, x, .86, z, .15, .12)
      bulbs.ball(0xfff7cc, x, 1.1, z, .22)
      m.add(new T.ConeGeometry(.265, .23, 8), ink, x, 1.39, z)
      m.ball(gold, x, 1.525, z, .065)
      for (let j = 0; j < 8; j++) {
        const a = j * tau / 8
        m.ball(0x137462, x + .32 * Math.cos(a), .23, z + .32 * Math.sin(a), .18)
        if (j % 2) m.ball(scarlet, x + .36 * Math.cos(a), .39, z + .36 * Math.sin(a), .075)
      }
    }
  }
  const tree = model(), fairyLights = model()
  evergreen(tree, fairyLights)
  const pine = tree.finish(), shine = fairyLights.finish(false)
  pine.position.y = shine.position.y = .23
  return [m.finish(), bulbs.finish(false), pine, shine]
}

function skater(coat: number, hat: number, skin: number) {
  const figure = new T.Group()
  const m = model()
  m.add(new T.CylinderGeometry(.124, .19, .345, 12), coat, 0, .46, 0)
  m.ball(skin, 0, .793, 0, .20)
  for (const side of [-1, 1]) {
    m.ball(ink, .165, .795, side * .077, .029)
    m.rod(coat, [0, .56, side * .095], [-.12, .44, side * .34], .069)
    m.ball(hat, -.13, .436, side * .35, .079)
  }
  m.disc(hat, 0, .625, 0, .168, .105, 12)
  m.rod(hat, [-.12, .63, 0], [-.46, .535, .07], .055)
  m.ball(hat, -.01, .92, 0, .203)
  m.disc(cream, 0, .891, 0, .221, .076, 14)
  m.ball(cream, -.04, 1.14, 0, .088)
  const body = m.finish()
  figure.add(body)
  const legs = [-1, 1].map(side => {
    const l = model()
    l.rod(ink, [0, 0, 0], [0, -.27, 0], .064)
    l.box(ink, .032, -.24, 0, .22, .09, .123)
    l.box(0x7694ac, .032, -.312, 0, .25, .05, .035)
    const leg = l.finish()
    leg.position.set(0, .34, side * .078)
    figure.add(leg)
    return leg
  })
  return { figure, body, legs }
}

export function buildSquare(scene: T.Scene, centers: T.Vector3[]) {
  const scenery = plaza(centers)
  const star = treeTop()
  scene.add(...scenery, star)
  const skaters = [
    [scarlet, 0xffcf36, 0x945338], [0x6846bb, 0xf14b74, 0xffb190],
    [0x175bb2, scarlet, 0xd08251], [0xffa611, 0x14465a, 0x88472b],
    [0xec4984, 0x206699, 0xffc9a4],
  ].map(([coat, hat, skin]) => skater(coat, hat, skin))
  skaters.forEach(s => scene.add(s.figure))
  return (time: number, camera: T.Camera) => {
    star.quaternion.copy(camera.quaternion)
    skaters.forEach(({ figure, body, legs }, i) => {
      const a = i * tau / skaters.length + time * .47 + .12 * Math.sin(time + i)
      const r = 2.43 + .29 * Math.sin(a * 2 + i)
      const step = time * 4.6 + i * 2
      figure.position.set(Math.sin(a) * r, .34, Math.cos(a) * r)
      figure.rotation.y = a + .1 * Math.sin(step)
      body.rotation.x = -.12 + .06 * Math.sin(step)
      body.rotation.z = -.09 - .05 * Math.cos(step * 2)
      legs.forEach((leg, n) => {
        const push = Math.max(0, Math.sin(step + n * Math.PI))
        leg.rotation.z = -.86 * push
        leg.rotation.x = (n ? -1 : 1) * .47 * push
      })
    })
  }
}

// Turn a flared profile around the vertical axis like a molded tabletop piece.
export function makePawn(color: string) {
  const group = new T.Group()
  const plastic = new T.MeshStandardMaterial({ color, roughness: .24 })
  function part(shape: T.BufferGeometry, y = 0, material = plastic) {
    const piece = new T.Mesh(shape, material)
    piece.position.y = y
    piece.castShadow = piece.receiveShadow = true
    group.add(piece)
  }
  const profile = [[0, 0], [.39, 0], [.445, .035], [.45, .10], [.425, .15],
    [.37, .18], [.32, .24], [.25, .41], [.168, .715], [.15, .82], [0, .82]]
  part(new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), 32))
  part(new T.CylinderGeometry(.212, .244, .115, 32), .52,
    new T.MeshStandardMaterial({ color: 0xfff8e6, roughness: .38 }))
  part(new T.SphereGeometry(.296, 28, 20), .99)
  const ring = new T.Mesh(new T.TorusGeometry(.478, .035, 6, 36), new T.MeshBasicMaterial({ color: 0x19294b }))
  ring.rotation.x = -Math.PI / 2
  ring.position.y = .03
  group.add(ring)
  return { group, ring }
}
