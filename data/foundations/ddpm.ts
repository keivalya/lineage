import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: "ddpm",
  name: "DDPM",
  aliases: ["Denoising diffusion", "Denoising Diffusion Probabilistic Models"],
  org: ["uc-berkeley"],
  family: "architecture",
  historical: true,
  summary: "Generates images through learned iterative denoising, providing a diffusion formulation later used in latent image models and robot policies.",
  date: reported("2020-06-19", src("ho2020denoising", "arXiv v1")),
  links: {
    paper: "https://arxiv.org/abs/2006.11239",
    video: {
      url: "https://www.youtube.com/watch?v=H45lF4sUgiE",
      title: "Diffusion Models | DDPM Explained",
      channel: "ExplainingAI",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
