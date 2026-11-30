import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('lee2025molmoact', locator, quote)
const M = (locator: string, quote?: string) => src('allenai2025molmoact7bdcard', locator, quote)

export default defineModel({
  id: 'molmoact',
  name: 'MolmoAct',
  aliases: ['MolmoAct-7B'],
  org: ['allenai'],
  date: reported('2025-08-11', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'discrete-bins', also: [] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'SigLIP 2 + Qwen2.5-7B (MolmoAct-7B-D)', ref: 'qwen2-5-7b' }, P('§3')),
  },
  summary: 'Action reasoning model built on SigLIP 2 and Qwen2.5-7B that predicts depth-aware tokens and 2D spatial trajectory traces before acting.',
  lineage: [
    { parent: 'siglip-2', relation: 'built-on', delta: 'Encodes visual observations with ViT-So400M/14 SigLIP 2 in MolmoAct-7B-D.', sources: [P('§3'), src('tschannen2025siglip2', '§2')] },
    { parent: 'olmo-2', relation: 'built-on', delta: 'Uses OLMo 2 7B as the fully open language backbone in the MolmoAct-7B-O variant.', sources: [P('§3'), src('olmo2024olmo2', '§2')] },
    { parent: 'molmo-7b', relation: 'inspired-by', delta: 'Extends the Molmo VLM architecture and PixMo spatial grounding to action reasoning.', sources: [P('§3')] },
    { parent: 'ecot', relation: 'inspired-by', delta: 'Advances embodied reasoning before acting from text-only CoT to depth tokens and 2D trajectory traces.', sources: [P('§2')] },
    { parent: 'tracevla', relation: 'inspired-by', delta: 'Predicts future 2D trajectory traces autoregressively as an intermediate action-reasoning representation.', sources: [P('§2')] },
  ],
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(8119417808, [M('safetensors metadata: total'), P('Table 3')], {
      note: 'MolmoAct-7B-D checkpoint. Table 3 lists 383M for the image encoder, 121M for the connector and 7.6B for the LLM; MolmoAct-7B-O holds 7,656,630,272 parameters.',
    }),
  },
  inference: {
    chunk: reported(8, P('Table 7', '8 Steps (Predict 8; Execute All 8 Open-loop)'), {
      confidence: 'medium',
      note: 'Post-training setting for LIBERO; real-world post-training also uses 8-step chunks with closed-loop prediction (Tables 10 to 14). The paper gives no chunk for the pre- and mid-trained checkpoint.',
    }),
    executeSteps: reported(8, P('Table 7', '8 Steps (Predict 8; Execute All 8 Open-loop)'), {
      confidence: 'medium',
      note: 'LIBERO post-training setup.',
    }),
  },
  links: {
    paper: 'https://arxiv.org/abs/2508.07917',
    code: 'https://github.com/allenai/molmoact',
    weights: 'https://huggingface.co/allenai/MolmoAct-7B-D-0812',
    license: reported('Apache-2.0', M('model card: license', 'license: apache-2.0')),
    video: {
      url: "https://www.youtube.com/watch?v=CJyL4V2Cx1A",
      title: "Chris Matthieu Interviews the Team Behind MolmoAct (Physical AI)",
      channel: "RealSense",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
