import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('pi2026pi07', locator, quote)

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
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(5e9, P('§IV', 'The model has about 5B total parameters.'), {
      asReported: 'about 5B',
      qualifier: 'about',
      note: 'A Gemma 3 4B VLM backbone (including a 400M vision encoder) plus an 860M flow-matching action expert (§IV).',
    }),
  },
  inference: {
    controlHz: reported(50, P('§VIII', 'all other robots run at 50 Hz'), {
      note: 'Mobile bimanual, static bimanual (BiPi) and single-arm robots; the UR5e cross-embodiment robots run at 20 Hz.',
    }),
    chunk: reported(50, P('§VI-B', 'representing an action chunk of 50 steps'), {
      note: 'At test time the robot executes 15 or 25 steps of each chunk, depending on the experiment (§VII).',
    }),
  },
  lineage: [
    { parent: 'pi-star-06', relation: 'successor', delta: 'Adds multi-scale video memory, metadata prompting, and subgoal conditioning.', sources: [P('§1')] },
    { parent: 'mem', relation: 'built-on', delta: 'Incorporates the MEM multi-scale video-history and language memory architecture.', sources: [P('§3')] },
    { parent: 'bagel', relation: 'built-on', delta: 'Uses a BAGEL-based world model to generate visual subgoal images for conditioning.', sources: [P('§3'), src('deng2025bagel', '§2')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2604.15483',
    video: {
      url: "https://www.youtube.com/watch?v=pzolgvyWEFY",
      title: "Quan Vuong: π0.7, A Generalist Model with Emergent Capabilities [ETHZ Robot Learning 2026]",
      channel: "Oier Mees",
      kind: "lecture",
    },
  },
  lastVerified: '2026-11-28',
})
