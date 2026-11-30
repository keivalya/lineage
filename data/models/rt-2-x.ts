import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('oneill2023open', locator, quote)
const RT2 = (locator: string, quote?: string) => src('brohan2023rt2', locator, quote)
const W = (locator: string, quote?: string) => src('brohan2023rt2project', locator, quote)

export default defineModel({
  id: 'rt-2-x',
  name: 'RT-2-X',
  aliases: ['RT2-X', 'RT-2X'],
  org: ['google-deepmind', 'open-x-embodiment-collaboration'],
  date: reported('2023-10-13', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'discrete-bins', also: [] }, P('§IV')),
    backbone: reported({ family: 'vlm', name: 'PaLI-X 55B', ref: 'pali-x-55b' }, P('§IV')),
  },
  summary: '55B-parameter RT-2-PaLI-X variant co-fine-tuned on Open X-Embodiment data for emergent cross-embodiment skills.',
  delta: 'Scales RT-2 robot co-fine-tuning from single-robot data to the multi-embodiment Open X-Embodiment corpus.',
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(55e9, P('Table I', 'RT-2-X (55B)'), {
      asReported: '55B',
      note: 'Table II also ablates a 5B RT-2-X.',
    }),
  },
  inference: {
    controlHz: reported(3, [P('§IV-C', 'each model is run at the rate required for the robot (3-10 Hz)'), RT2('§3.3', 'can run at a frequency of 1-3 Hz')], {
      asReported: '3-10 Hz',
      qualifier: 'at-least',
      confidence: 'low',
      note: 'OXE gives 3–10 Hz across robots, with RT-2-X served from a cloud service; RT-2 §3.3 says the 55B RT-2-PaLI-X runs at 1–3 Hz. No per-robot rate is given for RT-2-X.',
    }),
    chunk: reported(1, W('Approach Overview', 'the robot action at the particular time step'), {
      confidence: 'medium',
      note: 'RT-2-X keeps the RT-2 output of one tokenized action per query (OXE §IV-B).',
    }),
    executeSteps: reported(1, W('Approach Overview', 'the robot action at the particular time step'), {
      confidence: 'medium',
    }),
  },
  lineage: [{ parent: 'rt-2', relation: 'variant', delta: 'Co-fine-tunes RT-2-PaLI-X on the multi-robot Open X-Embodiment dataset.', sources: [P('§IV')] }],
  links: {
    paper: 'https://arxiv.org/abs/2310.08864',
    video: {
      url: "https://www.youtube.com/watch?v=2PVf3TMjLhE",
      title: "EE89907 (Fall 2026): Open X-Embodiment: Robotic Learning Datasets and RT-X",
      channel: "IVY & IVL Lab in KAIST",
      kind: "lecture",
    },
  },
  lastVerified: '2026-11-28',
})
