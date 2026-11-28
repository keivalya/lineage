import { expect, test } from '@playwright/test'

test('river reveals model previews and advances the year', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/')
  await expect(page.getByRole('img', { name: /models in/ })).toBeVisible()
  await page.getByRole('button', { name: /π0.5, 2025/ }).hover()
  await expect(page.getByRole('link', { name: 'Open model' })).toHaveAttribute('href', /\/m\/pi05\//)
  await expect(page.getByRole('img', { name: 'π0.5 architecture preview' })).toBeVisible()
  await page.getByRole('button', { name: /π0.5, 2025/ }).click({ modifiers: ['Shift'] })
  await page.getByRole('button', { name: /π0-FAST, 2025/ }).click({ modifiers: ['Shift'] })
  await expect(page.getByRole('link', { name: 'Compare them' })).toHaveAttribute('href', /m=pi05,pi0-fast/)
  await page.getByRole('button', { name: 'Play from first year' }).click()
  await expect(page.getByRole('img', { name: /models in/ })).toHaveAttribute('aria-label', /models in/)
  expect(errors).toEqual([])
})

test('evolve switches generations and keeps a shareable URL', async ({ page }) => {
  await page.goto('/evolve/pi-family/')
  await expect(page.locator('h1')).toHaveText('π family')
  const shared = page.locator('svg[aria-label*="shared lineage layout"]').first().locator('[data-node-id="vlm"] rect')
  const before = [await shared.getAttribute('x'), await shared.getAttribute('y')]
  await page.getByRole('button', { name: 'π0.5' }).click()
  expect([await shared.getAttribute('x'), await shared.getAttribute('y')]).toEqual(before)
  await expect(page).toHaveURL(/g=pi05/)
  await expect(page.getByRole('link', { name: 'π0.5' })).toHaveAttribute('href', /\/m\/pi05\//)
  await page.keyboard.press('ArrowLeft')
  await expect(page).toHaveURL(/g=pi0-fast/)
})

test('compare reads model ids from the URL', async ({ page }) => {
  await page.goto('/compare/?m=pi0,gr00t-n1')
  await expect(page.locator('h1')).toHaveText('π0 and GR00T N1')
  await expect(page.getByRole('table').first()).toContainText('Action head')
  await expect(page.getByRole('table').nth(1)).toContainText('Training stage')
  await expect(page.getByRole('img', { name: 'π0 architecture' })).toBeVisible()
  const diagrams = page.getByRole('img', { name: /architecture$/ })
  expect(await diagrams.first().getAttribute('viewBox')).toBe(await diagrams.nth(1).getAttribute('viewBox'))
})

test('explore shows shared protocol and design matrix', async ({ page }) => {
  await page.goto('/explore/')
  await expect(page.locator('h1')).toHaveText('Design space')
  await expect(page.getByRole('img', { name: /comparable results/ })).toBeVisible()
  expect(await page.getByRole('img', { name: /comparable results/ }).locator('circle').count()).toBeGreaterThan(0)
  await expect(page.getByRole('table')).toContainText('OpenVLA')
  await page.getByLabel('Horizontal axis').selectOption('params')
  await expect(page).toHaveURL(/x=params/)
  await page.getByLabel('Action head').selectOption('flow-matching')
  await expect(page).toHaveURL(/f=head%3Aflow-matching/)
})
