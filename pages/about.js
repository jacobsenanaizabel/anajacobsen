import { PageSEO } from '@/components/core/SEO'
import siteMetadata from '@/data/siteMetadata'
import { useTranslation } from '@/lib/i18n'

// One left-aligned column, lined up with the header and the home page intro. The text
// lives in data/locales/*.json (about.*), so each language has its own version.
const sections = ['offKeyboard', 'site']

export default function About() {
  const { t } = useTranslation()
  const { email } = siteMetadata
  const [beforeEmail, afterEmail] = t('about.sayHi.body').split('{email}')

  return (
    <>
      <PageSEO
        title={`${t('nav.about')} - ${siteMetadata.author}`}
        description={t('about.intro')}
      />
      <article className="max-w-2xl pt-10 pb-16 sm:pt-14">
        <p className="font-mono text-[11px] tracking-[0.15em] text-gray-600 uppercase dark:text-gray-400">
          {t('nav.about')}
        </p>
        <h1 className="mt-4 font-serif text-4xl leading-tight tracking-tight text-gray-900 sm:text-6xl dark:text-gray-100">
          {t('about.hello')}{' '}
          <span aria-hidden="true" className="inline-block">
            👋
          </span>
        </h1>
        <p className="mt-6 text-lg leading-8 text-gray-700 dark:text-gray-300">
          {t('about.intro')}
        </p>

        {sections.map((key) => (
          <section key={key} className="mt-12">
            <h2 className="font-serif text-2xl text-moss-800 dark:text-moss-300">
              {t(`about.${key}.title`)}
            </h2>
            <p className="mt-3 text-base leading-7 text-gray-700 dark:text-gray-300">
              {t(`about.${key}.body`)}
            </p>
          </section>
        ))}

        <section className="mt-12">
          <h2 className="font-serif text-2xl text-moss-800 dark:text-moss-300">
            {t('about.sayHi.title')}
          </h2>
          <p className="mt-3 text-base leading-7 text-gray-700 dark:text-gray-300">
            {beforeEmail}
            <a
              href={`mailto:${email}`}
              className="font-medium text-rose-900 underline underline-offset-4 hover:text-rose-800 dark:text-gray-100 dark:hover:text-white"
            >
              {email}
            </a>
            {afterEmail}
          </p>
        </section>
      </article>
    </>
  )
}
