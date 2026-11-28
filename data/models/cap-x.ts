import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string) => src('capx2026team', locator)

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
  ],
  links: { paper: 'https://arxiv.org/abs/2603.22435', code: 'https://github.com/capgym/cap-x' },
  lastVerified: '2026-11-28',
})
