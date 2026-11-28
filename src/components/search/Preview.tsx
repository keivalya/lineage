import type { CSSProperties } from 'react'
import type { ModelDoc, SearchDoc } from '@/lib/search/types'
import styles from './Spotlight.module.css'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export function shortDate(iso?: string): string | undefined {
  if (!iso) return undefined
  const [y, m, d] = iso.split('-')
  const month = MONTHS[Number(m) - 1]
  return d ? `${Number(d)} ${month} ${y}` : `${month} ${y}`
}

const OPENNESS = ['closed', 'blog only', 'paper only', 'code released', 'open weights', 'open weights, code and data']

const ACTION_LABEL: Record<string, string> = {
  'discrete-bins': 'binned tokens',
  'discrete-diffusion': 'discrete diffusion over tokens',
  'compressed-tokens': 'compressed tokens',
  'vq-tokens': 'VQ tokens',
  'continuous-regression': 'regression',
  diffusion: 'diffusion',
  'flow-matching': 'flow matching',
  'joint-video-action': 'joint video and action generation',
  'video-then-idm': 'video plan then inverse dynamics',
  'latent-actions': 'latent actions',
}
export const actionLabel = (r?: string) => (r ? (ACTION_LABEL[r] ?? r) : undefined)

/** Action-family colour. Colour is never alone: the label always sits next to it. */
export function Swatch({ doc }: { doc: ModelDoc }) {
  if (!doc.family) return <span className={styles.swatch} data-variant="unknown" aria-hidden="true" />
  const style = { '--c': `var(--rep-${doc.family.family})`, '--s': `var(--rep-${doc.family.family}-stroke)` } as CSSProperties
  return <span className={styles.swatch} data-variant={doc.family.variant} style={style} aria-hidden="true" />
}

function Thumb({ doc }: { doc: ModelDoc }) {
  const t = doc.thumb
  if (!t) return null
  const fam = doc.family?.family
  return (
    <svg className={styles.thumb} viewBox={`0 0 ${t.w} ${t.h}`} width={t.w} height={t.h} aria-hidden="true">
      {t.edges.map((pts, i) => (
        <polyline key={i} points={pts.join(' ')} fill="none" stroke="var(--rule)" strokeWidth="1" />
      ))}
      {t.nodes.map(([x, y, w, h, role, compound, produces], i) => (
        <rect
          key={i}
          x={x}
          y={y}
          width={w}
          height={h}
          rx={role === 0 ? 2 : h / 2}
          fill={produces && fam ? `var(--rep-${fam})` : role === 0 && !compound ? 'var(--wash)' : 'none'}
          stroke={produces && fam ? `var(--rep-${fam}-stroke)` : compound ? 'var(--rule)' : 'var(--muted)'}
          strokeWidth="1"
          strokeDasharray={compound ? '2 2' : undefined}
        />
      ))}
    </svg>
  )
}

function Spark({ doc }: { doc: ModelDoc }) {
  const s = doc.spark
  if (!s || s.ids.length < 2) return null
  const W = 200
  const H = 26
  const t = s.dates.map((d) => (d ? Date.parse(d.length === 7 ? `${d}-15` : d) : NaN))
  const lo = Math.min(...t.filter(Number.isFinite))
  const hi = Math.max(...t.filter(Number.isFinite))
  const x = (v: number) => (hi === lo ? W / 2 : 8 + ((v - lo) / (hi - lo)) * (W - 16))
  return (
    <figure className={styles.spark}>
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} aria-hidden="true">
        <line x1={x(lo)} x2={x(hi)} y1={H / 2} y2={H / 2} stroke="var(--rule)" strokeWidth="1" />
        {t.map((v, i) =>
          Number.isFinite(v) ? (
            <circle key={s.ids[i]} cx={x(v)} cy={H / 2} r={i === s.index ? 4.5 : 3} fill={i === s.index ? 'var(--ink)' : 'var(--ground)'} stroke={i === s.index ? 'var(--ink)' : 'var(--muted)'} strokeWidth="1.25">
              <title>{s.names[i]}</title>
            </circle>
          ) : null,
        )}
      </svg>
      <figcaption>
        Generation {s.index + 1} of {s.ids.length}: {s.names.join(', ')}
      </figcaption>
    </figure>
  )
}

export function Preview({ doc }: { doc: SearchDoc | undefined }) {
  if (!doc) return <aside className={styles.preview} aria-hidden="true" />
  if (doc.type !== 'model') {
    return (
      <aside className={styles.preview} aria-label={`Preview of ${doc.name}`}>
        <p className={styles.pName}>{doc.name}</p>
        {doc.sub ? <p className={styles.pMuted}>{doc.sub}</p> : null}
        {doc.summary ? <p className={styles.pSummary}>{doc.summary}</p> : null}
      </aside>
    )
  }
  const m = doc as ModelDoc
  const rows: [string, React.ReactNode][] = [
    ['Released', shortDate(m.date) ?? 'not disclosed'],
    ['Backbone', m.backboneName ?? m.backboneFamily ?? 'not disclosed'],
    ['Parameters', m.paramsStatus === 'undisclosed' || !m.paramsText ? <span className={styles.undisclosed}>not disclosed</span> : m.paramsText],
    [
      'Action head',
      m.actionRep ? (
        <span className={styles.withSwatch}>
          <Swatch doc={m} />
          {actionLabel(m.actionRep)}
        </span>
      ) : (
        <span className={styles.undisclosed}>not disclosed</span>
      ),
    ],
    ['Openness', OPENNESS[m.opennessLevel] ?? 'closed'],
  ]
  return (
    <aside className={styles.preview} aria-label={`Preview of ${m.name}`}>
      <Thumb doc={m} />
      <p className={styles.pName}>{m.name}</p>
      <p className={styles.pMuted}>{m.orgNames.join(', ')}</p>
      <dl className={styles.pFacts}>
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <Spark doc={m} />
    </aside>
  )
}
