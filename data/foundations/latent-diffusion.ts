import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: "latent-diffusion",
  name: "Latent diffusion",
  aliases: ["High-Resolution Image Synthesis with Latent Diffusion Models"],
  org: ["lmu", "heidelberg", "runway"],
  family: "architecture",
  historical: true,
  summary: "Moves diffusion into a learned autoencoder latent space and adds cross-attention conditioning, providing the framework behind Stable Diffusion.",
  date: reported("2021-12-20", src("rombach2021latentdiffusion", "arXiv v1")),
  parents: [
    { parent: "ddpm", relation: "built-on", sources: [src("rombach2021latentdiffusion", "Section 3.2: Latent Diffusion Models")] },
    { parent: "vqgan", relation: "built-on", sources: [src("rombach2021latentdiffusion", "Section 3.1: Perceptual Image Compression")] },
  ],
  links: {
    paper: "https://arxiv.org/abs/2112.10752",
    video: {
      url: "https://www.youtube.com/watch?v=f6PtJKdey8E",
      title: "Stable Diffusion: High-Resolution Image Synthesis with Latent Diffusion Models | ML Coding Series",
      channel: "Aleksa Gordić - The AI Epiphany",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
