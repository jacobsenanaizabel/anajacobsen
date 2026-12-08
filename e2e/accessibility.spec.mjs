import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { POST, useDarkTheme } from './helpers.mjs'

// The blog targets WCAG 2.2 AA: axe checks what can be checked automatically
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']
const PAGES = ['/', '/blog', POST, `/pt${POST}`, '/about', '/tags']

for (const theme of ['light', 'dark']) {
  test.describe(`${theme} mode`, () => {
    if (theme === 'dark') test.beforeEach(({ page }) => useDarkTheme(page))

    for (const path of PAGES) {
      test(`${path} has no WCAG violations`, async ({ page }) => {
        await page.goto(path)
        await page.waitForLoadState('networkidle')

        const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze()
        // One line per problem, so the CI log says what to fix and where
        const report = violations.map(
          (v) =>
            `${v.id} (${v.impact}): ${v.help}\n  ${v.nodes.map((n) => n.target.join(' ')).join('\n  ')}`
        )
        expect(report).toEqual([])
      })
    }
  })
}
