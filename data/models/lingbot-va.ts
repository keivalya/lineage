import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('robbyant2026lingbotva', locator, quote)
const C = (locator: string, quote?: string) => src('robbyant2026lingbotvacode', locator, quote)

export default defineModel({
  id: 'lingbot-va',
  name: 'LingBot-VA',
  aliases: ['LingBot VA'],
  org: ['robbyant'],
  date: reported('2026-01-29', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'wam', also: [] },
    actionRep: reported({ primary: 'joint-video-action', also: [] }, P('§3')),
    backbone: reported({ family: 'video-generation', name: 'Wan2.2-5B', ref: 'wan2-2-5b' }, P('§3')),
  },
  summary: 'Causal world-action model performing autoregressive flow matching over interleaved Wan2.2 video latents and action chunks.',
  lineage: [{ parent: 'lingbot-vla', relation: 'inspired-by', delta: 'Extends Robbyant generalist control from VLM flow matching to causal video-action world modeling.', sources: [P('§1')] }],
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(5.3e9, P('§4.2', 'a total model size of 5.3B parameters'), {
      asReported: '5.3B',
      note: 'A Wan2.2-5B video stream plus an action stream of about 350M parameters (§4.2).',
    }),
  },
  inference: {
    chunk: reported(32, [P('§3.3'), C('wan_va/configs/va_robotwin_cfg.py: frame_chunk_size, action_per_frame', 'frame_chunk_size = 2')], {
      confidence: 'medium',
      note: 'RoboTwin 2.0 config: 2 video frames per chunk × 16 actions per frame (action_per_frame = 16); §3.3 gives τK actions per chunk. Chunk size is variable by design; the Franka config uses 4 × 20.',
    }),
    controlHz: reported(50, P('§4.3.2', 'maintaining the action frequency at 50Hz'), {
      confidence: 'medium',
      note: 'The action rate of the RoboTwin 2.0 training data (video downsampled to 12.5 Hz); the paper does not state the real-robot control rate.',
    }),
  },
  links: {
    paper: 'https://arxiv.org/abs/2601.21998',
    code: 'https://github.com/robbyant/lingbot-va',
    weights: 'https://huggingface.co/robbyant/lingbot-va-base',
    license: reported('Apache-2.0', C('LICENSE.txt')),
    video: {
      url: "https://www.youtube.com/watch?v=QbEcBujPojc",
      title: "LingBot-VA: World's First Causal Video-Action World Model for Generalist Robot Control",
      channel: "Robbyant",
      kind: "spotlight",
    },
  },
  lastVerified: '2026-11-28',
})
