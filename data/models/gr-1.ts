import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('wu2023gr1', locator, quote)
const C = (locator: string, quote?: string) => src('bytedance2024gr1repo', locator, quote)

export default defineModel({
  id: 'gr-1',
  name: 'GR-1',
  aliases: ['ByteDance GR-1'],
  org: ['bytedance'],
  date: reported('2023-12-20', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'wam', also: [] },
    actionRep: reported({ primary: 'continuous-regression', also: [] }, P('§3')),
    backbone: reported({ family: 'vision-encoder', name: 'MAE ViT', ref: 'mae-vit' }, P('§3.1')),
  },
  summary: 'GPT-style transformer pretrained on large-scale video prediction and fine-tuned to predict future frames and robot actions.',
  lineage: [
    { parent: 'clip-vit', relation: 'built-on', delta: 'Uses a frozen CLIP text encoder to condition video and action prediction on language.', sources: [P('§3.1')] },
    { parent: 'gpt-2', relation: 'built-on', delta: 'Uses a GPT-style causal Transformer backbone for joint video and action prediction.', sources: [P('§3.2')] },
    { parent: 'decision-transformer', relation: 'inspired-by', delta: 'Extends causal sequence-modeling control with large-scale video pretraining.', sources: [P('§2')] },
  ],
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(195e6, P('App. A.1', 'GR-1 contains 195M parameters, in which 46M of them are trainable'), {
      asReported: '195M',
      note: '46M are trainable; the CLIP text encoder and MAE image encoder stay frozen (§3.3).',
    }),
  },
  inference: {
    chunk: reported(1, C('evaluation/calvin_evaluation.py: step', '# Use the last action'), {
      confidence: 'medium',
      note: 'Each [ACT] token predicts one arm and gripper action (§3.2.3); the CALVIN evaluation executes only the action for the latest timestep.',
    }),
  },
  links: {
    paper: 'https://arxiv.org/abs/2312.13139',
    code: 'https://github.com/bytedance/GR-1',
    weights: 'https://lf-robot-opensource.bytetos.com/obj/lab-robot-public/gr1_code_release/snapshot_ABCD.pt',
    license: reported('Apache-2.0', C('README: License', 'This project is licensed under the [Apache-2.0 License](LICENSE.txt).')),
  },
  lastVerified: '2026-11-28',
})
