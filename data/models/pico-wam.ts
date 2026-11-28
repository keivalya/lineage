import { defineModel, na, reported, src, undisclosed } from '@/schema/define'

const P = (locator: string, quote?: string) => src('pandya2026picowam', locator, quote)
const C = (locator: string, quote?: string) => src('pandya2026picowamsoftware', locator, quote)

export default defineModel({
  id: 'pico-wam',
  name: 'pico-WAM',
  aliases: ['pico WAM', 'picoWAM'],
  org: ['northeastern'],
  date: reported('2026-10-31', P('arXiv v1'), { note: 'The code repository was created on 2026-10-29.' }),
  tier: 'B',
  facets: {
    class: { primary: 'wam', also: [] },
    wamPattern: reported(
      [{ pattern: 'joint-generation', actionEncoding: 'separate-head', planSpace: 'latents' }],
      C('README: How pico-WAM is built', 'combines a policy, action-conditioned dynamics and a state readout around one shared representation'),
      { confidence: 'medium', note: 'Predicts future latents and physical state rather than video; the paper study disables image decoding.' },
    ),
    actionRep: reported({ primary: 'continuous-regression', also: [] }, C('README: How pico-WAM is built', 'action MSE')),
    backbone: reported({ family: 'scratch' }, C('README: component table: Encoders')),
    control: reported('single-system', C('README: How pico-WAM is built')),
    reasoning: reported([], C('README: How pico-WAM is built')),
    memory: reported([], C('README: How pico-WAM is built', 'An observation consists of a 64×64 image, instruction tokens and physical state')),
  },
  summary: 'Compact world action model that couples a policy with action-conditioned latent dynamics, built to test when planning with imagined consequences helps control.',
  delta: 'Adds action-conditioned latent dynamics, a state readout and an external sampling planner to the mini-VLA design.',
  architecture: {
    components: [
      { id: 'vision-encoder', kind: 'vision-encoder', label: 'Image CNN, 16 spatial-softmax keypoints' },
      { id: 'text-encoder', kind: 'other', label: 'Instruction GRU' },
      { id: 'proprio-encoder', kind: 'proprio-encoder', label: 'State MLP' },
      { id: 'fusion', kind: 'other', label: 'Fusion to a 128-d latent' },
      { id: 'action-head', kind: 'action-head', label: 'Policy head, three 512-unit layers', produces: 'continuous-regression' },
      { id: 'dynamics', kind: 'latent-dynamics', label: 'Residual action-conditioned dynamics MLP', note: 'z_next = LayerNorm(z + MLP([z, action])) (README).' },
      { id: 'state-readout', kind: 'other', label: 'State readout' },
      { id: 'image-decoder', kind: 'video-decoder', label: 'Optional image readout', note: 'Used for teaching visualizations; disabled in the controlled paper study.' },
      { id: 'planner', kind: 'planner', label: 'External planner: 256 candidates over 12 steps' },
    ],
    edges: [
      { from: 'in:rgb', to: 'vision-encoder', carries: 'image-tokens' },
      { from: 'in:language', to: 'text-encoder', carries: 'text-tokens' },
      { from: 'in:proprio', to: 'proprio-encoder', carries: 'state' },
      { from: 'vision-encoder', to: 'fusion', carries: 'embedding' },
      { from: 'text-encoder', to: 'fusion', carries: 'embedding' },
      { from: 'proprio-encoder', to: 'fusion', carries: 'embedding' },
      { from: 'fusion', to: 'action-head', carries: 'latent' },
      { from: 'fusion', to: 'dynamics', carries: 'latent' },
      { from: 'action-head', to: 'dynamics', carries: 'action-chunk' },
      { from: 'dynamics', to: 'state-readout', carries: 'latent' },
      { from: 'dynamics', to: 'image-decoder', carries: 'latent' },
      { from: 'state-readout', to: 'planner', carries: 'state' },
      { from: 'action-head', to: 'out:action-chunk', carries: 'action-chunk' },
      { from: 'planner', to: 'out:action-chunk', carries: 'action-chunk' },
    ],
    systems: [],
    totalParams: undisclosed({
      checked: [P('§3'), P('App. A'), C('README: How pico-WAM is built'), C('docs/'), C('experiments/ and reproduction/analysis/ reports')],
      note: 'Layer widths are given (128-d latent, 512-unit policy layers) but not a parameter count. scripts/train.py and followup/architecture.py compute one at run time, but no archived report records it.',
    }),
  },
  io: {
    inputs: [
      { modality: 'rgb', count: reported(1, C('README: How pico-WAM is built', 'An observation consists of a 64×64 image')), resolution: reported('64×64', C('README: How pico-WAM is built', '64×64 image')) },
      { modality: 'language', detail: 'Instruction tokens; the paper study holds the instruction constant' },
      { modality: 'proprio', detail: 'Push-T state: agent position and velocity, block position, block orientation as cosine and sine (8 values)' },
    ],
    outputs: [
      {
        kind: 'action-chunk',
        dims: reported(2, C('README: component table: Policy', 'Predict a chunk of eight 2-D actions')),
        horizon: reported(8, C('README: component table: Policy', 'Predict a chunk of eight 2-D actions')),
        space: reported('2-D pusher position targets', C('README: component table: Policy'), { confidence: 'medium', note: 'The README gives 2-D actions for the Push-T disk; the exact parameterization is in the code.' }),
      },
    ],
  },
  inference: {
    chunk: reported(8, [
      P('Fig. 2', 'Reactive control executes four actions from each eight-action chunk'),
      C('README: component table: Policy', 'Predict a chunk of eight 2-D actions'),
    ]),
    executeSteps: reported(4, [
      P('Fig. 2', 'Reactive control executes four actions from each eight-action chunk'),
      C('README: How pico-WAM is built', 'executes four actions from each eight-action chunk'),
    ]),
    controlHz: reported(10, [C('envs/pusht_env.py: CONTROL_HZ', 'SIM_HZ, CONTROL_HZ = 100, 10'), P('§4.1', 'provide 25,444 transitions at 10 Hz')], {
      note: 'Simulated Push-T: each action moves a PD target that is held for ten 100 Hz physics substeps (envs/pusht_env.py: step).',
    }),
    denoiseSteps: na(),
    planning: reported(
      { kind: 'sample-and-rank', scorer: 'world-model' },
      C('README: How pico-WAM is built', 'A planner imagines 256 candidate sequences over 12 steps'),
      { note: 'The planner executes one action, then replans; the reactive policy runs without it.' },
    ),
  },
  training: [
    {
      id: 'pretrain',
      kind: 'pretrain',
      label: 'Imitation with world-model losses',
      disclosure: 'disclosed',
      objective: reported(
        'Action MSE + 0.5 × (current-state MSE + future-state MSE) + latent consistency MSE',
        C('README: How pico-WAM is built', 'action MSE + 0.5 × (current-state MSE + future-state MSE) + latent MSE'),
      ),
      objectiveKinds: ['regression', 'other'],
      trainable: ['vision-encoder', 'text-encoder', 'proprio-encoder', 'fusion', 'action-head', 'dynamics', 'state-readout'],
      frozen: [],
      mixture: [
        {
          dataset: 'lerobot-pusht',
          amount: reported({ value: 206, unit: 'episodes' }, P('Abstract', 'Using 206 Push-T demonstrations and 15 training seeds')),
          note: 'Some conditions add simulator branches (counterfactual rollouts) to the demonstrations.',
        },
      ],
      compute: {
        steps: reported(30000, C('README: What the current study finds', '30,000 updates per condition')),
      },
      sources: [P('Abstract'), C('README: How pico-WAM is built')],
    },
  ],
  evals: [],
  milestones: [],
  lineage: [
    {
      parent: 'mini-vla',
      relation: 'built-on',
      delta: 'Adds action-conditioned latent dynamics, a state readout and an external sampling planner to the mini-VLA design.',
      sources: [C('README: overview', 'The architecture extends mini-VLA with a world model and an external planner')],
    },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2611.01039',
    project: 'https://www.keivalya.com/pico-wam/',
    code: 'https://github.com/keivalya/pico-wam',
    license: reported('MIT', C('CITATION.bib: software entry', 'MIT license')),
  },
  lastVerified: '2026-11-28',
})
