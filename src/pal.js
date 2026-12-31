// NIGHT WOOD surprise: a lost puppy that follows you and stares at the nearest monster,
// and now and then lightning that lights up the whole wood.
window.__nwPal = function (scene, blockers, groundAt, Mesh, Box, items, monsters, you, spots) {
  let Mat
  scene.traverse((o) => { if (!Mat && o.material && o.material.isMeshLambertMaterial) Mat = o.material.constructor })
  if (!Mat) scene.traverse((o) => { if (!Mat && o.material && o.material.isMeshStandardMaterial) Mat = o.material.constructor })
  const mats = {}
  const mat = (c) => mats[c] || (mats[c] = new Mat({ color: c === 0xff3b20 ? 0x000000 : c, flatShading: true, emissive: c === 0xff3b20 ? c : 0x000000 }))

  // The puppy is a few boxes; its nose points along +z.
  const parts = []
  const add = (w, h, d, c, x, y, z) => {
    const m = new Mesh(new Box(w, h, d), mat(c))
    m.position.set(x, y, z)
    m.castShadow = true
    scene.add(m)
    parts.push({ m, x, y, z })
    return parts[parts.length - 1]
  }
  add(0.34, 0.3, 0.56, 0xd9a15c, 0, 0.33, 0) // body
  add(0.32, 0.3, 0.3, 0xe3b06b, 0, 0.6, 0.34) // head
  add(0.16, 0.13, 0.16, 0xf4e3c6, 0, 0.54, 0.55) // snout
  add(0.08, 0.06, 0.04, 0x1a0f0a, 0, 0.58, 0.64) // nose
  for (const s of [-1, 1]) {
    add(0.05, 0.06, 0.03, 0x1a0f0a, s * 0.08, 0.66, 0.5) // eye
    add(0.09, 0.2, 0.12, 0x8a5a32, s * 0.19, 0.67, 0.3) // ear
    add(0.1, 0.22, 0.1, 0xc58d4c, s * 0.11, 0.11, 0.18) // front leg
    add(0.1, 0.22, 0.1, 0xc58d4c, s * 0.11, 0.11, -0.18) // back leg
  }
  const tail = add(0.08, 0.26, 0.08, 0xe3b06b, 0, 0.55, -0.33)
  const bang = [add(0.09, 0.3, 0.09, 0xff3b20, 0, 1.3, 0.2), add(0.09, 0.09, 0.09, 0xff3b20, 0, 1.03, 0.2)]

  let x = 12, z = -6
  for (let n = 0; n < 600; n++) {
    const tx = -30 + Math.random() * 60, tz = -30 + Math.random() * 56
    const d = Math.hypot(tx, tz)
    if (d < 10 || d > 30) continue
    if (blockers.some((b) => Math.hypot(b.x - tx, b.z - tz) < b.r + 1.2)) continue
    if (spots.some((s) => Math.hypot(s.x - tx, s.z - tz) < 3)) continue
    x = tx; z = tz
    break
  }

  // Lightning brightens the lights that are already there.
  const sky = []
  scene.traverse((o) => { if (o.isHemisphereLight || o.isDirectionalLight || o.isAmbientLight) sky.push([o, o.intensity]) })
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const fog = scene.fog && scene.fog.color.clone()
  const back = scene.background && scene.background.isColor && scene.background.clone()
  let nextFlash = 14 + Math.random() * 10, flash = 0

  let found = false, face = 0, saidUntil = 0, warned = -99
  const pal = {
    tip: '',
    get state() { return { x, z, found } },
    update(dt, time) {
      let near = null, far = 18
      for (const m of monsters) {
        const d = Math.hypot(m.pos.x - x, m.pos.z - z)
        if (d < far) { far = d; near = m }
      }
      const px = you.position.x, pz = you.position.z
      let gap = Math.hypot(px - x, pz - z), moving = false
      if (!found && gap < 1.8) {
        found = true
        pal.tip = 'You found a lost puppy. It will watch out for you.'
        saidUntil = time + 5
      }
      if (found && gap > 1.6) {
        if (gap > 14) { x = px; z = pz; gap = 0 } // never leave it behind
        const step = Math.min(gap - 1.6, 6 * dt)
        if (step > 0) {
          face = Math.atan2(px - x, pz - z)
          x += Math.sin(face) * step
          z += Math.cos(face) * step
          moving = true
        }
      }
      const alert = found && !!near
      if (alert) face = Math.atan2(near.pos.x - x, near.pos.z - z)
      else if (!found) face = Math.atan2(px - x, pz - z)
      if (alert && time - warned > 25 && time > saidUntil) {
        warned = time
        pal.tip = 'The puppy is staring at something. Careful that way.'
        saidUntil = time + 4
      }
      if (time > saidUntil) pal.tip = ''

      for (const b of blockers) { // it walks around trees and walls too
        const dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz), min = b.r + 0.25
        if (d < min && d > 0.001) { x = b.x + (dx / d) * min; z = b.z + (dz / d) * min }
      }
      const y = groundAt(x, z) + (moving ? Math.abs(Math.sin(time * 14)) * 0.08 : 0)
      const cos = Math.cos(face), sin = Math.sin(face)
      for (const p of parts) {
        const wag = p === tail ? Math.sin(time * (alert ? 2 : 11)) * 0.09 : 0
        const lx = p.x + wag
        p.m.position.set(x + lx * cos + p.z * sin, y + p.y, z - lx * sin + p.z * cos)
        p.m.rotation.set(0, face, 0)
      }
      for (const b of bang) b.m.visible = alert

      if (calm) return
      if (time > nextFlash) { flash = 1.4; nextFlash = time + 22 + Math.random() * 20 }
      if (flash > 0) {
        // One soft swell and fade, never a strobe.
        flash = Math.max(0, flash - dt)
        const k = Math.sin(Math.PI * (1 - flash / 1.4)) ** 2
        for (const [light, base] of sky) light.intensity = base * (1 + 4 * k)
        if (fog) scene.fog.color.copy(fog).lerp({ r: 0.45, g: 0.55, b: 0.75 }, k * 0.6)
        if (back) scene.background.copy(back).lerp({ r: 0.45, g: 0.55, b: 0.75 }, k * 0.6)
      }
    },
    flashNow() { nextFlash = 0 },
  }
  pal.update(0, 0)
  return pal
}
