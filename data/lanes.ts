import { defineLanes } from '@/schema/define'

/**
 * River lanes, top to bottom. Resolution order (src/lib/derive.ts resolveLane):
 * explicit model.lane → lineage lane → hidden class lanes → lead org's lane → class lane → fallback lane.
 */
export default defineLanes([
  { id: 'lane-google', label: 'Google DeepMind', order: 1, orgs: ['google', 'google-deepmind'] },
  { id: 'lane-pi', label: 'Physical Intelligence', order: 2, orgs: ['physical-intelligence'] },
  { id: 'lane-nvidia', label: 'NVIDIA', order: 3, orgs: ['nvidia'] },
  { id: 'lane-open', label: 'Open and academic', order: 4 },
  { id: 'lane-industry', label: 'Industry', order: 5, orgs: ['toyota-research-institute'] },
  { id: 'lane-wam', label: 'World action models', order: 6, classes: ['wam'] },
  { id: 'lane-adjacent', label: 'Adjacent world models', order: 7, classes: ['world-model-adjacent'], hiddenByDefault: true },
])
