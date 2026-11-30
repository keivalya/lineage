import { YouTubeIcon } from '@/components/primitives/YouTubeIcon'
import { VIDEO_LINK_LABEL } from '@/lib/labels'
import type { VideoLink } from '@/schema'
import styles from './lineage-tree.module.css'

/** Minimal YouTube icon link pinned to the bottom-right corner of a node card. */
export function YouTubeCardLink({ video }: { video: VideoLink }) {
  return (
    <a
      href={video.url}
      target="_blank"
      rel="noreferrer"
      className={styles.videoIcon}
      title={`${video.title} (${video.channel})`}
      aria-label={`${VIDEO_LINK_LABEL[video.kind]}: ${video.title} by ${video.channel}`}
    >
      <YouTubeIcon />
    </a>
  )
}
