import siteMetadata from '@/data/siteMetadata'
import projectsData from '@/data/projectsData'
import Card from '@/components/molecules/Card'
import { PageSEO } from '@/components/core/SEO'
import { useTranslation } from '@/lib/i18n'

export default function Projects() {
  const { t, locale } = useTranslation()
  return (
    <>
      <PageSEO
        title={`${t('nav.projects')} - ${siteMetadata.author}`}
        description={siteMetadata.descriptions[locale]}
      />
      <div className="divide-y divide-gray-200 dark:divide-gray-700">
        <div className="space-y-2 pt-6 pb-8 md:space-y-5">
          <h1 className="font-serif text-3xl leading-9 font-normal tracking-tight text-gray-900 sm:text-4xl sm:leading-10 md:text-6xl md:leading-14 dark:text-gray-100">
            {t('nav.projects')}
          </h1>
          <p className="text-lg leading-7 text-gray-800 dark:text-gray-400">
            {t('projects.description')}
          </p>
        </div>
        <div className="container py-12">
          {projectsData.length === 0 ? (
            <p className="text-gray-600 dark:text-gray-400">{t('projects.empty')}</p>
          ) : (
            <div className="-m-4 flex flex-wrap">
              {projectsData.map((d) => (
                <Card
                  key={d.title}
                  title={d.title}
                  description={d.description}
                  imgSrc={d.imgSrc}
                  href={d.href}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  )
}
