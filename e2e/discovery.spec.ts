import { expect, test } from '@playwright/test'

test('search filters combine, clear, and preserve keyboard access', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  const input = page.getByRole('combobox', { name: 'Search models, methods, and facts' })
  await expect(input).toBeFocused()
  await page.getByRole('button', { name: 'Filters', exact: true }).click()
  await page.getByLabel('Organization', { exact: true }).selectOption('physical-intelligence')
  await page.getByLabel('Year', { exact: true }).selectOption('2025')
  await expect(page.getByRole('listbox').getByRole('option', { name: /π0.5/ }).first()).toBeVisible()
  await expect(page.getByRole('listbox').getByRole('option', { name: /OpenVLA/ })).toHaveCount(0)
  await page.getByRole('button', { name: 'Clear filters' }).click()
  await expect(page.getByLabel('Year', { exact: true })).toHaveValue('')
  await input.fill('OpenVLA')
  await input.press('ArrowDown')
  const active = await input.getAttribute('aria-activedescendant')
  await expect(page.locator(`#${active}`)).toHaveAttribute('aria-selected', 'true')
  await input.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('model pages expose architecture and primary sources before detailed figures', async ({ page }) => {
  await page.goto('/m/pi05/')
  const nav = page.getByRole('navigation', { name: 'Model sections' })
  await expect(nav.getByRole('link', { name: 'Architecture' })).toHaveAttribute('href', '#architecture')
  await expect(nav.getByRole('link', { name: /Read paper/ })).toHaveAttribute('href', /^https:/)
  await nav.getByRole('link', { name: /^Sources/ }).click()
  await expect(page).toHaveURL(/#sources$/)
  await expect(page.locator('#sources')).toBeInViewport()
})

test('lineage distinguishes successors and keeps related models expandable', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const node = page.locator('[data-node="pi0"]')
  await node.focus()
  await page.keyboard.press('Enter')
  const card = page.getByRole('complementary', { name: 'Details for π0' })
  await expect(card).toBeVisible()
  const related = card.locator('details')
  await expect(related).not.toHaveAttribute('open', '')
  await related.locator('summary').click()
  await expect(card.getByText('Succeeded by', { exact: true }).first()).toBeVisible()
  await related.getByRole('button', { name: 'π0.5', exact: true }).click()
  await expect(page.getByRole('complementary', { name: 'Details for π0.5' }).getByText('Successor of', { exact: true })).toBeVisible()
})


test('Spotlight opens smoothly and dismisses with Escape or the backdrop', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const search = page.getByRole('button', { name: 'Search', exact: true })
  await search.click()
  const dialog = page.getByRole('dialog', { name: 'Search Lineage' })
  await expect(dialog.getByRole('button', { name: /Close/ })).toHaveCount(0)
  await expect(dialog.getByText(/^\d+ results$/)).toHaveCount(0)
  await expect(page.getByRole('group', { name: 'Tree view controls' })).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(search).toBeFocused()
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.keyboard.press('ControlOrMeta+k')
  await expect(dialog).toBeVisible()
  await expect(dialog.locator('> div')).toHaveCSS('animation-name', /spotlight-enter/)
  await page.mouse.click(2, 2)
  await expect(dialog).toHaveCount(0)
})

test('every opening pulls back from the foundation line, including repeat visits', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  const position = () => page.locator('[data-node="pi05"]').getAttribute('transform')
  const coordinates = (value: string | null) => (value?.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number)
  for (let visit = 0; visit < 2; visit++) {
    await expect.poll(position).not.toBeNull()
    const initial = coordinates(await position())
    await expect.poll(async () => {
      const current = coordinates(await position())
      return Math.hypot(current[0]! - initial[0]!, current[1]! - initial[1]!)
    }, { timeout: 6000 }).toBeGreaterThan(100)
    if (visit === 0) {
      // A previous visit must never suppress the next entrance.
      await page.evaluate(() => sessionStorage.setItem('lineage-intro', '1'))
      await page.reload()
    }
  }
})
