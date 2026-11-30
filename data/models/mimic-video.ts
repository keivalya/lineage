import { defineModel, reported, src, undisclosed } from '@/schema/define'

const P = (locator: string, quote?: string) => src('pai2025mimicvideo', locator, quote)
const C = (locator: string, quote?: string) => src('mimicvideo2026code', locator, quote)

export default defineModel({
  id: 'mimic-video',
  name: 'mimic-video',
  aliases: ['Mimic-Video'],
  org: ['mimic-robotics', 'microsoft', 'eth-zurich', 'uc-berkeley'],
  date: reported('2025-12-17', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'wam', also: [] },
    actionRep: reported({ primary: 'video-then-idm', also: [] }, P('§3')),
    backbone: reported({ family: 'video-generation', name: 'Cosmos-Predict2-2B', ref: 'cosmos-predict2-2b' }, P('§3')),
  },
  summary: 'Video-action model coupling a frozen Cosmos-Predict2 video generator with a flow-matching inverse dynamics decoder on video latents.',
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: undisclosed({
      checked: [P('§IV-C', 'Cosmos-Predict2 is an open-source 2B latent Diffusion Transformer'), P('§IV-D'), P('Table IV'), C('README')],
      note: 'No total is stated: §IV-C names the 2B Cosmos-Predict2 backbone, and the action decoder DiT is not sized.',
    }),
  },
  inference: {
    executeSteps: reported(5, C('eval/libero/eval.sh: execute_actions', 'execute_actions=(5)'), {
      note: 'LIBERO and SIMPLER-Bridge evaluation scripts (eval/bridge/eval.sh also sets 5). Neither the paper nor the code states the predicted chunk length.',
    }),
  },
  links: {
    paper: 'https://arxiv.org/abs/2512.15692',
    code: 'https://github.com/mimic-video/mimic-video',
    weights: 'https://huggingface.co/jonpai/mimic-video',
    license: reported('Apache-2.0', C('LICENSE')),
    video: {
      url: "https://www.youtube.com/watch?v=X6gpdfwGZ1U",
      title: "Ep#81: mimic-video: Video-Action Models for Generalizable Robot Control Beyond VLAs",
      channel: "RoboPapers",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
