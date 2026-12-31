// NIGHT WOOD prop hunt: a hidden mini game opened by tapping the title ten times.
import * as THREE from 'three'

const HEADS = 8
const R = 18
const BEST = 'nightwood.props.best'

const mat = (c, extra) => new THREE.MeshLambertMaterial({ color: c, flatShading: true, ...extra })
function mesh(geo, color, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat(color))
  m.position.set(x, y, z)
  return m
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d)
const cyl = (a, b, h, n = 7) => new THREE.CylinderGeometry(a, b, h, n)
const cone = (r, h, n = 7) => new THREE.ConeGeometry(r, h, n)
const rnd = (a, b) => a + Math.random() * (b - a)

// Each kind: name, how many look-alikes, collision radius, where the face sits, and its shape.
const KINDS = [
  { name: 'rock', n: 9, r: 0.8, face: [0.65, 0.72], build(g) {
    const m = mesh(new THREE.DodecahedronGeometry(0.8), 0x7c858c, 0, 0.55, 0)
    m.scale.y = 0.85
    g.add(m)
  } },
  { name: 'tree', n: 12, r: 0.55, face: [1.25, 0.42], build(g) {
    g.add(mesh(cyl(0.34, 0.45, 2.2), 0x6d4a31, 0, 1.1, 0))
    g.add(mesh(cone(1.5, 2), 0x2f6b47, 0, 3, 0), mesh(cone(1.1, 1.8), 0x3b7f53, 0, 4.1, 0))
  } },
  { name: 'stump', n: 6, r: 0.55, face: [0.45, 0.55], build(g) {
    g.add(mesh(cyl(0.48, 0.58, 0.85), 0x74503a, 0, 0.42, 0), mesh(cyl(0.42, 0.42, 0.06), 0xc79a6b, 0, 0.87, 0))
  } },
  { name: 'bush', n: 8, r: 0.7, face: [0.65, 0.72], build(g) {
    for (const [x, y, z, s] of [[0, 0.55, 0, 0.72], [-0.5, 0.38, 0.1, 0.45], [0.5, 0.4, -0.1, 0.48]])
      g.add(mesh(new THREE.IcosahedronGeometry(s), 0x3f8a4d, x, y, z))
  } },
  { name: 'log', n: 5, r: 0.8, face: [0.42, 0.45], build(g) {
    const m = mesh(cyl(0.42, 0.42, 1.8), 0x835a3d, 0, 0.42, 0)
    m.rotation.z = Math.PI / 2
    g.add(m)
  } },
  { name: 'mushroom', n: 6, r: 0.45, face: [0.38, 0.27], build(g) {
    g.add(mesh(cyl(0.22, 0.28, 0.75), 0xe8dcc4, 0, 0.37, 0), mesh(cone(0.72, 0.55, 8), 0xc4453a, 0, 0.98, 0))
  } },
  { name: 'barrel', n: 4, r: 0.55, face: [0.7, 0.57], build(g) {
    g.add(mesh(cyl(0.52, 0.52, 1.15, 10), 0x8a5a34, 0, 0.58, 0))
    for (const y of [0.22, 0.94]) g.add(mesh(cyl(0.55, 0.55, 0.1, 10), 0x394046, 0, y, 0))
  } },
  { name: 'crate', n: 4, r: 0.65, face: [0.55, 0.52], build(g) {
    g.add(mesh(box(1, 1, 1), 0xa9793f, 0, 0.5, 0))
    for (const y of [0.06, 0.94]) g.add(mesh(box(1.04, 0.12, 1.04), 0x6e4c28, 0, y, 0))
  } },
]

function makeFace([y, z]) {
  const f = new THREE.Group()
  const eye = new THREE.MeshBasicMaterial({ color: 0xffe9a3 })
  for (const x of [-0.16, 0.16]) {
    const e = new THREE.Mesh(box(0.16, 0.13, 0.06), eye)
    e.position.set(x, y + 0.1, z)
    const p = new THREE.Mesh(box(0.05, 0.09, 0.03), new THREE.MeshBasicMaterial({ color: 0x120a06 }))
    p.position.set(x, y + 0.1, z + 0.04)
    f.add(e, p)
  }
  f.add(mesh(box(0.32, 0.07, 0.05), 0x1a0d08, 0, y - 0.13, z))
  return f
}

// The tall blocky body that was hiding underground: long thin legs and arms, no siren.
function makeBody() {
  const g = new THREE.Group()
  const skin = 0x6b5446
  const limb = (w, h, x, y, lean = 0) => {
    const m = mesh(box(w, h, w), skin, x, y, 0)
    m.rotation.z = lean
    g.add(m)
  }
  for (const s of [-1, 1]) {
    limb(0.2, 2.3, s * 0.26, 1.15) // leg
    g.add(mesh(box(0.34, 0.14, 0.5), 0x4a3930, s * 0.26, 0.07, 0.1))
    limb(0.15, 2.5, s * 0.72, 2.35, s * 0.14) // arm
    g.add(mesh(box(0.24, 0.3, 0.16), 0x4a3930, s * 0.9, 1.05, 0))
  }
  g.add(mesh(box(0.8, 1.35, 0.45), skin, 0, 2.95, 0), mesh(box(0.95, 0.25, 0.5), skin, 0, 3.6, 0))
  limb(0.22, 0.45, 0, 3.9) // neck
  return g
}
const NECK = 4 // how high the head sits once the monster stands up
const RISE = 1.6 // seconds it takes to stand

let open = false

function start() {
  if (open) return
  open = true
  const app = document.getElementById('app')
  document.activeElement?.blur?.()
  if (app) app.inert = true

  const root = document.createElement('div')
  root.id = 'prop-hunt'
  root.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#0b1622;color:#eef;font:600 16px system-ui,sans-serif;touch-action:none;user-select:none'
  const btn = 'font:inherit;border:0;padding:10px 18px;background:#d9683f;color:#1b0b05;cursor:pointer;touch-action:none'
  const card = 'background:#0b1720e6;padding:8px 14px;box-shadow:inset 0 0 0 1px #41606a'
  root.innerHTML = `
    <div style="position:absolute;top:12px;left:12px;right:12px;display:flex;gap:8px;flex-wrap:wrap;align-items:center;pointer-events:none">
      <span data-count style="${card}"></span><span data-time style="${card}"></span>
      <button data-exit style="${btn};margin-left:auto;pointer-events:auto">Back</button></div>
    <div style="position:absolute;left:50%;top:50%;width:6px;height:6px;margin:-3px;background:#fff9;pointer-events:none"></div>
    <div data-msg role="status" style="position:absolute;left:12px;right:12px;bottom:92px;text-align:center;text-shadow:0 2px 4px #000;pointer-events:none"></div>
    <button data-walk style="${btn};position:absolute;left:16px;bottom:20px;padding:18px 26px">Walk</button>
    <div style="position:absolute;right:16px;bottom:24px;max-width:calc(100% - 150px);font-weight:400;opacity:.75;pointer-events:none;text-align:right">Drag to look · tap a prop to catch it</div>
    <div data-end hidden style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);${card};text-align:center;padding:24px 32px">
      <h2 data-result style="margin:0 0 16px;font-size:24px"></h2>
      <button data-again style="${btn}">Play again</button> <button data-menu style="${btn}">Back to menu</button></div>`
  document.body.append(root)
  const $ = (s) => root.querySelector(s)

  const renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75))
  renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'
  root.prepend(renderer.domElement)

  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0x14263a)
  scene.fog = new THREE.Fog(0x14263a, 18, 46)
  scene.add(new THREE.HemisphereLight(0xa9c4e8, 0x24311f, 1.7))
  const moon = new THREE.DirectionalLight(0xdfe8ff, 1.5)
  moon.position.set(8, 14, 6)
  scene.add(moon)
  const ground = mesh(new THREE.CircleGeometry(R + 20, 24), 0x2c4a32)
  ground.rotation.x = -Math.PI / 2
  scene.add(ground, mesh(new THREE.IcosahedronGeometry(2.4, 1), 0xf1ecd2, -18, 20, -40))
  for (let i = 0; i < 46; i++) {
    const a = (i / 46) * Math.PI * 2, d = R + rnd(2.5, 6), s = rnd(1, 1.6)
    const t = new THREE.Group()
    t.add(mesh(cone(1.6, 4.5), 0x17362a, 0, 3, 0), mesh(cyl(0.3, 0.35, 1.2), 0x3d2a1d, 0, 0.6, 0))
    t.position.set(Math.cos(a) * d, 0, Math.sin(a) * d)
    t.scale.setScalar(s)
    scene.add(t)
  }

  const camera = new THREE.PerspectiveCamera(72, 1, 0.1, 100)
  camera.rotation.order = 'YXZ'
  let props = [], yaw = 0, pitch = -0.08, time = 0, found = 0, done = false, msgUntil = 0
  const keys = new Set()
  let walking = false

  const say = (text, secs = 2.5) => { $('[data-msg]').textContent = text; msgUntil = performance.now() + secs * 1000 }
  const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`

  function place(taken, r) {
    for (let i = 0; i < 400; i++) {
      const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * (R - 1.5)
      const x = Math.cos(a) * d, z = Math.sin(a) * d
      if (Math.hypot(x, z) > 3 && taken.every((p) => Math.hypot(p.x - x, p.z - z) > p.r + r + 0.6)) return { x, z }
    }
    return null
  }

  function reset() {
    for (const p of props) { scene.remove(p.g); if (p.body) scene.remove(p.body) }
    props = []
    const taken = []
    // Heads are placed first so all eight always fit.
    const list = [...KINDS.map((k) => [k, true]), ...KINDS.flatMap((k) => Array.from({ length: k.n }, () => [k, false]))]
    for (const [kind, head] of list) {
      const at = place(taken, kind.r)
      if (!at) continue
      taken.push({ ...at, r: kind.r })
      const g = new THREE.Group()
      kind.build(g)
      const p = { g, kind, head, x: at.x, z: at.z, r: kind.r, caught: false, next: rnd(1, 5), blink: 0, up: 0 }
      g.position.set(at.x, 0, at.z)
      g.rotation.y = Math.random() * Math.PI * 2
      if (head) {
        p.face = makeFace(kind.face)
        p.face.visible = false
        g.add(p.face)
        // Face the clearing, so it can be seen from the middle.
        g.rotation.y = Math.atan2(-at.x, -at.z) + rnd(-0.7, 0.7)
      }
      g.traverse((o) => { o.userData.prop = p })
      scene.add(g)
      if (head) {
        p.body = makeBody()
        p.body.position.set(at.x, -NECK - 0.6, at.z)
        p.body.visible = false
        scene.add(p.body)
      }
      props.push(p)
    }
    camera.position.set(0, 1.65, 0)
    yaw = 0; pitch = -0.08; time = 0; found = 0; done = false
    $('[data-end]').hidden = true
    count()
    say(`${HEADS} props are secretly monster heads. Watch for blinking eyes, then tap them.`, 6)
  }
  const count = () => { $('[data-count]').textContent = `Heads ${found} / ${HEADS}` }

  const ray = new THREE.Raycaster()
  function pick(x, y) {
    if (done) return
    const rect = renderer.domElement.getBoundingClientRect()
    ray.setFromCamera(new THREE.Vector2(((x - rect.left) / rect.width) * 2 - 1, 1 - ((y - rect.top) / rect.height) * 2), camera)
    const hit = ray.intersectObjects(props.map((p) => p.g), true).find((h) => h.object.visible)
    if (!hit) return
    const p = hit.object.userData.prop
    if (hit.distance > 14) return say('Too far. Get closer.')
    if (!p.head) { time += 5; return say(`Just a ${p.kind.name}. +5 seconds`) }
    if (p.caught) return
    p.caught = true
    p.face.visible = true
    p.body.visible = true
    p.g.rotation.y = Math.atan2(camera.position.x - p.x, camera.position.z - p.z)
    found++
    count()
    say(`You caught ${p.kind.name[0].toUpperCase() + p.kind.name.slice(1)} Head!`)
    if (found === HEADS) {
      done = true
      let best = Infinity
      try { best = Number(localStorage.getItem(BEST)) || Infinity; if (time < best) localStorage.setItem(BEST, String(time)) } catch {}
      $('[data-result]').textContent = `All ${HEADS} heads caught in ${clock(time)}${time < best && best < Infinity ? ', a new best!' : ''}`
      $('[data-end]').hidden = false
    }
  }

  const on = []
  const listen = (el, type, fn, opts) => { el.addEventListener(type, fn, opts); on.push([el, type, fn, opts]) }
  // Keep key presses away from the main game while the mini game is open.
  listen(window, 'keydown', (e) => {
    e.stopImmediatePropagation()
    if (e.code === 'Escape') return close()
    if (/^(Arrow|Key[WASD])/.test(e.code)) { keys.add(e.code); e.preventDefault() }
  }, true)
  listen(window, 'keyup', (e) => { e.stopImmediatePropagation(); keys.delete(e.code) }, true)
  listen(window, 'blur', () => { keys.clear(); walking = false })

  let drag = null
  listen(renderer.domElement, 'pointerdown', (e) => {
    if (drag) return
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 }
    try { renderer.domElement.setPointerCapture(e.pointerId) } catch {}
  })
  listen(renderer.domElement, 'pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y
    drag.x = e.clientX; drag.y = e.clientY
    drag.moved += Math.abs(dx) + Math.abs(dy)
    yaw -= dx * 0.005
    pitch = Math.max(-0.9, Math.min(0.7, pitch - dy * 0.004))
  })
  listen(renderer.domElement, 'pointerup', (e) => {
    if (!drag || e.pointerId !== drag.id) return
    if (drag.moved < 10) pick(e.clientX, e.clientY)
    drag = null
  })
  listen(renderer.domElement, 'pointercancel', () => { drag = null })
  const walk = $('[data-walk]')
  listen(walk, 'pointerdown', () => { walking = true })
  for (const t of ['pointerup', 'pointercancel', 'pointerleave']) listen(walk, t, () => { walking = false })
  const size = () => {
    renderer.setSize(root.clientWidth, root.clientHeight, false)
    camera.aspect = root.clientWidth / root.clientHeight
    camera.updateProjectionMatrix()
  }
  listen(window, 'resize', size)
  size()

  let last = performance.now(), frame = 0
  function tick(now) {
    frame = requestAnimationFrame(tick)
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    if (!done) time += dt
    const f = (walking || keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0)
    const s = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0)
    if (f || s) {
      const k = (4.5 * dt) / Math.hypot(f, s)
      const c = camera.position
      c.x += (-Math.sin(yaw) * f + Math.cos(yaw) * s) * k
      c.z += (-Math.cos(yaw) * f - Math.sin(yaw) * s) * k
      for (const p of props) {
        const dx = c.x - p.x, dz = c.z - p.z, d = Math.hypot(dx, dz), min = p.r + 0.35
        if (d < min && d > 0) { c.x = p.x + (dx / d) * min; c.z = p.z + (dz / d) * min }
      }
      const d = Math.hypot(c.x, c.z)
      if (d > R) { c.x *= R / d; c.z *= R / d }
    }
    camera.rotation.set(pitch, yaw, 0)
    for (const p of props) {
      if (!p.head) continue
      if (p.caught) {
        // The monster stands up, carrying the prop as its head.
        p.up = Math.min(1, p.up + dt / RISE)
        const e = p.up * p.up * (3 - 2 * p.up)
        p.body.position.y = -(NECK + 0.6) * (1 - e)
        p.g.position.y = NECK * e
        const face = Math.atan2(camera.position.x - p.x, camera.position.z - p.z)
        p.g.rotation.y = p.body.rotation.y = face
        continue
      }
      p.next -= dt
      if (p.next <= 0) { p.blink = 0.8; p.next = rnd(3, 6) }
      p.blink = Math.max(0, p.blink - dt)
      p.face.visible = p.blink > 0
      p.g.position.y = p.blink > 0 ? Math.abs(Math.sin(p.blink * 16)) * 0.06 : 0
    }
    if (msgUntil && now > msgUntil) { $('[data-msg]').textContent = ''; msgUntil = 0 }
    $('[data-time]').textContent = clock(time)
    renderer.render(scene, camera)
  }

  function close() {
    cancelAnimationFrame(frame)
    for (const [el, type, fn, opts] of on) el.removeEventListener(type, fn, opts)
    scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose() })
    renderer.dispose()
    renderer.forceContextLoss()
    root.remove()
    if (app) app.inert = false
    open = false
  }
  $('[data-exit]').onclick = close
  $('[data-menu]').onclick = close
  $('[data-again]').onclick = reset

  reset()
  root.__hunt = { props: () => props, camera, look: (y, p) => { yaw = y; pitch = p } }
  frame = requestAnimationFrame(tick)
}

window.__nightWoodProps = start
