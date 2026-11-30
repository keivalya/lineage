import { describe, expect, it } from 'vitest'
import { feedOrder, parseVotes, toggleVote } from '@/lib/reels-feed'

const items = ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id }))
const ids = (xs: { id: string }[]) => xs.map((x) => x.id)

/** A seeded generator, so shuffles are reproducible. */
function seeded(seed: number) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) % 2 ** 32
    return s / 2 ** 32
  }
}

describe('feedOrder', () => {
  it('keeps every reel exactly once', () => {
    const order = feedOrder(items, {}, null, seeded(7))
    expect([...ids(order)].sort()).toEqual(ids(items))
  })

  it('shuffles differently for different random sources', () => {
    const orders = new Set([1, 2, 3, 4, 5, 6].map((s) => ids(feedOrder(items, {}, null, seeded(s))).join('')))
    expect(orders.size).toBeGreaterThan(1)
  })

  it('moves disliked reels to the end and keeps liked ones in the shuffle', () => {
    const order = ids(feedOrder(items, { b: 'down', d: 'down', c: 'up' }, null, seeded(3)))
    expect(order.slice(-2).sort()).toEqual(['b', 'd'])
    expect(order.slice(0, 3)).toContain('c')
  })

  it("puts a shared link's reel first, even a disliked one", () => {
    expect(ids(feedOrder(items, { e: 'down' }, 'e', seeded(9)))[0]).toBe('e')
  })

  it('ignores an unknown first reel', () => {
    expect(feedOrder(items, {}, 'zzz', seeded(1))).toHaveLength(items.length)
  })
})

describe('votes', () => {
  it('parses stored votes and drops anything malformed', () => {
    expect(parseVotes(null)).toEqual({})
    expect(parseVotes('not json')).toEqual({})
    expect(parseVotes('[1,2]')).toEqual({})
    expect(parseVotes('{"a":"up","b":"down","c":"maybe","d":3}')).toEqual({ a: 'up', b: 'down' })
  })

  it('toggles: the same vote clears, the other vote replaces', () => {
    const liked = toggleVote({}, 'a', 'up')
    expect(liked).toEqual({ a: 'up' })
    expect(toggleVote(liked, 'a', 'up')).toEqual({})
    expect(toggleVote(liked, 'a', 'down')).toEqual({ a: 'down' })
    expect(toggleVote(liked, 'b', 'down')).toEqual({ a: 'up', b: 'down' })
  })
})
