import { useRouter } from 'next/router'
import { languages, useTranslation } from '@/lib/i18n'

const LanguageSwitcher = ({ className = '' }) => {
  const router = useRouter()
  const { t } = useTranslation()

  const changeLocale = (locale) => {
    if (locale === router.locale) return
    // English is the default; another language only when the reader picks it
    void router.push(router.asPath, router.asPath, { locale, scroll: false })
  }

  return (
    <fieldset
      className={`flex items-center gap-0.5 rounded-full bg-white/80 p-1 shadow-xs dark:bg-gray-800 ${className}`}
    >
      <legend className="sr-only">{t('language')}</legend>
      {languages.map(({ code, name }) => {
        const active = code === router.locale
        return (
          <button
            key={code}
            type="button"
            lang={code}
            title={name}
            aria-label={name}
            aria-pressed={active}
            onClick={() => changeLocale(code)}
            className={`flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-semibold tracking-wide uppercase transition-colors focus-visible:ring-2 focus-visible:ring-gray-900 focus-visible:outline-hidden dark:focus-visible:ring-gray-100 ${
              active
                ? 'bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900'
                : 'text-gray-700 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white'
            }`}
          >
            {code}
          </button>
        )
      })}
    </fieldset>
  )
}

export default LanguageSwitcher
