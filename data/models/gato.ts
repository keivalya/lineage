import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string) => src('reed2022gato', locator)

export default defineModel({
  id: 'gato',
  name: 'Gato',
  aliases: ['DeepMind Gato'],
  org: ['google-deepmind'],
  date: reported('2022-05-12', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'generalist-policy', also: [] },
    actionRep: reported({ primary: 'discrete-bins', also: [] }, P('§2')),
    backbone: reported({ family: 'scratch', name: '1.2B decoder-only Transformer' }, P('§2.2')),
  },
  summary: 'Multi-modal, multi-task 1.2B generalist agent serializing images, text, and robot actions into a single sequence of discrete tokens.',
  links: { paper: 'https://arxiv.org/abs/2205.06175' },
  lastVerified: '2026-11-28',
})
