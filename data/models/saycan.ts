import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string) => src('ichter2022saycan', locator)

export default defineModel({
  id: 'saycan',
  name: 'SayCan',
  aliases: ['PaLM-SayCan'],
  org: ['google', 'everyday-robots'],
  date: reported('2022-04-04', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'hierarchical-system', also: [] },
    actionRep: reported({ primary: 'continuous-regression', also: [] }, P('§3')),
    backbone: reported({ family: 'llm', name: 'PaLM 540B' }, src('ichter2022saycan', 'arXiv v2, §5, p. 6', 'The LLM used is 540B PaLM'), {
      note: 'PaLM-SayCan arrived in arXiv v2 (2022-08); the first version (2022-04) used FLAN.',
    }),
  },
  summary: 'Hierarchical robot planner multiplying LLM skill probabilities with learned affordance value functions to ground language in real-world skills.',
  links: {
    paper: 'https://arxiv.org/abs/2204.01691',
    code: 'https://github.com/google-research/google-research/tree/master/saycan',
    video: {
      url: "https://www.youtube.com/watch?v=X4S8F3bwuuw",
      title: "Author Interview: SayCan - Do As I Can, Not As I Say: Grounding Language in Robotic Affordances",
      channel: "Yannic Kilcher",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
