import { z } from 'zod'

// ── taxonomy (PLAN §2) ──────────────────────────────────────────────
export const ModelClass = z.enum([
  'vla',
  'wam',
  'generalist-policy',
  'latent-action',
  'hierarchical-system',
  'world-model-adjacent',
])

export const ActionRep = z.enum([
  'discrete-bins',
  'discrete-diffusion',
  'compressed-tokens',
  'vq-tokens',
  'continuous-regression',
  'diffusion',
  'flow-matching',
  'joint-video-action',
  'video-then-idm',
  'latent-actions',
])

export const WamPattern = z.enum(['aux-video-objective', 'predictive-features', 'joint-generation', 'video-plan-idm'])
export const BackboneFamily = z.enum(['vlm', 'unified-multimodal', 'llm', 'video-generation', 'vision-encoder', 'scratch'])
export const Control = z.enum(['single-system', 'multi-system', 'hierarchical-language'])
/** An empty array means "none". */
export const Reasoning = z.enum(['subtask-prediction', 'embodied-cot', 'think-then-act', 'visual-subgoal'])
/** An empty array means "none". */
export const Memory = z.enum(['frame-history', 'video-memory', 'language-memory', 'retrieval'])
export const AdjacentRole = z.enum(['evaluator', 'data-generator', 'interactive-simulator'])

// ── io and architecture ─────────────────────────────────────────────
export const Modality = z.enum(['rgb', 'depth', 'proprio', 'language', 'history', 'tactile', 'force', 'audio', 'metadata'])
export const CameraPlacement = z.enum(['head', 'wrist', 'third-person', 'chest', 'palm'])
export const OutputKind = z.enum([
  'action-chunk',
  'subtask-text',
  'reasoning-text',
  'video',
  'value',
  'latent-action',
  'subgoal-image',
])

export const ComponentKind = z.enum([
  'vision-encoder',
  'text-tokenizer',
  'language-model',
  'vlm',
  'proprio-encoder',
  'tactile-encoder',
  'action-tokenizer',
  'action-detokenizer',
  'action-expert',
  'action-head',
  'video-backbone',
  'video-decoder',
  'latent-dynamics',
  'inverse-dynamics',
  'planner',
  'memory',
  'value-function',
  'reward-model',
  'controller',
  'other',
])

export const Carries = z.enum([
  'image-tokens',
  'text-tokens',
  'state',
  'kv-cache',
  'embedding',
  'latent',
  'action-tokens',
  'action-chunk',
  'video-latents',
  'subtask-text',
  'value',
  'subgoal-image',
  'memory',
])

// ── training ────────────────────────────────────────────────────────
export const StageKind = z.enum(['pretrain', 'mid-train', 'post-train', 'fine-tune', 'rl', 'distill'])
export const ObjectiveKind = z.enum([
  'next-token',
  'flow-matching',
  'diffusion',
  'masked-token',
  'regression',
  'video-pixel',
  'video-latent',
  'latent-action',
  'inverse-dynamics',
  'vl-cotraining',
  'value',
  'advantage-conditioned',
  'policy-gradient',
  'distillation',
  'other',
])
export const AmountUnit = z.enum(['episodes', 'hours', 'trajectories', 'timesteps', 'frames', 'samples', 'tokens'])
export const RLEnv = z.enum(['real', 'sim', 'world-model'])
export const PlanningKind = z.enum(['sample-and-rank', 'model-predictive'])
export const PlanningScorer = z.enum(['world-model', 'value-function', 'vlm'])

// ── registries ──────────────────────────────────────────────────────
export const DatasetType = z.enum([
  'robot-teleop',
  'robot-autonomous',
  'sim',
  'generated',
  'human-video-egocentric',
  'human-video-other',
  'web-video',
  'web-vl',
  'web-text',
])
export const DatasetSizeKey = z.enum(['episodes', 'hours', 'trajectories', 'frames', 'samples', 'tokens', 'tasks', 'scenes'])
export const DatasetAccess = z.enum(['public', 'private', 'partial'])
export const EmbodimentCategory = z.enum(['single-arm', 'bimanual', 'mobile-manipulator', 'humanoid', 'quadruped', 'other'])
export const OrgKind = z.enum(['industry', 'startup', 'academic', 'consortium'])
export const SourceKind = z.enum([
  'paper',
  'tech-report',
  'blog',
  'model-card',
  'code',
  'docs',
  'talk',
  'third-party',
  'social',
])
export const MethodKind = z.enum([
  'action-tokenizer',
  'rl-post-training',
  'inference',
  'training-recipe',
  'architecture',
  'data-generation',
  'evaluation',
  'design-study',
])
export const BenchmarkKind = z.enum(['sim', 'real', 'world-model'])
export const MetricUnit = z.enum(['%', 'tasks', 'score'])
export const Setting = z.enum(['zero-shot', 'fine-tuned', 'in-distribution'])
export const Relation = z.enum(['successor', 'variant', 'built-on', 'distilled-from', 'fork', 'inspired-by'])
export const FigureId = z.enum(['architecture', 'io', 'training', 'mixture', 'evaluation', 'lineage'])
export const Tier = z.enum(['A', 'B', 'C'])
export const ChangeKind = z.enum(['added', 'corrected', 'removed', 'reclassified'])
export const VideoKind = z.enum(['talk', 'lecture', 'spotlight', 'explainer'])

export type ModelClass = z.infer<typeof ModelClass>
export type ActionRep = z.infer<typeof ActionRep>
export type WamPattern = z.infer<typeof WamPattern>
export type BackboneFamily = z.infer<typeof BackboneFamily>
export type Control = z.infer<typeof Control>
export type Reasoning = z.infer<typeof Reasoning>
export type Memory = z.infer<typeof Memory>
export type AdjacentRole = z.infer<typeof AdjacentRole>
export type Modality = z.infer<typeof Modality>
export type OutputKind = z.infer<typeof OutputKind>
export type ComponentKind = z.infer<typeof ComponentKind>
export type Carries = z.infer<typeof Carries>
export type StageKind = z.infer<typeof StageKind>
export type ObjectiveKind = z.infer<typeof ObjectiveKind>
export type DatasetType = z.infer<typeof DatasetType>
export type EmbodimentCategory = z.infer<typeof EmbodimentCategory>
export type SourceKind = z.infer<typeof SourceKind>
export type Setting = z.infer<typeof Setting>
export type Relation = z.infer<typeof Relation>
export type FigureId = z.infer<typeof FigureId>
export type Tier = z.infer<typeof Tier>
export type VideoKind = z.infer<typeof VideoKind>
