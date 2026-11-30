import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string) => src('yu2026twinbrainvla', locator)

export default defineModel({
  id: 'twinbrainvla',
  name: 'TwinBrainVLA',
  aliases: ['TwinBrain-VLA'],
  org: ['zgca', 'hit', 'zgci', 'hust', 'hkust-gz', 'buaa', 'east-china-normal-university', 'casia', 'deepcybo'],
  date: reported('2026-01-20', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'flow-matching', also: [] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'Qwen2.5-VL-3B', ref: 'qwen2-5-vl-3b' }, P('§3'), {
      note: 'The paper also builds a Qwen3-VL-4B version (App. B), which gives its best results: 64.5% vs 58.4% on SimplerEnv (§5.1) and 54.6% vs 53.5% on RoboCasa (§5.2). LIBERO uses only the Qwen3-VL-4B version (App. F).',
    }),
  },
  summary: 'Asymmetric dual-VLM architecture pairing a frozen generalist VLM with a trainable embodied specialist VLM and a flow-matching DiT.',
  lineage: [{ parent: 'pi0', relation: 'inspired-by', delta: 'Preserves generalist VLM semantics via a frozen twin branch alongside a flow-matching expert.', sources: [P('§1')] }],
  links: {
    paper: 'https://arxiv.org/abs/2601.14133', code: 'https://github.com/ZGC-EmbodyAI/TwinBrainVLA',
    video: {
      url: "https://www.youtube.com/watch?v=cAy8QbVXmmE",
      title: "TwinBrainVLA: VLM 기반 비대칭 Mixture-of-Transformers로 일반화된 로봇 제어 강화",
      channel: "CosmoX",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
