import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string) => src('shukor2025smolvla', locator)

export default defineModel({
  id: 'smolvla',
  name: 'SmolVLA',
  aliases: ['Smol-VLA'],
  org: ['huggingface'],
  date: reported('2025-06-02', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'flow-matching', also: [] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'SmolVLM2-500M', ref: 'smolvlm2-500m' }, P('§3')),
  },
  summary: 'Compact 450M open VLA pairing SmolVLM2 with a flow-matching action expert and asynchronous inference for consumer hardware.',
  delta: 'Scales the VLM plus flow-matching expert recipe down to 450M parameters trained on community LeRobot datasets.',
  lineage: [{ parent: 'pi0', relation: 'inspired-by', delta: 'Adapts the VLM plus flow-matching action expert design to a 450M SmolVLM2 backbone.', sources: [P('§3')] }],
  links: { paper: 'https://arxiv.org/abs/2506.01844' },
  lastVerified: '2026-11-28',
})
