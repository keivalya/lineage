import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('brohan2022rt1', locator, quote)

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
  links: {
    paper: 'https://arxiv.org/abs/2212.06817',
    project: 'https://robotics-transformer1.github.io/',
    code: 'https://github.com/google-research/robotics_transformer',
  },
  lastVerified: '2026-11-28',
})
