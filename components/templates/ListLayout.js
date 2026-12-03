import { useState } from 'react'
import Pagination from '@/components/molecules/Pagination'
import PostCard from '@/components/molecules/PostCard'
import { useTranslation } from '@/lib/i18n'

export default function ListLayout({ posts, title, initialDisplayPosts = [], pagination }) {
  const { t } = useTranslation()
  const [searchValue, setSearchValue] = useState('')
  const filteredBlogPosts = posts.filter((frontMatter) => {
    const searchContent = frontMatter.title + frontMatter.summary + frontMatter.tags.join(' ')
    return searchContent.toLowerCase().includes(searchValue.toLowerCase())
  })

  // If initialDisplayPosts exist, display it if no searchValue is specified
  const displayPosts =
    initialDisplayPosts.length > 0 && !searchValue ? initialDisplayPosts : filteredBlogPosts

  return (
    <>
      <div className="pt-10 pb-12 sm:pt-14">
        <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <h1 className="font-serif text-4xl tracking-tight text-gray-900 sm:text-5xl dark:text-gray-100">
            {title}
          </h1>
          <div className="relative w-full sm:max-w-xs">
            <input
              aria-label={t('searchArticles')}
              type="text"
              onChange={(e) => setSearchValue(e.target.value)}
              placeholder={t('searchArticles')}
              className="block w-full rounded-xl border border-gray-900/10 bg-[#fbf6ec]/80 py-2 pr-10 pl-4 text-sm text-gray-900 placeholder:text-gray-500 focus:border-gray-900/40 focus:ring-gray-900/20 dark:border-gray-700 dark:bg-gray-800/60 dark:text-gray-100 dark:placeholder:text-gray-400"
            />
            <svg
              className="absolute top-2.5 right-3 h-5 w-5 text-gray-500 dark:text-gray-400"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </div>
        </div>
        {!filteredBlogPosts.length && (
          <p className="text-gray-700 dark:text-gray-300">{t('noPosts')}</p>
        )}
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {displayPosts.map((frontMatter) => (
            <li key={frontMatter.slug}>
              <PostCard {...frontMatter} />
            </li>
          ))}
        </ul>
      </div>
      {pagination && pagination.totalPages > 1 && !searchValue && (
        <Pagination currentPage={pagination.currentPage} totalPages={pagination.totalPages} />
      )}
    </>
  )
}
