import type { Metadata } from 'next'
import { ReelFeed } from '@/components/reels/ReelFeed'
import { VIDEO_LINK_LABEL } from '@/lib/labels'
import { getReels } from '@/lib/reels'
import type { FeedItem } from '@/lib/reels-feed'
import { getSite } from '@/lib/site-data'

export const metadata: Metadata = {
  title: 'Reels',
  description: 'Short, sourced explainers of robot learning papers, one after another.',
}

export default function ReelsPage() {
  const models = new Map(getSite().models.map((m) => [m.id, m]))
  const items: FeedItem[] = [...getReels().values()].map((r) => {
    const m = models.get(r.lineageId)
    const talk = m?.links.video
    return {
      id: r.id,
      name: m?.name ?? r.title,
      href: m ? `/m/${m.id}/` : null,
      video: r.video,
      poster: r.poster,
      seconds: Math.round(r.durationSeconds),
      sentence: r.oneSentence,
      talk: talk ? { url: talk.url, title: talk.title, channel: talk.channel, label: VIDEO_LINK_LABEL[talk.kind] } : null,
    }
  })
  return (
    <>
      <h1 className="visually-hidden">Reels</h1>
      <ReelFeed items={items} />
    </>
  )
}
