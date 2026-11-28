import { expect, test } from '@playwright/test'

test('tree reveals sourced ancestry on full-screen star canvas', async ({ page, isMobile }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  // A still camera keeps node targets stable; motion is exercised by the screenshot run.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.getByRole('img', { name: /Timeline of robot model lineages/ })).toBeVisible()
  const node = page.getByRole('button', { name: /π0.5, vla/ })
  if (isMobile) {
    // Off-screen on a phone at first: keyboard selection pans the timeline to it.
    await node.focus()
    await page.keyboard.press('Enter')
  } else {
    await node.click()
  }
  await expect(page.getByRole('link', { name: 'Open model' })).toHaveAttribute('href', /\/m\/pi05\//)
  await expect(page.getByText(/Built on PaliGemma/)).toBeVisible()
  await page.getByRole('button', { name: 'Clear selection' }).click()
  await expect(page.getByRole('link', { name: 'Open model' })).toBeHidden()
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

test('Space resets from the page body and search preserves typed spaces', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const node = page.getByRole('button', { name: /π0.5, vla/ })
  await node.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('link', { name: 'Open model' })).toBeVisible()
  await node.evaluate((element) => (element as SVGElement).blur())
  await page.keyboard.press('Space')
  await expect(page.getByRole('link', { name: 'Open model' })).toBeHidden()
  await page.keyboard.press('/')
  const input = page.getByRole('combobox')
  await input.fill('robot')
  await input.press('Space')
  await expect(input).toHaveValue('robot ')
})

test('node click keeps its projected position and navigation animates', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const node = page.getByRole('button', { name: /π0.5, vla/ })
  await node.focus()
  await page.keyboard.press('Enter')
  await page.getByRole('button', { name: 'Clear selection' }).click()
  await node.scrollIntoViewIfNeeded()
  const bounds = await node.boundingBox()
  expect(bounds).toBeTruthy()
  // Test the pointer press itself, which previously overrode the SVG translation.
  const point = await node.locator('circle').first().boundingBox()
  await page.mouse.move(point!.x + point!.width / 2, point!.y + point!.height / 2)
  await page.mouse.down()
  const pressed = await node.boundingBox()
  expect(Math.abs(pressed!.x - bounds!.x)).toBeLessThan(5)
  await page.mouse.up()
  await expect(page.getByRole('link', { name: 'Open model' })).toBeVisible()
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.getByRole('link', { name: 'Open model' }).click()
  await expect(page).toHaveURL(/\/m\/pi05\//)
  await expect(page.locator('.page-transition')).toHaveCSS('animation-name', 'page-arrive')
})

test('overview frames the catalog and restores the view after zooming', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const nodes = page.locator('[data-node]')
  await expect.poll(() => nodes.evaluateAll(elements => elements.filter(el => getComputedStyle(el).visibility === 'visible').length), { timeout: 15000 }).toBeGreaterThan(125)
  const node = page.locator('[data-node="pi05"]')
  const before = await node.getAttribute('transform')
  await page.getByRole('button', { name: 'Zoom in', exact: true }).click()
  await expect.poll(() => node.getAttribute('transform')).not.toBe(before)
  await page.getByRole('button', { name: 'Overview', exact: true }).click()
  await expect.poll(() => node.getAttribute('transform')).toBe(before)
})
