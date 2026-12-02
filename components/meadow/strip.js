// A rounded rectangle (superellipse) whose edge is roughened by the field's coast noise.
// Shared by Meadow.js and the paint worker: an island holds functions, which cannot be
// sent to a worker, so each side builds it from the same plain numbers.
export function strip(makeCoast, seed, { cx, depth, width }) {
  const coast = makeCoast(seed)
  const p = 4
  const radiusAt = (a) =>
    1 / Math.pow(Math.abs(Math.cos(a) / depth) ** p + Math.abs(Math.sin(a) / width) ** p, 1 / p)
  return {
    cx,
    cz: 0,
    r: Math.max(depth, width),
    radiusAt,
    // in world units of coast, whichever way this point is from the middle
    fray: (x, z) => coast(x, z) / radiusAt(Math.atan2(z, x - cx)),
  }
}
