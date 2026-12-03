import siteMetadata from '@/data/siteMetadata'
import { useTranslation } from '@/lib/i18n'

// Letters of the wordmark drawn solid; the rest is drawn as an outline.
const SOLID_LETTERS = 7

const links = [
  { label: 'Mail', href: siteMetadata.email && `mailto:${siteMetadata.email}` },
  { label: 'GitHub', href: siteMetadata.github },
  { label: 'LinkedIn', href: siteMetadata.linkedin },
].filter(({ href }) => href)

export default function Footer() {
  const { t } = useTranslation()
  const name = siteMetadata.author.toLowerCase()

  // Same red as the header title (rose-900, light gray in dark mode)
  return (
    <footer className="@container mt-24 overflow-hidden text-rose-900 dark:text-gray-100">
      <nav aria-label={t('footer.social')} className="flex flex-wrap gap-x-4 gap-y-2 text-xs">
        {links.map(({ label, href }) => (
          <a
            key={label}
            href={href}
            {...(href.startsWith('mailto:')
              ? {}
              : { target: '_blank', rel: 'noopener noreferrer' })}
            className="underline underline-offset-2 hover:text-rose-600 dark:hover:text-rose-300"
          >
            {label}
          </a>
        ))}
      </nav>
      {/* The wordmark is split in two spans (solid + outline), which a screen reader would
          read as "ana jac" "obsen". aria-label is not reliable on a <p>, so the name is
          given as hidden text and the visible pieces are hidden from assistive tech. */}
      <p className="mt-6 pb-[0.22em] font-serif text-[16.5cqw] leading-[0.9] tracking-tight whitespace-nowrap select-none">
        <span className="sr-only">{siteMetadata.author}</span>
        <span aria-hidden="true">{name.slice(0, SOLID_LETTERS)}</span>
        <span
          aria-hidden="true"
          className="[-webkit-text-fill-color:transparent] [-webkit-text-stroke:1px_currentColor]"
        >
          {name.slice(SOLID_LETTERS)}
        </span>
      </p>
    </footer>
  )
}
