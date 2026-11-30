/**
 * Roboto Flex (SIL OFL 1.1), the site's own self-hosted variable subsets. Every axis the site
 * uses is available here: width 62-151, weight 300-750, grade -50..0.
 */
import { continueRender, delayRender } from 'remotion'
import latin from '../../../../src/styles/fonts/roboto-flex-latin.woff2'
import latinExt from '../../../../src/styles/fonts/roboto-flex-latin-ext.woff2'
import greek from '../../../../src/styles/fonts/roboto-flex-greek.woff2'

const faces: [string, string][] = [
  [latin, 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD'],
  [latinExt, 'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF'],
  [greek, 'U+0370-0377, U+037A-037F, U+0384-038A, U+038C, U+038E-03A1, U+03A3-03FF'],
]

let loaded = false

export function loadFonts(): void {
  if (loaded || typeof document === 'undefined') return
  loaded = true
  const handle = delayRender('Loading Roboto Flex')
  const css = faces
    .map(([url, range]) => `@font-face{font-family:'Roboto Flex';src:url('${url}') format('woff2');font-weight:300 750;font-stretch:62% 151%;unicode-range:${range};}`)
    .join('\n')
  const style = document.createElement('style')
  style.textContent = css
  document.head.appendChild(style)
  Promise.all([document.fonts.load("480 40px 'Roboto Flex'"), document.fonts.load("620 40px 'Roboto Flex'")])
    .then(() => continueRender(handle))
    .catch(() => continueRender(handle))
}

export const FONT = "'Roboto Flex', system-ui, sans-serif"
