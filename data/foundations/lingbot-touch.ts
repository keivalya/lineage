import { defineFoundation, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('han2026lingbottouch', locator, quote)

export default defineFoundation({
  id: 'lingbot-touch',
  name: 'LingBot-Touch',
  aliases: ['LingBot-Touch-Tiny', 'LingBot-Touch-Small', 'Haptic Transformer'],
  org: ['robbyant'],
  date: reported('2026-11-09', P('arXiv v1')),
  family: 'architecture',
  params: reported(21_760_000, P('§4.1', 'LingBot-Touch-Tiny and LingBot-Touch-Small, with 5.46M and 21.76M parameters'), {
    asReported: '21.76M',
    note: 'Haptic Transformer Small (21.76M); Tiny variant is 5.46M and is used for real-robot policy augmentation (§5.1).',
  }),
  summary: 'Cross-sensor tactile foundation encoder pretrained with Tactile-JEPA on 4,983 hours of piezoresistive, magnetic, and visuotactile recordings.',
  parents: [
    { parent: 'vit', relation: 'inspired-by', sources: [P('§3.2')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2611.12806',
    project: 'https://technology.robbyant.com/lingbot-touch',
    code: 'https://github.com/robbyant/lingbot-touch',
    weights: 'https://huggingface.co/collections/robbyant/lingbot-touch',
  },
  lastVerified: '2026-12-12',
})
