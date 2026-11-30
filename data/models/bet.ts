import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('shafiullah2022bet', locator, quote)

export default defineModel({
  id: 'bet',
  name: 'BeT',
  aliases: ['Behavior Transformers'],
  org: ['nyu'],
  date: reported('2022-06-22', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'generalist-policy', also: [] },
    actionRep: reported({ primary: 'discrete-bins', also: ['continuous-regression'] }, P('§3')),
    backbone: reported({ family: 'scratch', name: 'minGPT transformer decoder' }, P('§2.2', 'We use a transformer decoder model, namely minGPT [11], with minor modifications, as our backbone'), {
      note: 'minGPT is a minimal re-implementation of the GPT architecture, trained here on demonstrations; no pretrained language-model weights are used. For visual observations BeT adds a frozen ImageNet-pretrained ResNet-18 encoder (§3.1).',
    }),
  },
  summary: 'Models multimodal human demonstration distributions by predicting k-means action cluster centers plus continuous offsets with a causal GPT-style Transformer.',
  lineage: [
    { parent: 'decision-transformer', relation: 'inspired-by', delta: 'Applies causal sequence modeling to multimodal behavior cloning without reward labels.', sources: [P('§2')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2206.11251',
  },
  lastVerified: '2026-11-29',
})
