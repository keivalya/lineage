'use client'

import { hasValue } from '@/schema'
import { formatNumber, formatParams, formatSeconds } from '@/lib/format'
import { ACTION_REP_LABEL, controlLabel } from '@/lib/labels'
import type { PageData } from '@/lib/page-types'
import { ConceptTerm } from '../primitives/ConceptTerm'
import { FactValue } from '../primitives/FactValue'
import { Swatch } from '../primitives/Swatch'
import styles from './figures.module.css'

/** Five facts in a baseline-aligned row: no boxes, tabular figures, every value sourced. */
export function FactStrip({ data }: { data: PageData }) {
  const m = data.model
  const rep = m.facets.actionRep
  const repValue = rep?.value?.primary
  const chunk = m.inference?.chunk
  const hz = m.inference?.controlHz
  const systems = m.architecture?.systems ?? []
  const control = m.facets.control?.value
  const concept = repValue ? data.conceptForRep[repValue] : undefined
  return (
    <dl className={styles.strip}>
      <div className={styles.fact}>
        <dt className={styles.factLabel}>Parameters</dt>
        <dd className={styles.factValue}>
          <FactValue fact={m.derived.totalParams} title="Total parameters">
            {formatParams(m.derived.totalParams)?.replace(' ◦', '')}
          </FactValue>
        </dd>
      </div>
      <div className={styles.fact}>
        <dt className={styles.factLabel}>Action head</dt>
        <dd className={styles.factValue}>
          <FactValue fact={rep} title="How actions are produced">
            <Swatch color={m.derived.color} size={12} /> {repValue ? ACTION_REP_LABEL[repValue] : ''}
          </FactValue>
        </dd>
        {concept && data.concepts.includes(concept) && (
          <dd className={styles.factSub}>
            <ConceptTerm concept={concept}>How it works</ConceptTerm>
          </dd>
        )}
      </div>
      <div className={styles.fact}>
        <dt className={styles.factLabel}>Chunk</dt>
        <dd className={styles.factValue}>
          <FactValue fact={chunk} title="Actions per prediction">
            {hasValue(chunk) ? `${chunk.value} ${chunk.value === 1 ? 'action' : 'actions'}` : ''}
          </FactValue>
        </dd>
        {hasValue(m.derived.horizonSec) && hasValue(chunk) && chunk.value > 1 && (
          <dd className={styles.factSub}>
            <FactValue fact={m.derived.horizonSec} title="Chunk length in time">
              {formatSeconds(m.derived.horizonSec.value)} of motion
            </FactValue>
          </dd>
        )}
        {hasValue(chunk) && chunk.value > 1 && data.concepts.includes('action-chunking') && (
          <dd className={styles.factSub}>
            <ConceptTerm concept="action-chunking">Why chunk</ConceptTerm>
          </dd>
        )}
      </div>
      <div className={styles.fact}>
        <dt className={styles.factLabel}>Control rate</dt>
        {systems.length >= 2 ? (
          <>
            <dd className={styles.factValue}>
              {systems.map((s, i) => (
                <span key={s.id}>
                  {i > 0 ? ' and ' : ''}
                  <FactValue fact={s.rateHz} title={s.label}>
                    {formatNumber(s.rateHz)}
                  </FactValue>
                </span>
              ))}{' '}
              Hz
            </dd>
            <dd className={styles.factSub}>
              {data.concepts.includes('multi-system-control') ? (
                <ConceptTerm concept="multi-system-control">{controlLabel('multi-system', systems.length)}</ConceptTerm>
              ) : (
                controlLabel('multi-system', systems.length)
              )}
            </dd>
          </>
        ) : (
          <>
            <dd className={styles.factValue}>
              <FactValue fact={hz} title="Rate at which actions reach the robot">
                {formatNumber(hz, 'Hz')}
              </FactValue>
            </dd>
            {control && <dd className={styles.factSub}>{controlLabel(control, systems.length)}</dd>}
          </>
        )}
      </div>
      <div className={styles.fact}>
        <dt className={styles.factLabel}>Weights</dt>
        <dd className={styles.factValue}>
          {m.links.weights ? <a href={m.links.weights}>Released</a> : <span>Not released</span>}
        </dd>
        {m.links.license && (
          <dd className={styles.factSub}>
            <FactValue fact={m.links.license} title="License">
              {m.links.license.value}
            </FactValue>
          </dd>
        )}
      </div>
    </dl>
  )
}
