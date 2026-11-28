import { defineSource } from '@/schema/define'

/** Hugging Face model repo nvidia/GR00T-N1-2B: model card (README), config.json, experiment_cfg/metadata.json and LICENSE. */
export default defineSource({
  id: 'nvidia2025gr00tn12b',
  kind: 'model-card',
  title: 'GR00T-N1-2B (Hugging Face model card, config.json and LICENSE)',
  authors: ['NVIDIA'],
  orgs: ['nvidia'],
  date: '2025-03',
  venue: 'Hugging Face',
  url: 'https://huggingface.co/nvidia/GR00T-N1-2B',
  archive: 'https://web.archive.org/web/20250320170452/https://huggingface.co/nvidia/GR00T-N1-2B',
  accessed: '2026-11-28',
  bibtex:
    '@misc{nvidia2025gr00tn12b,\n  title={GR00T-N1-2B},\n  author={NVIDIA},\n  year={2025},\n  howpublished={\\url{https://huggingface.co/nvidia/GR00T-N1-2B}},\n  note={Hugging Face model card, accessed 2026-11-28}\n}',
})
