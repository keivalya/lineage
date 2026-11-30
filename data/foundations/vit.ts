import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: "vit",
  name: "Vision Transformer",
  aliases: ["ViT", "An Image is Worth 16x16 Words"],
  org: ["google"],
  family: "vision-encoder",
  historical: true,
  summary: "Applies a Transformer encoder to sequences of image patches, forming the architectural basis of CLIP ViT and masked autoencoder vision backbones.",
  date: reported("2020-10-22", src("dosovitskiy2020vit", "arXiv v1")),
  parents: [
    { parent: "transformer-2017", relation: "built-on", sources: [src("dosovitskiy2020vit", "Section 3.1: Vision Transformer")] }
  ],
  links: {
    paper: "https://arxiv.org/abs/2010.11929",
    video: {
      url: "https://www.youtube.com/watch?v=BP5CM0YxbP8",
      title: "Stanford CS25: V1 I Transformers in Vision: Tackling problems in Computer Vision",
      channel: "Stanford Online",
      kind: "lecture",
    },
  },
  lastVerified: '2026-11-28',
})
