import { useId } from 'react'

// A small landscape in the style of the home page, generated from a post's slug: the
// same post always gets the same picture, and each post a different one (where the sun
// is, the shape of the hills, where the cat sits). Dawn in light mode, night in dark.
// Used when a post has no `images` in its front matter. Decorative: aria-hidden.

const W = 400
const H = 250
const CAT_SCALE = 0.42

// mulberry32, seeded with a hash of the slug: small, fast and stable across builds
function random(seed) {
  let h = 1779033703
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 3432918353)
  let a = h >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// One hill line across the picture, closed down to the bottom edge. Also returns
// yAt(x), the height of its ridge at x, so something can stand on it.
function hill(rand, base, height) {
  const peaks = 3
  let d = `M0 ${base}`
  let from = [0, base]
  const ridge = []
  for (let i = 1; i <= peaks; i++) {
    const x = (W / peaks) * i
    const c = [x - W / peaks / 2 + (rand() - 0.5) * 40, base - height * (0.4 + rand() * 0.6)]
    const to = [x, base + (rand() - 0.5) * 14]
    d += ` Q${c[0].toFixed(1)} ${c[1].toFixed(1)} ${to[0].toFixed(1)} ${to[1].toFixed(1)}`
    for (let k = 0; k <= 24; k++) {
      const u = k / 24
      const a = (1 - u) * (1 - u)
      const b = 2 * (1 - u) * u
      const e = u * u
      ridge.push([a * from[0] + b * c[0] + e * to[0], a * from[1] + b * c[1] + e * to[1]])
    }
    from = to
  }
  const yAt = (x) => ridge.reduce((p, q) => (Math.abs(q[0] - x) < Math.abs(p[0] - x) ? q : p))[1]
  return { d: `${d} L${W} ${H} L0 ${H} Z`, yAt }
}

export default function PostArt({ slug, className = '' }) {
  const id = useId()
  const rand = random(slug)
  const sun = { x: 60 + rand() * 280, y: 55 + rand() * 40, r: 18 + rand() * 10 }
  const hills = [hill(rand, 150, 50), hill(rand, 185, 45), hill(rand, 220, 35)]
  const stars = Array.from({ length: 7 }, () => ({
    x: rand() * W,
    y: 15 + rand() * 90,
    r: 0.8 + rand() * 1.1,
  }))
  const catX = 50 + rand() * 300
  // Its paws (local y 46, scaled) just below the ridge, so it sits in the grass
  const cat = { x: catX, y: hills[2].yAt(catX) - 46 * CAT_SCALE + 3, flip: rand() > 0.5 }

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMid slice"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${id}-dawn`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffecd2" />
          <stop offset="1" stopColor="#fcb69f" />
        </linearGradient>
        <linearGradient id={`${id}-night`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#141c33" />
          <stop offset="1" stopColor="#28324e" />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#${id}-dawn)`} className="dark:hidden" />
      <rect width={W} height={H} fill={`url(#${id}-night)`} className="hidden dark:inline" />
      <g className="hidden fill-[#f4efe4] dark:inline">
        {stars.map((s) => (
          <circle key={`${s.x}-${s.y}`} cx={s.x} cy={s.y} r={s.r} />
        ))}
      </g>
      <circle cx={sun.x} cy={sun.y} r={sun.r} className="fill-[#fbe9c6] dark:fill-[#e8e4d4]" />
      <path d={hills[0].d} className="fill-[#b9cfa8] dark:fill-[#24402f]" />
      <path d={hills[1].d} className="fill-[#6f9a6a] dark:fill-[#183224]" />
      <path d={hills[2].d} className="fill-moss-800 dark:fill-[#0f2418]" />
      {/* A cat sitting on the near hill */}
      <g
        transform={`translate(${cat.x.toFixed(1)} ${cat.y.toFixed(1)}) scale(${cat.flip ? -CAT_SCALE : CAT_SCALE} ${CAT_SCALE})`}
        className="fill-[#1c1c20] dark:fill-[#05070a]"
      >
        <path
          d="M18 40 C 34 40 40 28 34 18"
          fill="none"
          stroke="currentColor"
          strokeWidth="5"
          strokeLinecap="round"
          className="text-[#1c1c20] dark:text-[#05070a]"
        />
        <ellipse cx="0" cy="30" rx="18" ry="16" />
        <circle cx="0" cy="4" r="13" />
        <path d="M-12 0 L-14 -14 L-3 -6 Z M12 0 L14 -14 L3 -6 Z" />
      </g>
    </svg>
  )
}
