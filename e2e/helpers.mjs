// A post that exists in every language: English plus a Portuguese translation
export const POST = '/blog/hi-stranger'

export const LOCALES = ['en', 'es', 'pt', 'it']

export const isMobile = (testInfo) => testInfo.project.name === 'mobile'

/** Start the page in dark mode, the way next-themes stores the choice. */
export async function useDarkTheme(page) {
  await page.addInitScript(() => window.localStorage.setItem('theme', 'dark'))
}
