import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'edm',
  name: 'EDM',
  aliases: ['Elucidating Diffusion Models', 'Karras Diffusion'],
  org: ['nvidia'],
  family: 'architecture',
  historical: true,
  summary: 'Unifies diffusion preconditioning, noise schedules, and second-order ODE/SDE samplers; adopted directly by Cosmos Predict and Cosmos Policy.',
  date: reported('2022-06-01', src('karras2022edm', 'arXiv v1')),
  parents: [
    { parent: 'ddpm', relation: 'built-on', sources: [src('karras2022edm', '§2–3: Modular diffusion design space')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2206.00364',
    video: {
      url: "https://www.youtube.com/watch?v=T0Qxzf0eaio",
      title: "Miika Aittala: Elucidating the Design Space of Diffusion-Based Generative Models",
      channel: "Finnish Center for Artificial Intelligence FCAI",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
