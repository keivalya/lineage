import { defineModel, reported, src, undisclosed } from '@/schema/define'

const R = (locator: string, quote?: string) => src('pandya2025minivla', locator, quote)

export default defineModel({
  id: 'mini-vla',
  name: 'mini-VLA',
  aliases: ['mini VLA'],
  org: ['northeastern'],
  date: reported('2025-12-02', R('GitHub repository metadata: created_at')),
  tier: 'B',
  facets: {
    // Every encoder is trained from scratch (models/encoders.py), so by the classification
    // rules (PLAN §2.3) this is a generalist policy despite the name.
    class: { primary: 'generalist-policy', also: [] },
    actionRep: reported({ primary: 'diffusion', also: [] }, R('README: model core', 'generates action using diffusion policy')),
    backbone: reported({ family: 'scratch' }, R('models/encoders.py: ImageEncoderTinyCNN, TextEncoderTinyGRU, StateEncoderMLP')),
    control: reported('single-system', R('README: model core', 'combines everything')),
    reasoning: reported([], R('README: overview', 'fuse images, text instructions, and robot states to produce continuous actions')),
    memory: reported([], R('README: overview', 'fuse images, text instructions, and robot states to produce continuous actions')),
  },
  summary: 'A minimal teaching policy that fuses a tiny CNN, a GRU instruction encoder and a state MLP, then generates actions with a diffusion head.',
  delta: 'Rebuilds diffusion-based action generation in about 150 lines, with tiny from-scratch encoders for images, text and robot state.',
  architecture: {
    components: [
      { id: 'vision-encoder', kind: 'vision-encoder', label: 'Tiny CNN image encoder', initFrom: reported({ name: 'scratch' }, R('models/encoders.py: ImageEncoderTinyCNN')) },
      { id: 'text-encoder', kind: 'other', label: 'GRU instruction encoder', initFrom: reported({ name: 'scratch' }, R('models/encoders.py: TextEncoderTinyGRU')) },
      { id: 'proprio-encoder', kind: 'proprio-encoder', label: 'State MLP', initFrom: reported({ name: 'scratch' }, R('models/encoders.py: StateEncoderMLP')) },
      { id: 'fusion', kind: 'other', label: 'MLP fusion', note: 'The README calls the MLP fusion “not ideal but simple”.' },
      { id: 'action-head', kind: 'action-head', label: 'Diffusion action head', produces: 'diffusion' },
    ],
    edges: [
      { from: 'in:rgb', to: 'vision-encoder', carries: 'image-tokens' },
      { from: 'in:language', to: 'text-encoder', carries: 'text-tokens' },
      { from: 'in:proprio', to: 'proprio-encoder', carries: 'state' },
      { from: 'vision-encoder', to: 'fusion', carries: 'embedding' },
      { from: 'text-encoder', to: 'fusion', carries: 'embedding' },
      { from: 'proprio-encoder', to: 'fusion', carries: 'embedding' },
      { from: 'fusion', to: 'action-head', carries: 'embedding' },
      { from: 'action-head', to: 'out:action-chunk', carries: 'action-chunk' },
    ],
    systems: [],
    totalParams: undisclosed({
      checked: [R('README'), R('models/encoders.py'), R('models/diffusion_head.py'), R('scripts/train.py')],
      note: 'The README sizes the core model in lines of code (~150), not parameters; no file in the repository states or prints a parameter count.',
    }),
  },
  io: {
    inputs: [
      { modality: 'rgb', detail: 'One Meta-World camera view (the README examples use the corner camera)' },
      { modality: 'language', detail: 'Task instruction, e.g. “push the object to the goal”' },
      { modality: 'proprio', detail: 'Robot state vector' },
    ],
    outputs: [
      {
        kind: 'action-chunk',
        horizon: reported(1, R('scripts/test.py: model.act', '# (1, action_dim)')),
        detail: 'Continuous actions for the Meta-World arm',
      },
    ],
  },
  inference: {
    chunk: reported(1, [R('scripts/test.py: model.act', '# (1, action_dim)'), R('models/diffusion_head.py: sample', 'returns: (B, action_dim) sampled actions x_0')], {
      confidence: 'medium',
      note: 'Read from the code: the diffusion head samples one action per call, with no time axis.',
    }),
    executeSteps: reported(1, R('scripts/test.py: rollout loop', 'img, state, reward, done, info = env.step(action_np)'), {
      note: 'Each sampled action goes straight to env.step, and the policy is queried again at the next step.',
    }),
  },
  training: [
    {
      id: 'pretrain',
      kind: 'pretrain',
      label: 'Imitation on expert demonstrations',
      disclosure: 'disclosed',
      objective: reported('Diffusion-policy training on trajectories collected with a Meta-World expert policy', R('README: Collect demonstration data; Train your VLA model', 'gathers trajectories using an expert Meta-World policy')),
      objectiveKinds: ['diffusion'],
      trainable: ['vision-encoder', 'text-encoder', 'proprio-encoder', 'fusion', 'action-head'],
      frozen: [],
      mixture: [
        {
          dataset: 'metaworld-expert-demos',
          amount: reported({ value: 100, unit: 'episodes' }, R('README: Collect demonstration data', '--episodes 100'), { note: 'From the README example command; users collect their own data.' }),
        },
      ],
      compute: {
        batch: reported(64, R('README: Train your VLA model', '--batch-size 64'), { note: 'From the README example command (50 epochs, CPU).' }),
      },
      sources: [R('README: Collect demonstration data'), R('README: Train your VLA model')],
    },
  ],
  evals: [],
  milestones: [],
  lineage: [
    {
      parent: 'diffusion-policy',
      relation: 'inspired-by',
      delta: 'Rebuilds diffusion-based action generation in about 150 lines, with tiny from-scratch encoders for images, text and robot state.',
      sources: [R('README: model core', 'generates action using diffusion policy')],
    },
  ],
  links: {
    code: 'https://github.com/keivalya/mini-vla',
    license: reported('MIT', R('LICENSE')),
  },
  lastVerified: '2026-11-28',
})
