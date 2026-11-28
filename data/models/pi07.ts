import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string) => src('pi2026pi07', locator)

export default defineModel({
  id: 'pi07',
  name: 'π0.7',
  aliases: ['pi0.7', 'pi 0.7'],
  org: ['physical-intelligence'],
  date: reported('2026-04-16', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'flow-matching', also: [] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'Gemma 3 4B', ref: 'gemma-3-4b' }, P('§3')),
  },
  summary: 'Steerable generalist VLA combining a Gemma 3 4B VLM, 860M flow-matching action expert, video-history memory, and metadata prompting.',
  delta: 'Adds multi-scale embodied memory, episode metadata conditioning, and visual subgoal guidance on top of the Gemma 3 4B flow architecture.',
  lineage: [{ parent: 'pi-star-06', relation: 'successor', delta: 'Adds multi-scale video memory, metadata prompting, and subgoal conditioning.', sources: [P('§1')] }],
  links: { paper: 'https://arxiv.org/abs/2604.15483' },
  lastVerified: '2026-11-28',
})
