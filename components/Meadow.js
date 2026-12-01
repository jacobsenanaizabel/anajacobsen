import { useEffect, useRef } from 'react'
import { useTheme } from 'next-themes'

// The WebGL meadow from stylized-grass (components/meadow/*), as the ground of the cat
// scene, with the two cats standing in it (components/meadow/cats.js).
//
// The camera sits low and looks along world x, so screen width is world z and screen
// height is depth. Instead of the round island the renderer plants by default, the
// field gets one wide strip: its far edge frays into tufts against the sky, and its
// near edge runs past the bottom of the frame.

// World units the frame shows from top to bottom. Kept fixed, so the meadow and the
// cats scale with the band's height.
const FRUSTUM = 8.4
const BLADES = 150000

// Light mode is the meadow's own midday. Dark mode keeps the scene's night overlay
// doing most of the darkening, so this only cools and dims the grass a little.
const LOOKS = {
  light: {},
  dark: {
    grass: '#5f7a4a',
    pale: '#71855c',
    deep: '#0b2233',
    warm: '#8a4a2a',
    cold: '#7f8a86',
    sunAmount: 0.04,
    shadow: 0.5,
  },
}

// A rounded rectangle (superellipse) whose edge is roughened by the field's coast noise.
function strip(makeCoast, seed, { cx, depth, width }) {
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

/**
 * @param onCats    called with the cats' handles once they are in the field, and with
 *                  null when they go (see addCats in components/meadow/cats.js)
 * @param children  laid over the canvas, in the same box, so they move with it
 */
export default function Meadow({ className, style, onCats, children }) {
  const hostRef = useRef(null)
  const fieldRef = useRef(null)
  const lookRef = useRef(LOOKS.light)
  const dayRef = useRef({})
  const onCatsRef = useRef(onCats)
  const { resolvedTheme } = useTheme()

  useEffect(() => {
    onCatsRef.current = onCats
  }, [onCats])

  useEffect(() => {
    let cancelled = false
    let observer
    let cats

    // Client only: the renderer reads window, document and matchMedia when it loads.
    Promise.all([
      import('./meadow/mount'),
      import('./meadow/meadow'),
      import('./meadow/cats'),
    ]).then(([{ mountField, DAY }, { makeCoast }, { addCats, catFootprints }]) => {
      const host = hostRef.current
      if (cancelled || !host) return
      const seed = 7
      // Horizon a little below the middle of the band, so even the tallest blades
      // and hills stay inside it, with sky above; near edge below the frame.
      const elevation = 15.5
      const sin = Math.sin((elevation * Math.PI) / 180)
      const far = (-0.08 * FRUSTUM) / sin
      const near = (0.62 * FRUSTUM) / sin
      let field
      try {
        field = mountField(host, {
          seed,
          blades: BLADES,
          look: { elevation, frustum: FRUSTUM, height: 0 },
          islands: [
            strip(makeCoast, seed, {
              cx: (near - far) / 2,
              depth: (near + far) / 2,
              width: 30,
            }),
          ],
          footprints: catFootprints(),
        })
      } catch {
        return // no WebGL: the page keeps its sky, without a meadow or cats
      }
      fieldRef.current = field
      dayRef.current = DAY
      field.light({ ...DAY, ...lookRef.current })
      cats = addCats(field)
      onCatsRef.current?.(cats)

      observer = new IntersectionObserver(([entry]) =>
        entry.isIntersecting ? field.resume() : field.pause()
      )
      observer.observe(host)
    })

    return () => {
      cancelled = true
      observer?.disconnect()
      if (cats) {
        onCatsRef.current?.(null)
        cats.dispose()
      }
      fieldRef.current?.dispose()
      fieldRef.current = null
    }
  }, [])

  useEffect(() => {
    lookRef.current = resolvedTheme === 'dark' ? LOOKS.dark : LOOKS.light
    const field = fieldRef.current
    if (field) field.light({ ...dayRef.current, ...lookRef.current })
  }, [resolvedTheme])

  return (
    <div className={className} style={style}>
      <div ref={hostRef} aria-hidden="true" className="absolute inset-0" />
      {children}
    </div>
  )
}
