import { defineSource } from '@/schema/define'

/**
 * Hugging Face model repo nvidia/GR00T-N1.7-3B at revision 373d34e: model card (README), config.json,
 * processor_config.json, model.safetensors.index.json, safetensors shard headers and LICENSE.
 * The date is the repository's creation date on Hugging Face.
 */
export default defineSource({
  id: 'nvidia2026gr00tn173b',
  kind: 'model-card',
  title: 'GR00T-N1.7-3B (Hugging Face model card, configs and LICENSE)',
  authors: ['NVIDIA'],
  orgs: ['nvidia'],
  date: '2026-02-25',
  venue: 'Hugging Face',
  url: 'https://huggingface.co/nvidia/GR00T-N1.7-3B',
  archive: 'https://web.archive.org/web/20261128025939/https://huggingface.co/nvidia/GR00T-N1.7-3B',
  accessed: '2026-11-28',
  bibtex:
    '@misc{nvidia2026gr00tn173b,\n  title={GR00T-N1.7-3B},\n  author={NVIDIA},\n  year={2026},\n  howpublished={\\url{https://huggingface.co/nvidia/GR00T-N1.7-3B}},\n  note={Hugging Face model card and configs, revision 373d34e, accessed 2026-11-28}\n}',
})
