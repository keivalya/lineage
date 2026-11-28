'use client'

import { useMemo } from 'react'
import type { PageData } from '@/lib/page-types'
import { DotRail } from '../primitives/DotRail'
import { Figure } from '../primitives/Figure'
import { HatchDefs } from '../primitives/HatchDefs'
import { SourcesContext } from '../primitives/SourcesContext'
import { ArchitectureFigure } from './ArchitectureFigure'
import { FactStrip } from './FactStrip'
import { SourcesList } from './SourcesList'
import { IOFigure, TrainingFigure, MixtureFigure, EvaluationFigure, LineageFigure } from './RemainingFigures'

/** Everything below the lede on a model page. The order is the structure; there are no headings. */
export function ModelFigures({ data }: { data: PageData }) {
  const sources = useMemo(() => new Map(data.sources.map((s) => [s.id, s])), [data.sources])
  const name = data.model.name
  const c = data.captions
  return (
    <SourcesContext.Provider value={sources}>
      <HatchDefs />
      <FactStrip data={data} />
      {data.layouts && (
        <Figure id="architecture" label={`Architecture of ${name}`} caption={c.architecture}>
          <ArchitectureFigure data={data} />
        </Figure>
      )}
      {data.model.io && <Figure id="io" label={`Inputs and outputs of ${name}`} caption={c.io}><IOFigure data={data} /></Figure>}
      {!!data.model.training?.length && <Figure id="training" label={`Training of ${name}`} caption={c.training}><TrainingFigure data={data} /></Figure>}
      {!!data.model.training?.some((s) => s.mixture.length) && <Figure id="mixture" label={`Training data of ${name}`} caption={c.mixture}><MixtureFigure data={data} /></Figure>}
      {(data.protocols.length > 0 || data.model.evals?.some((e) => e.benchmark === 'real-world')) && <Figure id="evaluation" label={`Evaluation of ${name}`} caption={c.evaluation}><EvaluationFigure data={data} /></Figure>}
      <Figure id="lineage" label={`Lineage of ${name}`} caption={c.lineage}><LineageFigure data={data} /></Figure>
      <Figure id="sources" label={`Sources for ${name}`} caption={c.sources}>
        <SourcesList sources={data.sources} />
      </Figure>
      <DotRail />
    </SourcesContext.Provider>
  )
}
