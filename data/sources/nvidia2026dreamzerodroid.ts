import { defineSource } from '@/schema/define'

/** Hugging Face model repo GEAR-Dreams/DreamZero-DROID: model card (README), config.json and experiment_cfg/conf.yaml. */
export default defineSource({
  id: 'nvidia2026dreamzerodroid',
  kind: 'model-card',
  title: 'DreamZero-DROID (Hugging Face model card, config.json and experiment_cfg/conf.yaml)',
  authors: ['NVIDIA GEAR'],
  orgs: ['nvidia'],
  date: '2026-02',
  venue: 'Hugging Face',
  url: 'https://huggingface.co/GEAR-Dreams/DreamZero-DROID',
  archive: 'https://web.archive.org/web/20260305011236/https://huggingface.co/GEAR-Dreams/DreamZero-DROID',
  accessed: '2026-11-28',
  bibtex:
    '@misc{nvidia2026dreamzerodroid,\n  title={DreamZero-DROID},\n  author={{NVIDIA GEAR}},\n  year={2026},\n  howpublished={\\url{https://huggingface.co/GEAR-Dreams/DreamZero-DROID}},\n  note={Hugging Face model card, accessed 2026-11-28}\n}',
})
