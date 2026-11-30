import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: "ddim",
  name: "DDIM",
  aliases: ["Denoising Diffusion Implicit Models"],
  org: ["stanford"],
  family: "architecture",
  historical: true,
  summary: "Non-Markovian diffusion sampling with the DDPM training objective, allowing fewer inference steps; used for accelerated real-world inference in Diffusion Policy.",
  date: reported("2020-10-06", src("song2020ddim", "arXiv v1")),
  parents: [{ parent: "ddpm", relation: "built-on", sources: [src("song2020ddim", "Section 3: Variational Inference for non-Markovian Forward Processes")] }],
  links: {
    paper: "https://arxiv.org/abs/2010.02502",
    video: {
      url: "https://www.youtube.com/watch?v=JRqJ20wb-1M",
      title: "Diffusion Models Lecture 10: Denoising Diffusion Implicit Models",
      channel: "Dhiraj Madan",
      kind: "lecture",
    },
  },
  lastVerified: "2026-11-28",
})
