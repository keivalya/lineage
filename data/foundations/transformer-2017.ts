import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: "transformer-2017",
  name: "Transformer",
  aliases: ["Attention Is All You Need", "Original Transformer"],
  org: ["google"],
  family: "architecture",
  historical: true,
  summary: "Attention-based encoder-decoder architecture replacing recurrence, with multi-head attention, residual connections and positional encodings.",
  date: reported("2017-06-12", src("vaswani2017transformer", "arXiv v1")),
  parents: [
    { parent: "seq2seq-2014", relation: "inspired-by", sources: [src("vaswani2017transformer", "Section 3: Model Architecture")] },
    { parent: "bahdanau-attention", relation: "inspired-by", sources: [src("vaswani2017transformer", "Section 1: Introduction")] },
    { parent: "resnet", relation: "inspired-by", sources: [src("vaswani2017transformer", "Section 3.1: Encoder and Decoder Stacks; reference 11")] }
  ],
  links: {
    paper: "https://arxiv.org/abs/1706.03762",
    video: {
      url: "https://www.youtube.com/watch?v=rBCqOTEfxvg",
      title: "Attention is all you need; Attentional Neural Network Models | Łukasz Kaiser | Masterclass",
      channel: "Pi School",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
