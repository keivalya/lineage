/**
 * Name normalization shared by alias validation and search.
 * "π0.5", "pi 0.5", "pi-0.5" and "pi zero point five" all compact to "pi05".
 */
const GREEK: Record<string, string> = {
  α: 'alpha', β: 'beta', γ: 'gamma', δ: 'delta', ε: 'epsilon', ζ: 'zeta', η: 'eta', θ: 'theta',
  ι: 'iota', κ: 'kappa', λ: 'lambda', μ: 'mu', ν: 'nu', ξ: 'xi', ο: 'omicron', π: 'pi', ρ: 'rho',
  σ: 'sigma', ς: 'sigma', τ: 'tau', υ: 'upsilon', φ: 'phi', χ: 'chi', ψ: 'psi', ω: 'omega',
}
const NUMBER_WORDS: Record<string, string> = {
  zero: '0', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9',
}

/** Lowercase, ASCII, space-separated tokens. */
export function normalize(input: string): string {
  let s = input.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
  s = s.replace(/[α-ω]/g, (c) => ` ${GREEK[c] ?? c}`)
  s = s.replace(/[*∗⋆]/g, ' star ')
  s = s.replace(/[_/\\,;:()[\]{}"'’`]+/g, ' ').replace(/-/g, ' ')
  s = s.replace(/\b(zero|one|two|three|four|five|six|seven|eight|nine)\b/g, (w) => NUMBER_WORDS[w] ?? w)
  s = s.replace(/(\d)\s*(?:point|\.)\s*(\d)/g, '$1.$2')
  // Re-attach a letter prefix to a following number: "pi 0.5" → "pi0.5", "gr00t n 1" stays readable via compact().
  s = s.replace(/\s+/g, ' ').trim()
  return s
}

/** Separator-free form used for alias matching: "pi05", "pistar06", "gr00tn1". */
export function compact(input: string): string {
  return normalize(input).replace(/[\s.]+/g, '')
}
