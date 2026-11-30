import { defineModel, reported, src } from '@/schema/define'

const R = (locator: string) => src('nvidia2026gr00t2', locator)
const W = (locator: string, quote?: string) => src('nvidia2026gr00t2whitepaper', locator, quote)

export default defineModel({
  id: 'gr00t-2',
  name: 'GR00T 2',
  aliases: ['Isaac GR00T 2', 'GR00T 2 Turbo'],
  org: ['nvidia'],
  date: reported('2026-11-01', R('Overview')),
  tier: 'C',
  facets: {
    class: { primary: 'wam', also: ['vla'] },
    actionRep: reported({ primary: 'joint-video-action', also: [] }, R('Architecture')),
    backbone: reported(
      { family: 'video-generation', name: 'Cosmos-Predict2.5-2B', ref: 'cosmos-predict2-5-2b' },
      W('§2', 'GR00T 2 is built on Cosmos-Predict2.5-2B, a video diffusion transformer'),
    ),
  },
  summary: 'World-action foundation model jointly denoising future video and action chunks in one DiT on a Cosmos backbone.',
  delta: 'Unifies GR00T with joint video-action world modeling instead of a separate VLM and action expert.',
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(2e9, W('§2', 'tokens in one sequence that a single 2B-parameter transformer processes'), {
      asReported: '2B',
      confidence: 'medium',
      note: 'Count for the joint video-action transformer initialized from Cosmos-Predict2.5-2B. It leaves out the frozen Wan 2.1 video VAE and the frozen Cosmos-Reason1 instruction encoder. GR00T 2 Turbo keeps the same 2B transformer with a Wan 2.2 VAE (§2).',
    }),
  },
  inference: {
    controlHz: reported(30, W('App. G.2, Table 21', '48 predicted actions (1.6 s at 30 Hz)'), {
      confidence: 'medium',
      note: 'YAM and Dexter setups. UMI-direct YAM policies also run at 30 Hz inside a 60 Hz control loop (App. E.2); the human-to-sim-to-real Sharpa tasks ran at 20 Hz (App. B.5); on the G1, SONIC executes Turbo plans at 50 Hz (§4.6.1).',
    }),
    chunk: reported(48, W('App. I.1', 'Dexter uses three camera views in four model slots and a 48-action prediction horizon'), {
      note: 'YAM also uses a 48-action horizon. The GR00T 2 Turbo checkpoint for the Unitree G1 predicts 80 actions (1.6 s of whole-body motion tokens).',
    }),
    executeSteps: reported(30, W('App. G.2, Table 21', 'of which the first 30 are executed per policy call'), {
      confidence: 'medium',
      note: 'Visual-steering YAM and Dexter checkpoints; UMI-direct YAM policies also execute 30 of 48 (App. E.2).',
    }),
  },
  lineage: [
    { parent: 'gr00t-n1-7', relation: 'successor', delta: 'Transitions GR00T to joint future-video and action-chunk denoising.', sources: [R('Overview')] },
    { parent: 'dreamzero', relation: 'inspired-by', delta: 'Adopts joint video-action world modeling demonstrated in DreamZero.', sources: [R('Overview')] },
  ],
  links: {
    paper: 'https://research.nvidia.com/labs/gear/gr00t-2/assets/gr00t2_whitepaper.pdf',
    project: 'https://research.nvidia.com/labs/gear/gr00t-2',
    video: {
      url: "https://www.youtube.com/watch?v=AftuizPLksQ",
      title: "A robot model that imagines the future: NVIDIA GR00T 2 explained",
      channel: "paper2video",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
