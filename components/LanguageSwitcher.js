import { useRouter } from 'next/router'
import Link from '@/components/Link'
import { languages, useTranslation } from '@/lib/i18n'

const LanguageSwitcher = ({ className = '', onNavigate }) => {
  const router = useRouter()
  const { t } = useTranslation()

  return (
    <ul aria-label={t('language')} className={`flex items-center gap-2 ${className}`}>
      {languages.map(({ code, name }) => {
        const current = router.locale === code
        return (
          <li key={code}>
            <Link
              href={router.asPath}
              locale={code}
              lang={code}
              hrefLang={code}
              aria-current={current ? 'true' : undefined}
              onClick={onNavigate}
              className={`rounded-sm px-1 text-sm focus-visible:ring-2 focus-visible:ring-rose-900 focus-visible:outline-hidden dark:focus-visible:ring-rose-400 ${
                current
                  ? 'font-bold text-rose-900 underline dark:text-gray-100'
                  : 'text-gray-800 hover:text-rose-600 dark:text-gray-400 dark:hover:text-rose-400'
              }`}
            >
              {name}
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

export default LanguageSwitcher
