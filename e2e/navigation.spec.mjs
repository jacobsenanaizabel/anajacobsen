import { expect, test } from '@playwright/test'
import { isMobile, POST } from './helpers.mjs'

test('the home page loads in English', async ({ page }) => {
  const response = await page.goto('/')
  expect(response.status()).toBe(200)
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page).toHaveTitle(/Ana Jacobsen/)
})

test('the header menu opens the blog', async ({ page }, testInfo) => {
  await page.goto('/')
  if (isMobile(testInfo)) {
    await page.getByRole('button', { name: 'Open menu' }).click()
    await page
      .getByRole('navigation', { name: /mobile/i })
      .getByRole('link', { name: 'Blog' })
      .click()
  } else {
    await page.getByRole('navigation').first().getByRole('link', { name: 'Blog' }).click()
  }
  await expect(page).toHaveURL(/\/blog$/)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
})

test('switching to Portuguese keeps the reader on the same post', async ({ page }, testInfo) => {
  await page.goto(POST)
  if (isMobile(testInfo)) {
    await page.getByRole('button', { name: 'Open menu' }).click()
  } else {
    await page.getByRole('button', { name: /^Language:/ }).click()
  }
  await page.getByRole('link', { name: 'Português' }).click()

  await expect(page).toHaveURL(new RegExp(`/pt${POST}$`))
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt')
})

test('the dark mode choice survives a reload', async ({ page }) => {
  await page.goto('/')
  const html = page.locator('html')
  const wasDark = ((await html.getAttribute('class')) ?? '').includes('dark')

  await page.getByRole('button', { name: 'Toggle Dark Mode' }).click()
  const flipped = wasDark ? expect(html).not.toHaveClass(/dark/) : expect(html).toHaveClass(/dark/)
  await flipped

  await page.reload()
  if (wasDark) await expect(html).not.toHaveClass(/dark/)
  else await expect(html).toHaveClass(/dark/)
})

test('a missing page answers 404, not 500', async ({ page }) => {
  const response = await page.goto('/this-page-does-not-exist')
  expect(response.status()).toBe(404)
})
