import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('wang2026qwenvla', locator, quote)

export default defineModel({
  id: 'qwen-vla',
  name: 'Qwen-VLA',
  aliases: ['Qwen-VLA-Base', 'Qwen-VLA-Instruct'],
  org: ['alibaba'],
  date: reported('2026-05-28', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported(
      { primary: 'flow-matching', also: [] },
      P('§2.2', 'attach a single-stream DiT-style flow matching policy as an action expert'),
    ),
    backbone: reported(
      { family: 'vlm', name: 'Qwen3.5-4B' },
      P('§1', 'Qwen-VLA is built upon Qwen3.5-4B, a natively multimodal backbone from Qwen families'),
    ),
  },
  summary: 'Unified Alibaba Qwen VLA pairing Qwen3.5-4B with a 1.15B DiT flow-matching action expert, embodiment-aware prompting, text-to-action pretraining, and PPO RL across manipulation and navigation.',
  delta: 'Unifies manipulation, navigation, and trajectory prediction in one embodiment-prompted Qwen3.5-4B + 1.15B DiT model with text-to-action pretraining and PPO.',
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(5_150_000_000, P('§2.2', 'action expert contains approximately 1.15B parameters'), {
      asReported: '4B + 1.15B',
      confidence: 'medium',
      note: 'Qwen3.5-4B multimodal backbone (§1) plus 1.15B single-stream DiT action expert (§2.2).',
    }),
  },
  inference: {
    chunk: reported(16, P('§5.1.1', 'For all benchmarks, we set the action chunk length H=16'), {
      note: '16 action steps for manipulation (§4.1, §5.1.1); 8 waypoints for navigation (§4.1).',
    }),
  },
  lineage: [
    {
      parent: 'pi05',
      relation: 'inspired-by',
      delta: 'Extends VLM + flow-matching action expert VLAs to unified manipulation and navigation via embodiment-aware prompting and PPO RL.',
      sources: [P('§1'), P('§2.2')],
    },
  ],
  evals: [
    {
      benchmark: 'libero',
      protocol: 'libero/avg-4-suites',
      metric: 'success-rate',
      value: 97.9,
      setting: 'fine-tuned',
      reportedBy: 'authors',
      variant: 'Qwen-VLA-Instruct (generalist)',
      conditions: { training: 'multi-suite' },
      sources: [P('§5.1.1, Table 4', 'Qwen-VLA-Instruct simultaneously achieves 97.9% on LIBERO')],
    },
    {
      benchmark: 'real-world',
      protocol: 'real-world/author-reported',
      metric: 'reported',
      value: 76.9,
      setting: 'fine-tuned',
      reportedBy: 'authors',
      variant: 'Qwen-VLA-Instruct',
      claim: 'Attains 76.9% average out-of-distribution success on real-world bimanual ALOHA manipulation experiments.',
      sources: [P('Abstract', 'attaining 76.9% average OOD success in real-world ALOHA experiments')],
    },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2605.30280',
    project: 'https://qwen.ai/blog?id=qwenvla',
    code: 'https://github.com/QwenLM/Qwen-VLA',
  },
  lastVerified: '2026-12-12',
})
