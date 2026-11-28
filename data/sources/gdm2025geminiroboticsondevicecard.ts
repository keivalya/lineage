import { defineSource } from '@/schema/define'

/** Official Gemini Robotics On-Device model card (5-page PDF), updated 2025-06-30. */
export default defineSource({
  id: 'gdm2025geminiroboticsondevicecard',
  kind: 'model-card',
  title: 'Gemini Robotics On-Device Model Card',
  authors: ['Google DeepMind'],
  orgs: ['google-deepmind'],
  date: '2025-06-30',
  url: 'https://storage.googleapis.com/deepmind-media/Model-Cards/Gemini-Robotics-On-Device-Model-Card.pdf',
  archive:
    'https://web.archive.org/web/20261029101824/https://storage.googleapis.com/deepmind-media/Model-Cards/Gemini-Robotics-On-Device-Model-Card.pdf',
  accessed: '2026-11-28',
  bibtex:
    '@misc{gdm2025geminiroboticsondevicecard,\n  title={Gemini Robotics On-Device Model Card},\n  author={{Google DeepMind}},\n  year={2025},\n  howpublished={\\url{https://storage.googleapis.com/deepmind-media/Model-Cards/Gemini-Robotics-On-Device-Model-Card.pdf}},\n  note={Updated 2025-06-30, accessed 2026-11-28}\n}',
})
