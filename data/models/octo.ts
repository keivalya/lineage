import { defineModel, na, reported, src, undisclosed } from '@/schema/define'

/**
 * Octo-Base (93M), the flagship of the Octo release.
 * Paper locators follow the arXiv HTML view of 2405.12213 (v2). Code locators refer to
 * github.com/octo-models/octo at commit 241fb35, which holds the v1.5 configs.
 */
const P = (locator: string, quote?: string) => src('octomodelteam2024octo', locator, quote)
const C = (locator: string, quote?: string) => src('octomodels2023octocode', locator, quote)
const W = (locator: string, quote?: string) => src('octomodels2024octoproject', locator, quote)
const M = (locator: string, quote?: string) => src('octomodels2023octobasecard', locator, quote)

const scratch = reported({ name: 'scratch' }, C('scripts/configs/octo_pretrain_config.py: pretrained_loaders', 'hf_model="t5-base"'), {
  confidence: 'medium',
  note: 'The pretraining config loads pretrained weights only for T5-base; every other module starts from random initialization.',
})

export default defineModel({
  id: 'octo',
  name: 'Octo',
  aliases: ['Octo-Base', 'Octo Base', 'octo-base', 'Octo-B', 'Octo 93M'],
  org: ['uc-berkeley', 'stanford', 'cmu', 'google-deepmind'],
  date: reported('2023-12-14', C('Releases: v0.1.0', 'Creating this to document the initial release version of Octo (12/14/23).'), {
    note: 'Code and weights were released before the paper; arXiv v1 is dated 2024-05-20.',
  }),
  tier: 'A',
  facets: {
    class: { primary: 'generalist-policy', also: [] },
    actionRep: reported({ primary: 'diffusion', also: [] }, P('§III-C', 'We use a conditional diffusion decoding head to predict continuous, multi-modal action distributions')),
    backbone: reported({ family: 'scratch', name: 'Octo transformer (ViT-B size)' }, P('§III-D', 'Octo-Base with a transformer backbone that mirrors the size of a ViT-B')),
    control: reported('single-system', P('§III-A', 'At its core, Octo is a transformer-based policy')),
    reasoning: reported([], P('§III-A', 'that produce the desired outputs, i.e., actions'), {
      note: 'The only outputs are action readouts; no language or subgoal outputs.',
    }),
    memory: reported(['frame-history'], P('§III-D', 'We train using 2 frames of observation history')),
  },
  summary:
    '93M-parameter transformer diffusion policy pretrained on 800k Open X-Embodiment trajectories; takes language or goal images and fine-tunes to new sensors and action spaces.',
  architecture: {
    components: [
      {
        id: 'language-encoder',
        kind: 'language-model',
        label: 'T5-base encoder (frozen)',
        params: reported(111e6, P('§III-A', 'We use the t5-base (111M) model'), { asReported: '111M' }),
        initFrom: reported({ name: 't5-base' }, P('§III-A', 'We use the t5-base (111M) model')),
        note: 'Produces 16 language embedding tokens (App. D). Kept frozen: App. E found the frozen base encoder best.',
      },
      {
        id: 'vision-encoder',
        kind: 'vision-encoder',
        label: 'Shallow CNN stem with 16×16 patches',
        params: undisclosed({ checked: [P('§III-A'), P('App. D'), P('Table V')] }),
        initFrom: scratch,
        note: 'One SmallStem16 tokenizer per camera (primary and wrist) in the pretraining config; 256 tokens per third-person image, 64 per wrist image (App. D).',
      },
      {
        id: 'transformer',
        kind: 'other',
        label: 'Block-wise masked transformer (12 layers, width 768)',
        params: undisclosed({
          checked: [P('Table V'), P('§III-D')],
          note: 'Table V gives 93M for the whole Octo-Base model, not the transformer alone.',
        }),
        initFrom: scratch,
        note: 'Readout tokens attend to task and observation tokens but are not attended to (§III-A). 12 heads, MLP size 3072 (Table V).',
      },
      {
        id: 'action-head',
        kind: 'action-head',
        label: 'Diffusion action head (3-layer residual MLP)',
        produces: 'diffusion',
        params: undisclosed({ checked: [P('App. D'), P('Table V')] }),
        initFrom: scratch,
        note: 'The diffusion action head consists of a 3-layer MLP with hidden dimension 256, residual connections and layer norm (App. D).',
      },
    ],
    edges: [
      { from: 'in:language', to: 'language-encoder', carries: 'text-tokens' },
      { from: 'language-encoder', to: 'transformer', carries: 'embedding', note: 'Task tokens' },
      { from: 'in:rgb', to: 'vision-encoder', carries: 'image-tokens', note: 'Observation images and optional goal images' },
      { from: 'in:history', to: 'vision-encoder', carries: 'image-tokens', note: 'Previous observation frame' },
      { from: 'vision-encoder', to: 'transformer', carries: 'image-tokens' },
      { from: 'transformer', to: 'action-head', carries: 'embedding', note: 'Readout token embeddings' },
      {
        from: 'action-head',
        to: 'out:action-chunk',
        carries: 'action-chunk',
        shape: reported('4 × 7', M('Model description', 'predicting 7-dimensional actions 4 steps into the future using a diffusion policy')),
      },
    ],
    systems: [],
    totalParams: reported(93e6, P('§III-E', 'Pretrained Octo checkpoints for Octo-Small (27M params) and Octo-Base (93M params).'), {
      asReported: '93M',
      note: 'Excludes the frozen T5-base encoder: 93M is smaller than T5-base alone (111M).',
    }),
  },
  io: {
    inputs: [
      {
        modality: 'rgb',
        count: reported(2, M('Observation spec', 'image_primary'), { note: 'image_primary (third-person) and image_wrist; any subset may be passed.' }),
        placement: ['third-person', 'wrist'],
        resolution: reported('256×256 third-person, 128×128 wrist', [
          P('App. D'),
          M('Observation spec', "image_wrist: ('batch', 'history_window', 128, 128, 3)"),
        ]),
        detail: 'Goal images use the same tokenizers as task inputs.',
      },
      { modality: 'language', detail: 'Optional; a goal image can specify the task instead (§III-D).' },
      {
        modality: 'history',
        count: reported(2, P('§III-D', 'We train using 2 frames of observation history')),
        detail: 'History window of two observation steps.',
      },
    ],
    outputs: [
      {
        kind: 'action-chunk',
        dims: reported(7, M('Model description', 'predicting 7-dimensional actions 4 steps into the future using a diffusion policy')),
        horizon: reported(4, M('Model description', 'predicting 7-dimensional actions 4 steps into the future using a diffusion policy')),
        space: reported('Delta end-effector actions with absolute gripper (1 open, 0 closed)', P('§III-B', 'those that do not use delta end-effector control')),
      },
    ],
  },
  inference: {
    controlHz: reported(5, C('examples/04_eval_finetuned_on_robot.py: STEP_DURATION', 'STEP_DURATION = 0.2'), {
      confidence: 'medium',
      note: 'WidowX BridgeV2 setup; a 0.2 s step is 5 Hz. Fine-tuning setups ran at 15 Hz (CMU Baking), 10 Hz (Stanford Coffee) and 5 Hz (Peg Insertion, Coke) per App. F-C.',
    }),
    chunk: reported(4, [
      C('README: FAQ', 'Octo was pretrained with an action chunking size of 4'),
      C('scripts/configs/octo_pretrain_config.py: action_horizon', 'action_horizon=4'),
    ]),
    executeSteps: reported(1, C('examples/04_eval_finetuned_on_robot.py: TemporalEnsembleWrapper', 'env = TemporalEnsembleWrapper(env, FLAGS.action_horizon)'), {
      confidence: 'medium',
      note: 'The official WidowX eval ensembles overlapping 4-step chunks and executes one action per query. The README allows executing all 4 instead; the ALOHA fine-tune executed 12 of a 64-step chunk (App. F-C).',
    }),
    denoiseSteps: reported(20, P('App. D', 'and 20 diffusion steps')),
    latencyMs: reported(77, C('README: Checkpoints', '13 it/sec'), {
      asReported: '13 it/sec',
      qualifier: 'about',
      confidence: 'medium',
      note: 'Converted from the reported Octo-Base inference throughput (1000/13 ms).',
    }),
    hardware: reported('1x NVIDIA RTX 4090', C('README: Checkpoints', 'Inference on 1x NVIDIA 4090')),
    async: reported(false, C('examples/04_eval_finetuned_on_robot.py: STEP_DURATION_MESSAGE', 'we evaluate with blocking control'), {
      confidence: 'medium',
      note: "The script's comment says evaluation uses blocking control, but its blocking flag defaults to False.",
    }),
    temporalEnsembling: reported(true, C('examples/04_eval_finetuned_on_robot.py: TemporalEnsembleWrapper', 'env = TemporalEnsembleWrapper(env, FLAGS.action_horizon)'), {
      confidence: 'medium',
      note: 'Paper App. E found no benefit from temporal ensembling beyond receding-horizon control; the official robot eval script defaults to ensembling.',
    }),
    planning: na(),
  },
  training: [
    {
      id: 'pretrain',
      kind: 'pretrain',
      label: 'Pretraining on the Open X-Embodiment mixture',
      disclosure: 'disclosed',
      objective: reported('DDPM denoising loss on 4-step action chunks', P('§III-C', 'We train the diffusion head using the standard DDPM objective first proposed in [34]')),
      objectiveKinds: ['diffusion'],
      trainable: ['vision-encoder', 'transformer', 'action-head'],
      frozen: ['language-encoder'],
      mixture: [
        {
          dataset: 'open-x-embodiment',
          share: reported(1, P('§III-B', 'We train Octo on a mixture of 25 datasets from the Open X-Embodiment Dataset')),
          amount: reported({ value: 800000, unit: 'trajectories' }, P('Abstract', 'trained on 800k trajectories from the Open X-Embodiment dataset'), {
            asReported: '800k',
          }),
          note: 'Sampling weights per batch (App. C, Table III): Fractal 17.0%, Kuka 17.0%, Bridge 17.0%, BC-Z 9.1%, Stanford Hydra 6.0%, Language Table 5.9%, 19 more at 3.6% or less. Weights follow dataset size, with more diverse datasets doubled.',
        },
      ],
      compute: {
        hardware: reported('TPU v4-128 pod', P('§III-D', 'using a TPU v4-128 pod, which took 14 hours')),
        gpuHours: undisclosed({
          checked: [P('§III-D'), C('README: Octo Pretraining')],
          note: 'Only wall-clock time is given: 14 hours on a TPU v4-128 pod.',
        }),
        steps: reported(300000, [
          P('§III-D', 'The ViT-B was trained for 300k steps with a batch size of 2048'),
          C('scripts/configs/octo_pretrain_config.py: num_steps', 'num_steps=300000'),
        ], { asReported: '300k' }),
        batch: reported(2048, P('§III-D', 'The ViT-B was trained for 300k steps with a batch size of 2048'), {
          confidence: 'medium',
          note: 'octo_pretrain_config.py sets a global dataset batch_size of 512 by default.',
        }),
      },
      sources: [P('§III-B'), P('§III-C'), P('§III-D'), P('App. C'), P('App. D'), C('scripts/configs/octo_pretrain_config.py: frozen_keys', 'frozen_keys=("*hf_model*",)')],
    },
  ],
  embodiments: reported(['widowx-250', 'ur5e', 'google-robot', 'franka-panda', 'aloha'], [P('App. F-A'), P('App. F-C')], {
    note: 'Zero-shot: WidowX 250, UR5 and the RT-1 robot. Fine-tuned: Franka (CMU Baking) and ALOHA (Berkeley Bimanual). The paper says UR5; mapped to the ur5e entry. A single-arm ViperX (Berkeley Coke) has no registry entry.',
  }),
  evals: [
    {
      benchmark: 'real-world',
      protocol: 'real-world/author-reported',
      metric: 'reported',
      value: 50,
      setting: 'zero-shot',
      reportedBy: 'authors',
      trials: 20,
      claim: 'Out of the box on two language tasks on WidowX BridgeV2, Octo succeeded 50% of the time, matching RT-2-X and beating RT-1-X at 20%.',
      sources: [W('Results: zero-shot table'), P('§IV-A', 'performed 10 trials per task with varying initial conditions'), P('Fig. 4 (HTML; PDF Fig. 5)')],
      note: 'Value read from the project page table; the paper plots the same comparison as bars in Fig. 4 (HTML). RT-2-X WidowX numbers come from a prior paper (Fig. 4 footnote).',
    },
    {
      benchmark: 'real-world',
      protocol: 'real-world/author-reported',
      metric: 'reported',
      value: 70,
      setting: 'zero-shot',
      reportedBy: 'authors',
      trials: 20,
      claim: 'Out of the box on two language tasks on a UR5, Octo succeeded 70% of the time versus 35% for RT-1-X.',
      sources: [W('Results: zero-shot table'), P('App. F-A'), P('Fig. 4 (HTML; PDF Fig. 5)')],
    },
    {
      benchmark: 'real-world',
      protocol: 'real-world/author-reported',
      metric: 'reported',
      value: 80,
      setting: 'zero-shot',
      reportedBy: 'authors',
      trials: 20,
      claim: 'Out of the box on RT-1 robot pick and drawer tasks, Octo succeeded 80% of the time versus 60% for RT-1-X and 85% for RT-2-X.',
      sources: [W('Results: zero-shot table'), P('App. F-A'), P('Fig. 4 (HTML; PDF Fig. 5)')],
    },
    {
      benchmark: 'real-world',
      protocol: 'real-world/author-reported',
      metric: 'reported',
      value: 72,
      setting: 'fine-tuned',
      reportedBy: 'authors',
      claim: 'Fine-tuned with about 100 demos per domain, Octo averaged 72% across six new robot setups, versus 20% from scratch and 15% for VC-1.',
      sources: [P('Table I', 'In each domain, success rates are averaged over 20 trials.'), P('§IV-B')],
      note: 'The paper labels these results "Octo" without a size; §III-D describes fine-tuning the ViT-B model.',
    },
    {
      benchmark: 'real-world',
      protocol: 'real-world/author-reported',
      metric: 'reported',
      value: 80,
      setting: 'fine-tuned',
      reportedBy: 'authors',
      variant: 'New 14-dim joint-position action head',
      trials: 10,
      claim: 'Fine-tuned with a new joint-position action head, Octo uncapped a marker on the bimanual ALOHA robot in 80% of trials.',
      sources: [P('Table I'), P('App. F-C', 'We evaluated the uncapping task using 10 trials')],
      note: 'Table I says 20 trials per domain; App. F-C says 10 for this task.',
    },
    {
      benchmark: 'real-world',
      protocol: 'real-world/author-reported',
      metric: 'reported',
      value: 70,
      setting: 'fine-tuned',
      reportedBy: 'authors',
      variant: 'New force-torque observation input',
      trials: 20,
      claim: 'Fine-tuned with a new force-torque input, Octo completed a 1.5 mm tolerance peg insertion in 70% of trials.',
      sources: [P('Table I'), P('App. F-C', 'We evaluated trained policies for 20 trials with randomized board positions.')],
    },
    {
      benchmark: 'libero',
      protocol: 'libero/spatial',
      metric: 'success-rate',
      value: 78.9,
      setting: 'fine-tuned',
      reportedBy: 'third-party',
      trials: 1500,
      conditions: { training: 'per-suite' },
      sources: [src('kim2024openvla', 'App. E.2, Table 12')],
      note: 'Measured by the OpenVLA authors on their cleaned third-person-only LIBERO data; the Octo size is not stated there.',
    },
    {
      benchmark: 'libero',
      protocol: 'libero/object',
      metric: 'success-rate',
      value: 85.7,
      setting: 'fine-tuned',
      reportedBy: 'third-party',
      trials: 1500,
      conditions: { training: 'per-suite' },
      sources: [src('kim2024openvla', 'App. E.2, Table 12')],
      note: 'Measured by the OpenVLA authors on their cleaned third-person-only LIBERO data; the Octo size is not stated there.',
    },
    {
      benchmark: 'libero',
      protocol: 'libero/goal',
      metric: 'success-rate',
      value: 84.6,
      setting: 'fine-tuned',
      reportedBy: 'third-party',
      trials: 1500,
      conditions: { training: 'per-suite' },
      sources: [src('kim2024openvla', 'App. E.2, Table 12')],
      note: 'Measured by the OpenVLA authors on their cleaned third-person-only LIBERO data; the Octo size is not stated there.',
    },
    {
      benchmark: 'libero',
      protocol: 'libero/long',
      metric: 'success-rate',
      value: 51.1,
      setting: 'fine-tuned',
      reportedBy: 'third-party',
      trials: 1500,
      conditions: { training: 'per-suite' },
      sources: [src('kim2024openvla', 'App. E.2, Table 12')],
      note: 'Measured by the OpenVLA authors on their cleaned third-person-only LIBERO data; the Octo size is not stated there.',
    },
    {
      benchmark: 'libero',
      protocol: 'libero/avg-4-suites',
      metric: 'success-rate',
      value: 75.1,
      setting: 'fine-tuned',
      reportedBy: 'third-party',
      conditions: { training: 'per-suite' },
      sources: [src('kim2024openvla', 'App. E.2, Table 12')],
      note: 'Measured by the OpenVLA authors on their cleaned third-person-only LIBERO data; the Octo size is not stated there.',
    },
  ],
  milestones: [
    {
      date: '2024-05-20',
      capability: 'cross-embodiment-control',
      claim: 'One checkpoint controlled WidowX, UR5 and RT-1 robot setups out of the box from language instructions.',
      sources: [P('§IV-A'), P('Fig. 4 (HTML; PDF Fig. 5)'), W('Results: zero-shot table')],
    },
  ],
  lineage: [
    { parent: 'ddpm', relation: 'built-on', delta: 'Trains the continuous action head with the standard DDPM denoising objective.', sources: [P('§III-C'), src('ho2020denoising', '§2')] },
    { parent: 'improved-ddpm', relation: 'built-on', delta: 'Uses the Improved DDPM cosine noise schedule for 20-step action denoising.', sources: [P('§III-C'), src('nichol2021improved', '§3.2')] },
    { parent: 'diffusion-policy', relation: 'inspired-by', delta: 'Adapts conditional diffusion action heads to a multi-robot generalist transformer.', sources: [P('§III-C')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2405.12213',
    project: 'https://octo-models.github.io/',
    code: 'https://github.com/octo-models/octo',
    weights: 'https://huggingface.co/rail-berkeley/octo-base',
    license: reported('MIT', [C('LICENSE', 'MIT License'), M('Front matter', 'license: mit')]),
    video: {
      url: "https://www.youtube.com/watch?v=99667VDGWMg",
      title: "Octo: An Open-Source Generalist Robot Policy",
      channel: "RAIL",
      kind: "spotlight",
    },
  },
  lastVerified: '2026-11-28',
})
