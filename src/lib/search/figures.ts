/** "π0.5 training" → the model page at its training figure. Anchor ids match the model page. */
import { normalize } from '../normalize'
import type { Engine } from './engine'
import { resolveModel } from './intents'
import type { ModelDoc } from './types'

export const FIGURES = [
  { id: 'architecture', label: 'architecture', words: ['architecture', 'arch', 'components', 'diagram'] },
  { id: 'io', label: 'inputs and outputs', words: ['inputs', 'outputs', 'io', 'input', 'output', 'cameras'] },
  { id: 'training', label: 'training', words: ['training', 'stages', 'pretraining', 'post training', 'rail', 'recipe'] },
  { id: 'mixture', label: 'data mixture', words: ['data', 'mixture', 'datasets', 'data mixture', 'training data'] },
  { id: 'evaluation', label: 'evaluation', words: ['evaluation', 'evals', 'eval', 'benchmarks', 'results', 'performance', 'scores'] },
  { id: 'lineage', label: 'lineage', words: ['lineage', 'family', 'parents', 'successors', 'children', 'ancestors'] },
  { id: 'sources', label: 'sources', words: ['sources', 'references', 'bibliography', 'citations', 'papers', 'bibtex'] },
] as const

export interface FigureJump {
  model: ModelDoc
  figure: (typeof FIGURES)[number]
  url: string
}

export function figureJump(text: string, engine: Engine): FigureJump | null {
  const n = normalize(text)
  for (const figure of FIGURES) {
    for (const w of [...figure.words].sort((a, b) => b.length - a.length)) {
      let rest: string | undefined
      if (n.endsWith(` ${w}`)) rest = n.slice(0, -w.length - 1)
      else if (n.startsWith(`${w} `)) rest = n.slice(w.length + 1).replace(/^of /, '')
      if (rest === undefined) continue
      const model = resolveModel(rest.replace(/ s$/, ''), engine)
      if (model) return { model, figure, url: `${model.url}#${figure.id}` }
    }
  }
  return null
}
