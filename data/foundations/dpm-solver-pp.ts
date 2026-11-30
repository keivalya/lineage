import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'dpm-solver-pp',
  name: 'DPM-Solver++',
  aliases: ['DPM-Solver', 'DPMSolver++'],
  org: ['tsinghua'],
  date: reported('2022-11-02', src('lu2022dpmsolverpp', 'arXiv v1')),
  family: 'architecture',
  historical: true,
  summary: 'High-order multistep ODE solver for guided diffusion sampling in few steps, used to accelerate real-time inference in RDT-1B.',
  parents: [{ parent: 'ddpm', relation: 'built-on', sources: [src('lu2022dpmsolverpp', 'Section 2: Background')] }],
  links: {
    paper: 'https://arxiv.org/abs/2211.01095',
  },
  lastVerified: '2026-11-28',
})
