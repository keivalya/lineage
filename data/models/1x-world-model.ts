import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('1x2026worldmodel', locator, quote)

export default defineModel({
  id: '1x-world-model',
  name: '1X World Model',
  aliases: ['1XWM'],
  org: ['1x'],
  date: reported('2026-01-12', P('1X Technologies release post')),
  tier: 'C',
  facets: {
    class: { primary: 'wam', also: ['world-model-adjacent'] },
    actionRep: reported({ primary: 'video-then-idm', also: [] }, P('Architecture overview')),
    backbone: reported({ family: 'video-generation', name: '14B video world model' }, P('Architecture overview')),
    wamPattern: reported([{ pattern: 'video-plan-idm' }], P('Architecture overview')),
  },
  summary: '14B video-pretrained generative world model paired with an inverse dynamics model driving the NEO humanoid robot directly from text-conditioned video predictions.',
  lineage: [
    { parent: 'unipi', relation: 'inspired-by', delta: 'Scales text-conditioned video generation plus inverse dynamics to a 14B humanoid foundation policy.', sources: [P('Architecture overview')] },
  ],
  links: {
    project: 'https://1x.tech/discover/world-model-self-learning',
    video: {
      url: "https://www.youtube.com/watch?v=NL0DhIcfWNk",
      title: "Ep#61: 1x World Model",
      channel: "RoboPapers",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
