import { expect, test } from '@playwright/test'

test('river reveals model previews and advances the year', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/')
  await expect(page.getByRole('img', { name: /models in/ })).toBeVisible()
  await page.getByRole('button', { name: /π0.5, 2025/ }).click()
  await expect(page.getByRole('link', { name: 'Open model' })).toHaveAttribute('href', /\/m\/pi05\//)
  await page.getByRole('button', { name: 'Play from first year' }).click()
  await expect(page.getByRole('img', { name: /models in/ })).toHaveAttribute('aria-label', /models in/)
  expect(errors).toEqual([])
})

test('evolve switches generations and keeps a shareable URL', async ({ page }) => {
  await page.goto('/evolve/pi-family/')
  await expect(page.locator('h1')).toHaveText('π family')
  await page.getByRole('button', { name: 'π0.5' }).click()
  await expect(page).toHaveURL(/g=pi05/)
  await expect(page.getByRole('link', { name: 'π0.5' })).toHaveAttribute('href', /\/m\/pi05\//)
})

test('compare reads model ids from the URL', async ({ page }) => {
  await page.goto('/compare/?m=pi0,gr00t-n1')
  await expect(page.locator('h1')).toHaveText('π0 and GR00T N1')
  await expect(page.getByRole('table')).toContainText('Action head')
  await expect(page.getByRole('img', { name: 'π0 architecture' })).toBeVisible()
})

test('explore shows shared protocol and design matrix', async ({ page }) => {
  await page.goto('/explore/')
  await expect(page.locator('h1')).toHaveText('Design space')
  await expect(page.getByRole('img', { name: /comparable results/ })).toBeVisible()
  await expect(page.getByRole('table')).toContainText('OpenVLA')
})
