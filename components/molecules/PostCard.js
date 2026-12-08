import Link from '@/components/atoms/Link'
import formatDate from '@/lib/utils/formatDate'
import { useTranslation } from '@/lib/i18n'

// Post preview card used on the home page and in post lists.
// Links prefetch on hover only: a post's data can be 100+ KB and is never cached long.
// `headingLevel` keeps the outline right: h3 under a section h2, h2 under a page h1.
const PostCard = ({ slug, date, title, summary, tags = [], headingLevel = 'h2' }) => {
  const { t, locale } = useTranslation()
  const Heading = headingLevel

  return (
    <article className="flex h-full flex-col rounded-xl border border-gray-900/10 bg-[#fbf6ec]/80 p-5 dark:border-gray-700 dark:bg-gray-800/60">
      <p className="font-mono text-[11px] text-gray-600 dark:text-gray-400">
        <span className="sr-only">{t('publishedOn')} </span>
        <time dateTime={date}>{formatDate(date, locale)}</time>
        {tags[0] && ` · ${tags[0]}`}
      </p>
      <Heading className="mt-2 font-serif text-2xl leading-tight font-semibold">
        <Link
          href={`/blog/${slug}`}
          prefetch={false}
          className="text-gray-900 hover:text-moss-800 dark:text-gray-100 dark:hover:text-moss-300"
        >
          {title}
        </Link>
      </Heading>
      <p className="mt-2 line-clamp-2 text-sm leading-6 text-gray-700 dark:text-gray-300">
        {summary}
      </p>
      <Link
        href={`/blog/${slug}`}
        prefetch={false}
        className="mt-auto pt-3 text-sm font-medium text-gray-900 underline underline-offset-4 hover:text-gray-600 dark:text-gray-100 dark:hover:text-gray-300"
      >
        {t('readMore')}
        <span className="sr-only">: {title}</span>
      </Link>
    </article>
  )
}

export default PostCard
