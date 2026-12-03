import { PageSEO } from '@/components/core/SEO'
import siteMetadata from '@/data/siteMetadata'
import { getAllFilesFrontMatter } from '@/lib/mdx'
import ListLayout from '@/components/templates/ListLayout'
import { POSTS_PER_PAGE } from '../../blog'
import { useTranslation } from '@/lib/i18n'

export async function getStaticPaths({ locales }) {
  const totalPosts = await getAllFilesFrontMatter('blog')
  const totalPages = Math.ceil(totalPosts.length / POSTS_PER_PAGE)
  const paths = locales.flatMap((locale) =>
    Array.from({ length: totalPages }, (_, i) => ({
      params: { page: (i + 1).toString() },
      locale,
    }))
  )

  return {
    paths,
    fallback: false,
  }
}

export async function getStaticProps(context) {
  const {
    params: { page },
    locale,
  } = context
  const posts = await getAllFilesFrontMatter('blog', locale)
  const pageNumber = parseInt(page)
  const initialDisplayPosts = posts.slice(
    POSTS_PER_PAGE * (pageNumber - 1),
    POSTS_PER_PAGE * pageNumber
  )
  const pagination = {
    currentPage: pageNumber,
    totalPages: Math.ceil(posts.length / POSTS_PER_PAGE),
  }

  return {
    props: {
      posts,
      initialDisplayPosts,
      pagination,
    },
  }
}

export default function PostPage({ posts, initialDisplayPosts, pagination }) {
  const { t, locale } = useTranslation()
  return (
    <>
      <PageSEO title={siteMetadata.title} description={siteMetadata.descriptions[locale]} />
      <ListLayout
        posts={posts}
        initialDisplayPosts={initialDisplayPosts}
        pagination={pagination}
        title={t('allPosts')}
      />
    </>
  )
}
