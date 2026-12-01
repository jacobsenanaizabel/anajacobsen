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
import { MarchingCubes } from 'three/examples/jsm/objects/MarchingCubes.js'
import { NOISE_GLSL, LINE_GLSL } from './shade.js'
import { REDUCED } from './meadow.js'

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

/* ---------------------------------------------------------------------------
 * shapes, as signed distances (negative inside), in cat units
 * ------------------------------------------------------------------------- */
const ellipsoid = (c, r, k = 0.05) => ({ kind: 'ellipsoid', c, r, k })
/* a cone with round ends: a leg, an ear, a length of tail */
const segment = (a, b, r1, r2, k = 0.03) => ({ kind: 'segment', a, b, r1, r2, k })
/* a tail is several segments, each starting where the last one ended */
const chain = (points, radii, k = 0.02) =>
  points.slice(1).map((p, i) => segment(points[i], p, radii[i], radii[i + 1], k))

function sdEllipsoid(x, y, z, s) {
  const [rx, ry, rz] = s.r
  const px = x - s.c[0]
  const py = y - s.c[1]
  const pz = z - s.c[2]
  const k0 = Math.hypot(px / rx, py / ry, pz / rz)
  const k1 = Math.hypot(px / (rx * rx), py / (ry * ry), pz / (rz * rz))
  return k1 > 0 ? (k0 * (k0 - 1)) / k1 : -Math.min(rx, ry, rz)
}

/* Inigo Quilez's round cone */
function sdSegment(x, y, z, s) {
  const [ax, ay, az] = s.a
  const bax = s.b[0] - ax
  const bay = s.b[1] - ay
  const baz = s.b[2] - az
  const l2 = bax * bax + bay * bay + baz * baz
  const rr = s.r1 - s.r2
  const a2 = l2 - rr * rr
  const il2 = 1 / l2
  const pax = x - ax
  const pay = y - ay
  const paz = z - az
  const yy = pax * bax + pay * bay + paz * baz
  const zz = yy - l2
  const qx = pax * l2 - bax * yy
  const qy = pay * l2 - bay * yy
  const qz = paz * l2 - baz * yy
  const x2 = qx * qx + qy * qy + qz * qz
  const y2 = yy * yy * l2
  const z2 = zz * zz * l2
  const k = Math.sign(rr) * rr * rr * x2
  if (Math.sign(zz) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - s.r2
  if (Math.sign(yy) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - s.r1
  return (Math.sqrt(x2 * a2 * il2) + yy * rr) * il2 - s.r1
}

const sd = (x, y, z, s) =>
  s.kind === 'ellipsoid' ? sdEllipsoid(x, y, z, s) : sdSegment(x, y, z, s)

/* polynomial smooth minimum: k is how wide the fillet between two shapes is */
function smin(a, b, k) {
  const h = Math.max(k - Math.abs(a - b), 0) / k
  return Math.min(a, b) - h * h * k * 0.25
}

function bounds(s) {
  const lo = [Infinity, Infinity, Infinity]
  const hi = [-Infinity, -Infinity, -Infinity]
  const grow = (p, r) => {
    for (let i = 0; i < 3; i++) {
      lo[i] = Math.min(lo[i], p[i] - r)
      hi[i] = Math.max(hi[i], p[i] + r)
    }
  }
  if (s.kind === 'ellipsoid') grow(s.c, Math.max(...s.r) + s.k)
  else {
    grow(s.a, s.r1 + s.k)
    grow(s.b, s.r2 + s.k)
  }
  return { lo, hi }
}

/* ---------------------------------------------------------------------------
 * sculpt: shapes → one smooth mesh, with the coat painted on its vertices
 *
 * @param shapes  the body, smooth-unioned
 * @param coat    the base colour
 * @param paints  regions of colour laid over it in order: { shape, color, edge }
 * ------------------------------------------------------------------------- */
const ISO = 80
const RES = 64

function sculpt(shapes, coat, paints = []) {
  const lo = [Infinity, Infinity, Infinity]
  const hi = [-Infinity, -Infinity, -Infinity]
  for (const s of shapes) {
    const b = bounds(s)
    for (let i = 0; i < 3; i++) {
      lo[i] = Math.min(lo[i], b.lo[i])
      hi[i] = Math.max(hi[i], b.hi[i])
    }
  }
  const centre = lo.map((v, i) => (v + hi[i]) / 2)
  /* marching cubes works in a cube, and skips its outer layer of cells */
  const half = (Math.max(...hi.map((v, i) => v - lo[i])) / 2) * 1.12

  const field = (x, y, z) => {
    let d = Infinity
    for (const s of shapes) d = smin(d, sd(x, y, z, s), s.k)
    return d
  }

  const scratch = new THREE.MeshBasicMaterial()
  const mc = new MarchingCubes(RES, scratch, false, false, 120000)
  const n = mc.size
  for (let k = 0; k < n; k++) {
    const z = centre[2] + ((k - mc.halfsize) / mc.halfsize) * half
    for (let j = 0; j < n; j++) {
      const y = centre[1] + ((j - mc.halfsize) / mc.halfsize) * half
      for (let i = 0; i < n; i++) {
        const x = centre[0] + ((i - mc.halfsize) / mc.halfsize) * half
        mc.field[k * mc.size2 + j * n + i] = ISO - field(x, y, z) * 1000
      }
    }
  }
  mc.update()

  const count = mc.count
  const position = new Float32Array(count * 3)
  const normal = mc.normalArray.slice(0, count * 3)
  const color = new Float32Array(count * 3)
  const base = new THREE.Color(coat)
  const tint = paints.map((p) => ({ ...p, c: new THREE.Color(p.color) }))
  const c = new THREE.Color()
  for (let v = 0; v < count; v++) {
    const x = mc.positionArray[v * 3] * half + centre[0]
    const y = mc.positionArray[v * 3 + 1] * half + centre[1]
    const z = mc.positionArray[v * 3 + 2] * half + centre[2]
    position.set([x, y, z], v * 3)
    c.copy(base)
    for (const p of tint) {
      const d = sd(x, y, z, p.shape)
      const t = 1 - THREE.MathUtils.smoothstep(d, -p.edge, p.edge)
      if (t > 0) c.lerp(p.c, t)
    }
    color.set([c.r, c.g, c.b], v * 3)
  }
  mc.geometry.dispose()
  scratch.dispose()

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
function buildCream(kit) {
  const C = {
    coat: '#efe1cb',
    point: '#6e4f3e',
    face: '#5e4234',
    ear: '#4e372b',
    chest: '#fbf6ec',
    eye: '#7fb0de',
    pupil: '#141820',
    lid: '#3a2620',
    nose: '#4a2e26',
    blush: '#eba79c',
  }
  /* Round the -z side: the cat is turned so that is the side facing the
     camera. Laid round the other side, the body hides it completely. The tip
     lifts off the ground, the way a sitting cat holds it. */
  const tail = [
    [-0.3, 0.05, -0.04],
    [-0.24, 0.035, -0.18],
    [-0.04, 0.03, -0.235],
    [0.13, 0.035, -0.17],
    [0.21, 0.07, -0.08],
  ]
  const ears = [-1, 1].map((s) =>
    segment([0.07, 0.8, 0.07 * s], [0.055, 0.915, 0.105 * s], 0.045, 0.006, 0.025)
  )
  const shapes = [
    ellipsoid([-0.1, 0.2, 0], [0.26, 0.2, 0.25], 0.06), // hindquarters
    ellipsoid([-0.06, 0.17, 0.13], [0.2, 0.16, 0.12], 0.05), // folded hind legs
    ellipsoid([-0.06, 0.17, -0.13], [0.2, 0.16, 0.12], 0.05),
    segment([-0.08, 0.22, 0], [0.06, 0.55, 0], 0.2, 0.135, 0.07), // back up to the shoulders
    ellipsoid([0.08, 0.42, 0], [0.12, 0.17, 0.13], 0.06), // chest
    ellipsoid([0.09, 0.72, 0], [0.13, 0.12, 0.14], 0.07), // head
    ellipsoid([0.12, 0.69, 0.06], [0.07, 0.06, 0.07], 0.03), // cheeks
    ellipsoid([0.12, 0.69, -0.06], [0.07, 0.06, 0.07], 0.03),
    ellipsoid([0.19, 0.685, 0], [0.055, 0.045, 0.06], 0.03), // muzzle
    ...ears,
    segment([0.1, 0.36, 0.055], [0.13, 0.03, 0.05], 0.045, 0.032, 0.03), // forelegs
    segment([0.1, 0.36, -0.055], [0.13, 0.03, -0.05], 0.045, 0.032, 0.03),
    ellipsoid([0.15, 0.025, 0.05], [0.05, 0.025, 0.035], 0.02), // front paws
    ellipsoid([0.15, 0.025, -0.05], [0.05, 0.025, 0.035], 0.02),
    ellipsoid([0.03, 0.025, 0.15], [0.09, 0.025, 0.04], 0.03), // hind feet
    ellipsoid([0.03, 0.025, -0.15], [0.09, 0.025, 0.04], 0.03),
    ...chain(tail, [0.046, 0.04, 0.034, 0.029, 0.024]),
  ]
  /* the points: dark at the extremities and fading into the coat */
  const paints = [
    { shape: ellipsoid([0.14, 0.04, 0], [0.12, 0.2, 0.12]), color: C.point, edge: 0.06 },
    { shape: ellipsoid([0.03, 0.02, 0.15], [0.12, 0.06, 0.08]), color: C.point, edge: 0.04 },
    { shape: ellipsoid([0.03, 0.02, -0.15], [0.12, 0.06, 0.08]), color: C.point, edge: 0.04 },
    { shape: ellipsoid([-0.05, 0.035, -0.19], [0.3, 0.07, 0.1]), color: C.point, edge: 0.05 },
    { shape: ellipsoid([0.17, 0.05, -0.13], [0.09, 0.06, 0.07]), color: C.point, edge: 0.04 },
    { shape: ellipsoid([0.15, 0.45, 0], [0.07, 0.14, 0.1]), color: C.chest, edge: 0.04 },
    { shape: ellipsoid([0.18, 0.69, 0], [0.08, 0.07, 0.09]), color: C.face, edge: 0.05 },
    ...ears.map((shape) => ({ shape, color: C.ear, edge: 0.03 })),
  ]

  const cat = new THREE.Group()
  const body = new THREE.Group()
  cat.add(body)
  kit.body(body, sculpt(shapes, C.coat, paints))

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
function buildTuxedo(kit) {
  const C = {
    coat: '#16171d',
    white: '#f6f3ec',
    /* white, not grey: a closed eye drawn in a dark tone is lost in a black face */
    lid: '#f6f3ec',
    nose: '#d29a98',
  }
  const HEAD = [0.16, 0.25, -0.3]
  const at = (dx, dy, dz) => [HEAD[0] + dx, HEAD[1] + dy, HEAD[2] + dz]
  const ears = [-1, 1].map((s) =>
    segment(at(-0.02, 0.09, 0.07 * s), at(-0.035, 0.2, 0.1 * s), 0.045, 0.006, 0.025)
  )
  const shapes = [
    ellipsoid([0, 0.19, 0.04], [0.27, 0.19, 0.33], 0.07), // the loaf
    ellipsoid([-0.03, 0.21, 0.17], [0.24, 0.19, 0.2], 0.07), // hip
    ellipsoid([0.08, 0.17, -0.18], [0.19, 0.16, 0.17], 0.07), // shoulders
    ellipsoid(HEAD, [0.135, 0.12, 0.145], 0.06), // head
    ellipsoid(at(0.035, -0.03, 0.065), [0.07, 0.06, 0.065], 0.03), // cheeks
    ellipsoid(at(0.035, -0.03, -0.065), [0.07, 0.06, 0.065], 0.03),
    ellipsoid(at(0.11, -0.035, 0), [0.055, 0.045, 0.06], 0.03), // muzzle
    ...ears,
    ellipsoid([0.27, 0.035, -0.2], [0.07, 0.035, 0.05], 0.03), // tucked paws
    ellipsoid([0.28, 0.035, -0.31], [0.07, 0.035, 0.05], 0.03),
    ...chain(
      [
        [-0.22, 0.06, 0.32],
        [0.04, 0.05, 0.4],
        [0.25, 0.05, 0.26],
        [0.31, 0.05, 0.04],
        [0.3, 0.055, -0.1],
      ],
      [0.05, 0.045, 0.04, 0.036, 0.03]
    ),
  ]
  const paints = [
    { shape: ellipsoid([0.2, 0.15, -0.22], [0.1, 0.1, 0.12]), color: C.white, edge: 0.03 },
    { shape: ellipsoid(at(0.11, -0.05, 0), [0.07, 0.045, 0.07]), color: C.white, edge: 0.015 },
    { shape: ellipsoid(at(0.11, 0.05, 0), [0.06, 0.07, 0.013]), color: C.white, edge: 0.008 },
    { shape: ellipsoid([0.28, 0.035, -0.255], [0.09, 0.05, 0.12]), color: C.white, edge: 0.02 },
  ]

  const cat = new THREE.Group()
  const body = new THREE.Group()
  cat.add(body)
  /* a dark coat is painted with blue in its light, or it is a hole in the page */
  kit.body(body, sculpt(shapes, C.coat, paints), { rim: 0.1, lift: 0.022 })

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
 * @returns       look / rest (the cream cat's eyes), setPetted, onLayout (where
 *                each cat and its head are on screen, for whatever the page
 *                lays over them) and dispose.
 * ------------------------------------------------------------------------- */
export function addCats(field) {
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
    const p = name === 'cream' ? buildCream(kit) : buildTuxedo(kit)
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
    tuxedo.body.position.z = petted.tuxedo ? Math.sin(time * 95) * 0.003 : 0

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
