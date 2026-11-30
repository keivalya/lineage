'use client'

import Link from 'next/link'
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type RefObject } from 'react'
import { YouTubeIcon } from '@/components/primitives/YouTubeIcon'
import { feedOrder, parseVotes, toggleVote, VOTES_KEY, type FeedItem, type Vote, type Votes } from '@/lib/reels-feed'
import { ChevronIcon, PlayGlyph, SoundIcon, ThumbIcon } from './icons'
import styles from './reels.module.css'

/*
 * Votes: read once from localStorage, kept in memory, written back on every change. If storage is
 * unavailable (private mode, blocked site data) votes still work for the visit.
 */
const VOTES_EVENT = 'lineage:reels-votes'
const NO_VOTES: Votes = {}
let votes: Votes | null = null

function readVotes(): Votes {
  if (votes === null) {
    try {
      votes = parseVotes(window.localStorage.getItem(VOTES_KEY))
    } catch {
      votes = {}
    }
  }
  return votes
}

function writeVotes(next: Votes) {
  votes = next
  try {
    window.localStorage.setItem(VOTES_KEY, JSON.stringify(next))
  } catch {
    // storage unavailable: the vote lasts for this visit
  }
  window.dispatchEvent(new Event(VOTES_EVENT))
}

function subscribeVotes(onChange: () => void) {
  const fromOtherTab = (e: StorageEvent) => {
    if (e.key !== VOTES_KEY) return
    votes = null
    onChange()
  }
  window.addEventListener(VOTES_EVENT, onChange)
  window.addEventListener('storage', fromOtherTab)
  return () => {
    window.removeEventListener(VOTES_EVENT, onChange)
    window.removeEventListener('storage', fromOtherTab)
  }
}

/* Order: shuffled once per visit, in the browser only (the static HTML carries no order). */
let orderCache: { items: readonly FeedItem[]; order: FeedItem[] } | null = null

function orderFor(items: readonly FeedItem[]): FeedItem[] {
  if (orderCache?.items !== items) {
    let first: string | null = null
    try {
      first = new URLSearchParams(window.location.search).get('r')
    } catch {
      first = null
    }
    orderCache = { items, order: feedOrder(items, readVotes(), first) }
  }
  return orderCache.order
}

const noSubscribe = () => () => {}
const REDUCED = '(prefers-reduced-motion: reduce)'
const subscribeReduced = (onChange: () => void) => {
  const query = window.matchMedia(REDUCED)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

/**
 * Full-height reels, one per screen, snapping as the viewer scrolls. The reel on screen plays
 * (muted until the viewer turns sound on); the rest wait. With reduced motion nothing autoplays.
 */
export function ReelFeed({ items }: { items: readonly FeedItem[] }) {
  const order = useSyncExternalStore(noSubscribe, () => orderFor(items), () => null)
  const voted = useSyncExternalStore(subscribeVotes, readVotes, () => NO_VOTES)
  const reduced = useSyncExternalStore(subscribeReduced, () => window.matchMedia(REDUCED).matches, () => false)
  const [active, setActive] = useState(0)
  const [muted, setMuted] = useState(true)
  const [override, setOverride] = useState<{ id: string; playing: boolean } | null>(null)
  const feed = useRef<HTMLDivElement>(null)
  const videos = useRef(new Map<string, HTMLVideoElement>())
  const started = useRef<string | null>(null)

  const current = order?.[active]
  const playing = (id: string) => (override?.id === id ? override.playing : !reduced)
  const activePlaying = current ? playing(current.id) : false

  // A new visit gets a new order.
  useEffect(
    () => () => {
      orderCache = null
    },
    [],
  )

  // The slide that fills most of the screen is the active one.
  useEffect(() => {
    const root = feed.current
    if (!root || !order) return
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.index))
      },
      { root, threshold: 0.6 },
    )
    root.querySelectorAll('[data-index]').forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [order])

  // Play the active reel from its start, pause the others.
  useEffect(() => {
    if (!order) return
    order.forEach((item, i) => {
      const v = videos.current.get(item.id)
      if (!v) return
      if (i !== active) {
        if (!v.paused) v.pause()
        return
      }
      if (started.current !== item.id) {
        started.current = item.id
        v.currentTime = 0
      }
      v.muted = muted
      if (!activePlaying) {
        v.pause()
        return
      }
      v.play().catch(() => {
        if (v.muted) return
        // The browser refused sound before any tap: play silently and show the sound as off.
        v.muted = true
        setMuted(true)
        v.play().catch(() => {})
      })
    })
  }, [order, active, activePlaying, muted])

  // A link to one reel (?r=id) opens on it once, then the address drops the reel, so a reload or a
  // remembered address shuffles again instead of always reopening the same reel.
  useEffect(() => {
    if (!order) return
    try {
      const url = new URL(window.location.href)
      if (!url.searchParams.has('r')) return
      url.searchParams.delete('r')
      window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash)
    } catch {
      // history unavailable: nothing to clean up
    }
  }, [order])

  const goTo = useCallback(
    (i: number) => {
      feed.current?.querySelector<HTMLElement>(`[data-index="${i}"]`)?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
    },
    [reduced],
  )

  const togglePlay = useCallback(() => {
    if (current) setOverride({ id: current.id, playing: !activePlaying })
  }, [current, activePlaying])

  // Arrows and j/k move between reels, Space pauses, M toggles sound.
  useEffect(() => {
    if (!order) return
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return
      const t = e.target as HTMLElement | null
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return
      if (document.querySelector('[role="dialog"]')) return
      if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === 'j') {
        e.preventDefault()
        goTo(Math.min(active + 1, order.length - 1))
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp' || e.key === 'k') {
        e.preventDefault()
        goTo(Math.max(active - 1, 0))
      } else if (e.key === ' ' && !t?.closest('button, a')) {
        e.preventDefault()
        togglePlay()
      } else if (e.key === 'm' || e.key === 'M') {
        setMuted((m) => !m)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [order, active, goTo, togglePlay])

  const vote = (id: string, v: Vote) => writeVotes(toggleVote(readVotes(), id, v))

  if (items.length === 0) return <p className={styles.empty}>No reels yet.</p>

  return (
    <div ref={feed} className={styles.feed}>
      {order?.map((item, i) => {
        const isActive = i === active
        const isPlaying = isActive && playing(item.id)
        const mine = voted[item.id]
        return (
          <section key={item.id} className={styles.slide} data-index={i} data-reel={item.id} aria-label={`${item.name}, a ${item.seconds}-second reel`}>
            <div className={styles.frame}>
              <div className={styles.screen}>
                <video
                  ref={(el) => {
                    if (el) videos.current.set(item.id, el)
                    else videos.current.delete(item.id)
                  }}
                  className={styles.video}
                  src={item.video}
                  poster={item.poster}
                  width={1080}
                  height={1920}
                  loop
                  muted
                  playsInline
                  preload={Math.abs(i - active) <= 1 ? 'auto' : 'none'}
                  aria-label={`${item.name} reel, captions burned in`}
                />
                <button
                  type="button"
                  className={styles.hit}
                  onClick={isActive ? togglePlay : () => goTo(i)}
                  aria-label={isPlaying ? `Pause the ${item.name} reel` : `Play the ${item.name} reel`}
                />
                {isActive && !isPlaying && (
                  <span className={styles.paused} aria-hidden="true">
                    <PlayGlyph />
                  </span>
                )}
                <button type="button" className={styles.sound} onClick={() => setMuted((m) => !m)} aria-label={muted ? 'Turn sound on' : 'Turn sound off'} title={muted ? 'Sound on (M)' : 'Sound off (M)'}>
                  <SoundIcon muted={muted} />
                </button>
                <div className={styles.info}>
                  {item.href ? (
                    <Link href={item.href} className={styles.name}>
                      {item.name}
                    </Link>
                  ) : (
                    <span className={styles.name}>{item.name}</span>
                  )}
                  <Sentence text={item.sentence} />
                </div>
                <Progress videos={videos} id={item.id} active={isActive} />
              </div>
              <div className={styles.rail}>
                <button type="button" className={styles.action} aria-pressed={mine === 'up'} aria-label={`Like the ${item.name} reel`} title="Like" onClick={() => vote(item.id, 'up')}>
                  <ThumbIcon on={mine === 'up'} />
                </button>
                <button type="button" className={styles.action} aria-pressed={mine === 'down'} aria-label={`Dislike the ${item.name} reel`} title="Dislike" onClick={() => vote(item.id, 'down')}>
                  <ThumbIcon down on={mine === 'down'} />
                </button>
                {item.talk && (
                  <a className={styles.action} href={item.talk.url} target="_blank" rel="noreferrer" aria-label={`${item.talk.label}: ${item.talk.title} by ${item.talk.channel}`} title={`${item.talk.title} (${item.talk.channel})`}>
                    <YouTubeIcon />
                  </a>
                )}
              </div>
            </div>
          </section>
        )
      })}
      {order && order.length > 1 && (
        <div className={styles.nav}>
          <button type="button" className={styles.action} onClick={() => goTo(active - 1)} disabled={active === 0} aria-label="Previous reel" title="Previous reel">
            <ChevronIcon up />
          </button>
          <button type="button" className={styles.action} onClick={() => goTo(active + 1)} disabled={active === order.length - 1} aria-label="Next reel" title="Next reel">
            <ChevronIcon />
          </button>
        </div>
      )}
    </div>
  )
}

/** The reel's one-sentence takeaway, two lines until tapped. */
function Sentence({ text }: { text: string }) {
  const [open, setOpen] = useState(false)
  return (
    <button type="button" className={styles.sentence} data-open={open || undefined} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
      {text}
    </button>
  )
}

/** A hairline along the bottom of the active reel, advancing with playback. */
function Progress({ videos, id, active }: { videos: RefObject<Map<string, HTMLVideoElement>>; id: string; active: boolean }) {
  const bar = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (!active) return
    let raf = 0
    const tick = () => {
      const v = videos.current.get(id)
      if (v && bar.current && v.duration) bar.current.style.transform = `scaleX(${v.currentTime / v.duration})`
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [active, id, videos])
  return (
    <div className={styles.progress} aria-hidden="true">
      <span ref={bar} />
    </div>
  )
}
