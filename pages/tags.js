import Link from '@/components/atoms/Link'
import { PageSEO } from '@/components/core/SEO'
import Tag from '@/components/atoms/Tag'
import siteMetadata from '@/data/siteMetadata'
import { getAllTags } from '@/lib/tags'
import kebabCase from '@/lib/utils/kebabCase'
import { useTranslation } from '@/lib/i18n'

export async function getStaticProps({ locale }) {
  const tags = await getAllTags('blog', locale)

  return { props: { tags } }
}

export default function Tags({ tags }) {
  const { t } = useTranslation()
  const sortedTags = Object.keys(tags).sort((a, b) => tags[b] - tags[a])
  return (
    <>
      <PageSEO
        title={`${t('nav.tags')} - ${siteMetadata.author}`}
        description={t('tagsDescription')}
      />
      <div className="flex flex-col items-start justify-start divide-y divide-gray-200 md:mt-24 md:flex-row md:items-center md:justify-center md:space-x-6 md:divide-y-0 dark:divide-gray-700">
        <div className="space-x-2 pt-6 pb-8 md:space-y-5">
          <h1 className="font-serif text-3xl leading-9 font-normal tracking-tight text-gray-900 sm:text-4xl sm:leading-10 md:border-r-2 md:px-6 md:text-6xl md:leading-14 dark:text-gray-100">
            {t('nav.tags')}
          </h1>
        </div>
        <div className="flex max-w-lg flex-wrap">
          {Object.keys(tags).length === 0 && t('noTags')}
          {sortedTags.map((tg) => {
            return (
              <div key={tg} className="mt-2 mr-5 mb-2">
                <Tag text={tg} />
                <Link
                  href={`/tags/${kebabCase(tg)}`}
                  className="-ml-2 text-sm font-semibold text-gray-800 uppercase dark:text-gray-300"
                >
                  {` (${tags[tg]})`}
                </Link>
              </div>
            )
          })}
        </div>
      </div>
    </>
  )
}
