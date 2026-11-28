import { defineSource } from '@/schema/define'

/** NVIDIA/Isaac-GR00T at tag n1-release (commit 755876a), the last tagged state of the GR00T N1 code. */
export default defineSource({
  id: 'nvidia2025isaacgr00t',
  kind: 'code',
  title: 'Isaac GR00T: code for NVIDIA Isaac GR00T N1 (tag n1-release)',
  authors: ['NVIDIA'],
  orgs: ['nvidia'],
  date: '2025-06-11',
  venue: 'GitHub',
  url: 'https://github.com/NVIDIA/Isaac-GR00T/tree/n1-release',
  archive: 'https://web.archive.org/web/20250320235203/https://github.com/NVIDIA/Isaac-GR00T',
  accessed: '2026-11-28',
  bibtex:
    '@misc{nvidia2025isaacgr00t,\n  title={Isaac GR00T},\n  author={NVIDIA},\n  year={2025},\n  howpublished={\\url{https://github.com/NVIDIA/Isaac-GR00T/tree/n1-release}},\n  note={Tag n1-release, commit 755876a}\n}',
})
