import { defineSource } from '@/schema/define'

/**
 * NVIDIA/Isaac-GR00T release tags for the N1.5, N1.6 and N1.7 code. Locators name the tag first:
 * n1.5-release (commit 4af2b62), n1.6-release (ead5283), n1.7-release (23ace64).
 * The N1 code (tag n1-release) is the separate source nvidia2025isaacgr00t.
 */
export default defineSource({
  id: 'nvidia2025isaacgr00treleases',
  kind: 'code',
  title: 'Isaac GR00T: code for GR00T N1.5, N1.6 and N1.7 (tags n1.5-release, n1.6-release, n1.7-release)',
  authors: ['NVIDIA'],
  orgs: ['nvidia'],
  date: '2025-03-11',
  venue: 'GitHub',
  url: 'https://github.com/NVIDIA/Isaac-GR00T',
  archive: 'https://web.archive.org/web/20260630020110/https://github.com/NVIDIA/Isaac-GR00T',
  accessed: '2026-11-28',
})
