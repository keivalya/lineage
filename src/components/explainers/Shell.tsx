'use client'

import { useId, type ReactNode } from 'react'
import { EXPLAINERS, type ExplainerId } from './registry'
import styles from './Shell.module.css'

/** Frame shared by every explainer: two sentences, the graphic, its controls, the illustrative marker. */
export function Shell({
  id,
  compact,
  children,
  controls,
  readout,
}: {
  id: ExplainerId
  compact?: boolean
  children: ReactNode
  controls?: ReactNode
  readout?: ReactNode
}) {
  const meta = EXPLAINERS[id]
  return (
    <div className={compact ? `${styles.shell} ${styles.compact}` : styles.shell}>
      <p className={styles.text}>{meta.sentences.join(' ')}</p>
      <div className={styles.stage}>
        {meta.illustrative && <span className={styles.illustrative}>illustrative</span>}
        {children}
      </div>
      {readout && (
        <p className={styles.readout} aria-live="polite">
          {readout}
        </p>
      )}
      {controls && <div className={styles.controls}>{controls}</div>}
    </div>
  )
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  disabled,
  format = (v: number) => String(v),
}: {
  label: string
  value: number
  min: number
  max: number
  step?: number
  onChange: (v: number) => void
  disabled?: boolean
  format?: (v: number) => string
}) {
  const id = useId()
  return (
    <div className={styles.slider}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        aria-valuetext={format(value)}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <output htmlFor={id} className={styles.value}>
        {format(value)}
      </output>
    </div>
  )
}

export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: { value: T; label: string }[]
  value: T
  onChange: (v: T) => void
}) {
  const name = useId()
  return (
    <div role="radiogroup" aria-label={label} className={styles.segmented}>
      {options.map((o) => (
        <label key={o.value} className={o.value === value ? `${styles.segment} ${styles.on}` : styles.segment}>
          <input type="radio" name={name} value={o.value} checked={o.value === value} onChange={() => onChange(o.value)} />
          {o.label}
        </label>
      ))}
    </div>
  )
}

export function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className={styles.toggle}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className={styles.track} aria-hidden="true" />
      {label}
    </label>
  )
}
