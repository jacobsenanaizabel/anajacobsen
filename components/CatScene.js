import { useEffect, useRef, useState } from 'react'
import { useTranslation } from '@/lib/i18n'

// Visible part of the 1440×440 drawing. Used to place the eyes and the pet buttons.
const VIEW = { x: 400, y: 150, w: 640, h: 250 }
const TUXEDO_EYES = [708, 252]
const CREAM_EYES = [814, 190]
const HEART = 'M0 3 C 0 -1 5 -1 5 3 C 5 -1 10 -1 10 3 C 10 7 5 9 5 11 C 5 9 0 7 0 3 Z'
const PET_MS = 1800
const STROKE_TO_PET = 140

// Deterministic, so the server and the browser render the same blades.
function blades(seed, step, height) {
  const out = []
  for (let x = 200; x < 1240; x += step) {
    const r = Math.abs(Math.sin(x * seed))
    const top = 440 - height - r * 26
    const lean = (r - 0.5) * 14
    out.push(
      `M${x} 442 Q${(x + lean / 2).toFixed(1)} ${440 - height / 2} ${(x + lean).toFixed(1)} ${top.toFixed(1)}`
    )
  }
  return out
}

const BLADES_BACK = blades(0.37, 9, 26)
const BLADES_FRONT = blades(0.71, 13, 36)

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

function Hearts({ x, y }) {
  return (
    <g className="fill-rose-400">
      <path className="cat-scene__heart" d={HEART} transform={`translate(${x} ${y})`} />
      <path
        className="cat-scene__heart [animation-delay:0.25s]"
        d={HEART}
        transform={`translate(${x + 20} ${y + 10}) scale(0.8)`}
      />
      <path
        className="cat-scene__heart [animation-delay:0.5s]"
        d={HEART}
        transform={`translate(${x - 16} ${y + 16}) scale(0.7)`}
      />
    </g>
  )
}

export default function CatScene() {
  const { t } = useTranslation()
  const svgRef = useRef(null)
  const timers = useRef({})
  const strokes = useRef({ tuxedo: 0, cream: 0 })
  const [shift, setShift] = useState(0)
  const [pupils, setPupils] = useState([0, 0])
  const [petted, setPetted] = useState({ tuxedo: false, cream: false })

  useEffect(() => {
    const current = timers.current
    return () => Object.values(current).forEach(clearTimeout)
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
    if (reducedMotion() || !svgRef.current) return
    const box = svgRef.current.getBoundingClientRect()
    setShift(((e.clientX - box.left) / box.width - 0.5) * 2)
    const dx = e.clientX - (box.left + ((CREAM_EYES[0] - VIEW.x) / VIEW.w) * box.width)
    const dy = e.clientY - (box.top + ((CREAM_EYES[1] - VIEW.y) / VIEW.h) * box.height)
    const dist = Math.hypot(dx, dy) || 1
    const k = Math.min(1, dist / 160) * 1.7
    setPupils([(dx / dist) * k, (dy / dist) * k * 0.8])
  }

  const onPointerLeave = () => {
    setShift(0)
    setPupils([0, 0])
  }

  const layer = (depth) => ({
    transform: `translate(${(shift * -depth).toFixed(1)}px, 0)`,
    transition: 'transform 0.4s ease-out',
  })

  // Pet buttons sit over each cat, in % of the visible drawing.
  const at = (x, y, w, h) => ({
    left: `${((x - VIEW.x) / VIEW.w) * 100}%`,
    top: `${((y - VIEW.y) / VIEW.h) * 100}%`,
    width: `${(w / VIEW.w) * 100}%`,
    height: `${(h / VIEW.h) * 100}%`,
  })

  return (
    <figure className="cat-scene relative m-0">
      <div
        className="relative overflow-hidden rounded-2xl bg-linear-to-b from-[#f6d9b8] via-[#f8e7cf] to-[#e9eedb] dark:from-[#141c33] dark:via-[#28324e] dark:to-[#3c4a52]"
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
      >
        <svg
          ref={svgRef}
          viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`}
          className="block h-auto w-full"
          role="img"
          aria-label={t('catScene.label')}
        >
          <defs>
            <pattern id="cat-scene-blades" width="22" height="18" patternUnits="userSpaceOnUse">
              <path
                d="M3 18 Q4 9 2 2 M9 18 Q10 10 12 4 M15 18 Q14 11 16 6 M20 18 Q21 12 19 8"
                stroke="#557a3a"
                strokeWidth="1.3"
                fill="none"
                strokeLinecap="round"
              />
            </pattern>
            <radialGradient id="cat-scene-black" cx="40%" cy="30%" r="75%">
              <stop offset="0" stopColor="#45454c" />
              <stop offset="1" stopColor="#151518" />
            </radialGradient>
            <radialGradient id="cat-scene-cream" cx="45%" cy="35%" r="75%">
              <stop offset="0" stopColor="#f3e6d2" />
              <stop offset="1" stopColor="#c9a47e" />
            </radialGradient>
          </defs>

          {/* Sky */}
          <g style={layer(6)}>
            <circle cx="975" cy="200" r="34" className="fill-[#fbe9c6] dark:fill-[#e8e4d4]" />
            <g className="cat-scene__stars hidden fill-[#f4efe4] dark:inline">
              <circle cx="440" cy="170" r="2" />
              <circle cx="530" cy="160" r="1.6" />
              <circle cx="690" cy="168" r="2" />
              <circle cx="880" cy="158" r="1.5" />
              <circle cx="1010" cy="176" r="1.6" />
            </g>
          </g>

          {/* Back hill */}
          <g style={layer(12)}>
            <path
              d="M-60 250 C 240 170 420 230 640 200 C 880 165 1080 230 1500 180 L1500 440 L-60 440 Z"
              fill="#a9bf7c"
            />
            <path
              d="M-60 250 C 240 170 420 230 640 200 C 880 165 1080 230 1500 180 L1500 440 L-60 440 Z"
              fill="url(#cat-scene-blades)"
              opacity="0.5"
            />
          </g>

          {/* Front hill, the key and the cats */}
          <g style={layer(22)}>
            <path
              d="M-60 320 C 300 270 560 330 820 290 C 1060 255 1260 310 1500 280 L1500 440 L-60 440 Z"
              fill="#84a555"
            />
            <path
              d="M-60 320 C 300 270 560 330 820 290 C 1060 255 1260 310 1500 280 L1500 440 L-60 440 Z"
              fill="url(#cat-scene-blades)"
            />
            <g transform="translate(560 250)">
              <path
                d="M0 60 L40 20 L260 20 L300 60 L300 140 L0 140 Z"
                fill="#efe6d4"
                stroke="#1d2b22"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              <path
                d="M40 20 L260 20 L280 50 L20 50 Z"
                fill="#fbf6ea"
                stroke="#1d2b22"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              <text
                x="150"
                y="105"
                textAnchor="middle"
                fontFamily="ui-monospace, monospace"
                fontSize="34"
                fill="#1d2b22"
              >
                Esc
              </text>

              {/* Tuxedo cat: always asleep, curled up */}
              <g transform="translate(60 -8)">
                <g className={petted.tuxedo ? 'cat-scene__purr' : undefined}>
                  <path
                    className="cat-scene__breathe"
                    d="M2 36 C -8 14 12 -6 42 -6 C 70 -6 88 10 84 36 Z"
                    fill="url(#cat-scene-black)"
                  />
                  <path
                    d="M10 6 C 22 -3 44 -4 62 2"
                    stroke="#ffffff"
                    strokeOpacity="0.12"
                    strokeWidth="3"
                    fill="none"
                    strokeLinecap="round"
                  />
                  <ellipse cx="60" cy="35" rx="8" ry="3.6" fill="#f4f2ee" />
                  <g transform="rotate(-12 74 24)">
                    <path className="cat-scene__ear" d="M63 18 L59 2 L71 12 Z" fill="#1c1c20" />
                    <path d="M63.5 14 L62 6 L68 11 Z" fill="#4a3a3c" />
                    <path d="M78 12 L87 0 L89 16 Z" fill="#1c1c20" />
                    <ellipse cx="75" cy="24" rx="15" ry="12" fill="url(#cat-scene-black)" />
                    <path
                      d="M69 30 C 69 26 72 25 75 25 C 78 25 81 26 81 30 C 79 33 71 33 69 30 Z"
                      fill="#f4f2ee"
                    />
                    <path d="M73.3 25 L76.7 25 L75 27.5 Z" fill="#141416" />
                    <path
                      d="M66 21 q3 2.2 6 0 M78 21 q3 2.2 6 0"
                      stroke="#8d8d94"
                      strokeWidth="1.4"
                      fill="none"
                      strokeLinecap="round"
                    />
                    <path
                      d="M81 29 L96 27 M81 30.5 L96 32"
                      stroke="#ffffff"
                      strokeOpacity="0.8"
                      strokeWidth="0.7"
                      strokeLinecap="round"
                    />
                  </g>
                  <path
                    className="cat-scene__tail-flick"
                    d="M4 34 C 18 46 54 46 70 38 C 76 35 80 36 82 38"
                    stroke="#18181b"
                    strokeWidth="9"
                    fill="none"
                    strokeLinecap="round"
                  />
                </g>
                <text
                  className="cat-scene__zzz fill-[#1d2b22] dark:fill-gray-100"
                  x="94"
                  y="-2"
                  fontFamily="ui-monospace, monospace"
                  fontSize="14"
                >
                  z
                </text>
                <text
                  className="cat-scene__zzz fill-[#1d2b22] [animation-delay:1.5s] dark:fill-gray-100"
                  x="100"
                  y="-10"
                  fontFamily="ui-monospace, monospace"
                  fontSize="11"
                >
                  z
                </text>
              </g>

              {/* Cream cat with brown points: awake, follows the pointer */}
              <g transform="translate(222 -70)">
                <g className={petted.cream ? 'cat-scene__hop' : undefined}>
                  <path
                    className="cat-scene__tail"
                    d="M54 72 C 82 72 86 46 70 34"
                    stroke="#5e4232"
                    strokeWidth="11"
                    fill="none"
                    strokeLinecap="round"
                  />
                  <path
                    d="M6 78 C -2 50 8 24 32 22 C 56 24 66 50 58 78 Z"
                    fill="url(#cat-scene-cream)"
                  />
                  <path
                    d="M6 78 C 2 64 4 52 10 44 L 16 78 Z M58 78 C 62 64 60 52 54 44 L 48 78 Z"
                    fill="#a47a57"
                    opacity="0.7"
                  />
                  <path
                    d="M18 32 C 24 28 40 28 46 32 C 50 50 44 66 32 70 C 20 66 14 50 18 32 Z"
                    fill="#fbfaf7"
                  />
                  <rect x="19" y="54" width="10" height="23" rx="5" fill="#7a573f" />
                  <rect x="35" y="54" width="10" height="23" rx="5" fill="#7a573f" />
                  <ellipse cx="24" cy="77" rx="6" ry="3" fill="#6a4a36" />
                  <ellipse cx="40" cy="77" rx="6" ry="3" fill="#6a4a36" />
                  <path d="M13 6 L13 -17 L27 -4 Z" fill="#4e3628" />
                  <path d="M16 2 L16 -10 L23 -3 Z" fill="#9a7a6c" />
                  <path className="cat-scene__ear" d="M37 -4 L51 -17 L51 6 Z" fill="#4e3628" />
                  <path d="M40 -3 L48 -10 L48 2 Z" fill="#9a7a6c" />
                  <ellipse cx="32" cy="12" rx="21" ry="17" fill="url(#cat-scene-cream)" />
                  <ellipse cx="22" cy="11" rx="8" ry="7" fill="#8d6a50" opacity="0.55" />
                  <ellipse cx="42" cy="11" rx="8" ry="7" fill="#8d6a50" opacity="0.55" />
                  <path d="M28 0 C 30 -1 34 -1 36 0 L 37 16 L 27 16 Z" fill="#2e211b" />
                  <path
                    d="M22 22 C 22 16 28 15 32 17 C 36 15 42 16 42 22 C 40 28 24 28 22 22 Z"
                    fill="#fbfaf7"
                  />
                  <path d="M29.5 16 L34.5 16 L32 19 Z" fill="#1f1714" />
                  {petted.cream ? (
                    <>
                      <path
                        d="M20 11 q4 -4 8 0 M36 11 q4 -4 8 0"
                        stroke="#3a2a20"
                        strokeWidth="1.8"
                        fill="none"
                        strokeLinecap="round"
                      />
                      <ellipse cx="18" cy="17" rx="3.5" ry="2" fill="#e8a59a" opacity="0.7" />
                      <ellipse cx="46" cy="17" rx="3.5" ry="2" fill="#e8a59a" opacity="0.7" />
                      <ellipse cx="32" cy="22.5" rx="2.8" ry="2.2" fill="#e8737f" />
                    </>
                  ) : (
                    <g className="cat-scene__blink">
                      <circle cx="24" cy="10" r="4" fill="#8db4dc" />
                      <circle cx="40" cy="10" r="4" fill="#8db4dc" />
                      <g
                        style={{
                          transform: `translate(${pupils[0].toFixed(2)}px, ${pupils[1].toFixed(2)}px)`,
                          transition: 'transform 0.12s ease-out',
                        }}
                      >
                        <circle cx="24" cy="10" r="2.6" fill="#141820" />
                        <circle cx="40" cy="10" r="2.6" fill="#141820" />
                        <circle cx="25.3" cy="8.7" r="1" fill="#ffffff" />
                        <circle cx="41.3" cy="8.7" r="1" fill="#ffffff" />
                      </g>
                    </g>
                  )}
                  <path
                    d="M37 20 L56 16 M37 21.5 L56 22 M27 20 L8 16 M27 21.5 L8 22"
                    stroke="#ffffff"
                    strokeOpacity="0.9"
                    strokeWidth="0.7"
                    strokeLinecap="round"
                  />
                </g>
              </g>

              {petted.tuxedo && (
                <>
                  <Hearts x={120} y={-30} />
                  <text
                    className="cat-scene__pop fill-[#1d2b22] dark:fill-gray-100"
                    x="70"
                    y="-36"
                    fontFamily="ui-monospace, monospace"
                    fontSize="16"
                  >
                    prrr… prrr…
                  </text>
                </>
              )}
              {petted.cream && (
                <>
                  <Hearts x={240} y={-100} />
                  <text
                    className="cat-scene__pop fill-[#1d2b22] dark:fill-gray-100"
                    x="250"
                    y="-118"
                    fontFamily="ui-monospace, monospace"
                    fontSize="16"
                  >
                    mrrp!
                  </text>
                </>
              )}
            </g>
          </g>

          {/* Grass in front, swaying */}
          <g style={layer(36)}>
            <g className="cat-scene__sway-a">
              {BLADES_BACK.map((d) => (
                <path
                  key={d}
                  d={d}
                  stroke="#4f7a34"
                  strokeWidth="2.2"
                  fill="none"
                  strokeLinecap="round"
                />
              ))}
            </g>
            <g className="cat-scene__sway-b">
              {BLADES_FRONT.map((d) => (
                <path
                  key={d}
                  d={d}
                  stroke="#3f6a2c"
                  strokeWidth="2.4"
                  fill="none"
                  strokeLinecap="round"
                />
              ))}
            </g>
          </g>

          <rect
            x="-60"
            y="0"
            width="1560"
            height="440"
            fill="#141c33"
            className="pointer-events-none opacity-0 dark:opacity-35"
          />
        </svg>

        <div className="pointer-events-none absolute inset-0" style={layer(22)}>
          <button
            type="button"
            aria-label={t('catScene.petTuxedo')}
            onClick={() => pet('tuxedo')}
            data-cat="tuxedo"
            onPointerMove={onStroke}
            className="pointer-events-auto absolute min-h-11 min-w-11 cursor-grab rounded-full bg-transparent"
            style={at(612, 228, 108, 52)}
          />
          <button
            type="button"
            aria-label={t('catScene.petCream')}
            onClick={() => pet('cream')}
            data-cat="cream"
            onPointerMove={onStroke}
            className="pointer-events-auto absolute min-h-11 min-w-11 cursor-grab rounded-full bg-transparent"
            style={at(780, 160, 76, 92)}
          />
        </div>
      </div>
      <figcaption className="mt-2 text-sm text-gray-700 dark:text-gray-400">
        {t('catScene.hint')}
      </figcaption>
    </figure>
  )
}
