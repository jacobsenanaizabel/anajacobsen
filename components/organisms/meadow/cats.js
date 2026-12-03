/* ---------------------------------------------------------------------------
 * cats.js — the two cats, standing in the meadow rather than pasted over it.
 *
 * Each cat is ONE smooth surface. It is described as a handful of anatomical
 * shapes (a haunch, a chest, a head, legs, a tail made of tapering segments)
 * joined with a smooth union, the way clay is pressed together, and turned
 * into a mesh with three's marching cubes. Stacking separate ellipsoids was
 * tried first and every join drew its own crease: the cat read as a pile of
 * scoops. One surface has no joins to draw.
 *
 * Its coat is painted onto that surface, per vertex: a base colour, and then
 * regions laid over it with soft edges — the points of a Siamese fading in
 * toward the paws, tail and face, the white of a tuxedo's chest and muzzle.
 *
 * Shaded like a cel from a hand-drawn film: a lit side and a cool violet shade
 * with a definite edge between them, a thin line in the coat's own darkest
 * tone, and the slow unevenness of watercolour rather than a fur texture.
 * Inspired by that tradition of drawing, not copied from any one character.
 *
 * Both cats are modelled in the same unit (a sitting cat is about 0.85 tall)
 * and placed at the same scale, so neither is a giant next to the other.
 * ------------------------------------------------------------------------- */

import * as THREE from 'three'
import { NOISE_GLSL, LINE_GLSL } from './shade.js'
import { REDUCED } from './meadow.js'
import { CREAM, TUXEDO, TUXEDO_HEAD, sculptCats } from './cat-bodies.js'

/* World units per cat unit, the same for both. */
const SCALE = 5.6

/* Where they are, in world units. The camera looks along -x, so x is depth
   (larger is nearer) and screen right is -z. `r` and `h` are the footprint and
   shadow: how much grass each one flattens and how tall a shadow it throws.

   They are drawn over the grass (the overlay in mount.js), so no tuft between
   a cat and the lens can hide it; the grass under each one is pressed down by
   its footprint, and it throws its shadow on the field. */
export const CAT_SPOTS = {
  tuxedo: { x: 11.4, z: 3.4, yaw: 0.35, r: 2.6, h: 2.2 },
  cream: { x: 11.2, z: -3.0, yaw: -0.6, r: 2.0, h: 4.8 },
}

/* the grass under a cat is pressed down, not cleared: it comes up around it */
export const catFootprints = () =>
  Object.values(CAT_SPOTS).map(({ x, z, r }) => ({ x, z, r, mode: 'crush', soft: 1 }))

/* The worker's arrays → a geometry the renderer can draw. */
function toGeometry({ position, normal, color }) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(position, 3))
  g.setAttribute('normal', new THREE.BufferAttribute(normal, 3))
  g.setAttribute('color', new THREE.BufferAttribute(color, 3))
  g.computeBoundingSphere()
  return g
}

/* ---------------------------------------------------------------------------
 * the paint
 * ------------------------------------------------------------------------- */
const CAT_VERT = /* glsl */ `
  varying vec3 vN;
  varying vec3 vW;
  varying vec3 vC;
  uniform vec3 uColor;
  void main(){
    vec4 w = modelMatrix * vec4(position, 1.0);
    vW = w.xyz;
    vN = normalize(transpose(inverse(mat3(modelMatrix))) * normal);
    #ifdef USE_COLOR
      vC = color;
    #else
      vC = uColor;
    #endif
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`

const CAT_FRAG = /* glsl */ `
  uniform vec3  uKey;
  uniform float uWash, uLine, uRim, uLift, uGround, uFlip;
  varying vec3  vN;
  varying vec3  vW;
  varying vec3  vC;
  ${NOISE_GLSL}
  ${LINE_GLSL}
  void main(){
    vec3 n = normalize(vN);
    if (uFlip > 0.5 && !gl_FrontFacing) n = -n;
    /* orthographic, so every fragment looks along the same direction */
    vec3 v = normalize(vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]));
    float facing = max(dot(n, v), 0.0);
    float ndl = dot(n, uKey);

    /* the cel: two tones and a crisp, slightly soft edge between them; the
       shade a deeper, cooler version of the colour, never grey */
    float lit = smoothstep(-0.02, 0.1, ndl);
    vec3 c = mix(vC * vec3(0.66, 0.66, 0.84), vC * vec3(1.05, 1.01, 0.94), lit);
    /* a dark coat has no light side to speak of without this: a cool lift */
    c += uLift * lit * vec3(0.55, 0.62, 0.8);
    /* a wide soft brush of extra light on the tops of forms, and sky from above */
    c *= 1.0 + 0.07 * smoothstep(0.4, 0.95, ndl);
    c *= 0.96 + 0.06 * n.y;

    /* watercolour: a slow wash and a little granulation */
    float wash = fbm(vW.xz * 2.6 + vW.y * 1.7);
    float grain = vnoise(vW.xy * 22.0 + vW.z * 9.0);
    c *= 1.0 + uWash * ((wash - 0.5) * 0.14 + (grain - 0.5) * 0.04);

    /* reflected light in a crisp band along the edge, mostly on the lit side */
    c += uRim * smoothstep(0.55, 0.62, 1.0 - facing) * (0.3 + 0.7 * lit) * vec3(0.55, 0.62, 0.8);

    /* settled into the grass */
    c *= mix(0.76, 1.0, smoothstep(0.0, 0.3, vW.y - uGround));

    /* the line, in the coat's own darkest tone, leaning to sepia */
    vec3 ink = mix(vC * 0.38, vec3(0.023, 0.010, 0.006), 0.35);
    c = mix(c, ink, lineAt(facing, uLine));

    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }
`

/* The light the cats are painted in: high and from the front left, the way a
   character is lit in a drawing. The meadow's sun sits almost behind the
   camera, which lights every face a cat turns to you and flattens it. */
const KEY = new THREE.Vector3(0.55, 0.8, 0.45).normalize()

function makeKit(ground) {
  const geometries = []
  const materials = []
  const sphere = new THREE.SphereGeometry(1, 32, 24)
  geometries.push(sphere)
  const key = { value: KEY }

  const material = (
    { color = '#ffffff', wash = 1, line = 1.1, rim = 0.04, lift = 0 },
    body = false
  ) => {
    const m = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(color) },
        uWash: { value: wash },
        uLine: { value: line },
        uRim: { value: rim },
        uLift: { value: lift },
        uFlip: { value: body ? 0 : 1 },
        uGround: ground,
        uKey: key,
      },
      vertexColors: body,
      side: body ? THREE.DoubleSide : THREE.FrontSide,
      vertexShader: CAT_VERT,
      fragmentShader: CAT_FRAG,
    })
    materials.push(m)
    return m
  }

  /* small things are flat and unlined, or the line is all there is of them */
  const detail = (color, line = 0) => material({ color, wash: 0, line, rim: 0 })

  return {
    body(parent, geometry, look = {}) {
      geometries.push(geometry)
      const m = new THREE.Mesh(geometry, material(look, true))
      parent.add(m)
      return m
    },
    dot(parent, color, pos, radii, rot, line = 0) {
      const m = new THREE.Mesh(sphere, detail(color, line))
      m.position.set(...pos)
      m.scale.set(...radii)
      if (rot) m.rotation.set(...rot)
      parent.add(m)
      return m
    },
    /* half a ring: an eyelid, a closed eye or a happy one */
    arc(parent, color, pos, r, thick, down, rot) {
      const g = new THREE.TorusGeometry(r, thick, 8, 24, Math.PI)
      if (down) g.rotateZ(Math.PI)
      g.rotateY(Math.PI / 2) // face +x, the way the cat faces
      geometries.push(g)
      const m = new THREE.Mesh(g, detail(color))
      m.position.set(...pos)
      if (rot) m.rotation.set(...rot)
      parent.add(m)
      return m
    },
    whiskers(parent, from, side, color) {
      const pts = []
      for (const [dy, dz] of [
        [0.012, 0.145],
        [-0.004, 0.155],
        [-0.018, 0.14],
      ]) {
        pts.push(
          from[0],
          from[1],
          from[2] * side,
          from[0] - 0.02,
          from[1] + dy,
          (from[2] + dz) * side
        )
      }
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3))
      geometries.push(g)
      const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.6 })
      materials.push(mat)
      parent.add(new THREE.LineSegments(g, mat))
    },
    dispose() {
      for (const g of geometries) g.dispose()
      for (const m of materials) m.dispose()
    },
  }
}

/* ---------------------------------------------------------------------------
 * the cream cat with brown points: sitting up, awake, watching the pointer
 *
 * A sitting cat, from the side: the round mass of the hind leg folded under
 * at the back, the back rising to the shoulders over the front paws, an
 * upright chest, the head a little wider than tall, straight thin forelegs
 * close together, and the tail laid round the front feet.
 * ------------------------------------------------------------------------- */
function buildCream(kit, arrays) {
  const C = CREAM

  const cat = new THREE.Group()
  const body = new THREE.Group()
  cat.add(body)
  kit.body(body, toGeometry(arrays))

  /* the face, laid on the surface of the head */
  const head = new THREE.Group()
  head.position.set(0.09, 0.72, 0)
  body.add(head)
  kit.dot(head, C.nose, [0.157, -0.018, 0], [0.012, 0.009, 0.014])

  const eyes = []
  const happy = new THREE.Group()
  happy.visible = false
  head.add(happy)
  for (const s of [-1, 1]) {
    /* almond eyes, tilted up at the outer corner, with the big catchlight a
       hand-drawn eye always has; the pupil moves, the catchlight does not */
    const eye = new THREE.Group()
    eye.position.set(0.116, 0.018, 0.05 * s)
    eye.rotation.set(0, 0.45 * s, 0)
    head.add(eye)
    kit.dot(eye, C.eye, [0, 0, 0], [0.012, 0.019, 0.026], [-0.3 * s, 0, 0], 1)
    const pupil = kit.dot(eye, C.pupil, [0.008, 0, 0], [0.007, 0.016, 0.007])
    kit.dot(eye, '#ffffff', [0.014, 0.008, -0.005 * s], [0.004, 0.0065, 0.0065])
    kit.arc(eye, C.lid, [0.005, 0.003, 0], 0.026, 0.0035, false, [-0.3 * s, 0, 0])
    eyes.push({ group: eye, pupil, rest: pupil.position.clone() })

    kit.arc(happy, C.lid, [0.124, 0.016, 0.05 * s], 0.019, 0.004, false, [0, 0.45 * s, 0])
    kit.dot(happy, C.blush, [0.118, -0.022, 0.08 * s], [0.006, 0.008, 0.016])
    kit.whiskers(head, [0.12, -0.03, 0.02], s, '#fffaf0')
  }

  return { cat, body, head, eyes, happy }
}

/* ---------------------------------------------------------------------------
 * the tuxedo cat: curled up, asleep, always
 *
 * A loaf: the body a long low oval, the hip rounded at the back, the head
 * resting forward over tucked white paws, the tail wrapped round the front.
 * ------------------------------------------------------------------------- */
function buildTuxedo(kit, arrays) {
  const C = TUXEDO
  const HEAD = TUXEDO_HEAD

  const cat = new THREE.Group()
  const body = new THREE.Group()
  cat.add(body)
  /* a dark coat is painted with blue in its light, or it is a hole in the page */
  kit.body(body, toGeometry(arrays), { rim: 0.1, lift: 0.022 })

  const head = new THREE.Group()
  head.position.set(...HEAD)
  body.add(head)
  kit.dot(head, C.nose, [0.165, -0.02, 0], [0.012, 0.009, 0.014])
  for (const s of [-1, 1]) {
    /* on black fur, clear of the white muzzle and blaze, so they show */
    kit.arc(head, C.lid, [0.136, 0.03, 0.062 * s], 0.022, 0.0075, true, [0, 0.5 * s, 0])
    kit.whiskers(head, [0.13, -0.035, 0.02], s, '#ffffff')
  }

  return { cat, body, head }
}

/* ---------------------------------------------------------------------------
 * put them in the field
 *
 * @param field   what mountField returned. The footprints have to have been
 *                passed to it already (catFootprints), because the grass is
 *                planted once.
 * @param bodies  the sculpted bodies from cats.worker.js. Without them they are
 *                sculpted here, on the main thread (~600 ms).
 * @returns      look / rest (the cream cat's eyes), setPetted, onLayout (where
 *                each cat and its head are on screen, for whatever the page
 *                lays over them) and dispose.
 * ------------------------------------------------------------------------- */
export function addCats(field, bodies = sculptCats()) {
  /* the overlay, not the scene: a cat is drawn over the grass, never behind it */
  const { overlay: scene, uniforms, hillsAt, rig, renderer } = field
  const parts = {}
  const kits = []
  const corners = {}
  const layoutFns = new Set()
  const petted = { tuxedo: 0, cream: 0 }
  let pointer = null
  let last = ''

  Object.entries(CAT_SPOTS).forEach(([name, spot], i) => {
    const groundY = hillsAt(spot.x, spot.z)
    const kit = makeKit({ value: groundY })
    kits.push(kit)
    const p = name === 'cream' ? buildCream(kit, bodies.cream) : buildTuxedo(kit, bodies.tuxedo)
    p.cat.position.set(spot.x, groundY - 0.04, spot.z)
    p.cat.rotation.y = spot.yaw
    p.cat.scale.setScalar(SCALE)
    scene.add(p.cat)
    p.cat.updateMatrixWorld(true)
    parts[name] = p

    /* the box the page lays its pet button over, fixed at rest so a purr or a
       hop does not shuffle the buttons */
    const box = new THREE.Box3().setFromObject(p.cat)
    corners[name] = []
    for (const x of [box.min.x, box.max.x])
      for (const y of [box.min.y, box.max.y])
        for (const z of [box.min.z, box.max.z]) corners[name].push(new THREE.Vector3(x, y, z))
    p.headTop = new THREE.Vector3()
    p.head.getWorldPosition(p.headTop)
    p.headTop.y += 0.2 * SCALE

    uniforms.uCasters.value[i].set(spot.x, spot.h, spot.z, spot.r * 0.6)
  })

  const right = new THREE.Vector3()
  const up = new THREE.Vector3()
  const eyeWorld = new THREE.Vector3()
  const target = new THREE.Vector3()

  /* the cream cat's pupils, turned toward the pointer in screen space and
     then carried back into each eye's own space */
  function aim() {
    rig.camera.matrixWorld.extractBasis(right, up, target)
    for (const eye of parts.cream.eyes) {
      const want = eye.rest.clone()
      if (pointer) {
        eye.group.getWorldPosition(eyeWorld)
        const s = field.toScreen(eyeWorld)
        const dx = pointer.x - s.x
        const dy = pointer.y - s.y
        const dist = Math.hypot(dx, dy) || 1
        const k = Math.min(1, dist / 160) * 0.045
        target
          .copy(eyeWorld)
          .addScaledVector(right, (dx / dist) * k)
          .addScaledVector(up, (-dy / dist) * k * 0.8)
        want.add(eye.group.worldToLocal(target))
      }
      eye.pupil.position.lerp(want, 0.25)
    }
  }

  function layout() {
    const out = {}
    for (const name of Object.keys(parts)) {
      let x0 = Infinity
      let y0 = Infinity
      let x1 = -Infinity
      let y1 = -Infinity
      for (const c of corners[name]) {
        const s = field.toScreen(c)
        x0 = Math.min(x0, s.x)
        y0 = Math.min(y0, s.y)
        x1 = Math.max(x1, s.x)
        y1 = Math.max(y1, s.y)
      }
      const h = field.toScreen(parts[name].headTop)
      out[name] = {
        x: Math.round(x0),
        y: Math.round(y0),
        w: Math.round(x1 - x0),
        h: Math.round(y1 - y0),
        headX: Math.round(h.x),
        headY: Math.round(h.y),
      }
    }
    const key = JSON.stringify(out)
    if (key === last || !out.cream.w) return
    last = key
    for (const fn of layoutFns) fn(out)
  }

  const off = field.onFrame((dt, time) => {
    const { tuxedo, cream } = parts
    const still = REDUCED

    /* the tuxedo breathes, and purrs when petted */
    const breath = still ? 0 : Math.sin((time * Math.PI * 2) / 3.2)
    tuxedo.body.scale.y = 1 + 0.03 * breath
    /* the purr is a fast shiver: exactly what reduced motion asks to leave out */
    tuxedo.body.position.z = petted.tuxedo && !still ? Math.sin(time * 95) * 0.003 : 0

    /* the cream one breathes a little, blinks, watches, and hops when petted */
    cream.body.scale.y = 1 + 0.012 * breath
    const blink = !still && !petted.cream && time % 5 > 4.86
    for (const eye of cream.eyes) {
      eye.group.visible = !petted.cream
      eye.group.scale.y = blink ? 0.12 : 1
    }
    cream.happy.visible = !!petted.cream
    const hop = petted.cream ? Math.min(1, (performance.now() - petted.cream) / 500) : 1
    cream.body.position.y = still ? 0 : Math.sin(Math.PI * hop) * 0.05
    aim()
    layout()
  })

  return {
    /** clientX/Y of the pointer, which the cream cat follows with its eyes */
    look(clientX, clientY) {
      const r = renderer.domElement.getBoundingClientRect()
      pointer = { x: clientX - r.left, y: clientY - r.top }
    },
    rest() {
      pointer = null
    },
    setPetted(name, on) {
      petted[name] = on ? performance.now() : 0
    },
    /** fn({ tuxedo, cream }) with each cat's box and head top, in px within the canvas */
    onLayout(fn) {
      layoutFns.add(fn)
      last = ''
      return () => layoutFns.delete(fn)
    },
    dispose() {
      off()
      layoutFns.clear()
      for (const p of Object.values(parts)) scene.remove(p.cat)
      for (const k of kits) k.dispose()
      for (const c of uniforms.uCasters.value) c.set(0, 0, 0, 0)
    },
  }
}
