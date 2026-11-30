import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: "bahdanau-attention",
  name: "Neural attention",
  aliases: ["Bahdanau attention", "Neural Machine Translation by Jointly Learning to Align and Translate"],
  org: ["umontreal", "jacobs-university"],
  family: "architecture",
  historical: true,
  summary: "Learned alignment lets a translation decoder attend to relevant input positions instead of relying on a single fixed-length representation.",
  date: reported("2014-09-01", src("bahdanau2014attention", "arXiv v1")),
  links: {
    paper: "https://arxiv.org/abs/1409.0473",
    video: {
      url: "https://www.youtube.com/watch?v=6yIe4ekER14",
      title: "Additive Attention (Bahdanau Attention) | The Attention Family, Lecture 3",
      channel: "Vizuara",
      kind: "lecture",
    },
  },
  lastVerified: '2026-11-28',
})
