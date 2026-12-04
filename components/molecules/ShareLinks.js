import { useState } from 'react'
import siteMetadata from '@/data/siteMetadata'
import { useTranslation } from '@/lib/i18n'

// Share a post on Twitter (X) or Instagram, in the reader's locale.
// Instagram has no share URL for the web, so that button opens the device's share sheet
// (where Instagram shows up on phones) and falls back to copying the link.
export default function ShareLinks({ slug, title }) {
  const { t, locale } = useTranslation()
  const [copied, setCopied] = useState(false)
  const prefix = locale === 'en' ? '' : `/${locale}`
  const url = `${siteMetadata.siteUrl}${prefix}/blog/${slug}`
  const tweetUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
    title
  )}&url=${encodeURIComponent(url)}`

  const shareOnInstagram = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title, url })
        return
      } catch (error) {
        // Closing the share sheet is not an error worth copying the link for
        if (error.name === 'AbortError') return
      }
    }
    await navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2500)
  }

  return (
    <div className="pt-6 pb-6 text-sm text-gray-700 dark:text-gray-300">
      <a
        href={tweetUrl}
        target="_blank"
        rel="noopener noreferrer nofollow"
        className="hover:text-primary-700 dark:hover:text-primary-400"
      >
        {t('shareOnTwitter')}
      </a>
      {` • `}
      <button
        type="button"
        onClick={shareOnInstagram}
        className="cursor-pointer hover:text-primary-700 dark:hover:text-primary-400"
      >
        {t('shareOnInstagram')}
      </button>
      <span role="status" className="ml-2 text-moss-800 dark:text-moss-300">
        {copied && t('linkCopied')}
      </span>
    </div>
  )
}
