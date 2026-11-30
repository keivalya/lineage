import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'molmo2-er',
  name: 'Molmo2-ER',
  aliases: ['MolmoER', 'Molmo 2-ER', 'Molmo2 Embodied Reasoning'],
  org: ['allenai'],
  date: reported('2026-05-04', src('fang2026molmoact2', 'arXiv v1'), {
    note: 'Released with MolmoAct2; the allenai/Molmo2-ER repository was created the same day.',
  }),
  family: 'vlm',
  params: reported(4_850_869_200, src('allenai2026molmo2ercard', 'safetensors metadata: total')),
  summary: 'Molmo2-4B fine-tuned on a 3.3M-sample embodied-reasoning corpus with a specialize-then-rehearse recipe; the MolmoAct2 backbone.',
  parents: [
    {
      parent: 'molmo2-4b',
      relation: 'built-on',
      sources: [src('fang2026molmoact2', '§2.2', 'Starting from the Molmo2–4B mid-training checkpoint')],
    },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2605.02881',
    weights: 'https://huggingface.co/allenai/Molmo2-ER',
    license: reported('Apache-2.0', src('allenai2026molmo2ercard', 'model card metadata: license')),
    video: {
      url: "https://www.youtube.com/watch?v=wJN_QeZqAFs",
      title: "Ep#87: MolmoAct 2: An open foundation for robots that work in the real world",
      channel: "RoboPapers",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
