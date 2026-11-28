/**
 * Explainer metadata: plain data, no component imports, so it can be read anywhere without
 * pulling in explainer code. At most two sentences each; every sentence rests on the concept's sources.
 */
export type ExplainerId = 'flow-matching' | 'action-tokenization' | 'action-chunking' | 'multi-system-control'

export interface ExplainerMeta {
  id: ExplainerId
  name: string
  sentences: [string] | [string, string]
  /** One-sentence caption for the figure on the concept page. */
  caption: string
  /** Synthetic shapes are drawn: show the "illustrative" marker. */
  illustrative: boolean
}

export const EXPLAINERS: Record<ExplainerId, ExplainerMeta> = {
  'flow-matching': {
    id: 'flow-matching',
    name: 'Flow matching',
    sentences: [
      'Diffusion learns to reverse a process that gradually adds noise, and its sampling paths from noise to data curve.',
      'Flow matching regresses a vector field whose optimal-transport paths are straight lines, so even a few integration steps land on the data.',
    ],
    caption: 'The same noise samples travel to the same data along curved diffusion paths and straight flow-matching paths; fewer steps make the curved paths miss.',
    illustrative: true,
  },
  'action-tokenization': {
    id: 'action-tokenization',
    name: 'Action tokenization',
    sentences: [
      'Binning gives every action dimension at every step its own token, so a high-frequency chunk needs one token per step.',
      'FAST applies a discrete cosine transform to the whole chunk, rounds the coefficients and compresses the few non-zero ones with byte-pair encoding.',
    ],
    caption: 'One action dimension over a 50-step chunk, tokenized by uniform binning and by FAST-style DCT compression.',
    illustrative: true,
  },
  'action-chunking': {
    id: 'action-chunking',
    name: 'Action chunking',
    sentences: [
      'The policy predicts the next k actions from one observation and executes them in sequence, shortening the effective horizon k-fold.',
      'Temporal ensembling queries every step instead and averages the overlapping predictions for each step with exponential weights, which smooths the jumps between chunks.',
    ],
    caption: 'Predicted chunks, the actions actually executed and the observation times over 40 control steps.',
    illustrative: true,
  },
  'multi-system-control': {
    id: 'multi-system-control',
    name: 'Multi-system control',
    sentences: [
      'A slow vision-language system interprets the scene and instruction, and a fast action system turns its latest output into motor commands.',
      'In GR00T N1 the slow system runs at 10 Hz and the fast one at 120 Hz.',
    ],
    caption: 'One second of ticks for a slow and a fast system; each fast tick uses the most recent slow output.',
    illustrative: false,
  },
}

export const isExplainerId = (id: string): id is ExplainerId => id in EXPLAINERS
