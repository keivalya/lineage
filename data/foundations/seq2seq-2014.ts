import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: "seq2seq-2014",
  name: "Sequence to sequence",
  aliases: ["Seq2seq", "Sequence to Sequence Learning with Neural Networks"],
  org: ["google"],
  family: "architecture",
  historical: true,
  summary: "LSTM encoder-decoder architecture mapping an input sequence into a representation decoded as a target sequence; an antecedent of Transformer sequence transduction.",
  date: reported("2014-09-10", src("sutskever2014seq2seq", "arXiv v1")),
  parents: [
    { parent: "lstm", relation: "built-on", sources: [src("sutskever2014seq2seq", "Section 2: The Model; LSTM encoder and decoder")] },
  ],
  links: {
    paper: "https://arxiv.org/abs/1409.3215",
    video: {
      url: "https://www.youtube.com/watch?v=1yvBqasHLZs",
      title: "Ilya Sutskever: \"Sequence to sequence learning with neural networks: what a decade\"",
      channel: "João Tomé",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
