import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('reed2022gato', locator, quote)

export default defineModel({
  id: 'gato',
  name: 'Gato',
  aliases: ['DeepMind Gato'],
  org: ['google-deepmind'],
  date: reported('2022-05-12', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'generalist-policy', also: [] },
    actionRep: reported({ primary: 'discrete-bins', also: [] }, P('§2')),
    backbone: reported({ family: 'scratch', name: '1.2B decoder-only Transformer' }, P('§2.3')),
  },
  summary: 'Multi-modal, multi-task 1.2B generalist agent serializing images, text, and robot actions into a single token sequence; text and actions are discrete, image patches are ResNet-embedded.',
  lineage: [
    { parent: 'transformer-2017', relation: 'built-on', delta: 'Instantiates a 1.18B decoder-only Transformer over serialized multimodal and control tokens.', sources: [P('§2.3')] },
    { parent: 'gpt-2', relation: 'inspired-by', delta: 'Follows the decoder-only autoregressive Transformer paradigm across text, vision, and control.', sources: [P('§2.3')] },
    { parent: 'decision-transformer', relation: 'inspired-by', delta: 'Scales sequence-modeling control from single-domain RL to a single multi-task generalist policy.', sources: [P('§6', 'The most closely related architectures to that of Gato are Decision Transformers')] },
  ],
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(1.18e9, [P('§5.1', 'a 79M model, a 364M model, and a 1.18B model (Gato)'), P('App. C.1, Table 5')], {
      asReported: '1.18B',
      note: '§2.3 rounds this to "a 1.2B parameter decoder-only transformer".',
    }),
  },
  inference: {
    controlHz: reported(20, P('App. G', 'The robot setup for RGB stacking has a 20Hz control rate'), {
      note: 'Real Sawyer RGB-stacking setup; the 1.18B model overran the 0.05 s step by about 0.01 s on an RTX 3090 (App. G).',
    }),
    chunk: reported(1, P('App. G', 'sample all tokens corresponding to a robot action in a single model inference step'), {
      confidence: 'medium',
      note: 'For real-robot evaluation Gato samples one action per inference step, with the context shortened to one timestep (App. G).',
    }),
  },
  links: {
    paper: 'https://arxiv.org/abs/2205.06175',
    video: {
      url: "https://www.youtube.com/watch?v=g8eAr0XCLC4",
      title: "A Generalist Agent (GATO) - Scott Reed & Gabriel Barth-Maron & Jackie Kay",
      channel: "Robot Learning Workshop",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
