import siteMetadata from '@/data/siteMetadata'
import headerNavLinks from '@/data/headerNavLinks'
import Logo from '@/data/logo.svg'
import Link from './Link'
import SectionContainer from './SectionContainer'
import Footer from './Footer'
import MobileNav from './MobileNav'
import ThemeSwitch from './ThemeSwitch'
import LanguageSwitcher from './LanguageSwitcher'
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
      <div className="flex h-screen flex-col justify-between">
        <header className="flex items-center justify-between">
          <div>
            <Link href="/" aria-label={siteMetadata.headerTitle}>
              <div className="flex items-center justify-between text-rose-900 dark:text-gray-100">
                <div className="mr-3" aria-hidden="true">
                  <Logo />
                </div>
                {typeof siteMetadata.headerTitle === 'string' ? (
                  <div className="hidden h-6 text-2xl font-semibold sm:block">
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
                  className="p-1 font-medium text-rose-900 sm:p-4 dark:text-gray-100"
                >
                  {t(link.titleKey)}
                </Link>
              ))}
            </nav>
            <LanguageSwitcher className="ml-2 hidden sm:flex" />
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
