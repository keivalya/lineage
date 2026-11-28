import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string) => src('liao2025genieenvisioner', locator)

export default defineModel({
  id: 'genie-envisioner',
  name: 'Genie Envisioner',
  aliases: ['GE-Act', 'AgiBot Genie Envisioner'],
  org: ['agibot'],
  date: reported('2025-08-07', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'wam', also: [] },
    actionRep: reported({ primary: 'video-then-idm', also: [] }, P('§3')),
    backbone: reported({ family: 'video-generation', name: 'LTX-Video', ref: 'ltx-video' }, P('§3.1')),
  },
  summary: 'Unified world foundation platform pairing an LTX-Video diffusion base with a flow-matching action decoder and simulator.',
  links: { paper: 'https://arxiv.org/abs/2508.05635' },
  lastVerified: '2026-11-28',
})
