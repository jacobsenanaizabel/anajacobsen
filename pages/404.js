import Link from '@/components/atoms/Link'
import { PageSEO } from '@/components/core/SEO'
import siteMetadata from '@/data/siteMetadata'
import { useTranslation } from '@/lib/i18n'

export default function FourZeroFour() {
  const { t } = useTranslation()
  return (
    <>
      <PageSEO title={`${t('notFound.title')} - ${siteMetadata.title}`} />
      <div className="flex flex-col items-start justify-start md:mt-24 md:flex-row md:items-center md:justify-center md:space-x-6">
        <div className="space-x-2 pt-6 pb-8 md:space-y-5">
          <h1 className="font-serif text-6xl leading-9 font-normal tracking-tight text-gray-900 md:border-r-2 md:px-6 md:text-8xl md:leading-14 dark:text-gray-100">
            404
          </h1>
        </div>
        <div className="max-w-md">
          <p className="mb-4 text-xl leading-normal font-bold md:text-2xl">{t('notFound.line1')}</p>
          <p className="mb-8">{t('notFound.line2')}</p>
          <Link
            href="/"
            className="inline-block rounded-lg border border-transparent bg-rose-900 px-4 py-2 text-sm leading-5 font-medium text-white shadow-xs transition-colors duration-150 hover:bg-rose-800"
          >
            {t('notFound.home')}
          </Link>
        </div>
      </div>
    </>
  )
}
