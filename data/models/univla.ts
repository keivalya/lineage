import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string) => src('bu2025univla', locator)

export default defineModel({
  id: 'univla',
  name: 'UniVLA',
  aliases: ['Uni-VLA'],
  org: ['shanghai-ai-lab'],
  date: reported('2025-05-09', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'latent-action', also: ['vla'] },
    actionRep: reported({ primary: 'latent-actions', also: [] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'Prismatic-7B', ref: 'prismatic-7b' }, P('§3')),
  },
  summary: 'Task-centric latent action VLA trained across human and robot videos on a Prismatic-7B backbone for cross-embodiment transfer.',
  lineage: [
    { parent: 'lapa', relation: 'inspired-by', delta: 'Filters video latent actions into task-centric dynamics for cleaner cross-embodiment transfer.', sources: [P('§2')] },
    { parent: 'openvla', relation: 'built-on', delta: 'Builds on the Prismatic-7B VLA recipe with task-centric latent action pretraining.', sources: [P('§3')] },
  ],
  links: { paper: 'https://arxiv.org/abs/2505.06111' },
  lastVerified: '2026-11-28',
})
