import { getAllFilesFrontMatter } from '@/lib/mdx'
import siteMetadata from '@/data/siteMetadata'
import ListLayout from '@/components/templates/ListLayout'
import { PageSEO } from '@/components/core/SEO'
import { useTranslation } from '@/lib/i18n'

export const POSTS_PER_PAGE = 5

export async function getStaticProps({ locale }) {
  const posts = await getAllFilesFrontMatter('blog', locale)
  const initialDisplayPosts = posts.slice(0, POSTS_PER_PAGE)
  const pagination = {
    currentPage: 1,
    totalPages: Math.ceil(posts.length / POSTS_PER_PAGE),
  }

  return { props: { initialDisplayPosts, posts, pagination } }
}

export default function Blog({ posts, initialDisplayPosts, pagination }) {
  const { t, locale } = useTranslation()
  return (
    <>
      <PageSEO
        title={`${t('nav.blog')} - ${siteMetadata.author}`}
        description={siteMetadata.descriptions[locale]}
      />
      <ListLayout
        posts={posts}
        initialDisplayPosts={initialDisplayPosts}
        pagination={pagination}
        title={t('allPosts')}
      />
    </>
  )
}
