import { defineSource } from '@/schema/define'

/**
 * Hugging Face model repo nvidia/GR00T-N1.6-3B at revision d0814e7: model card (README), config.json,
 * processor_config.json, safetensors metadata (API `expand[]=safetensors`) and LICENSE.
 */
export default defineSource({
  id: 'nvidia2025gr00tn163b',
  kind: 'model-card',
  title: 'GR00T-N1.6-3B (Hugging Face model card, configs and LICENSE)',
  authors: ['NVIDIA'],
  orgs: ['nvidia'],
  date: '2025-12-01',
  venue: 'Hugging Face',
  url: 'https://huggingface.co/nvidia/GR00T-N1.6-3B',
  archive: 'https://web.archive.org/web/20261106051729/https://huggingface.co/nvidia/GR00T-N1.6-3B',
  accessed: '2026-11-28',
  bibtex:
    '@misc{nvidia2025gr00tn163b,\n  title={GR00T-N1.6-3B},\n  author={NVIDIA},\n  year={2025},\n  howpublished={\\url{https://huggingface.co/nvidia/GR00T-N1.6-3B}},\n  note={Hugging Face model card and configs, revision d0814e7, accessed 2026-11-28}\n}',
})
