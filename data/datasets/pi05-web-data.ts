import { defineDataset, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('pi2025pi05', locator, quote)

export default defineDataset({
  id: 'pi05-web-data',
  name: 'Multi-modal Web Data (WD)',
  aliases: ['π0.5 WD data', 'pi05 web data'],
  org: ['physical-intelligence'],
  date: reported('2025-04-22', P('arXiv v1')),
  types: ['web-vl'],
  access: 'partial',
  summary:
    'Captioning (CapsFusion, COCO), question answering (Cambrian-7M, PixMo, VQAv2) and object localization data, extended with indoor-scene web images annotated with bounding boxes.',
  size: {},
  links: { paper: 'https://arxiv.org/abs/2504.16054' },
  tier: 'C',
  lastVerified: '2026-11-28',
})
