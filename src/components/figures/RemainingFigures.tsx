'use client'

import Link from 'next/link'
import { useState } from 'react'
import type { PageData, ProtocolPanel } from '@/lib/page-types'
import { hasValue } from '@/schema'
import { FactValue } from '../primitives/FactValue'
import { Swatch } from '../primitives/Swatch'
import { SourceText } from '../primitives/SourceText'
import styles from './remaining.module.css'

const inputName: Record<string, string> = { rgb: 'Camera', proprio: 'Robot state', language: 'Instruction', history: 'History', depth: 'Depth', tactile: 'Touch', force: 'Force', audio: 'Audio' }

export function IOFigure({ data }: { data: PageData }) {
  const { model: m } = data
  const chunk = m.inference?.chunk
  const hz = m.inference?.controlHz
  const execute = m.inference?.executeSteps
  const count = hasValue(chunk) ? chunk.value : undefined
  const steps = count && count <= 64 ? count : undefined
  return <div className={styles.io}>
    <div className={styles.inputs}>{m.io?.inputs.map((x, i) => <div className={styles.input} key={`${x.modality}-${i}`}><span>{inputName[x.modality] ?? x.modality}{hasValue(x.count) ? ` × ${x.count.value}` : ''}</span><small><SourceText text={x.placement?.join(', ') ?? x.detail ?? ''} url={data.sources[0]?.url} /></small></div>)}</div>
    <div className={styles.flow} aria-hidden="true">→</div>
    <div className={styles.output}><div className={styles.outputHeader}><Swatch color={m.derived.color} /> <span>{m.facets.actionRep?.value?.primary?.replaceAll('-', ' ') ?? 'Action output'}</span></div>
      {m.io?.outputs.map((out, i) => <p key={i}>{out.kind.replaceAll('-', ' ')}{hasValue(out.dims) ? ` · ${out.dims.value} dimensions` : ''}{out.detail ? <> · <SourceText text={out.detail} url={data.sources[0]?.url} /></> : ''}</p>)}
      <div className={styles.track} style={{ '--track-fill': m.derived.color ? `var(--rep-${m.derived.color.family})` : 'var(--wash)', '--track-stroke': m.derived.color ? `var(--rep-${m.derived.color.family}-stroke)` : 'var(--rule)' } as React.CSSProperties} aria-label={count ? `${count} predicted actions` : 'Predicted action sequence, length not disclosed'}>{steps ? Array.from({ length: steps }, (_, i) => <span key={i} className={hasValue(execute) && i >= execute.value ? styles.unexecuted : ''} />) : <span className={styles.unknown}>length not disclosed</span>}</div>
      <div className={styles.axis}><FactValue fact={chunk}>{count ? `${count} actions` : undefined}</FactValue><FactValue fact={hz}>{hasValue(hz) ? `${hz.value} Hz` : undefined}</FactValue></div>
    </div>
  </div>
}

export function TrainingFigure({ data }: { data: PageData }) {
  const stages = data.model.training ?? []
  const [selected, setSelected] = useState(0)
  const proportional = stages.length > 1 && stages.every((s) => hasValue(s.compute?.steps))
  const total = proportional ? stages.reduce((n, s) => n + s.compute!.steps!.value!, 0) : 0
  const stage = stages[selected]
  return <div>
    <div className={styles.stages}>{stages.map((s, i) => <button key={s.id} type="button" onClick={() => setSelected(i)} aria-pressed={selected === i} className={`${styles.stage} ${s.disclosure === 'undisclosed' ? styles.hatched : ''}`} style={{ flex: proportional ? Math.max(.3, s.compute!.steps!.value! / total * stages.length) : 1 }}><span>{s.label ?? s.kind.replaceAll('-', ' ')}</span><small>{s.disclosure === 'undisclosed' ? 'not disclosed' : hasValue(s.compute?.steps) ? `${s.compute.steps.value?.toLocaleString()} steps` : 'steps not disclosed'}</small></button>)}</div>
    {stage && <div className={styles.stageDetail}><p><FactValue fact={stage.objective}>{hasValue(stage.objective) ? stage.objective.value : undefined}</FactValue></p><p>Trains: {stage.trainable.length ? stage.trainable.join(', ') : 'none reported'}{stage.frozen.length ? ` · Frozen: ${stage.frozen.join(', ')}` : ''}</p>{stage.method && <p>Method: {data.methods[stage.method]?.name ?? stage.method}</p>}</div>}
  </div>
}

export function MixtureFigure({ data }: { data: PageData }) {
  const stages = (data.model.training ?? []).filter((s) => s.mixture.length)
  return <div className={styles.mixtures}>{stages.map((stage) => {
    const reported = stage.mixture.reduce((sum, item) => sum + (hasValue(item.share) ? item.share.value : 0), 0)
    const unknownCount = stage.mixture.filter((item) => !hasValue(item.share)).length
    const unknownWidth = unknownCount ? Math.max(0, 1 - reported) / unknownCount : 0
    const ordered = [...stage.mixture].sort((a, b) => (data.datasets[a.dataset]?.ramp ?? 6) - (data.datasets[b.dataset]?.ramp ?? 6))
    return <div key={stage.id} className={styles.mixture}><p>{stage.label ?? stage.kind.replaceAll('-', ' ')}</p><div className={styles.segments}>{ordered.map((item) => { const dataset = data.datasets[item.dataset]; const share = hasValue(item.share) ? item.share.value : undefined; return <div key={item.dataset} className={`${styles.segment} ${share === undefined ? styles.hatched : ''}`} style={{ flex: Math.max(.01, share ?? unknownWidth), '--ramp': dataset?.ramp ?? 6 } as React.CSSProperties} title={`${dataset?.name ?? item.dataset}${share !== undefined ? ` · ${Math.round(share * 100)}%` : ' · share not disclosed'}`}><span>{dataset?.name ?? item.dataset}</span></div> })}</div><div className={styles.mixtureLabels}>{ordered.map((item) => <span key={item.dataset}>{data.datasets[item.dataset]?.name ?? item.dataset}{hasValue(item.share) ? ` ${Math.round(item.share.value * 100)}%` : ' · share not disclosed'}</span>)}</div></div>
  })}</div>
}

function Protocol({ panel }: { panel: ProtocolPanel }) {
  const [min, max] = panel.protocol.metric.range
  const pct = (n: number) => `${Math.max(0, Math.min(100, ((n - min) / (max - min)) * 100))}%`
  return <div className={styles.protocol}><p>{panel.benchmark.name} · {panel.protocol.label} · {panel.setting.replaceAll('-', ' ')}{panel.conditions ? ` · ${Object.entries(panel.conditions).map(([k, v]) => `${panel.conditionLabels[k] ?? k}: ${v}`).join(', ')}` : ''}</p><div className={styles.plot}>{panel.peers.map((peer) => <div className={styles.peer} key={`${peer.id}-${peer.variant ?? ''}`}><span className={styles.peerName}>{peer.name}{peer.variant ? ` (${peer.variant})` : ''}</span><div className={styles.peerLine}><span className={styles.grid} />{peer.lo !== undefined && peer.hi !== undefined && <span className={styles.interval} style={{ left: pct(peer.lo), width: `calc(${pct(peer.hi)} - ${pct(peer.lo)})` }} />}<span className={`${styles.point} ${peer.self ? styles.self : ''} ${peer.parent ? styles.parent : ''}`} style={{ left: pct(peer.value) }}><Swatch color={peer.self ? peer.color : null} size={peer.self ? 17 : 12} /></span></div><span className={styles.value}>{peer.value}{panel.protocol.metric.unit}</span></div>)}</div><div className={styles.ticks}><span>{min}{panel.protocol.metric.unit}</span><span>{max}{panel.protocol.metric.unit}</span></div>{panel.incomparable.length > 0 && <p className={styles.note}>{panel.incomparable.length} result{panel.incomparable.length === 1 ? '' : 's'} use different conditions or settings and are excluded from this axis.</p>}</div>
}

export function EvaluationFigure({ data }: { data: PageData }) {
  const claims = (data.model.evals ?? []).filter((e) => e.benchmark === 'real-world')
  return <div className={styles.evaluations}>{data.protocols.map((p) => <Protocol key={p.key} panel={p} />)}{claims.map((e, i) => <p className={styles.claim} key={i}>{e.claim ?? 'Real-world result reported by the authors'}{e.value !== undefined ? `: ${e.value}` : ''} <span>Author-reported · {e.setting.replaceAll('-', ' ')}</span></p>)}</div>
}

export function LineageFigure({ data }: { data: PageData }) {
  const { parents, children, siblings } = data.relatives
  const node = (r: typeof parents[number]) => <Link key={r.id} href={r.href ?? `/m/${r.id}/`} className={styles.relative}><Swatch color={r.color} /> <span>{r.name}</span><small>{r.relation.replaceAll('-', ' ')}{r.delta ? ` · ${r.delta}` : ''}</small></Link>
  return <div><div className={styles.lineage}><div>{parents.map(node)}</div><div className={styles.focus}><Swatch color={data.model.derived.color} /> {data.model.name}</div><div>{children.map(node)}</div></div>{siblings.length > 0 && <div className={styles.siblings}>Also in this lineage: {siblings.map(node)}</div>}</div>
}
