// WCAG contrast checker for the colour pairs used by the blog.
// Usage: node scripts/check-contrast.mjs
const lum = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  const [r, g, b] = c.map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const ratio = (a, b) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

const GRAD = ['#ffecd2', '#fcb69f'] // light background gradient stops
const DARK = '#171717' // gray-900 (neutral)
const c = {
  rose900: '#881337',
  rose700: '#be123c',
  rose600: '#e11d48',
  rose400: '#fb7185',
  rose300: '#fda4af',
  gray800: '#262626',
  gray700: '#404040',
  gray400: '#a3a3a3',
  gray300: '#d4d4d4',
  gray100: '#f5f5f5',
}

// [label, foreground, backgrounds, minimum ratio]
const pairs = [
  ['Header title/nav (light)', c.rose900, GRAD, 4.5],
  ['Prose links (light)', c.rose900, GRAD, 4.5],
  ['Prose link hover (light)', c.rose700, GRAD, 4.5],
  ['Tag/post nav link hover (light)', c.rose600, GRAD, 4.5],
  ['Dates/summaries/footer (light)', c.gray800, GRAD, 4.5],
  ['Body text (light)', c.gray700, GRAD, 4.5],
  ['Focus ring (light)', c.rose900, GRAD, 3],
  ['Header/nav (dark)', c.gray100, [DARK], 4.5],
  ['Prose, tag and post nav links (dark)', c.rose400, [DARK], 4.5],
  ['Tag/post nav link hover (dark)', c.rose300, [DARK], 4.5],
  ['Dates/summaries (dark)', c.gray400, [DARK], 4.5],
  ['Body text (dark)', c.gray300, [DARK], 4.5],
  ['Focus ring (dark)', c.rose400, [DARK], 3],
]

let failed = false
for (const [label, fg, bgs, min] of pairs) {
  const r = Math.min(...bgs.map((bg) => ratio(fg, bg)))
  const ok = r >= min
  if (!ok) failed = true
  console.log(`${ok ? 'PASS' : 'FAIL'} ${r.toFixed(2)}:1 (min ${min}) ${label}`)
}
process.exit(failed ? 1 : 0)
