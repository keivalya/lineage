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
      <svg viewBox="0 0 24 24" width="22" height="16" aria-hidden="true" focusable="false">
        <path
          fill="currentColor"
          d="M23.5 6.2a3.01 3.01 0 0 0-2.12-2.13C19.5 3.55 12 3.55 12 3.55s-7.5 0-9.38.52A3.01 3.01 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3.01 3.01 0 0 0 2.12 2.13c1.88.52 9.38.52 9.38.52s7.5 0 9.38-.52a3.01 3.01 0 0 0 2.12-2.13A31.4 31.4 0 0 0 24 12a31.4 31.4 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.25 3.6-6.25 3.6Z"
        />
      </svg>
    </a>
  )
}
