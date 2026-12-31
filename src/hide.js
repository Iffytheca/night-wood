// NIGHT WOOD hiding spots: hollow logs and old sheds. Crouch inside one and no monster can find you.
window.__nwHide = function (scene, blockers, groundAt, Mesh, Box, items) {
  let Mat
  scene.traverse((o) => { if (!Mat && o.material && o.material.isMeshLambertMaterial) Mat = o.material.constructor })
  if (!Mat) scene.traverse((o) => { if (!Mat && o.material && o.material.isMeshStandardMaterial) Mat = o.material.constructor })
  const mats = {}
  const mat = (c) => mats[c] || (mats[c] = new Mat({ color: c, flatShading: true }))
  const spots = []
  const walls = [] // what the monsters have to walk around
  const keepClear = items.map((i) => i.body.position)
  // Somewhere with no tree, item or other spot in the way.
  function place(room) {
    for (let n = 0; n < 600; n++) {
      const x = -54 + Math.random() * 108, z = -34 + Math.random() * 92
      if (Math.hypot(x, z) < 8) continue
      if (blockers.some((b) => Math.hypot(b.x - x, b.z - z) < b.r + room)) continue
      if (keepClear.some((p) => Math.hypot(p.x - x, p.z - z) < room + 1)) continue
      if (spots.some((s) => Math.hypot(s.x - x, s.z - z) < 14)) continue
      return [x, z]
    }
    return null
  }
  function build(kind, x, z) {
    const turn = Math.random() * Math.PI * 2
    const cos = Math.cos(turn), sin = Math.sin(turn)
    const y = groundAt(x, z)
    const add = (w, h, d, color, lx, ly, lz, roll = 0) => {
      const m = new Mesh(new Box(w, h, d), mat(color))
      m.position.set(x + lx * cos + lz * sin, y + ly, z - lx * sin + lz * cos)
      m.rotation.order = 'YXZ'
      m.rotation.set(0, turn, roll)
      m.castShadow = m.receiveShadow = true
      scene.add(m)
    }
    if (kind === 'log') {
      // A ring of bark planks, open at both ends and at the bottom.
      for (let i = -4; i <= 4; i++) {
        const a = (i / 11) * Math.PI * 2
        add(0.66, 0.2, 3, i % 2 ? 0x6d4a31 : 0x5c3f2a, Math.sin(a) * 1.1, 0.5 + Math.cos(a) * 1.1, 0, -a)
      }
      for (const end of [-1.52, 1.52]) add(0.7, 0.24, 0.1, 0xc79a6b, 0, 1.6, end)
      // The sides are solid for you; monsters go around the whole log.
      for (let t = -1.3; t <= 1.31; t += 0.325) {
        for (const lx of [-1.15, 1.15]) blockers.push({ x: x + lx * cos + t * sin, z: z - lx * sin + t * cos, r: 0.34 })
      }
      for (const t of [-0.9, 0, 0.9]) walls.push({ x: x + t * sin, z: z + t * cos, r: 1 })
    } else {
      for (const s of [-1.3, 1.3]) add(0.2, 2.1, 2.6, 0x5a4636, s, 1.05, 0)
      add(2.8, 2.1, 0.2, 0x4e3c2e, 0, 1.05, -1.3)
      add(3.2, 0.2, 3.1, 0x7a3d2c, 0, 2.25, 0.1)
      // Walls are solid; the front stays open.
      for (let t = -1.3; t <= 1.31; t += 0.52) {
        for (const [lx, lz] of [[-1.3, t], [1.3, t], [t, -1.3]])
        {
          const wall = { x: x + lx * cos + lz * sin, z: z - lx * sin + lz * cos, r: 0.42 }
          blockers.push(wall)
          walls.push(wall)
        }
      }
    }
    spots.push({ x, z, r: kind === 'log' ? 1.2 : 1.05 })
  }
  for (const kind of ['shed', 'shed', 'shed', 'log', 'log', 'log', 'log', 'log']) {
    const at = place(kind === 'shed' ? 3 : 2.4)
    if (at) build(kind, ...at)
  }
  return {
    on: false,
    spots,
    walls,
    inside: (p) => spots.some((s) => Math.hypot(p.x - s.x, p.z - s.z) < s.r),
    // While you are hidden they walk past the spot, not through it.
    keepOut(pos, you) {
      if (!this.on) return
      const dx = pos.x - you.x, dz = pos.z - you.z, d = Math.hypot(dx, dz)
      if (d < 3.2 && d > 0.001) { pos.x = you.x + (dx / d) * 3.2; pos.z = you.z + (dz / d) * 3.2 }
    },
  }
}
