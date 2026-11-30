import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('pi2025pistar06', locator, quote)

export default defineModel({
  id: 'pi-star-06',
  name: 'π*0.6',
  aliases: ['pi*0.6', 'pi-star-0.6', 'RECAP'],
  org: ['physical-intelligence'],
  date: reported('2025-11-18', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'flow-matching', also: [] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'Gemma 3 4B', ref: 'gemma-3-4b' }, P('§3')),
  },
  summary: 'Advantage-conditioned VLA trained with offline and on-robot reinforcement learning (RECAP) on a Gemma 3 4B backbone.',
  delta: 'Upgrades the VLM backbone from PaliGemma 3B to Gemma 3 4B and adds advantage-conditioned RL from autonomous rollouts.',
  inference: {
    controlHz: reported(50, P('§V-A', 'joint angles and gripper commands at 50 Hz'), {
      note: 'The static bimanual system used for the iterative-improvement experiments is also controlled at 50 Hz (§V-D).',
    }),
  },
  lineage: [{ parent: 'pi05', relation: 'successor', delta: 'Moves from PaliGemma 3B to Gemma 3 4B and adds RECAP reinforcement learning.', sources: [P('§1')] }],
  links: {
    paper: 'https://arxiv.org/abs/2511.14759',
    video: {
      url: "https://www.youtube.com/watch?v=-wPJ74eai70",
      title: "PI * 0.6: Robot Learns from Its Mistakes with RECAP (Physical Intelligence)",
      channel: "Kevin Wood | Robotics & AI",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
