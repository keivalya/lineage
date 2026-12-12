import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('ji2026wm4vla', locator, quote)

export default defineModel({
  id: 'wm4vla',
  name: 'WM4VLA',
  aliases: ['WM4VLA+', 'Real-Time VLAs with World Model Foresight'],
  org: ['tsinghua', 'peking-university', 'velabot-ai'],
  date: reported('2026-12-10', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'hierarchical-system', also: ['wam'] },
    wamPattern: reported(
      [{ pattern: 'video-plan-idm', planSpace: 'pixels' }],
      P('§4.2', 'directly predicts this target observation from a source image, the actions, and horizon'),
    ),
    actionRep: reported(
      { primary: 'flow-matching', also: [] },
      P('§5.1', 'The π0.5 VLA and accelerated world model share a single NVIDIA RTX 4090 GPU'),
    ),
    backbone: reported(
      { family: 'video-generation', name: 'Cosmos-Predict2.5-2B (distilled)', ref: 'cosmos-predict2-5-2b' },
      P('§4.2', 'initialize the action-conditioned rectified-flow DiT from Cosmos-Predict2.5-2B'),
    ),
  },
  summary: 'Real-time asynchronous VLA framework using a 31.3 ms distilled horizon-conditioned Cosmos world model to forecast execution-time RGB frames before policy chunk inference.',
  delta: 'Replaces stale-frame asynchronous VLA execution with 31.3 ms skip-dynamics visual forecasting aligned to the execution boundary.',
  inference: {
    controlHz: reported(20, P('§5.1', 'The controller runs at 20 Hz, the VLA predicts H=50 actions')),
    chunk: reported(50, P('§5.1', 'the VLA predicts H=50 actions, and replanning occurs after s=16 executed actions')),
    executeSteps: reported(16, P('§5.1', 'replanning occurs after s=16 executed actions')),
    denoiseSteps: reported(1, P('§5.4, Table 4', 'Rows from DMD2 onward use one denoising step')),
    latencyMs: reported(31.3, P('Abstract', 'reduces latency from 4.18 s to 31.3 ms on a single RTX 4090 GPU'), {
      asReported: '31.3 ms',
      note: 'World-model foresight latency on RTX 4090; paired π0.5 VLA latency is 63.7 ms (§5.1).',
    }),
    hardware: reported('NVIDIA RTX 4090', P('Abstract', 'on a single consumer-grade NVIDIA RTX 4090 GPU')),
    async: reported(true, P('§4.1', 'coordinates ongoing robot execution with sequential world-model forecasting and VLA inference')),
  },
  lineage: [
    {
      parent: 'pi05',
      relation: 'built-on',
      delta: 'Feeds distilled execution-time RGB forecasts into frozen or adapted π0.5 to close observation-execution misalignment.',
      sources: [P('§5.1'), P('§5.2')],
    },
  ],
  evals: [
    {
      benchmark: 'real-world',
      protocol: 'real-world/author-reported',
      metric: 'reported',
      value: 62,
      trials: 50,
      setting: 'fine-tuned',
      reportedBy: 'authors',
      claim: 'Franka Research 3 dynamic conveyor picking achieves 62% success (31/50) versus 52% for RTC and 46% synchronous.',
      sources: [P('§5.2, Table 3')],
    },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2612.17132',
    project: 'https://wm4vla.github.io/',
  },
  lastVerified: '2026-12-12',
})
