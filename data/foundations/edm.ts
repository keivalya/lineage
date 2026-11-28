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
  links: { paper: 'https://arxiv.org/abs/2206.00364' },
  lastVerified: '2026-11-28',
})
