import { useRouter } from 'next/router'
import { languages, useTranslation } from '@/lib/i18n'

const LanguageSwitcher = ({ className = '' }) => {
  const router = useRouter()
  const { t } = useTranslation()

  const onChange = (e) => {
    // English is the default; another language only when the reader picks it
    void router.push(router.asPath, router.asPath, { locale: e.target.value, scroll: false })
  }

  return (
    <label className={`flex items-center ${className}`}>
      <span className="sr-only">{t('language')}</span>
      <select
        value={router.locale}
        onChange={onChange}
        className="cursor-pointer rounded-sm border border-rose-900/30 bg-transparent py-1 pr-7 pl-2 text-sm text-rose-900 focus-visible:ring-2 focus-visible:ring-rose-900 focus-visible:outline-hidden dark:border-gray-600 dark:text-gray-100 dark:focus-visible:ring-rose-400 [&>option]:text-gray-900"
      >
        {languages.map(({ code, name }) => (
          <option key={code} value={code} lang={code}>
            {name}
          </option>
        ))}
      </select>
    </label>
  )
}

export default LanguageSwitcher
