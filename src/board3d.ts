import * as T from 'three'
import { buildSquare, makePawn } from './UnionSquare'
import { colors, rules } from './rules'

const clamp = T.MathUtils.clamp
const home = { yaw: .105, tilt: .94, zoom: 1 }

export function mountBoard(root: HTMLDivElement) {
  const canvas = root.querySelector('canvas')!
  const labels = Array.from(root.querySelectorAll<HTMLButtonElement>('.tile'))
  const centers = labels.map(el => new T.Vector3(+el.style.gridColumnStart * 2 - 7, .07, +el.style.gridRowStart * 2 - 7))
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, .1, 80)
  const sun = new T.DirectionalLight(0xfff4db, 2.15)
  sun.position.set(-4, 11, 5)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: .3, far: 30 })
  sun.shadow.normalBias = .017
  sun.shadow.bias = -.0003
  scene.add(new T.HemisphereLight(0xfffaff, 0xb0bad9, 1.86), sun)
  const skate = buildSquare(scene, centers)
  const pieces = new Map<string, ReturnType<typeof makePawn> & {
    start: T.Vector3; target: T.Vector3; moved: number
  }>()
  function place(players: { token: string; position: number; active: boolean }[]) {
    for (const { group } of pieces.values()) group.visible = false
    for (const { token, position, active } of players) {
      const sharing = players.filter(p => p.position === position)
      const index = sharing.findIndex(p => p.token === token)
      const count = sharing.length
      const cols = Math.ceil(Math.sqrt(count))
      const rows = Math.ceil(count / cols)
      const row = Math.floor(index / cols)
      const inRow = Math.min(cols, count - row * cols)
      const spacing = 1.8 / cols
      const target = centers[position].clone()
      target.x += (index % cols - (inRow - 1) / 2) * spacing
      target.z += (row - (rows - 1) / 2) * spacing
      let piece = pieces.get(token)
      if (!piece) {
        piece = { ...makePawn(colors[token]), start: target, target, moved: 0 }
        scene.add(piece.group)
        piece.group.position.copy(target)
        pieces.set(token, piece)
      }
      piece.group.visible = true
      piece.group.scale.setScalar(count === 1 ? 1.03 : count === 2 ? .86 : count < 5 ? .78 : .54)
      piece.ring.visible = active
      if (!target.equals(piece.target)) {
        piece.start = piece.group.position.clone()
        piece.target = target
        piece.moved = performance.now()
      }
    }
    refresh()
  }
  let { yaw, tilt, zoom } = home
  let dirty = true
  function project() {
    const w = root.clientWidth, h = root.clientHeight
    if (!w || !h) return
    const span = 6.32 * (Math.abs(Math.cos(yaw)) + Math.abs(Math.sin(yaw)))
    const width = Math.max(span, (span * Math.sin(tilt) + .47) * w / h) / zoom
    const height = width * h / w
    Object.assign(camera, { left: -width, right: width, top: height, bottom: -height })
    camera.position.set(Math.sin(yaw) * Math.cos(tilt), Math.sin(tilt), Math.cos(yaw) * Math.cos(tilt))
    camera.position.multiplyScalar(30)
    // Keep the skaters and the top of the tree in frame as the view closes in.
    const focus = -.27 + clamp(zoom - 1, 0, 1) * 2.6
    camera.position.y += focus
    camera.lookAt(0, focus, 0)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    const scale = 6 / width
    root.style.setProperty('--tile-scale', String(scale))
    root.dataset.compact = String(tilt < .79)
    centers.forEach((point, i) => {
      const p = point.clone().project(camera)
      labels[i].style.left = (1 + p.x) * 50 + '%'
      labels[i].style.top = (1 - p.y) * 50 + '%'
    })
    dirty = true
  }

  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let frame = 0, last = -100, clock = 0
  function draw(now: number) {
    if (dirty || now - last >= 32) {
      if (!reduced.matches) clock += Math.min(now - last, 65) / 1000
      for (const piece of pieces.values()) {
        const t = reduced.matches ? 1 : clamp((now - piece.moved) / rules.stepMs, 0, 1)
        piece.group.position.lerpVectors(piece.start, piece.target, t)
        if (t < 1 && !piece.start.equals(piece.target)) piece.group.position.y += .32 * Math.sin(t * Math.PI)
      }
      skate(clock, camera)
      renderer.render(scene, camera)
      last = now
      dirty = false
    }
    frame = reduced.matches ? 0 : requestAnimationFrame(draw)
  }
  function refresh() {
    project()
    if (!frame) frame = requestAnimationFrame(draw)
  }
  function resize() {
    renderer.setSize(root.clientWidth, root.clientHeight, false)
    refresh()
  }
  const size = new ResizeObserver(resize)
  size.observe(root)
  const controller = new AbortController()
  const options = { signal: controller.signal }
  reduced.addEventListener('change', refresh, options)
  canvas.addEventListener('webglcontextrestored', refresh, options)
  const pointers = new Map<number, T.Vector2>()
  let start = new T.Vector2(), dragged = false
  function distance() {
    const [a, b] = [...pointers.values()]
    return a.distanceTo(b)
  }
  root.addEventListener('pointerdown', e => {
    if (e.button !== 0) return
    if (!pointers.size) {
      dragged = false
      start = new T.Vector2(e.clientX, e.clientY)
    } else dragged = true
    pointers.set(e.pointerId, new T.Vector2(e.clientX, e.clientY))
    ;(e.target as Element).setPointerCapture(e.pointerId)
  }, options)
  root.addEventListener('pointermove', e => {
    const previous = pointers.get(e.pointerId)
    if (!previous) return
    const p = new T.Vector2(e.clientX, e.clientY)
    if (!dragged && p.distanceTo(start) < 5) return
    dragged = true
    const before = pointers.size === 2 ? distance() : 0
    pointers.set(e.pointerId, p)
    if (before) zoom = clamp(zoom * distance() / before, .85, 2.4)
    else {
      yaw -= (p.x - previous.x) / root.clientWidth * 5
      tilt = clamp(tilt + (p.y - previous.y) / root.clientWidth * 2.5, .59, 1.35)
    }
    refresh()
  }, options)
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
    root.addEventListener(event, e => { pointers.delete(e.pointerId) }, options)
  }
  root.addEventListener('click', e => {
    if (dragged && e.detail) e.stopPropagation()
  }, { ...options, capture: true })
  root.addEventListener('wheel', e => {
    if (e.ctrlKey || e.metaKey) return
    e.preventDefault()
    zoom = clamp(zoom * Math.exp(-e.deltaY * .0018), .85, 2.4)
    refresh()
  }, { ...options, passive: false })
  root.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') yaw += Math.PI / 8
    else if (e.key === 'ArrowRight') yaw -= Math.PI / 8
    else if (e.key === 'ArrowDown') tilt = clamp(tilt - .125, .59, 1.35)
    else if (e.key === 'ArrowUp') tilt = clamp(tilt + .125, .59, 1.35)
    else return
    e.preventDefault()
    refresh()
  }, options)
  root.dataset.scene = 'ready'
  resize()
  return {
    place,
    reset() {
      yaw = home.yaw
      tilt = home.tilt
      zoom = home.zoom
      refresh()
    },
    dispose() {
      controller.abort()
      size.disconnect()
      cancelAnimationFrame(frame)
      sun.shadow.dispose()
      scene.traverse(node => {
        if (node instanceof T.Mesh) {
          node.geometry.dispose()
          node.material.dispose()
        }
      })
      renderer.dispose()
    },
  }
}
