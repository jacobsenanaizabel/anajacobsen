import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from '@/lib/i18n'
import Meadow from '@/components/organisms/Meadow'

// Band of the 1440×440 drawing. The sky svg slices it to cover the full screen width.
const VIEW_BOX = '0 100 1440 300'
// Height of the band. Its top third is open sky, which the home page tucks under the hero.
export const SCENE_HEIGHT = 'clamp(13rem, 21vw, 27rem)'
const HEART = 'M0 3 C 0 -1 5 -1 5 3 C 5 -1 10 -1 10 3 C 10 7 5 9 5 11 C 5 9 0 7 0 3 Z'
// Snored where the cats will be while they are still being sculpted
const SNORE = 'zZzzzZzzZzZZ'
const PET_MS = 1800
const STROKE_TO_PET = 140

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Three hearts rising from a point, in px over the meadow.
function Hearts({ x, y }) {
  return (
    <svg
      className="pointer-events-none absolute overflow-visible fill-rose-400"
      style={{ left: x, top: y }}
      width="1"
      height="1"
      aria-hidden="true"
    >
      <path className="cat-scene__heart" d={HEART} transform="scale(1.3)" />
      <path
        className="cat-scene__heart [animation-delay:0.25s]"
        d={HEART}
        transform="translate(20 10) scale(1.05)"
      />
      <path
        className="cat-scene__heart [animation-delay:0.5s]"
        d={HEART}
        transform="translate(-16 16) scale(0.9)"
      />
    </svg>
  )
}

const bubble =
  'pointer-events-none absolute font-mono whitespace-nowrap text-[#1d2b22] dark:text-gray-100'

export default function CatScene() {
  const { t } = useTranslation()
  const sceneRef = useRef(null)
  const catsRef = useRef(null)
  const timers = useRef({})
  const strokes = useRef({ tuxedo: 0, cream: 0 })
  const [shift, setShift] = useState(0)
  const [petted, setPetted] = useState({ tuxedo: false, cream: false })
  // Where each 3D cat is on screen, in px within the meadow; null until they are in it.
  const [spots, setSpots] = useState(null)
  // The meadow could not be drawn (no WebGL): stop snoring, keep the sky
  const [failed, setFailed] = useState(false)
  const onFail = useCallback(() => setFailed(true), [])

  useEffect(() => {
    const current = timers.current
    return () => Object.values(current).forEach(clearTimeout)
  }, [])

  // The cats are in the WebGL scene; tell them when they are being petted.
  useEffect(() => {
    catsRef.current?.setPetted('tuxedo', petted.tuxedo)
    catsRef.current?.setPetted('cream', petted.cream)
  }, [petted])

  const onCats = useCallback((cats) => {
    catsRef.current = cats
    if (!cats) return setSpots(null)
    cats.onLayout(setSpots)
  }, [])

  const pet = (cat) => {
    setPetted((p) => ({ ...p, [cat]: true }))
    clearTimeout(timers.current[cat])
    timers.current[cat] = setTimeout(() => setPetted((p) => ({ ...p, [cat]: false })), PET_MS)
  }

  // Moving the pointer across a cat counts as stroking it.
  const onStroke = (e) => {
    const { cat } = e.currentTarget.dataset
    strokes.current[cat] += Math.hypot(e.movementX || 0, e.movementY || 0)
    if (strokes.current[cat] > STROKE_TO_PET && !petted[cat]) {
      strokes.current[cat] = 0
      pet(cat)
    }
  }

  const onPointerMove = (e) => {
    if (reducedMotion() || !sceneRef.current) return
    const box = sceneRef.current.getBoundingClientRect()
    setShift(((e.clientX - box.left) / box.width - 0.5) * 2)
    catsRef.current?.look(e.clientX, e.clientY)
  }

  const onPointerLeave = () => {
    setShift(0)
    catsRef.current?.rest()
  }

  const layer = (depth) => ({
    transform: `translate(${(shift * -depth).toFixed(1)}px, 0)`,
    transition: 'transform 0.4s ease-out',
  })

  return (
    // Full screen width, breaking out of the centered page column.
    // No light background: the peach page gradient shows through the sky.
    <figure className="cat-scene relative left-1/2 m-0 w-screen -translate-x-1/2">
      <div
        ref={sceneRef}
        className="relative overflow-hidden dark:bg-linear-to-b dark:from-transparent dark:via-[#1c2238] dark:to-[#28324e]"
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
      >
        {/* Back to front: the sky, the meadow with the cats in it, then the night. The
            sky has its own svg so the grass grows in front of the sun. */}
        <svg
          viewBox={VIEW_BOX}
          preserveAspectRatio="xMidYMax slice"
          className="absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <g style={layer(6)}>
            <circle cx="975" cy="165" r="30" className="fill-[#fbe9c6] dark:fill-[#e8e4d4]" />
            <g className="cat-scene__stars hidden fill-[#f4efe4] dark:inline">
              <circle cx="440" cy="150" r="2" />
              <circle cx="530" cy="132" r="1.6" />
              <circle cx="690" cy="146" r="2" />
              <circle cx="880" cy="124" r="1.5" />
              <circle cx="1060" cy="140" r="1.6" />
            </g>
          </g>
        </svg>

        {/* A little wider than the band, so the parallax shift never shows its edge.
            What is laid over the cats moves with them. */}
        <Meadow
          className="absolute inset-y-0 -right-8 -left-8"
          style={layer(22)}
          onCats={onCats}
          onFail={onFail}
        >
          {/* Fades out as the meadow fades in (Meadow.js), so the two cross */}
          {!failed && (
            <p
              aria-hidden="true"
              className={`cat-scene__snore absolute inset-x-0 top-[60%] m-0 text-center text-base tracking-[0.18em] transition-opacity duration-700 ${bubble} ${spots ? 'opacity-0' : 'opacity-100'}`}
            >
              {SNORE.split('').map((letter, i) => (
                <span key={i} style={{ animationDelay: `${(i * 0.11).toFixed(2)}s` }}>
                  {letter}
                </span>
              ))}
            </p>
          )}
          {spots && (
            <>
              {[
                { cat: 'tuxedo', label: t('catScene.petTuxedo') },
                { cat: 'cream', label: t('catScene.petCream') },
              ].map(({ cat, label }) => (
                <button
                  key={cat}
                  type="button"
                  aria-label={label}
                  data-cat={cat}
                  onClick={() => pet(cat)}
                  onPointerMove={onStroke}
                  className="absolute min-h-11 min-w-11 cursor-grab rounded-full bg-transparent outline-hidden focus-visible:ring-2 focus-visible:ring-gray-900 dark:focus-visible:ring-gray-100"
                  style={{
                    left: spots[cat].x,
                    top: spots[cat].y,
                    width: spots[cat].w,
                    height: spots[cat].h,
                  }}
                />
              ))}

              {/* The tuxedo is always asleep */}
              <span
                className={`cat-scene__zzz text-sm ${bubble}`}
                style={{ left: spots.tuxedo.headX + 14, top: spots.tuxedo.headY - 14 }}
                aria-hidden="true"
              >
                z
              </span>
              <span
                className={`cat-scene__zzz text-xs [animation-delay:1.5s] ${bubble}`}
                style={{ left: spots.tuxedo.headX + 22, top: spots.tuxedo.headY - 26 }}
                aria-hidden="true"
              >
                z
              </span>

              {petted.tuxedo && (
                <>
                  <Hearts x={spots.tuxedo.headX + 16} y={spots.tuxedo.headY - 30} />
                  <span
                    className={`cat-scene__pop text-base ${bubble}`}
                    style={{ left: spots.tuxedo.headX - 60, top: spots.tuxedo.headY - 52 }}
                    aria-hidden="true"
                  >
                    prrr… prrr…
                  </span>
                </>
              )}
              {petted.cream && (
                <>
                  <Hearts x={spots.cream.headX + 18} y={spots.cream.headY - 26} />
                  <span
                    className={`cat-scene__pop text-base ${bubble}`}
                    style={{ left: spots.cream.headX + 24, top: spots.cream.headY - 48 }}
                    aria-hidden="true"
                  >
                    mrrp!
                  </span>
                </>
              )}
            </>
          )}
        </Meadow>

        {/* Sizes the band and carries its label. Night fades in from the top, so the
            band has no hard edge against the page. */}
        <svg
          viewBox={VIEW_BOX}
          preserveAspectRatio="xMidYMax slice"
          className="pointer-events-none relative block w-full"
          style={{ height: SCENE_HEIGHT }}
          role="img"
          aria-label={t('catScene.label')}
        >
          <defs>
            <linearGradient id="cat-scene-night" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#141c33" stopOpacity="0" />
              <stop offset="0.45" stopColor="#141c33" />
            </linearGradient>
          </defs>
          <rect
            x="-60"
            y="100"
            width="1560"
            height="340"
            fill="url(#cat-scene-night)"
            className="opacity-0 dark:opacity-35"
          />
        </svg>
      </div>
    </figure>
  )
}
