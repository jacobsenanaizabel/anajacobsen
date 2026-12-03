import Image from '@/components/atoms/Image'
import Link from '@/components/atoms/Link'
import { useTranslation } from '@/lib/i18n'

const Card = ({ title, description, imgSrc, href }) => {
  const { t } = useTranslation()
  return (
    <div className="md p-4 md:w-1/2" style={{ maxWidth: '544px' }}>
      <div
        className={`${
          imgSrc && 'h-full'
        } overflow-hidden rounded-md border-2 border-gray-200/60 dark:border-gray-700/60`}
      >
        {imgSrc &&
          (href ? (
            <Link href={href} aria-label={t('linkTo', { title })}>
              <Image
                alt={title}
                src={imgSrc}
                className="object-cover object-center md:h-36 lg:h-48"
                width={544}
                height={306}
              />
            </Link>
          ) : (
            <Image
              alt={title}
              src={imgSrc}
              className="object-cover object-center md:h-36 lg:h-48"
              width={544}
              height={306}
            />
          ))}
        <div className="p-6">
          <h2 className="mb-3 font-serif text-2xl leading-8 font-semibold tracking-tight">
            {href ? (
              <Link href={href} aria-label={t('linkTo', { title })}>
                {title}
              </Link>
            ) : (
              title
            )}
          </h2>
          <p className="prose mb-3 max-w-none text-rose-900">{description}</p>
          {href && (
            <Link
              href={href}
              className="text-base leading-6 font-medium text-rose-900 hover:text-rose-600 dark:hover:text-rose-400"
              aria-label={t('linkTo', { title })}
            >
              {t('learnMore')}
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}

export default Card
