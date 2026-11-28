import { describe, expect, it } from 'vitest'
import { compact, normalize } from '@/lib/normalize'

describe('normalize and compact', () => {
  it.each([
    ['π0.5', 'pi05'],
    ['pi 0.5', 'pi05'],
    ['Pi-0.5', 'pi05'],
    ['pi zero point five', 'pi05'],
    ['π*0.6', 'pistar06'],
    ['pi star zero point six', 'pistar06'],
    ['GR00T N1', 'gr00tn1'],
    ['τ0-WM', 'tau0wm'],
    ['RT-2', 'rt2'],
    ['OpenVLA', 'openvla'],
    ['open vla', 'openvla'],
    ['π0-FAST', 'pi0fast'],
  ])('%s → %s', (input, out) => {
    expect(compact(input)).toBe(out)
  })

  it('keeps spaced tokens for display matching', () => {
    expect(normalize('π0.5')).toBe('pi0.5')
    expect(normalize('Physical Intelligence')).toBe('physical intelligence')
  })

  it('does not turn words containing number words into digits', () => {
    expect(compact('Octo')).toBe('octo')
    expect(compact('Bone')).toBe('bone')
  })
})
