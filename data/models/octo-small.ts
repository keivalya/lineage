import { defineModel, reported, src } from '@/schema/define'

/** Octo-Small (27M), the smaller of the two initial Octo checkpoints. Tier C variant of octo. */
const P = (locator: string, quote?: string) => src('octomodelteam2024octo', locator, quote)
const C = (locator: string, quote?: string) => src('octomodels2023octocode', locator, quote)
const W = (locator: string, quote?: string) => src('octomodels2024octoproject', locator, quote)

export default defineModel({
  id: 'octo-small',
  name: 'Octo-Small',
  aliases: ['Octo Small', 'octo-small', 'Octo-S', 'Octo 27M'],
  org: ['uc-berkeley', 'stanford', 'cmu', 'google-deepmind'],
  date: reported('2023-12-14', [
    C('Releases: v0.1.0', 'Creating this to document the initial release version of Octo (12/14/23).'),
    W('Introduction', 'two initial versions of Octo, Octo-Small (27M parameters) and Octo-Base (93M parameters)'),
  ], {
    confidence: 'medium',
    note: 'The release note does not name the sizes; the project page says both sizes were the initial versions.',
  }),
  tier: 'C',
  facets: {
    class: { primary: 'generalist-policy', also: [] },
    actionRep: reported({ primary: 'diffusion', also: [] }, P('§III-C', 'We use a conditional diffusion decoding head to predict continuous, multi-modal action distributions')),
    backbone: reported({ family: 'scratch', name: 'Octo transformer (ViT-S size)' }, P('§III-D', 'Octo-Small with a transformer backbone that mirrors the size of a ViT-S')),
  },
  summary:
    '27M-parameter Octo variant with a ViT-S-sized transformer backbone, pretrained on the same Open X-Embodiment mixture as Octo-Base.',
  delta: 'Halves the transformer width to ViT-S size, 384 instead of 768, cutting parameters from 93M to 27M.',
  lineage: [
    {
      parent: 'octo',
      relation: 'variant',
      delta: 'Halves the transformer width to ViT-S size, 384 instead of 768, cutting parameters from 93M to 27M.',
      sources: [P('Table V'), P('§III-E', 'Pretrained Octo checkpoints for Octo-Small (27M params) and Octo-Base (93M params).')],
    },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2405.12213',
    project: 'https://octo-models.github.io/',
    code: 'https://github.com/octo-models/octo',
    weights: 'https://huggingface.co/rail-berkeley/octo-small',
    license: reported('MIT', C('LICENSE', 'MIT License')),
  },
  lastVerified: '2026-11-28',
})
