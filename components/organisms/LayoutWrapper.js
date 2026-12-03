import siteMetadata from '@/data/siteMetadata'
import headerNavLinks from '@/data/headerNavLinks'
import Link from '@/components/atoms/Link'
import SectionContainer from '@/components/atoms/SectionContainer'
import Footer from '@/components/organisms/Footer'
import MobileNav from '@/components/organisms/MobileNav'
import ThemeSwitch from '@/components/molecules/ThemeSwitch'
import LanguageSwitcher from '@/components/molecules/LanguageSwitcher'
import { useTranslation } from '@/lib/i18n'

const LayoutWrapper = ({ children }) => {
  const { t } = useTranslation()
  return (
    <SectionContainer>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-sm focus:bg-white focus:px-4 focus:py-2 focus:text-rose-900"
      >
        {t('skipToContent')}
      </a>
      <div className="flex min-h-screen flex-col justify-between">
        <header className="flex items-center justify-between pt-4 sm:pt-6">
          <div>
            <Link href="/" aria-label={siteMetadata.headerTitle}>
              <div className="flex items-center justify-between text-rose-900 dark:text-gray-100">
                {typeof siteMetadata.headerTitle === 'string' ? (
                  <div className="text-lg font-semibold sm:text-2xl">
                    {siteMetadata.headerTitle}
                  </div>
                ) : (
                  siteMetadata.headerTitle
                )}
              </div>
            </Link>
          </div>
          <div className="flex items-center text-base leading-5">
            <nav aria-label={t('mainNav')} className="hidden sm:block">
              {headerNavLinks.map((link) => (
                <Link
                  key={link.titleKey}
                  href={link.href}
                  className="px-2.5 py-1 text-sm font-medium text-gray-900 hover:text-gray-600 dark:text-gray-100 dark:hover:text-gray-300"
                >
                  {t(link.titleKey)}
                </Link>
              ))}
            </nav>
            {/* On mobile the languages are in the menu (MobileNav) */}
            <LanguageSwitcher className="ml-4 hidden sm:block" />
            <ThemeSwitch />
            <MobileNav />
          </div>
        </header>
        <main id="main-content" className="mb-auto">
          {children}
        </main>
        <Footer />
      </div>
    </SectionContainer>
  )
}

export default LayoutWrapper
