import { defineMethod, reported, src } from '@/schema/define'

const F = (locator: string, quote?: string) => src('pertsch2025fast', locator, quote)
const FB = (locator: string, quote?: string) => src('pi2025fastblog', locator, quote)
const P5 = (locator: string, quote?: string) => src('pi2025pi05', locator, quote)
const HF = (locator: string, quote?: string) => src('pi2025fasthf', locator, quote)

export default defineMethod({
  id: 'fast',
  name: 'FAST',
  aliases: ['Frequency-space Action Sequence Tokenization', 'FAST+', 'FAST tokenizer', 'FAST action tokenizer'],
  org: ['physical-intelligence', 'uc-berkeley', 'stanford'],
  date: reported('2025-01-16', [F('arXiv v1'), FB('header', 'Published January 16, 2025')]),
  kind: 'action-tokenizer',
  summary:
    'Compresses normalized action chunks with a per-dimension discrete cosine transform, quantizes the coefficients, and byte-pair encodes them into dense tokens for autoregressive VLA training.',
  appliedTo: [
    {
      model: 'pi0-fast',
      stage: 'pretrain',
      sources: [
        F('§VI-F', 'on the cross-embodied robot data mixture used by'),
        FB('Scaling Up', 'We also used the FAST tokenizer to train π0-FAST'),
      ],
    },
    {
      model: 'pi05',
      stage: 'pretrain',
      sources: [
        P5('§IV-C', 'performing next-token prediction of text, object locations, and FAST encoded action tokens'),
        P5('Fig. 3', 'Robotic data uses the FAST action tokenizer to represent actions as discrete tokens'),
      ],
    },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2501.09747',
    project: 'https://www.pi.website/research/fast',
    code: 'https://huggingface.co/physical-intelligence/fast',
    weights: 'https://huggingface.co/physical-intelligence/fast',
    license: reported('Apache-2.0', HF('model card metadata: license', 'license: apache-2.0')),
  },
  tier: 'A',
  lastVerified: '2026-11-28',
})
