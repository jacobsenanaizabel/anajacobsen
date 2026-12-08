import Link from '@/components/atoms/Link'
import Image from '@/components/atoms/Image'
import PostArt from '@/components/atoms/PostArt'
import formatDate from '@/lib/utils/formatDate'
import { useTranslation } from '@/lib/i18n'

// The latest post on the home page: full width, with a picture, the whole summary and
// the reading time. The picture is the post's first `images` entry, or a landscape
// generated from its slug (PostArt, posed by `art`). Same palette and type as PostCard.
const FeaturedPostCard = ({
  slug,
  date,
  title,
  summary,
  tags = [],
  images,
  art,
  readingMinutes,
  headingLevel = 'h3',
}) => {
  const { t, locale } = useTranslation()
  const Heading = headingLevel
  const href = `/blog/${slug}`
  const image = Array.isArray(images) ? images[0] : images

  return (
    <article className="grid overflow-hidden rounded-xl border border-gray-900/10 bg-[#fbf6ec]/80 md:grid-cols-5 dark:border-gray-700 dark:bg-gray-800/60">
      {/* The picture is decorative: the title next to it is the link */}
      <div className="relative aspect-[16/10] md:col-span-3 md:aspect-auto md:min-h-72">
        {image ? (
          <Image
            src={image}
            alt=""
            fill
            sizes="(min-width: 1280px) 600px, (min-width: 768px) 60vw, 100vw"
            className="object-cover"
          />
        ) : (
          <PostArt slug={slug} art={art} className="absolute inset-0 h-full w-full" />
        )}
      </div>
      <div className="flex flex-col p-6 md:col-span-2 md:p-8">
        <p className="font-mono text-[11px] text-gray-600 dark:text-gray-400">
          <span className="sr-only">{t('publishedOn')} </span>
          <time dateTime={date}>{formatDate(date, locale)}</time>
          {tags[0] && ` · ${tags[0]}`}
          {readingMinutes && ` · ${t('readingTime', { minutes: readingMinutes })}`}
        </p>
        <Heading className="mt-3 font-serif text-3xl leading-tight font-semibold sm:text-4xl">
          <Link
            href={href}
            prefetch={false}
            className="text-gray-900 hover:text-moss-800 dark:text-gray-100 dark:hover:text-moss-300"
          >
            {title}
          </Link>
        </Heading>
        <p className="mt-4 text-base leading-7 text-gray-700 dark:text-gray-300">{summary}</p>
        <Link
          href={href}
          prefetch={false}
          className="mt-auto pt-6 text-sm font-medium text-gray-900 underline underline-offset-4 hover:text-gray-600 dark:text-gray-100 dark:hover:text-gray-300"
        >
          {t('readMore')}
          <span className="sr-only">: {title}</span>
        </Link>
      </div>
    </article>
  )
}

export default FeaturedPostCard
