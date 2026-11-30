import { defineFoundation, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('xiao2023florence2', locator, quote)
const M = (locator: string, quote?: string) => src('microsoft2024florence2largecard', locator, quote)

export default defineFoundation({
  id: 'florence-2-large',
  name: 'Florence-2-large',
  aliases: ['Florence-2-L', 'Florence-2', 'Florence-Large'],
  org: ['microsoft'],
  date: reported('2023-11-10', P('arXiv v1')),
  family: 'vlm',
  params: reported(771_000_000, [P('§6.1', 'Florence-2-L model with 771 million parameters'), M('safetensors metadata: total')], {
    asReported: '771M',
    note: 'The microsoft/Florence-2-large checkpoint holds 776,721,497 parameters in safetensors; the card lists 0.77B.',
  }),
  summary: 'Sequence-to-sequence vision foundation model pairing a DaViT image encoder with a multimodal encoder-decoder, trained on FLD-5B; X-VLA uses it as its vision-language encoder.',
  links: {
    paper: 'https://arxiv.org/abs/2311.06242',
    weights: 'https://huggingface.co/microsoft/Florence-2-large',
    license: reported('MIT', M('model card: license', 'license: mit')),
    video: {
      url: "https://www.youtube.com/watch?v=myG465zTbsA",
      title: "Florence-2 Explained: Inference, Fine-Tuning, and Paper Breakdown",
      channel: "AI Anytime",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
