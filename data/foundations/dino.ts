import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: "dino",
  name: "DINO",
  aliases: ["Emerging Properties in Self-Supervised Vision Transformers"],
  org: ["meta", "inria", "sorbonne", "univ-grenoble-alpes", "cnrs", "grenoble-inp"],
  family: "vision-encoder",
  historical: true,
  summary: "Learns visual representations through self-distillation without labels; its image-level objective is part of the DINOv2 training recipe.",
  date: reported("2021-04-29", src("caron2021dino", "arXiv v1")),
  parents: [
    { parent: "vit", relation: "built-on", sources: [src("caron2021dino", "Section 3.2: Vision Transformer")] },
  ],
  links: {
    paper: "https://arxiv.org/abs/2104.14294",
    video: {
      url: "https://www.youtube.com/watch?v=h3ij3F3cPIk",
      title: "DINO: Emerging Properties in Self-Supervised Vision Transformers (Facebook AI Research Explained)",
      channel: "Yannic Kilcher",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
