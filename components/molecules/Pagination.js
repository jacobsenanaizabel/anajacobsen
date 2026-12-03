import Link from '@/components/atoms/Link'
import { useTranslation } from '@/lib/i18n'

export default function Pagination({ totalPages, currentPage }) {
  const { t } = useTranslation()
  const prevPage = parseInt(currentPage) - 1 > 0
  const nextPage = parseInt(currentPage) + 1 <= parseInt(totalPages)

  return (
    <div className="space-y-2 pt-6 pb-8 md:space-y-5">
      <nav aria-label={t('pagination')} className="flex justify-between">
        {!prevPage && (
          <span aria-disabled="true" className="cursor-auto opacity-50">
            {t('previous')}
          </span>
        )}
        {prevPage && (
          <Link
            rel="prev"
            className="rounded-sm"
            href={currentPage - 1 === 1 ? `/blog/` : `/blog/page/${currentPage - 1}`}
          >
            {t('previous')}
          </Link>
        )}
        <span>{t('pageOf', { current: currentPage, total: totalPages })}</span>
        {!nextPage && (
          <span aria-disabled="true" className="cursor-auto opacity-50">
            {t('next')}
          </span>
        )}
        {nextPage && (
          <Link rel="next" className="rounded-sm" href={`/blog/page/${currentPage + 1}`}>
            {t('next')}
          </Link>
        )}
      </nav>
    </div>
  )
}
