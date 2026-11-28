import { defineDataset, reported, src } from '@/schema/define'

export default defineDataset({
  id: 'lerobot-pusht',
  name: 'LeRobot Push-T',
  aliases: ['Push-T demonstrations', 'lerobot/pusht'],
  org: ['huggingface'],
  types: ['sim'],
  access: 'public',
  summary: 'Human demonstrations of pushing a T-shaped block onto a target in a 2D simulator, distributed with LeRobot.',
  size: {
    episodes: reported(206, src('pandya2026picowamsoftware', 'README: Training starts from the 206 human demonstrations', '206 human demonstrations in LeRobot’s Push-T dataset')),
  },
  links: { data: 'https://huggingface.co/datasets/lerobot/pusht' },
  tier: 'C',
  lastVerified: '2026-11-28',
})
