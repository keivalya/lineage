import { defineSource } from '@/schema/define'

/**
 * The openpi repository. Locators name a file and, where the content changed over time, a commit:
 * main was 215abfb on 2026-11-28; the π0 and π0-FAST LIBERO table lives at c015073 (2025-06-19).
 */
export default defineSource({
  id: 'pi2025openpi',
  kind: 'code',
  title: 'openpi: open-source models and packages for robotics',
  authors: ['Physical Intelligence'],
  orgs: ['physical-intelligence'],
  date: '2025-02-04',
  venue: 'GitHub',
  url: 'https://github.com/Physical-Intelligence/openpi',
  accessed: '2026-11-28',
})
