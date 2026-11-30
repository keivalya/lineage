import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('cheang2024gr2', locator, quote)

export default defineModel({
  id: 'gr-2',
  name: 'GR-2',
  aliases: ['ByteDance GR-2'],
  org: ['bytedance'],
  date: reported('2024-10-08', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'wam', also: [] },
    actionRep: reported({ primary: 'continuous-regression', also: [] }, P('§3')),
    backbone: reported({ family: 'vision-encoder', name: 'MAE ViT', ref: 'mae-vit' }, P('§3.1')),
  },
  summary: 'Generative video-language-action model pretrained on 38M internet video clips before joint video and action trajectory fine-tuning.',
  delta: 'Scales GR-1 video pretraining to 38M web video clips and adds multi-task action trajectory generation.',
  lineage: [
    { parent: 'gr-1', relation: 'successor', delta: 'Scales video pretraining to 38M internet video clips for multi-task manipulation.', sources: [P('§1')] },
    { parent: 'clip-vit', relation: 'built-on', delta: 'Uses a frozen CLIP text encoder to encode language instructions.', sources: [P('§3.1')] },
    { parent: 'vqgan', relation: 'built-on', delta: 'Tokenizes video frames into discrete visual tokens with a frozen VQGAN.', sources: [P('§3.1'), src('esser2021vqgan', '§3')] },
  ],
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(230e6, P('§3', 'the default GR-2 model contains 230M parameters, of which 95M are trainable'), {
      asReported: '230M',
      note: 'Default model. The scaling study (§3.5) pre-trains GR-2-S, -B, -L and -XL with 30M, 95M, 312M and 719M trainable parameters.',
    }),
  },
  inference: {
    controlHz: reported(200, P('§2.2', 'which are executed on the real robot at a frequency of 200 Hz'), {
      confidence: 'medium',
      note: 'Rate of the joint actions that the whole-body controller derives from the Cartesian trajectory GR-2 generates; the rate of GR-2’s own trajectory steps is not stated.',
    }),
  },
  links: {
    paper: 'https://arxiv.org/abs/2410.06158',
    video: {
      url: "https://www.youtube.com/watch?v=FHH0r_QUmyo",
      title: "GR-2: A Generative Video-Language-Action Model with Web-Scale Knowledge for Robot Manipulation",
      channel: "TT KK",
      kind: "spotlight",
    },
  },
  lastVerified: '2026-11-28',
})
