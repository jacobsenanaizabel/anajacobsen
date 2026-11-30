import { useEffect, useRef, useState } from 'react'
import Link from './Link'
import headerNavLinks from '@/data/headerNavLinks'
import LanguageSwitcher from './LanguageSwitcher'
import { useTranslation } from '@/lib/i18n'

const FOCUSABLE = 'a[href], button:not([disabled])'

const MobileNav = () => {
  const { t } = useTranslation()
  const [navShow, setNavShow] = useState(false)
  const toggleRef = useRef(null)
  const menuRef = useRef(null)

  const closeNav = () => {
    setNavShow(false)
    toggleRef.current?.focus()
  }

  useEffect(() => {
    document.body.style.overflow = navShow ? 'hidden' : 'auto'
    if (!navShow) return undefined

    menuRef.current?.querySelector(FOCUSABLE)?.focus()

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        closeNav()
        return
      }
      if (e.key !== 'Tab') return
      const items = menuRef.current.querySelectorAll(FOCUSABLE)
      const first = items[0]
      const last = items[items.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [navShow])

  return (
    <div className="sm:hidden">
      <button
        ref={toggleRef}
        type="button"
        className="mr-1 ml-1 h-8 w-8 rounded-sm py-1"
        aria-label={t('openMenu')}
        aria-expanded={navShow}
        aria-controls="mobile-menu"
        onClick={() => setNavShow(true)}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden="true"
          className="text-gray-900 dark:text-gray-100"
        >
          <path
            fillRule="evenodd"
            d="M3 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM3 10a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM3 15a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z"
            clipRule="evenodd"
          />
        </svg>
      </button>
      <div
        id="mobile-menu"
        ref={menuRef}
        className={`fixed top-0 left-0 z-10 h-full w-full bg-gray-200 duration-300 ease-in-out dark:bg-gray-800 ${
          navShow ? 'visible translate-x-0' : 'invisible translate-x-full'
        }`}
      >
        <div className="flex justify-end">
          <button
            type="button"
            className="mt-11 mr-5 h-8 w-8 rounded-sm"
            aria-label={t('closeMenu')}
            onClick={closeNav}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 20 20"
              fill="currentColor"
              aria-hidden="true"
              className="text-gray-900 dark:text-gray-100"
            >
              <path
                fillRule="evenodd"
                d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        </div>
        <nav aria-label={t('mobileNav')} className="fixed mt-8 h-full">
          {headerNavLinks.map((link) => (
            <div key={link.titleKey} className="px-12 py-4">
              <Link
                href={link.href}
                className="text-2xl font-bold tracking-widest text-gray-900 dark:text-gray-100"
                onClick={() => setNavShow(false)}
              >
                {t(link.titleKey)}
              </Link>
            </div>
          ))}
          <LanguageSwitcher className="flex-wrap px-12 py-4" onNavigate={() => setNavShow(false)} />
        </nav>
      </div>
    </div>
  )
}

export default MobileNav
