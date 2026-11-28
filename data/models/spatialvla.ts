import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string) => src('qu2025spatialvla', locator)

export default defineModel({
  id: 'spatialvla',
  name: 'SpatialVLA',
  aliases: ['Spatial-VLA'],
  org: ['shanghai-ai-lab'],
  date: reported('2025-01-27', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'discrete-bins', also: [] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'PaliGemma 2 3B', ref: 'paligemma-2-3b' }, P('§3')),
  },
  summary: '3D-aware VLA built on PaliGemma 2 with Ego3D position encodings and adaptive action grids for cross-robot transfer.',
  links: { paper: 'https://arxiv.org/abs/2501.15830' },
  lastVerified: '2026-11-28',
})
