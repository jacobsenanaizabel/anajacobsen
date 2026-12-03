import fs from 'fs'
import PageTitle from '@/components/atoms/PageTitle'
import generateRss from '@/lib/generate-rss'
import { useTranslation } from '@/lib/i18n'
import { MDXLayoutRenderer } from '@/components/core/MDXComponents'
import { formatSlug, getAllFilesFrontMatter, getFileBySlug, getFiles } from '@/lib/mdx'

const DEFAULT_LAYOUT = 'PostLayout'

export async function getStaticPaths({ locales }) {
  const posts = getFiles('blog')
  return {
    paths: locales.flatMap((locale) =>
      posts.map((p) => ({
        params: {
          slug: formatSlug(p).split('/'),
        },
        locale,
      }))
    ),
    fallback: false,
  }
}

export async function getStaticProps({ params, locale }) {
  const allPosts = await getAllFilesFrontMatter('blog', locale)
  const postIndex = allPosts.findIndex((post) => formatSlug(post.slug) === params.slug.join('/'))
  const prev = allPosts[postIndex + 1] || null
  const next = allPosts[postIndex - 1] || null
  const post = await getFileBySlug('blog', params.slug.join('/'), locale)
  const authorList = post.frontMatter.authors || ['default']
  const authorPromise = authorList.map(async (author) => {
    const authorResults = await getFileBySlug('authors', [author])
    return authorResults.frontMatter
  })
  const authorDetails = await Promise.all(authorPromise)

  // rss
  if (allPosts.length > 0) {
    const rss = generateRss(allPosts)
    fs.writeFileSync('./public/feed.xml', rss)
  }

  return { props: { post, authorDetails, prev, next } }
}

export default function Blog({ post, authorDetails, prev, next }) {
  const { t } = useTranslation()
  const { mdxSource, toc, frontMatter } = post

  return (
    <>
      {frontMatter.isFallback && (
        <p className="mx-auto mt-4 max-w-3xl rounded-sm bg-primary-50 px-4 py-2 text-center text-sm text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200">
          {t('post.fallbackNotice')}
        </p>
      )}
      {frontMatter.draft !== true ? (
        <MDXLayoutRenderer
          layout={frontMatter.layout || DEFAULT_LAYOUT}
          toc={toc}
          mdxSource={mdxSource}
          frontMatter={frontMatter}
          authorDetails={authorDetails}
          prev={prev}
          next={next}
        />
      ) : (
        <div className="mt-24 text-center">
          <PageTitle>
            {t('underConstruction')}{' '}
            <span role="img" aria-label={t('roadworkAlt')}>
              🚧
            </span>
          </PageTitle>
        </div>
      )}
    </>
  )
}
