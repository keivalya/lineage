/** Opening the Spotlight panel from anywhere: the pill, commands, keyboard. */
export const OPEN_SEARCH = 'lineage:open-search'

export function openSearch(query?: string) {
  window.dispatchEvent(new CustomEvent(OPEN_SEARCH, { detail: { query } }))
}
