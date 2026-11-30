import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: "improved-ddpm",
  name: "Improved DDPM",
  aliases: ["Improved Denoising Diffusion Probabilistic Models"],
  org: ["openai"],
  family: "architecture",
  historical: true,
  summary: "Refines denoising diffusion training and introduces a cosine noise schedule adopted by Diffusion Policy.",
  date: reported("2021-02-18", src("nichol2021improved", "arXiv v1")),
  parents: [{ parent: "ddpm", relation: "built-on", sources: [src("nichol2021improved", "Section 2: Background; Section 3: Improving the Log-likelihood")] }],
  links: {
    paper: "https://arxiv.org/abs/2102.09672",
    video: {
      url: "https://www.youtube.com/watch?v=xYJEvihz3OI",
      title: "MIT 6.S192 - Lecture 20: Generative art using diffusion, Prafulla Dhariwal",
      channel: "Nick Ali Jahanian",
      kind: "lecture",
    },
  },
  lastVerified: "2026-11-28",
})
