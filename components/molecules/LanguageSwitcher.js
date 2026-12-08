import { useEffect, useId, useRef, useState } from 'react'
import { useRouter } from 'next/router'
import Link from '@/components/atoms/Link'
import { languages, useTranslation } from '@/lib/i18n'

const focusRing =
  'focus-visible:ring-2 focus-visible:ring-gray-900 focus-visible:outline-hidden dark:focus-visible:ring-gray-100'

// The same page in each language, as real links: they work without JavaScript, open in
// a new tab and can be followed by crawlers. English is the default; another language
// only when the reader picks it. Used by the desktop dropdown and by the mobile menu.
export function LanguageLinks({ className = '', itemClassName, onSelect }) {
  const router = useRouter()
  return (
    <ul className={className}>
      {languages.map(({ code, name }) => {
        const active = code === router.locale
        return (
          <li key={code}>
            <Link
              href={router.asPath}
              locale={code}
              scroll={false}
              lang={code}
              hrefLang={code}
              aria-current={active ? 'true' : undefined}
              onClick={onSelect}
              className={`${itemClassName(active)} ${focusRing}`}
            >
              {name}
              {active && (
                <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" className="h-4 w-4">
                  <path
                    fillRule="evenodd"
                    d="M16.7 5.3a1 1 0 010 1.4l-8 8a1 1 0 01-1.4 0l-4-4a1 1 0 011.4-1.4L8 12.6l7.3-7.3a1 1 0 011.4 0z"
                    clipRule="evenodd"
                  />
                </svg>
              )}
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

// Desktop: a globe button with the current language, opening the list below it.
// A disclosure (button + list of links), not an ARIA menu: Tab moves through the
// languages, Escape or a click outside closes it.
const LanguageSwitcher = ({ className = '' }) => {
  const { t, locale } = useTranslation()
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)
  const buttonRef = useRef(null)
  const listId = useId()
  const current = languages.find(({ code }) => code === locale) ?? languages[0]

  useEffect(() => {
    if (!open) return undefined
    // A click outside, or tabbing out of the list, closes it
    const onOutside = (e) => {
      if (!rootRef.current?.contains(e.target)) setOpen(false)
    }
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      buttonRef.current?.focus()
    }
    document.addEventListener('pointerdown', onOutside)
    document.addEventListener('focusin', onOutside)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onOutside)
      document.removeEventListener('focusin', onOutside)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((o) => !o)}
        className={`flex h-8 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold tracking-wide text-gray-900 uppercase hover:bg-gray-900/5 dark:text-gray-100 dark:hover:bg-white/10 ${focusRing}`}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          aria-hidden="true"
          className="h-4 w-4"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" />
        </svg>
        {/* The visible code has to be part of the accessible name (WCAG 2.5.3, label in name) */}
        <span className="sr-only">{t('language')}: </span>
        {current.code}
        <svg
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden="true"
          className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`}
        >
          <path
            fillRule="evenodd"
            d="M5.3 7.3a1 1 0 011.4 0L10 10.6l3.3-3.3a1 1 0 111.4 1.4l-4 4a1 1 0 01-1.4 0l-4-4a1 1 0 010-1.4z"
            clipRule="evenodd"
          />
        </svg>
      </button>
      <div
        id={listId}
        hidden={!open}
        className="absolute right-0 z-40 mt-2 w-44 rounded-xl border border-gray-900/10 bg-[#fbf6ec] p-1.5 shadow-lg dark:border-gray-700 dark:bg-gray-800"
      >
        <LanguageLinks
          onSelect={() => setOpen(false)}
          itemClassName={(active) =>
            `flex items-center justify-between rounded-lg px-3 py-2 text-sm ${
              active
                ? 'font-semibold text-rose-900 dark:text-gray-100'
                : 'text-gray-700 hover:bg-gray-900/5 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-white/10 dark:hover:text-white'
            }`
          }
        />
      </div>
    </div>
  )
}

export default LanguageSwitcher
