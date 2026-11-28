/** Warm the panel chunk and the index before the first open. Imported by the host; keeps MiniSearch out of first-load JS. */
let started = false

export function prefetchSearch() {
  if (started) return
  started = true
  void import('./Spotlight')
  void import('./loader').then((m) => m.loadSearch()).catch(() => {
    started = false
  })
}
