import { defineModel, reported, src } from '@/schema/define'

const B = (locator: string, quote?: string) => src('bfl2026flux3action', locator, quote)
const H = (locator: string, quote?: string) => src('bfl2026flux3actioncard', locator, quote)
const C = (locator: string, quote?: string) => src('bfl2026flux3actioncode', locator, quote)

export default defineModel({
  id: 'flux-3-action',
  name: 'FLUX 3 Action',
  aliases: ['F3A', 'FLUX.3 Action', 'flux-3-action-base'],
  org: ['black-forest-labs'],
  date: reported('2026-09', B('header'), { note: 'The Hugging Face weight repositories were created on 2026-09-22.' }),
  tier: 'C',
  facets: {
    class: { primary: 'wam', also: [] },
    wamPattern: reported(
      [{ pattern: 'joint-generation' }],
      B('Fig. 3', 'FLUX 3 Action jointly predicts future video and robot actions.'),
    ),
    actionRep: reported({ primary: 'joint-video-action', also: [] }, B('Fig. 3', 'FLUX 3 Action jointly predicts future video and robot actions.')),
    backbone: reported({ family: 'unified-multimodal', name: 'FLUX 3', ref: 'flux-3' }, B('introduction', 'derived from our multimodal FLUX 3 backbone')),
  },
  summary:
    'Open-weight 7B world action model adapted from the multimodal FLUX 3 backbone that jointly predicts future video and 32-step robot action chunks at 15 Hz.',
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(7e9, [B('introduction', 'an open-weight 7B world-action-model'), C('README', 'FLUX 3 Action is an open weights 7B world action model')], {
      asReported: '7B',
      note: 'The black-forest-labs/flux-3-action-droid fine-tune holds 6,947,058,944 parameters (safetensors metadata); the gated base repository exposes no count.',
    }),
  },
  inference: {
    chunk: reported(32, B('Table 3: F3 + C3 row'), { note: 'Table 3 gives 32 actions per prediction at 15 Hz, a 2.13 s chunk.' }),
    controlHz: reported(15, B('Table 3: F3 + C3 row')),
  },
  links: {
    project: 'https://bfl.ai/blog/flux-3-action',
    code: 'https://github.com/black-forest-labs/flux-action',
    weights: 'https://huggingface.co/black-forest-labs/flux-3-action-base',
    license: reported('FLUX Kommunity License', H('model card metadata: license_name', 'flux-kommunity-license'), {
      note: 'Weights are gated; the flux-action code repository is Apache-2.0.',
    }),
    video: {
      url: "https://www.youtube.com/watch?v=3GPM-fcqcFs",
      title: "FLUX 3 Action GitHub Explained: Predictive Video and Action for Robot Control",
      channel: "Alex Hitt",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
