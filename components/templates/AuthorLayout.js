import SocialIcon from '@/components/atoms/social-icons'
import Image from '@/components/atoms/Image'
import { PageSEO } from '@/components/core/SEO'
import { useTranslation } from '@/lib/i18n'

export default function AuthorLayout({ children, frontMatter }) {
  const { t } = useTranslation()
  const { name, avatar, occupation, company, email, twitter, linkedin, github } = frontMatter

  return (
    <>
      <PageSEO title={`${t('nav.about')} - ${name}`} description={t('about.seo', { name })} />
      <div className="divide-y divide-gray-200 dark:divide-gray-700">
        <div className="space-y-2 pt-6 pb-8 md:space-y-5">
          <h1 className="font-serif text-3xl leading-9 font-normal tracking-tight text-gray-900 sm:text-4xl sm:leading-10 md:text-6xl md:leading-14 dark:text-gray-100">
            {t('nav.about')}
          </h1>
        </div>
        <div className="items-start space-y-2 xl:grid xl:grid-cols-3 xl:space-y-0 xl:gap-x-8">
          <div className="flex flex-col items-center pt-8">
            <Image
              src={avatar}
              alt={t('avatar')}
              width={192}
              height={192}
              className="h-48 w-48 rounded-full"
            />
            <h2 className="pt-4 pb-2 font-serif text-2xl leading-8 font-semibold tracking-tight">
              {name}
            </h2>
            <div className="text-gray-800 dark:text-gray-400">{occupation}</div>
            <div className="text-gray-800 dark:text-gray-400">{company}</div>
            <div className="flex space-x-3 pt-6">
              <SocialIcon kind="mail" href={`mailto:${email}`} />
              <SocialIcon kind="github" href={github} />
              <SocialIcon kind="linkedin" href={linkedin} />
              <SocialIcon kind="twitter" href={twitter} />
            </div>
          </div>
          <div className="prose max-w-none pt-8 pb-8 xl:col-span-2 dark:prose-dark">{children}</div>
        </div>
      </div>
    </>
  )
}
