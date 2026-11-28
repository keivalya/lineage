import { defineSource } from '@/schema/define'

/** Hugging Face model repo GEAR-Dreams/DreamZero-AgiBot: model card metadata, config.json and experiment_cfg/conf.yaml. */
export default defineSource({
  id: 'nvidia2026dreamzeroagibot',
  kind: 'model-card',
  title: 'DreamZero-AgiBot (Hugging Face model repo, config.json and experiment_cfg/conf.yaml)',
  authors: ['NVIDIA GEAR'],
  orgs: ['nvidia'],
  date: '2026-02',
  venue: 'Hugging Face',
  url: 'https://huggingface.co/GEAR-Dreams/DreamZero-AgiBot',
  accessed: '2026-11-28',
  bibtex:
    '@misc{nvidia2026dreamzeroagibot,\n  title={DreamZero-AgiBot},\n  author={{NVIDIA GEAR}},\n  year={2026},\n  howpublished={\\url{https://huggingface.co/GEAR-Dreams/DreamZero-AgiBot}},\n  note={Hugging Face model repo, accessed 2026-11-28}\n}',
})
