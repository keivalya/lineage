import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: "dit",
  name: "Diffusion Transformer",
  aliases: ["DiT", "Scalable Diffusion Models with Transformers"],
  org: ["uc-berkeley", "nyu"],
  family: "architecture",
  historical: true,
  summary: "Replaces the denoising U-Net with a Transformer over latent image patches, informing later scalable video diffusion architectures.",
  date: reported("2022-12-19", src("peebles2022dit", "arXiv v1")),
  parents: [
    { parent: "latent-diffusion", relation: "built-on", sources: [src("peebles2022dit", "Section 3.1: Latent diffusion models")] },
    { parent: "vit", relation: "built-on", sources: [src("peebles2022dit", "Section 3.2: Diffusion Transformer Design Space; Patchify")] },
  ],
  links: {
    paper: "https://arxiv.org/abs/2212.09748",
    video: {
      url: "https://www.youtube.com/watch?v=vXtapCFctTI",
      title: "Stanford CS25: V5 I Transformers in Diffusion Models for Image Generation and Beyond",
      channel: "Stanford Online",
      kind: "lecture",
    },
  },
  lastVerified: '2026-11-28',
})
