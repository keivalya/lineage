import { expect, test } from '@playwright/test'

const models = ['rt-2', 'octo', 'openvla', 'pi0', 'pi0-fast', 'pi05', 'gr00t-n1', 'dreamzero']

for (const id of models) {
  test(`${id} renders the model figures`, async ({ page }, testInfo) => {
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.goto(`/m/${id}/`)
    await expect(page.locator('h1')).toHaveCount(1)
    for (const figure of ['architecture', 'io', 'training', 'mixture', 'lineage']) {
      await expect(page.locator(`#${figure}`)).toBeVisible()
    }
    await expect(page.locator('#sources')).toBeVisible()
    expect(await page.locator('body').evaluate((el) => (el as HTMLElement).innerText.includes('§'))).toBe(false)
    await page.screenshot({ path: `screenshots/${id}-${testInfo.project.name}.png`, fullPage: true })
    expect(errors).toEqual([])
  })
}

test('Spotlight finds a model and restores focus', async ({ page }) => {
  await page.goto('/m/pi05/')
  const pill = page.getByRole('button', { name: /Search/ })
  await pill.click()
  const search = page.getByRole('combobox')
  await search.fill('pi zero point five')
  await expect(page.getByRole('option').first()).toContainText('π0.5')
  await page.keyboard.press('Escape')
  await expect(pill).toBeFocused()
})

test('fact tooltips link to papers without section symbols', async ({ page }) => {
  await page.goto('/m/pi05/')
  await page.locator('dl').first().getByText('3.3B').first().focus()
  const tooltip = page.getByRole('tooltip').first()
  await expect(tooltip).toBeVisible()
  await expect(tooltip).not.toContainText('§')
  expect(await tooltip.locator('a[href^="http"]').count()).toBeGreaterThan(0)
})
