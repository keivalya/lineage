/** Human-readable labels for enum values. Sentence case, no jargon beyond the field's own terms. */
import type { ActionRep, Control, ModelClass, StageKind, VideoKind } from '@/schema'

export const ACTION_REP_LABEL: Record<ActionRep, string> = {
  'discrete-bins': 'binned tokens',
  'discrete-diffusion': 'discrete diffusion over tokens',
  'compressed-tokens': 'compressed tokens',
  'vq-tokens': 'VQ tokens',
  'continuous-regression': 'regression',
  diffusion: 'diffusion',
  'flow-matching': 'flow matching',
  'joint-video-action': 'joint video and action generation',
  'video-then-idm': 'video plan then inverse dynamics',
  'latent-actions': 'latent actions',
}

export const CLASS_LABEL: Record<ModelClass, string> = {
  vla: 'VLA',
  wam: 'world action model',
  'generalist-policy': 'generalist policy',
  'latent-action': 'latent-action model',
  'hierarchical-system': 'hierarchical system',
  'world-model-adjacent': 'adjacent world model',
}

export const CONTROL_LABEL: Record<Control, string> = {
  'single-system': 'single system',
  'multi-system': 'multi-system',
  'hierarchical-language': 'hierarchical, via language',
}

export const STAGE_LABEL: Record<StageKind, string> = {
  pretrain: 'pre-training',
  'mid-train': 'mid-training',
  'post-train': 'post-training',
  'fine-tune': 'fine-tuning',
  rl: 'RL',
  distill: 'distillation',
}

export const VIDEO_LINK_LABEL: Record<VideoKind, string> = {
  talk: 'Watch talk',
  lecture: 'Watch lecture',
  spotlight: 'Watch spotlight',
  explainer: 'Watch explainer',
}

/** "dual-system" when there are two systems, "three-system" for three. */
export const controlLabel = (control: Control, systems: number): string =>
  control === 'multi-system' ? (systems === 2 ? 'dual-system' : systems === 3 ? 'three-system' : `${systems}-system`) : CONTROL_LABEL[control]
