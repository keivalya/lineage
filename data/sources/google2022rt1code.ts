import { defineSource } from '@/schema/define'

/**
 * github.com/google-research/robotics_transformer at commit 4569641 (master, 2023-02-11): RT-1 code and the
 * TensorFlow SavedModel checkpoints in trained_checkpoints/.
 */
export default defineSource({
  id: 'google2022rt1code',
  kind: 'code',
  title: 'Robotics Transformer: code and trained checkpoints for RT-1',
  authors: ['Google Research'],
  orgs: ['google'],
  date: '2022-12-05',
  venue: 'GitHub',
  url: 'https://github.com/google-research/robotics_transformer',
  archive: 'https://web.archive.org/web/20260624160422/https://github.com/google-research/robotics_transformer',
  accessed: '2026-11-28',
  bibtex:
    '@misc{google2022rt1code,\n  title={Robotics Transformer},\n  author={{Google Research}},\n  year={2022},\n  howpublished={\\url{https://github.com/google-research/robotics_transformer}},\n  note={Commit 4569641, accessed 2026-11-28}\n}',
})
