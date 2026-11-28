import { defineSource } from '@/schema/define'

/** The GR00T 2 white paper (135-page PDF) linked as "Paper" from the GR00T 2 project page. Dated November 2026. */
export default defineSource({
  id: 'nvidia2026gr00t2whitepaper',
  kind: 'tech-report',
  title: 'GR00T 2: Scaling Robot Foundation Models for Generalization, Dexterity, and Adaptation',
  authors: ['NVIDIA'],
  orgs: ['nvidia'],
  date: '2026-11',
  url: 'https://research.nvidia.com/labs/gear/gr00t-2/assets/gr00t2_whitepaper.pdf',
  archive: 'https://web.archive.org/web/20261109210025/https://research.nvidia.com/labs/gear/gr00t-2/assets/gr00t2_whitepaper.pdf',
  accessed: '2026-11-28',
  bibtex:
    '@techreport{nvidia2026gr00t2whitepaper,\n  title={GR00T 2: Scaling Robot Foundation Models for Generalization, Dexterity, and Adaptation},\n  author={NVIDIA},\n  institution={NVIDIA},\n  year={2026},\n  month={nov},\n  url={https://research.nvidia.com/labs/gear/gr00t-2/assets/gr00t2_whitepaper.pdf}\n}',
})
