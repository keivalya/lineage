import { defineCapabilities } from '@/schema/define'

/**
 * Controlled vocabulary for model milestones. The river's milestone track shows the
 * earliest sourced claim per capability in this catalog, never a global "first".
 */
export default defineCapabilities([
  { id: 'semantic-generalization', label: 'Follows instructions that need web knowledge' },
  { id: 'novel-object-generalization', label: 'Manipulates objects absent from its robot data' },
  { id: 'cross-embodiment-control', label: 'One checkpoint controls several robot types' },
  { id: 'bimanual-dexterity', label: 'Dexterous two-arm manipulation' },
  { id: 'laundry-folding', label: 'Folds laundry' },
  { id: 'mobile-manipulation-unseen-homes', label: 'Mobile manipulation in homes not seen in training' },
  { id: 'long-horizon-multistage', label: 'Long multi-stage tasks from one instruction' },
  { id: 'humanoid-manipulation', label: 'Humanoid manipulation' },
  { id: 'real-world-rl-improvement', label: 'Improves itself with real-world RL' },
  { id: 'zero-shot-from-video-model', label: 'Acts zero-shot through a video model' },
])
