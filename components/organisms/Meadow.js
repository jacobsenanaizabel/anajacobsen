import { useEffect, useRef, useState } from 'react'
import { useTheme } from 'next-themes'
import { strip } from './meadow/strip'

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

const SEED = 7
// Horizon a little below the middle of the band, so even the tallest blades
// and hills stay inside it, with sky above; near edge below the frame.
const ELEVATION = 15.5
const SIN = Math.sin((ELEVATION * Math.PI) / 180)
const FAR = (-0.08 * FRUSTUM) / SIN
const NEAR = (0.62 * FRUSTUM) / SIN
// Plain numbers, so they can be sent to the worker (the island itself holds functions).
const ISLAND = { cx: (NEAR - FAR) / 2, depth: (NEAR + FAR) / 2, width: 30 }

// Sends one message to a Web Worker and waits for its one answer, off the main thread.
// Resolves with the answer, or null if the worker fails, in which case the caller
// computes the same thing itself, as before the workers existed.
function bake(worker, message) {
  const done = new Promise((resolve, reject) => {
    worker.onmessage = (e) => resolve(e.data)
    worker.onerror = reject
  })
    .catch(() => null)
    .finally(() => worker.terminate())
  worker.postMessage(message)
  return { done, worker }
}

// `new Worker(new URL(...))` has to be written out in full for the bundler to find
// the file, so each worker gets its own line here.
// The paint's blur → { data, depth } for paint.load()
const bakePaint = () =>
  bake(new Worker(new URL('./meadow/paint.worker.js', import.meta.url), { type: 'module' }), {
    seed: SEED,
    island: ISLAND,
  })
// The cats' bodies → { cream, tuxedo } for addCats()
const bakeCats = () =>
  bake(new Worker(new URL('./meadow/cats.worker.js', import.meta.url), { type: 'module' }), {})

/**
 * @param onCats    called with the cats' handles once they are in the field, and with
 *                  null when they go (see addCats in components/meadow/cats.js)
 * @param onFail    called if the meadow cannot be drawn (no WebGL, or its code failed to
 *                  load), so whatever waits for the cats can stop waiting
 * @param children  laid over the canvas, in the same box, so they move with it
 */
export default function Meadow({ className, style, onCats, onFail, children }) {
  const hostRef = useRef(null)
  const fieldRef = useRef(null)
  const lookRef = useRef(LOOKS.light)
  const dayRef = useRef({})
  const onCatsRef = useRef(onCats)
  const onFailRef = useRef(onFail)
  // The canvas fades in once the cats are in it, instead of popping in
  const [shown, setShown] = useState(false)
  const { resolvedTheme } = useTheme()

  useEffect(() => {
    onCatsRef.current = onCats
    onFailRef.current = onFail
  }, [onCats, onFail])

  useEffect(() => {
    let cancelled = false
    let observer
    let cats

    // Started first and in parallel, so they run while the three.js chunks download.
    const painting = bakePaint()
    const sculpting = bakeCats()

    // Client only: the renderer reads window, document and matchMedia when it loads.
    Promise.all([
      import('./meadow/mount'),
      import('./meadow/meadow'),
      import('./meadow/cats'),
      painting.done,
      sculpting.done,
    ])
      .then(([mount, meadow, catsModule, paintData, bodies]) => {
        const { mountField, DAY } = mount
        const { makeCoast } = meadow
        const { addCats, catFootprints } = catsModule
        const host = hostRef.current
        if (cancelled || !host) return
        let field
        try {
          field = mountField(host, {
            seed: SEED,
            blades: BLADES,
            look: { elevation: ELEVATION, frustum: FRUSTUM, height: 0 },
            // Still passed: used only if the worker failed and paintData is null
            islands: [strip(makeCoast, SEED, ISLAND)],
            paintData,
            footprints: catFootprints(),
          })
        } catch {
          // no WebGL: the page keeps its sky, without a meadow or cats
          onFailRef.current?.()
          return
        }
        fieldRef.current = field
        dayRef.current = DAY
        field.light({ ...DAY, ...lookRef.current })
        // bodies is null if the worker failed: addCats then sculpts them itself
        cats = addCats(field, bodies ?? undefined)
        onCatsRef.current?.(cats)
        // after the first frame is drawn, so the fade shows the cats and not an empty canvas
        requestAnimationFrame(() => !cancelled && setShown(true))

        observer = new IntersectionObserver(([entry]) =>
          entry.isIntersecting ? field.resume() : field.pause()
        )
        observer.observe(host)
      })
      .catch(() => {
        // a chunk failed to download (e.g. offline): same as no WebGL
        if (!cancelled) onFailRef.current?.()
      })

    return () => {
      cancelled = true
      // StrictMode runs this effect twice in dev; do not leave workers running
      painting.worker.terminate()
      sculpting.worker.terminate()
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
      <div
        ref={hostRef}
        aria-hidden="true"
        className={`absolute inset-0 transition-opacity duration-700 ease-out ${shown ? 'opacity-100' : 'opacity-0'}`}
      />
      {children}
    </div>
  )
}
