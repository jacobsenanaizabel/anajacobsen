import { PageSEO } from '@/components/core/SEO'
import siteMetadata from '@/data/siteMetadata'
import { useTranslation } from '@/lib/i18n'

// The About page is intentionally empty: only the header and the footer
// (contact links + name wordmark) are shown.
export default function About() {
  const { t, locale } = useTranslation()

  return (
    <>
      <PageSEO
        title={`${t('nav.about')} - ${siteMetadata.author}`}
        description={siteMetadata.descriptions[locale]}
      />
      <h1 className="sr-only">{t('nav.about')}</h1>
    </>
  )
}
