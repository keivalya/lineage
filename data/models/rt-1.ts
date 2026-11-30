import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('brohan2022rt1', locator, quote)
const GH = (locator: string, quote?: string) => src('google2022rt1code', locator, quote)

export default defineModel({
  id: 'rt-1',
  name: 'RT-1',
  aliases: ['RT1', 'Robotics Transformer 1', 'Robotics Transformer'],
  org: ['google', 'everyday-robots'],
  date: reported('2022-12-13', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'generalist-policy', also: [] },
    actionRep: reported({ primary: 'discrete-bins', also: [] }, P('§5.1', 'each action dimension in RT-1 is discretized into 256 bins')),
    backbone: reported(
      { family: 'vision-encoder', name: 'FiLM-conditioned EfficientNet-B3 (ImageNet-pretrained)' },
      P('§5.1', 'passing images through an ImageNet pretrained EfficientNet-B3'),
    ),
    memory: reported(['frame-history'], P('§5.1', 'RT-1 tokenizes a history of 6 images')),
  },
  summary:
    'A 35M-parameter transformer that maps a six-image history and a language instruction to discretized arm and base actions at 3 Hz, trained on about 130k demonstrations.',
  lineage: [
    { parent: 'bc-z', relation: 'inspired-by', delta: 'Scales Google multi-task language-conditioned robotic imitation from FiLM ResNet BC-Z to a 35M Robotics Transformer.', sources: [P('§2')] },
  ],
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(35e6, P('§1', 'Despite its size (35M parameters), it does this at 3 Hz'), {
      asReported: '35M',
      note: '16M for the FiLM EfficientNet-B3 image and instruction tokenizer plus 19M for the decoder-only Transformer (§5.1).',
    }),
  },
  inference: {
    controlHz: reported(3, P('§4', 'RT-1 performs closed-loop control and commands actions at 3 Hz')),
    chunk: reported(1, GH('transformer_network.py: TransformerNetwork.call', 'We only want to get the action predicted at time_step.'), {
      confidence: 'medium',
      note: 'Each inference call decodes the action tokens of the current time step only; the paper does not use action chunks.',
    }),
    executeSteps: reported(1, GH('transformer_network.py: TransformerNetwork.call', 'We only want to get the action predicted at time_step.'), {
      confidence: 'medium',
      note: 'Closed-loop control with one action per query.',
    }),
  },
  links: {
    paper: 'https://arxiv.org/abs/2212.06817',
    project: 'https://robotics-transformer1.github.io/',
    code: 'https://github.com/google-research/robotics_transformer',
    weights: 'https://github.com/google-research/robotics_transformer/tree/master/trained_checkpoints/rt1main',
    license: reported('Apache-2.0', GH('LICENSE; README: License', 'licensed under the terms of the Apache license')),
    video: {
      url: "https://www.youtube.com/watch?v=UuKAp9a6wMs",
      title: "Supplementary video for RT-1: Robotics Transformer for Real-World Control at Scale",
      channel: "Fei Xia",
      kind: "spotlight",
    },
  },
  lastVerified: '2026-11-28',
})
