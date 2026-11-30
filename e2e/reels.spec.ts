import { expect, test } from '@playwright/test'

const reel = 'section[aria-label$="-second reel"]'

test('the reels icon opens the feed; votes stay in the browser', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.getByRole('link', { name: 'Reels', exact: true }).click()
  await expect(page).toHaveURL(/\/reels\/$/)
  await expect(page.getByRole('link', { name: 'Reels', exact: true })).toHaveAttribute('aria-current', 'page')

  const first = page.locator(reel).first()
  await expect(first).toBeVisible()
  const id = await first.getAttribute('data-reel')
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

  // A link to one reel opens on it, even a disliked one, and then the address drops it so a reload shuffles.
  await page.goto(`/reels/?r=${id}`)
  const linked = page.locator(reel).first()
  await expect(linked).toHaveAttribute('data-reel', id as string)
  await expect(linked.getByRole('button', { name: /^Dislike the / })).toHaveAttribute('aria-pressed', 'true')
  await expect(page).toHaveURL(/\/reels\/$/)
})

test('arrow keys move between reels without pinning one in the address, and Space plays', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/reels/')
  const slides = page.locator(reel)
  await expect(slides.first()).toBeVisible()
  test.skip((await slides.count()) < 2, 'needs two reels')
  await page.keyboard.press('ArrowDown')
  await expect(slides.nth(1)).toBeInViewport({ ratio: 0.9 })
  await expect(page).toHaveURL(/\/reels\/$/)

  // Reduced motion: nothing autoplays until asked.
  const name = (await slides.nth(1).getAttribute('aria-label'))?.split(',')[0]
  await expect(slides.nth(1).getByRole('button', { name: `Play the ${name} reel` })).toBeVisible()
  await page.keyboard.press(' ')
  await expect(slides.nth(1).getByRole('button', { name: `Pause the ${name} reel` })).toBeVisible()
})
