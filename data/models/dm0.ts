import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('dexmal2026dm0', locator, quote)
const M = (locator: string, quote?: string) => src('dexmal2026dm0basecard', locator, quote)
const R = (locator: string, quote?: string) => src('dexmal2026robochallengeinference', locator, quote)
const C = (locator: string, quote?: string) => src('dexmal2025dexboticrepo', locator, quote)

export default defineModel({
  id: 'dm0',
  name: 'DM0',
  aliases: ['Dexmal DM0'],
  org: ['dexmal'],
  date: reported('2026-02-16', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'flow-matching', also: [] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'Qwen3-1.7B', ref: 'qwen3-1-7b' }, P('§3')),
  },
  summary: 'Embodied reasoning VLA pairing a Qwen3-1.7B language base and perception encoder with a flow-matching action expert.',
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(2e9, P('§4.2', 'DM0, despite having only 2B parameters'), {
      asReported: '2B',
      confidence: 'medium',
      note: 'The DM0-base model card lists a 2.4B model size. The DM0-base checkpoint holds 2,897,919,008 parameters (safetensors metadata: total), including an untied 312,731,648-parameter lm_head.weight.',
    }),
  },
  inference: {
    controlHz: reported(10, [R('configs/default.yaml: duration', 'duration: 0.1'), R('README: Configuration', 'Duration per action (seconds)')], {
      confidence: 'medium',
      note: 'Default for the RoboChallenge Table30 deployment (0.1 s per action); a few task configs override it (0.05, 0.185 or 0.2 s). The paper does not state a control rate.',
    }),
    chunk: reported(50, P('§4.1', 'We set the action horizon to 50 steps'), {
      note: 'RoboChallenge specialist and generalist fine-tuning. The inference configs execute the first 10 to 50 actions of each chunk, set per task (action_horizon; default 15).',
    }),
  },
  links: {
    paper: 'https://arxiv.org/abs/2602.14974',
    code: 'https://github.com/dexmal/dexbotic',
    weights: 'https://huggingface.co/Dexmal/DM0-base',
    license: reported('MIT (code); CC, variant not stated (weights)', [C('LICENSE', 'MIT License'), M('model card: license', 'license: cc')], {
      confidence: 'medium',
      note: 'The DM0 model cards give only "cc" and do not name a Creative Commons license.',
    }),
  },
  lastVerified: '2026-11-28',
})
