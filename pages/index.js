import Link from '@/components/atoms/Link'
import { PageSEO } from '@/components/core/SEO'
import siteMetadata from '@/data/siteMetadata'
import { getAllFilesFrontMatter } from '@/lib/mdx'
import PostCard from '@/components/molecules/PostCard'
import FeaturedPostCard from '@/components/molecules/FeaturedPostCard'
import Supervisors from '@/components/organisms/Supervisors'

import CatScene, { SCENE_HEIGHT } from '@/components/organisms/CatScene'
import { useTranslation } from '@/lib/i18n'

// The first post is featured; up to this many more go in the grid below it
const MAX_DISPLAY = 3

export async function getStaticProps({ locale }) {
  // `pinned: true` in the front matter keeps a post first on the home page; the rest stay newest first
  const posts = (await getAllFilesFrontMatter('blog', locale)).sort(
    (a, b) => Number(b.pinned === true) - Number(a.pinned === true)
  )

  return { props: { posts } }
}

export default function Home({ posts }) {
  const { t, locale } = useTranslation()
  return (
    <>
      <PageSEO title={siteMetadata.title} description={siteMetadata.descriptions[locale]} />
      {/* Hero: text on top, the cat scene as the full-width ground right below it */}
      <div>
        {/* Above the scene, so the button stays clickable where the sky slides under it */}
        <section className="relative z-10 max-w-2xl pt-10 pb-6 sm:pt-14">
          <p className="font-mono text-[11px] tracking-[0.15em] text-gray-600 uppercase dark:text-gray-400">
            <span className="dark:hidden">{t('home.dawn')}</span>
            <span className="hidden dark:inline">{t('home.night')}</span>
            {' · '}
            {/* By pointer, not screen width: a tablet gets "tap", a narrow laptop window keeps the mouse */}
            <span className="pointer-coarse:hidden">{t('home.hint')}</span>
            <span className="hidden pointer-coarse:inline">{t('home.hintTouch')}</span>
          </p>
          <h1 className="mt-4 font-serif text-5xl leading-[1.05] tracking-tight text-gray-900 sm:text-7xl dark:text-gray-100">
            {t('home.title')}{' '}
            <em className="block text-moss-800 dark:text-moss-300">
              {t('home.titleHighlight')}
              {/* Thin caret sized to the cap height of the serif, slanted like the italic */}
              <span
                aria-hidden="true"
                className="typing-caret ml-[0.12em] inline-block h-[0.68em] w-[0.05em] min-w-0.5 -skew-x-12 bg-current align-baseline"
              />
            </em>
          </h1>
          <p className="mt-6 max-w-md text-base leading-7 text-gray-700 dark:text-gray-300">
            {t('home.intro')}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/blog"
              className="rounded-md bg-rose-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-rose-800 dark:bg-gray-100 dark:text-gray-900 dark:hover:bg-white"
            >
              {t('home.readBlog')}
            </Link>
          </div>
        </section>
        {/* Pulled up by most of its open sky, so the grass starts just below the button */}
        <div style={{ marginTop: `calc(${SCENE_HEIGHT} * -0.3)` }}>
          <CatScene />
        </div>
      </div>
      <section className="pt-16 pb-12" aria-labelledby="latest-posts">
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2
            id="latest-posts"
            className="font-serif text-4xl tracking-tight text-gray-900 sm:text-5xl dark:text-gray-100"
          >
            {t('home.latestPosts')}
          </h2>
          {posts.length > 0 && (
            <Link
              href="/blog"
              className="text-sm font-medium whitespace-nowrap text-gray-900 underline underline-offset-4 hover:text-gray-600 dark:text-gray-100 dark:hover:text-gray-300"
              aria-label={t('allPostsAria')}
            >
              {t('allPostsLink')}
            </Link>
          )}
        </div>
        {!posts.length && <p className="text-gray-700 dark:text-gray-300">{t('noPosts')}</p>}
        {posts[0] && <FeaturedPostCard {...posts[0]} />}
        {posts.length > 1 && (
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {posts.slice(1, 1 + MAX_DISPLAY).map(({ slug, date, title, summary, tags }) => (
              <li key={slug}>
                <PostCard headingLevel="h3" {...{ slug, date, title, summary, tags }} />
              </li>
            ))}
          </ul>
        )}
      </section>
      <Supervisors />
    </>
  )
}
