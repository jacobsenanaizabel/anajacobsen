// Checks that all locale dictionaries have the same keys.
// Usage: node scripts/check-locales.mjs
import fs from 'fs'

const dir = new URL('../data/locales/', import.meta.url)
const locales = ['en', 'es', 'pt', 'it']
const dicts = Object.fromEntries(
  locales.map((l) => [l, JSON.parse(fs.readFileSync(new URL(`${l}.json`, dir), 'utf8'))])
)
const base = Object.keys(dicts.en)
let failed = false

for (const l of locales.slice(1)) {
  const keys = Object.keys(dicts[l])
  const missing = base.filter((k) => !keys.includes(k))
  const extra = keys.filter((k) => !base.includes(k))
  if (missing.length || extra.length) {
    failed = true
    console.error(`${l}.json: missing [${missing.join(', ')}] extra [${extra.join(', ')}]`)
  }
}

if (failed) process.exit(1)
console.log(`OK: ${locales.length} dictionaries, ${base.length} keys each`)
