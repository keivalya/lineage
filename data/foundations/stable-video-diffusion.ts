import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: "stable-video-diffusion",
  name: "Stable Video Diffusion",
  aliases: ["Stable Video Diffusion: Scaling Latent Video Diffusion Models to Large Datasets"],
  org: ["stability"],
  family: "video-generation",
  historical: false,
  summary: "Latent video diffusion model initialized from Stable Diffusion 2.1, extending image generation with temporal layers and staged video training.",
  date: reported("2023-11-25", src("blattmann2023svd", "arXiv v1")),
  parents: [
    { parent: "latent-diffusion", relation: "built-on", sources: [src("blattmann2023svd", "Section 2: Latent Video Diffusion Models; Section 4.1: Pretrained Base Model")] },
  ],
  links: {
    paper: "https://arxiv.org/abs/2311.15127",
    video: {
      url: "https://www.youtube.com/watch?v=TVcE1Ic05lw",
      title: "Stable Video Diffusion (SVD) by Stability AI Explained",
      channel: "What's AI by Louis-François Bouchard",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
