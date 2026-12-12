import { defineModel, na, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('li2026robolive', locator, quote)

export default defineModel({
  id: 'robolive',
  name: 'RoboLive',
  aliases: ['Latent2Target', 'RoboLive Latent2Target'],
  org: ['uiuc'],
  date: reported('2026-12-09', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'hierarchical-system', also: [] },
    actionRep: reported(
      { primary: 'continuous-regression', also: [] },
      P('Abstract', 'control interface that reads continuous action targets directly from VLM latents'),
    ),
    backbone: reported(
      { family: 'vlm', name: 'Qwen3.8-Flash-Next (frozen)' },
      P('§4.1, Table 2'),
    ),
    control: reported('hierarchical-language', P('§3.3', 'Composition runs at events, grounding back to back, controller runs at 20 Hz')),
  },
  summary: 'Real-time VLM manipulation harness reading 3D action targets from frozen VLM prefill attention via a 0.22M probe at 4–5 Hz to drive a 20 Hz servo loop.',
  delta: 'Eliminates stop-and-think coordinate decoding and external segmenters by probing prefill attention maps directly at 4–5 Hz.',
  inference: {
    controlHz: reported(20, P('§3.3', 'grounding runs back to back, and the controller runs at 20 Hz')),
    denoiseSteps: na({ note: 'Uses a 0.22M convolutional attention probe and 20 Hz closed-loop motion blocks (§3.2–3.3).' }),
    latencyMs: reported(190, P('§4.3, Table 4'), {
      asReported: '0.19 s',
      note: 'Latent2Target prefill + probe grounding latency (4–5 Hz), 17× faster than text-decoded bounding boxes (3.3 s).',
    }),
    async: reported(true, P('§3.3', 'runs three loops over a shared state holding current block and latest target')),
  },
  lineage: [
    {
      parent: 'aspire',
      relation: 'inspired-by',
      delta: 'Replaces stop-and-think agentic coding loops with decoding-free prefill attention probing and continuous 20 Hz servoing.',
      sources: [P('§2.2', 'Recent agentic harnesses such as CaP-X, ASPIRE, Harness VLA')],
    },
    {
      parent: 'cap-x',
      relation: 'inspired-by',
      delta: 'Transfers frozen-VLM compositional manipulation to moving objects without pausing the robot for tool calls.',
      sources: [P('§2.2'), P('§4.7, Table 6')],
    },
  ],
  evals: [
    {
      benchmark: 'real-world',
      protocol: 'real-world/author-reported',
      metric: 'reported',
      value: 96,
      trials: 25,
      setting: 'zero-shot',
      reportedBy: 'authors',
      claim: 'Transfers zero-shot from simulation to a physical xArm6, succeeding in 24 of 25 trials across five tasks.',
      sources: [P('§4.7, Table 6', 'RoboLive succeeds in 24 of 25 trials in 13.4 to 38.2 s')],
    },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2612.15093',
    project: 'https://robolive-latent2target.github.io/',
  },
  lastVerified: '2026-12-12',
})
