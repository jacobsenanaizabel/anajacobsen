import { useRef, useState } from 'react'

import siteMetadata from '@/data/siteMetadata'
import { useTranslation } from '@/lib/i18n'

const NewsletterForm = ({ title }) => {
  const { t } = useTranslation()
  title = title || t('newsletter.title')
  const inputEl = useRef(null)
  const [error, setError] = useState(false)
  const [message, setMessage] = useState('')
  const [subscribed, setSubscribed] = useState(false)

  const subscribe = async (e) => {
    e.preventDefault()

    const res = await fetch(`/api/${siteMetadata.newsletter.provider}`, {
      body: JSON.stringify({
        email: inputEl.current.value,
      }),
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'POST',
    })

    const { error } = await res.json()
    if (error) {
      setError(true)
      setMessage(t('newsletter.invalid'))
      return
    }

    inputEl.current.value = ''
    setError(false)
    setSubscribed(true)
    setMessage(t('newsletter.success'))
  }

  return (
    <div>
      <div className="pb-1 text-lg font-semibold text-gray-800 dark:text-gray-100">{title}</div>
      <form className="flex flex-col sm:flex-row" onSubmit={subscribe}>
        <div>
          <label className="sr-only" htmlFor="email-input">
            {t('newsletter.emailLabel')}
          </label>
          <input
            autoComplete="email"
            className="w-72 rounded-md px-4 focus:border-transparent focus:ring-2 focus:ring-primary-600 focus:outline-hidden dark:bg-black"
            id="email-input"
            name="email"
            placeholder={
              subscribed ? t('newsletter.subscribedPlaceholder') : t('newsletter.placeholder')
            }
            ref={inputEl}
            required
            type="email"
            disabled={subscribed}
          />
        </div>
        <div className="mt-2 flex w-full rounded-md shadow-xs sm:mt-0 sm:ml-3">
          <button
            className={`w-full rounded-md bg-zinc-500 px-4 py-2 font-medium text-white sm:py-0 ${
              subscribed ? 'cursor-default' : 'hover:bg-primary-700 dark:hover:bg-primary-400'
            } focus:ring-2 focus:ring-primary-600 focus:ring-offset-2 focus:outline-hidden dark:ring-offset-black`}
            type="submit"
            disabled={subscribed}
          >
            {subscribed ? t('newsletter.thanks') : t('newsletter.signUp')}
          </button>
        </div>
      </form>
      {error && (
        <div className="w-72 pt-2 text-sm text-red-500 sm:w-96 dark:text-red-400">{message}</div>
      )}
    </div>
  )
}

export default NewsletterForm

export const BlogNewsletterForm = ({ title }) => (
  <div className="flex items-center justify-center">
    <div className="bg-gray-100 p-6 sm:px-14 sm:py-8 dark:bg-gray-800">
      <NewsletterForm title={title} />
    </div>
  </div>
)
