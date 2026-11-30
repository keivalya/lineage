import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('nvidia2026cosmos3', locator, quote)
const H = (locator: string, quote?: string) => src('nvidia2026cosmos3nanopolicycard', locator, quote)

export default defineModel({
  id: 'cosmos3-nano-policy',
  name: 'Cosmos3-Nano Policy',
  aliases: ['Cosmos3-Nano-Policy-DROID', 'Cosmos 3 Nano Policy', 'Cosmos 3 Policy'],
  org: ['nvidia'],
  date: reported('2026-06-01', P('arXiv v1'), { note: 'The nvidia/Cosmos3-Nano-Policy-DROID repository was created on 2026-05-21.' }),
  tier: 'C',
  facets: {
    class: { primary: 'wam', also: [] },
    wamPattern: reported(
      [{ pattern: 'joint-generation', actionEncoding: 'separate-head', planSpace: 'latents' }],
      P('§4.2.5', 'predict 32 future absolute joint-position actions, along with auxiliary RGB video frames'),
      { confidence: 'medium', note: 'Actions use a freshly initialized action encoder and action-decoding MLP; video-latent decoding is skipped at inference.' },
    ),
    actionRep: reported({ primary: 'joint-video-action', also: [] }, P('§4.2.5', 'predict 32 future absolute joint-position actions, along with auxiliary RGB video frames')),
    backbone: reported({ family: 'unified-multimodal', name: 'Cosmos3-Nano', ref: 'cosmos3-nano' }, P('§4.2.5', 'resuming from our mid-trained Cosmos3-Nano model')),
  },
  summary:
    'Cosmos3-Nano omnimodal world model post-trained on DROID to predict 32-step joint-position chunks with auxiliary future video; it ranked first on RoboArena at release.',
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(16e9, P('§2.5', 'Nano is a 16B-parameter model built upon a dense 8B-parameter transformer'), {
      asReported: '16B',
      confidence: 'medium',
      note: 'Size of the Cosmos3-Nano base. The released nvidia/Cosmos3-Nano-Policy-DROID checkpoint holds 15,749,524,912 parameters (safetensors metadata).',
    }),
  },
  inference: {
    chunk: reported(32, P('§4.2.5', 'executes the predicted 32 actions at 15Hz')),
    executeSteps: reported(32, P('§4.2.5', 'executes the predicted 32 actions at 15Hz')),
    controlHz: reported(15, P('§4.2.5', 'executes the predicted 32 actions at 15Hz')),
    denoiseSteps: reported(4, P('§4.2.5', 'we sample the model using 4 diffusion steps')),
    hardware: reported('2 NVIDIA RTX Pro 6000 GPUs', P('§4.2.5', 'enabling policy server deployment on 2 NVIDIA RTX Pro 6000 GPUs')),
  },
  links: {
    paper: 'https://arxiv.org/abs/2606.02800',
    weights: 'https://huggingface.co/nvidia/Cosmos3-Nano-Policy-DROID',
    license: reported('OpenMDW-1.1', H('model card metadata: license_name', 'openmdw1.1-license')),
    video: {
      url: "https://www.youtube.com/watch?v=9XZeMdnI79I",
      title: "Getting Started with NVIDIA Cosmos 3 for Robotics and Physical AI | Cosmos Labs",
      channel: "NVIDIA Developer",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
