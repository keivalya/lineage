import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('qu2025spatialvla', locator, quote)
const M = (locator: string, quote?: string) => src('ipec2025spatialvla4bcard', locator, quote)

export default defineModel({
  id: 'spatialvla',
  name: 'SpatialVLA',
  aliases: ['Spatial-VLA'],
  org: ['shanghai-ai-lab'],
  date: reported('2025-01-27', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'discrete-bins', also: [] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'PaliGemma 2 3B', ref: 'paligemma-2-3b' }, P('§3')),
  },
  summary: '3D-aware VLA built on PaliGemma 2 with Ego3D position encodings and adaptive action grids for cross-robot transfer.',
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(3.5e9, [P('§IV-A', 'while using significantly fewer model parameters (3.5B vs 55B)'), M('safetensors metadata: total')], {
      asReported: '3.5B',
      confidence: 'medium',
      note: 'The released spatialvla-4b-224-pt checkpoint holds 4,027,854,731 parameters in safetensors, including the frozen ZoeDepth estimator, which the paper puts at 8.6% of parameters (App. C).',
    }),
  },
  inference: {
    chunk: reported(4, [
      P('§IV', 'predicts a chunk of T=4 future actions'),
      M('processor_config.json: action_chunk_size', '"action_chunk_size": 4'),
    ], { note: 'Each chunk is 12 spatial action tokens; the model executes the ensembled actions before predicting the next chunk (§IV).' }),
    controlHz: reported(10, P('App. D', 'collected via human teleoperation using a Spacemouse device, sampled at 10Hz'), {
      confidence: 'medium',
      note: 'Rate of the Franka fine-tuning demonstrations, not a stated execution rate. The model itself runs at about 20 Hz on one RTX 4090 (§IV, App. D).',
    }),
  },
  links: {
    paper: 'https://arxiv.org/abs/2501.15830',
    project: 'https://spatialvla.github.io/',
    code: 'https://github.com/SpatialVLA/SpatialVLA',
    weights: 'https://huggingface.co/IPEC-COMMUNITY/spatialvla-4b-224-pt',
    license: reported('MIT', M('model card: license', 'license: mit')),
    video: {
      url: "https://www.youtube.com/watch?v=9sIxndY79-M",
      title: "[논문 리뷰] SpatialVLA: Exploring Spatial Representations for Visual-Language-Action Model",
      channel: "iRASC Lab: Intelligent Robotics at Gachon Univ",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
