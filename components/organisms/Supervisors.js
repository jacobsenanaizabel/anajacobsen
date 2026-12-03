import SectionContainer from '@/components/atoms/SectionContainer'
import catsData from '@/data/catsData'
import { useTranslation } from '@/lib/i18n'

// Sitting cat portraits, drawn in the same palette as the CatScene cats.
const portraits = {
  tuxedo: (
    <>
      <path
        d="M62 62 C 78 62 84 50 78 40"
        stroke="#1c1c20"
        strokeWidth="6"
        fill="none"
        strokeLinecap="round"
      />
      <ellipse cx="44" cy="52" rx="20" ry="18" fill="#1c1c20" />
      <ellipse cx="44" cy="56" rx="8" ry="11" fill="#f4f1ea" />
      <path d="M30 22 L28 6 L40 16 Z M58 22 L60 6 L48 16 Z" fill="#1c1c20" />
      <circle cx="44" cy="26" r="15" fill="#1c1c20" />
      <path d="M38 32 C 40 30 48 30 50 32 C 49 37 39 37 38 32 Z" fill="#f4f1ea" />
      <circle cx="38" cy="24" r="2.6" fill="#b8e04a" />
      <circle cx="50" cy="24" r="2.6" fill="#b8e04a" />
      <path d="M42.5 30 L45.5 30 L44 31.8 Z" fill="#e8a0a8" />
    </>
  ),
  cream: (
    <>
      <path
        d="M62 62 C 80 62 86 50 79 40"
        stroke="#7a573f"
        strokeWidth="6"
        fill="none"
        strokeLinecap="round"
      />
      <ellipse cx="44" cy="52" rx="20" ry="18" fill="#ead7bd" />
      <ellipse cx="44" cy="56" rx="8" ry="11" fill="#fbfaf7" />
      <path d="M30 22 L28 6 L40 16 Z M58 22 L60 6 L48 16 Z" fill="#4e3628" />
      <circle cx="44" cy="26" r="15" fill="#ead7bd" />
      <ellipse cx="44" cy="29" rx="8" ry="7" fill="#8d6a50" opacity="0.6" />
      <circle cx="38" cy="24" r="2.6" fill="#8db4dc" />
      <circle cx="50" cy="24" r="2.6" fill="#8db4dc" />
      <path d="M42.5 30 L45.5 30 L44 31.8 Z" fill="#2e211b" />
    </>
  ),
}

export default function Supervisors() {
  const { t } = useTranslation()

  return (
    // Dark band across the full screen width, like the CatScene.
    <section
      aria-labelledby="supervisors"
      className="relative left-1/2 w-screen -translate-x-1/2 bg-[#141a16] py-16 text-[#f3ecdc] dark:border-y dark:border-gray-800 dark:bg-[#0f1411]"
    >
      <SectionContainer>
        <p className="font-mono text-[11px] tracking-[0.15em] text-[#9be564] uppercase">
          {t('home.supervisors')}
        </p>
        <h2
          id="supervisors"
          className="mt-3 max-w-xl font-serif text-4xl leading-tight tracking-tight sm:text-5xl"
        >
          {t('home.supervisorsTitle')}
        </h2>
        <ul className="mt-10 grid gap-4 sm:grid-cols-2">
          {catsData.map(({ id, name, nickname }) => (
            <li
              key={id}
              className="rounded-xl border border-white/10 bg-white/[0.04] p-6 dark:border-white/10"
            >
              <svg viewBox="0 0 100 74" className="h-20 w-auto" aria-hidden="true">
                <ellipse cx="44" cy="70" rx="30" ry="3.5" fill="#3f6a2c" opacity="0.7" />
                {portraits[id]}
              </svg>
              <h3 className="mt-4 font-serif text-3xl">{name}</h3>
              {/* Nickname and role share one small line under the name */}
              <p className="mt-2 font-mono text-[11px] text-[#9be564]">
                {nickname} · {t(`cats.${id}.role`)}
              </p>
              <p className="mt-3 text-sm leading-6 text-[#e6dfcf]">{t(`cats.${id}.line`)}</p>
            </li>
          ))}
        </ul>
      </SectionContainer>
    </section>
  )
}
