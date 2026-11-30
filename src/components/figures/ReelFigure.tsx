import type { Reel } from '@/lib/reels'
import styles from './reel.module.css'

/** A model's short explainer video: vertical, user-started, captions burned in, transcript below. */
export function ReelFigure({ reel, name }: { reel: Reel; name: string }) {
  const seconds = Math.round(reel.durationSeconds)
  return (
    <section id="reel" aria-label={`${name} in ${seconds} seconds`} className={styles.reel}>
      <figure className={styles.figure}>
        <video
          className={styles.video}
          controls
          playsInline
          preload="none"
          poster={reel.poster}
          width={1080}
          height={1920}
          aria-describedby="reel-caption"
        >
          <source src={reel.video} type="video/mp4" />
        </video>
        <figcaption id="reel-caption" className={styles.caption}>
          <p>{reel.oneSentence}</p>
          <p className={styles.note}>
            Everything but the result is drawn to explain the idea. The result is as the paper reports it: {reel.keyFinding.evaluationContext}
          </p>
          <p className={styles.note}>Limitation: {reel.limitation.replace(/\s*\(c\d+\)/g, '')}</p>
          <details className={styles.transcript}>
            <summary>Transcript</summary>
            <p>{reel.transcript}</p>
            <p className={styles.note}>{reel.hasAudio ? 'Narration is synthesised and the music is generated; captions are burned into the video.' : 'Captions are burned into the video.'}</p>
          </details>
        </figcaption>
      </figure>
    </section>
  )
}
