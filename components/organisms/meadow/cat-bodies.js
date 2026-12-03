/* ---------------------------------------------------------------------------
 * cat-bodies.js — the cats' bodies as numbers, with no DOM and no WebGL.
 *
 * Turning the shapes into a mesh (marching cubes, then the coat painted per
 * vertex) is ~600 ms of pure maths, so it runs in cats.worker.js, off the main
 * thread. This module is what that worker imports: it must never touch the
 * DOM, and it returns plain typed arrays, which a worker can transfer.
 * cats.js turns those arrays into meshes.
 * ------------------------------------------------------------------------- */

import * as THREE from 'three'
import { MarchingCubes } from 'three/examples/jsm/objects/MarchingCubes.js'

/* ---------------------------------------------------------------------------
 * shapes, as signed distances (negative inside), in cat units
 * ------------------------------------------------------------------------- */
export const ellipsoid = (c, r, k = 0.05) => ({ kind: 'ellipsoid', c, r, k })
/* a cone with round ends: a leg, an ear, a length of tail */
export const segment = (a, b, r1, r2, k = 0.03) => ({ kind: 'segment', a, b, r1, r2, k })
/* a tail is several segments, each starting where the last one ended */
export const chain = (points, radii, k = 0.02) =>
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

export function sculptArrays(shapes, coat, paints = []) {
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

  return { position, normal, color }
}

/* the cream cat's colours, shared with cats.js for the face */
export const CREAM = {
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

/* the cream cat's body: see buildCream in cats.js */
function creamBody() {
  const C = CREAM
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
  return { shapes, coat: C.coat, paints }
}

/* the tuxedo's colours and where its head is, shared with cats.js */
export const TUXEDO = {
  coat: '#16171d',
  white: '#f6f3ec',
  /* white, not grey: a closed eye drawn in a dark tone is lost in a black face */
  lid: '#f6f3ec',
  nose: '#d29a98',
}
export const TUXEDO_HEAD = [0.16, 0.25, -0.3]

/* the tuxedo's body: see buildTuxedo in cats.js */
function tuxedoBody() {
  const C = TUXEDO
  const HEAD = TUXEDO_HEAD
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
  return { shapes, coat: C.coat, paints }
}

/* Both bodies, as { position, normal, color } each. */
export function sculptCats() {
  const sculpt = ({ shapes, coat, paints }) => sculptArrays(shapes, coat, paints)
  return { cream: sculpt(creamBody()), tuxedo: sculpt(tuxedoBody()) }
}
