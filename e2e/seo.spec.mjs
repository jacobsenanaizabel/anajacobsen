import { expect, test } from '@playwright/test'
import { LOCALES, POST } from './helpers.mjs'

// Head tags do not depend on the viewport
test.beforeEach(async ({ page: _page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'desktop only')
})

test('a post has a canonical URL, Open Graph tags and a description', async ({ page }) => {
  await page.goto(POST)
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    new RegExp(`${POST}$`)
  )
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', /.+/)
  await expect(page.locator('meta[property="og:image"]').first()).toHaveAttribute('content', /.+/)
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /.{20,}/)
})

test('a post links to every language version with hreflang', async ({ page }) => {
  await page.goto(POST)
  for (const locale of [...LOCALES, 'x-default']) {
    await expect(page.locator(`link[rel="alternate"][hreflang="${locale}"]`)).toHaveCount(1)
  }
})

test('robots.txt and the sitemap are served', async ({ request }) => {
  const robots = await request.get('/robots.txt')
  expect(robots.status()).toBe(200)
  expect(await robots.text()).toContain('Sitemap:')

  const sitemap = await request.get('/sitemap.xml')
  expect(sitemap.status()).toBe(200)
  expect(await sitemap.text()).toContain('<urlset')
})
