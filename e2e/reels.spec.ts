import { expect, test } from '@playwright/test'

const reel = 'section[aria-label$="-second reel"]'

test('the reels icon opens the feed; votes stay in the browser and links reopen a reel', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.getByRole('link', { name: 'Reels', exact: true }).click()
  await expect(page).toHaveURL(/\/reels\/\?r=/)
  await expect(page.getByRole('link', { name: 'Reels', exact: true })).toHaveAttribute('aria-current', 'page')

  const first = page.locator(reel).first()
  await expect(first).toBeVisible()
  const id = new URL(page.url()).searchParams.get('r')
  expect(id).toBeTruthy()

  const like = first.getByRole('button', { name: /^Like the / })
  const dislike = first.getByRole('button', { name: /^Dislike the / })
  await like.click()
  await expect(like).toHaveAttribute('aria-pressed', 'true')
  await dislike.click()
  await expect(dislike).toHaveAttribute('aria-pressed', 'true')
  await expect(like).toHaveAttribute('aria-pressed', 'false')
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('lineage.reels.votes') ?? '{}'))
  expect(stored).toEqual({ [id as string]: 'down' })

  // A copied link opens on its reel, and the vote is still there after a reload.
  await page.reload()
  await expect(page.locator(reel).first().getByRole('button', { name: /^Dislike the / })).toHaveAttribute('aria-pressed', 'true')
  expect(new URL(page.url()).searchParams.get('r')).toBe(id)
})

test('arrow keys move between reels and Space plays the one on screen', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/reels/')
  const slides = page.locator(reel)
  await expect(slides.first()).toBeVisible()
  test.skip((await slides.count()) < 2, 'needs two reels')
  const start = new URL(page.url()).searchParams.get('r')
  await page.keyboard.press('ArrowDown')
  await expect(slides.nth(1)).toBeInViewport({ ratio: 0.9 })
  await expect.poll(() => new URL(page.url()).searchParams.get('r')).not.toBe(start)

  // Reduced motion: nothing autoplays until asked.
  const name = (await slides.nth(1).getAttribute('aria-label'))?.split(',')[0]
  await expect(slides.nth(1).getByRole('button', { name: `Play the ${name} reel` })).toBeVisible()
  await page.keyboard.press(' ')
  await expect(slides.nth(1).getByRole('button', { name: `Pause the ${name} reel` })).toBeVisible()
})
