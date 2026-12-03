import { sculptCats } from './cat-bodies.js'

// Sculpts both cats off the main thread and hands the arrays back without copying.
self.onmessage = () => {
  const bodies = sculptCats()
  const buffers = Object.values(bodies).flatMap((b) => [
    b.position.buffer,
    b.normal.buffer,
    b.color.buffer,
  ])
  self.postMessage(bodies, buffers)
}
