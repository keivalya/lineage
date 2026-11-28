import { defineModel, na, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('capx2026team', locator, quote)
const C = (locator: string, quote?: string) => src('capgym2026capxcode', locator, quote)

export default defineModel({
  id: 'cap-x',
  name: 'CaP-X / CaP-Agent0',
  aliases: ['CaP-X', 'CaP-Agent0', 'CaP-RL'],
  org: ['nvidia', 'uc-berkeley', 'stanford', 'cmu'],
  date: reported('2026-03-23', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'hierarchical-system', also: [] },
    actionRep: reported({ primary: 'continuous-regression', also: [] }, P('§3')),
  },
  summary: 'Code-as-policy robot harness, benchmark (CaP-Gym), training-free multi-turn agent (CaP-Agent0), and GRPO RL recipe (CaP-RL) over low-level primitives.',
  lineage: [
    { parent: 'code-as-policies', relation: 'successor', delta: 'Scales code-as-policy to multi-turn stateful REPL feedback, visual differencing, and GRPO RL.', sources: [P('§1')] },
    { parent: 'maestro', relation: 'inspired-by', delta: 'Standardizes agentic robot-use harnesses across Robosuite, LIBERO-PRO, and BEHAVIOR.', sources: [P('§2')] },
    { parent: 'grpo', relation: 'built-on', delta: 'Uses GRPO reinforcement learning in CaP-RL to post-train Qwen2.5-Coder-7B-Instruct.', sources: [P('§5'), src('shao2024deepseekmath', '§4.1')] },
  ],
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: na({
      sources: [
        P('§4', 'a training-free, agentic infrastructure for robot control'),
        P('§5', 'post-train a Qwen2.5-Coder-7B-Instruct base model'),
        C('README'),
      ],
      note: 'CaP-Agent0 runs on external frontier models (Gemini-3-Pro, GPT-5.2, Claude Opus). CaP-RL post-trains Qwen2.5-Coder-7B-Instruct with GRPO (§5), and no CaP-RL checkpoint is released.',
    }),
  },
  links: {
    paper: 'https://arxiv.org/abs/2603.22435',
    code: 'https://github.com/capgym/cap-x',
    license: reported('MIT', C('LICENSE')),
  },
  lastVerified: '2026-11-28',
})
