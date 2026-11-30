import { defineModel, na, reported, src, undisclosed } from '@/schema/define'

/**
 * OpenVLA 7B (openvla/openvla-7b).
 * Paper locators follow the arXiv HTML view of 2406.09246 (v3; LIBERO results are in App. E, added in v2).
 * Code locators refer to github.com/openvla/openvla at commit c8f03f4.
 */
const P = (locator: string, quote?: string) => src('kim2024openvla', locator, quote)
const C = (locator: string, quote?: string) => src('openvla2024openvlacode', locator, quote)
const M = (locator: string, quote?: string) => src('openvla2024openvla7bcard', locator, quote)
const LS = (locator: string, quote?: string) => src('openvla2024liberospatialcard', locator, quote)
const LO = (locator: string, quote?: string) => src('openvla2024liberoobjectcard', locator, quote)
const LG = (locator: string, quote?: string) => src('openvla2024liberogoalcard', locator, quote)
const L10 = (locator: string, quote?: string) => src('openvla2024libero10card', locator, quote)

const fromPrismatic = reported({ name: 'Prismatic-7B (prism-dinosiglip-224px)' }, [
  P('§3.2', 'we fine-tune a pretrained Prismatic-7B VLM backbone for robot action prediction'),
  M('Model Summary', 'prism-dinosiglip-224px'),
])

const ALL = ['vision-encoder-dinov2', 'vision-encoder-siglip', 'projector', 'language-model']

const tableNote = 'Measured with the released LoRA (r=32) checkpoint for this suite.'

export default defineModel({
  id: 'openvla',
  name: 'OpenVLA',
  aliases: ['OpenVLA 7B', 'OpenVLA-7B', 'openvla-7b', 'Open VLA'],
  org: ['stanford', 'uc-berkeley', 'toyota-research-institute', 'google-deepmind'],
  date: reported('2024-06-13', P('arXiv v1')),
  tier: 'A',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'discrete-bins', also: [] }, P('§3.2', 'we discretize each dimension of the robot actions separately into one of 256 bins')),
    backbone: reported({ family: 'vlm', name: 'Prismatic-7B (DINOv2 + SigLIP, Llama 2 7B)', ref: 'prismatic-7b' }, P('§3.1', 'we build on the Prismatic-7B VLM')),
    control: reported('single-system', P('§2', 'directly fine-tuning VLMs to generate robot actions')),
    reasoning: reported([], P('§3.2', 'mapped to a string of predicted robot actions'), {
      note: 'The model outputs action tokens only.',
    }),
    memory: reported([], P('§6', 'it currently only supports single-image observations')),
  },
  summary:
    '7B open-source VLA that fine-tunes the Prismatic VLM on 970k Open X-Embodiment episodes and emits each action dimension as one of 256 bin tokens.',
  delta:
    "Open 7B VLA on Prismatic with fused SigLIP and DINOv2 features, fine-tuned only on robot data rather than co-fine-tuned with web data like RT-2.",
  architecture: {
    components: [
      {
        id: 'vlm',
        kind: 'vlm',
        label: 'Prismatic-7B (prism-dinosiglip-224px)',
        params: undisclosed({
          checked: [P('§3.1')],
          note: 'The paper gives 600M for the vision encoder and 7B for Llama 2, but no size for the MLP projector.',
        }),
        initFrom: fromPrismatic,
      },
      {
        id: 'vision-encoder',
        kind: 'vision-encoder',
        parent: 'vlm',
        label: 'Fused DINOv2 + SigLIP encoder',
        params: reported(6e8, P('§3.1', 'with a 600M-parameter visual encoder, a small 2-layer MLP projector'), { asReported: '600M' }),
        initFrom: fromPrismatic,
        note: 'Image patches pass through both encoders; their features are concatenated channel-wise (§3.1). Fine-tuned during VLA training (§3.4).',
      },
      {
        id: 'vision-encoder-dinov2',
        kind: 'vision-encoder',
        parent: 'vision-encoder',
        label: 'DINOv2 ViT-L/14',
        params: undisclosed({ checked: [P('§3.1'), M('Model Summary')], note: 'Only the 600M total for both encoders is given.' }),
        initFrom: fromPrismatic,
      },
      {
        id: 'vision-encoder-siglip',
        kind: 'vision-encoder',
        parent: 'vision-encoder',
        label: 'SigLIP ViT-So400M/14',
        params: undisclosed({ checked: [P('§3.1'), M('Model Summary')], note: 'Only the 600M total for both encoders is given.' }),
        initFrom: fromPrismatic,
      },
      {
        id: 'projector',
        kind: 'other',
        parent: 'vlm',
        label: '2-layer MLP projector',
        params: undisclosed({ checked: [P('§3.1', 'a small 2-layer MLP projector')] }),
        initFrom: fromPrismatic,
      },
      {
        id: 'language-model',
        kind: 'language-model',
        parent: 'vlm',
        label: 'Llama 2 7B',
        produces: 'discrete-bins',
        params: reported(7e9, P('§3.1', 'a 7B-parameter Llama 2 language model backbone'), { asReported: '7B' }),
        initFrom: fromPrismatic,
        note: "Action bins overwrite the 256 least-used tokens of the Llama tokenizer's vocabulary (§3.2).",
      },
      {
        id: 'action-detokenizer',
        kind: 'action-detokenizer',
        label: '256-bin action de-tokenizer',
        params: na({ note: 'Fixed binning with no learned weights.' }),
        initFrom: na(),
        note: 'Maps each action token to a bin center in [-1, 1] (action_tokenizer.py), then un-normalizes with per-dataset statistics (model card). Bins span the 1st to 99th percentile of each dimension (§3.2).',
      },
    ],
    edges: [
      { from: 'in:rgb', to: 'vision-encoder-dinov2', carries: 'image-tokens' },
      { from: 'in:rgb', to: 'vision-encoder-siglip', carries: 'image-tokens' },
      { from: 'vision-encoder-dinov2', to: 'projector', carries: 'embedding', note: 'Concatenated channel-wise with SigLIP features' },
      { from: 'vision-encoder-siglip', to: 'projector', carries: 'embedding', note: 'Concatenated channel-wise with DINOv2 features' },
      { from: 'projector', to: 'language-model', carries: 'image-tokens' },
      { from: 'in:language', to: 'language-model', carries: 'text-tokens' },
      { from: 'language-model', to: 'action-detokenizer', carries: 'action-tokens', note: 'One token per action dimension' },
      { from: 'action-detokenizer', to: 'out:action-chunk', carries: 'action-chunk' },
    ],
    systems: [],
    totalParams: reported(7e9, P('Abstract', 'a 7B-parameter open-source VLA'), {
      asReported: '7B',
      note: 'Rounded; the paper separately gives 600M for the vision encoder and 7B for Llama 2.',
    }),
  },
  io: {
    inputs: [
      {
        modality: 'rgb',
        count: reported(1, P('§6', 'it currently only supports single-image observations')),
        placement: ['third-person'],
        resolution: reported('224×224', [P('§3.4'), M('config.json: image_sizes', '[224, 224]')]),
        detail: 'Training data is restricted to datasets with at least one third-person camera (§3.3).',
      },
      { modality: 'language', detail: 'Prompt "In: What action should the robot take to {instruction}?" (model card).' },
    ],
    outputs: [
      {
        kind: 'action-chunk',
        dims: reported(7, P('Fig. 2', 'the model predicts 7-dimensional robot control actions')),
        horizon: reported(1, C('README: VLA Performance Troubleshooting', 'OpenVLA is not trained with action chunking')),
        space: reported('End-effector deltas (x, y, z, roll, pitch, yaw) plus gripper', M('Uses', '7-DoF end-effector deltas of the form (x, y, z, roll, pitch, yaw, gripper)')),
      },
    ],
  },
  inference: {
    controlHz: reported(5, [
      P('§5.4', 'the 5Hz non-blocking controller used in the BridgeData V2 tasks'),
      C('experiments/robot/bridge/run_bridgev2_eval.py: control_frequency', 'control_frequency: float = 5'),
    ], {
      note: 'WidowX BridgeData V2 setup. Fine-tuning setups ran at 5 Hz (Franka-Tabletop) and 15 Hz (Franka-DROID) per §5.2; the Google robot rate is not stated.',
    }),
    chunk: reported(1, C('README: VLA Performance Troubleshooting', 'OpenVLA is not trained with action chunking')),
    executeSteps: reported(1, C('README: VLA Performance Troubleshooting', 'OpenVLA is not trained with action chunking'), {
      note: 'One action per forward pass; §6 names action chunking as future work.',
    }),
    denoiseSteps: na({ note: 'Autoregressive action tokens; no denoising.' }),
    latencyMs: reported(167, P('§3.5', 'runs at approximately 6Hz on one NVIDIA RTX 4090 GPU'), {
      asReported: 'approximately 6Hz',
      qualifier: 'about',
      confidence: 'medium',
      note: 'Converted from the reported rate (1000/6 ms) in bfloat16 without compilation or speculative decoding. Fig. 6 gives rates for other GPUs.',
    }),
    hardware: reported('1x NVIDIA RTX 4090', P('§3.5', 'runs at approximately 6Hz on one NVIDIA RTX 4090 GPU'), {
      note: 'The robot evaluations themselves ran on an A5000 (§5.4).',
    }),
    async: reported(true, [
      P('§5.4', 'the 5Hz non-blocking controller used in the BridgeData V2 tasks'),
      P('App. D.4', 'each action is fully executed on the robot before the next one is predicted'),
    ], {
      confidence: 'medium',
      note: 'Evaluations use non-blocking control, so the next action is predicted while the previous one executes; App. D.4 describes blocking control as the alternative. This is controller-level overlap, not chunked asynchronous inference.',
    }),
    temporalEnsembling: na({
      sources: [C('README: VLA Performance Troubleshooting', 'OpenVLA is not trained with action chunking')],
      note: 'Single-step actions leave no overlapping chunks to average.',
    }),
    planning: na(),
  },
  training: [
    {
      id: 'pretrain',
      kind: 'pretrain',
      label: 'VLA training on Open X-Embodiment',
      disclosure: 'disclosed',
      objective: reported('Next-token cross-entropy on discretized action tokens', P('§3.2', 'OpenVLA is trained with a standard next-token prediction objective'), {
        note: 'Loss is computed on the predicted action tokens only (§3.2).',
      }),
      objectiveKinds: ['next-token'],
      trainable: ALL,
      frozen: [],
      mixture: [
        {
          dataset: 'open-x-embodiment',
          share: reported(0.9, P('App. A, Table 3'), {
            confidence: 'medium',
            note: 'Sampling weight: 1 minus the 10% DROID weight. The 26 non-DROID rows of Table 3 add up to only 84.9%. Weights follow Octo plus BC-Z, FMB and DobbE (§3.3).',
          }),
          amount: reported({ value: 970000, unit: 'trajectories' }, P('§3', 'trained on 970k robot demonstrations from the Open X-Embodiment dataset'), {
            asReported: '970k',
            confidence: 'medium',
            note: 'Total for the whole mixture, DROID included; per-dataset counts are not given.',
          }),
        },
        {
          dataset: 'droid',
          share: reported(0.1, P('§3.3', 'at a conservative mixture weight of 10%'), {
            note: 'Sampling weight for the first two thirds of training; DROID was removed for the final third and its weight redistributed (§3.3, Table 3 note). prismatic/conf/vla.py says DROID was used for 70% of training.',
          }),
          amount: undisclosed({ checked: [P('§3.3'), P('App. A, Table 3')] }),
        },
      ],
      compute: {
        hardware: reported('64x NVIDIA A100', P('§3.5', 'trained on a cluster of 64 A100 GPUs for 14 days')),
        gpuHours: reported(21500, P('§3.5', 'or a total of 21,500 A100-hours, using a batch size of 2048'), { asReported: '21,500 A100-hours' }),
        steps: reported(295000, C('README: Fully Fine-Tuning OpenVLA', 'step-295000-epoch-40-loss=0.2200.pt'), {
          confidence: 'medium',
          note: 'Read from the released openvla-7b-prismatic checkpoint file name, which says epoch 40; §3.4 says the final run completes 27 epochs.',
        }),
        batch: reported(2048, [
          P('§3.5', 'or a total of 21,500 A100-hours, using a batch size of 2048'),
          C('prismatic/conf/vla.py: global_batch_size', 'global_batch_size: int = 2048'),
        ]),
      },
      sources: [
        P('§3.2'),
        P('§3.3'),
        P('§3.4', 'we found fine-tuning the vision encoder during VLA training to be crucial'),
        P('App. D.3', 'we fine-tuned all 7B parameters in the model, including the SigLIP-DinoV2 vision backbone'),
        C('prismatic/conf/vla.py: Exp_DinoSigLIP_224px_OXE_Magic_Soup_Plus', 'data_mix: str = "oxe_magic_soup_plus_minus"'),
      ],
    },
    {
      id: 'fine-tune',
      kind: 'fine-tune',
      label: 'LIBERO per-suite LoRA fine-tuning',
      disclosure: 'disclosed',
      objective: reported('Next-token loss on action tokens through LoRA (r=32) adapters, one run per LIBERO suite', P('App. E.1', 'OpenVLA fine-tuned on the target dataset via LoRA'), {
        note: 'LoRA adapters on all linear layers (§5.3); base weights are not updated directly.',
      }),
      objectiveKinds: ['next-token'],
      startsFrom: { stage: 'pretrain' },
      trainable: ALL,
      frozen: [],
      mixture: [
        {
          dataset: 'libero-demos',
          share: reported(1, P('App. E.1', 'Each policy is trained independently on each of the task suites above')),
          amount: reported({ value: 500, unit: 'episodes' }, P('App. E.1', 'which each contain 10 tasks with 50 human-teleoperated demonstrations each'), {
            note: 'Per suite before filtering. Replay filtering removed 68 (Spatial), 46 (Object), 72 (Goal) and 121 (Long) failed demos; images were re-rendered at 256×256 and no-op actions dropped.',
          }),
          note: 'Third-person images only; wrist images unused (App. E.1).',
        },
      ],
      compute: {
        hardware: reported('8x NVIDIA A100 80GB', LS('Hyperparameters', 'Hardware: 8 x A100 GPUs with 80GB memory')),
        gpuHours: undisclosed({ checked: [P('App. E'), LS('Hyperparameters')] }),
        steps: reported(50000, [LS('Hyperparameters', 'Number of training gradient steps: 50K'), LO('Hyperparameters', 'Number of training gradient steps: 50K')], {
          asReported: '50K',
          confidence: 'medium',
          note: 'Per suite: Spatial and Object 50K, Goal 60K, Long 80K steps.',
        }),
        batch: reported(128, LS('Hyperparameters', 'Batch size: 128 (8 GPUs x 16 samples each)')),
      },
      sources: [
        P('App. E.1'),
        LG('Hyperparameters', 'Number of training gradient steps: 60K'),
        L10('Hyperparameters', 'Number of training gradient steps: 80K'),
      ],
    },
  ],
  embodiments: reported(['widowx-250', 'google-robot', 'franka-panda'], [P('§5.1'), P('§5.2')], {
    note: 'Out of the box: BridgeData V2 WidowX and the Google robot. Fine-tuned: Franka Emika Panda (Franka-Tabletop, Franka-DROID).',
  }),
  evals: [
    {
      benchmark: 'libero',
      protocol: 'libero/spatial',
      metric: 'success-rate',
      value: 84.7,
      setting: 'fine-tuned',
      reportedBy: 'authors',
      variant: 'LoRA r=32, one checkpoint per suite',
      trials: 1500,
      conditions: { training: 'per-suite' },
      sources: [P('App. E.2, Table 12'), P('App. E.1', '(resulting in 1500 total trials per statistic)')],
      note: tableNote,
    },
    {
      benchmark: 'libero',
      protocol: 'libero/object',
      metric: 'success-rate',
      value: 88.4,
      setting: 'fine-tuned',
      reportedBy: 'authors',
      variant: 'LoRA r=32, one checkpoint per suite',
      trials: 1500,
      conditions: { training: 'per-suite' },
      sources: [P('App. E.2, Table 12'), P('App. E.1', '(resulting in 1500 total trials per statistic)')],
      note: tableNote,
    },
    {
      benchmark: 'libero',
      protocol: 'libero/goal',
      metric: 'success-rate',
      value: 79.2,
      setting: 'fine-tuned',
      reportedBy: 'authors',
      variant: 'LoRA r=32, one checkpoint per suite',
      trials: 1500,
      conditions: { training: 'per-suite' },
      sources: [P('App. E.2, Table 12'), P('App. E.1', '(resulting in 1500 total trials per statistic)')],
      note: tableNote,
    },
    {
      benchmark: 'libero',
      protocol: 'libero/long',
      metric: 'success-rate',
      value: 53.7,
      setting: 'fine-tuned',
      reportedBy: 'authors',
      variant: 'LoRA r=32, one checkpoint per suite',
      trials: 1500,
      conditions: { training: 'per-suite' },
      sources: [P('App. E.2, Table 12'), P('App. E.1', '(resulting in 1500 total trials per statistic)')],
      note: tableNote,
    },
    {
      benchmark: 'libero',
      protocol: 'libero/avg-4-suites',
      metric: 'success-rate',
      value: 76.5,
      setting: 'fine-tuned',
      reportedBy: 'authors',
      variant: 'LoRA r=32, one checkpoint per suite',
      conditions: { training: 'per-suite' },
      sources: [P('App. E.2, Table 12'), C('README: LIBERO Simulation Benchmark Evaluations')],
      note: 'Mean of the four per-suite checkpoints.',
    },
    {
      benchmark: 'real-world',
      protocol: 'real-world/author-reported',
      metric: 'reported',
      value: 70.6,
      setting: 'zero-shot',
      reportedBy: 'authors',
      trials: 170,
      claim: 'Out of the box on 17 BridgeData V2 WidowX generalization tasks, OpenVLA scored 70.6% versus 50.6% for RT-2-X and 20.0% for Octo.',
      sources: [P('App. B.1.3, Table 4'), P('Fig. 3')],
      note: 'Some tasks give 0.5 partial credit. Evaluated in a reproduced BridgeData V2 sink environment.',
    },
    {
      benchmark: 'real-world',
      protocol: 'real-world/author-reported',
      metric: 'reported',
      value: 85,
      setting: 'zero-shot',
      reportedBy: 'authors',
      trials: 60,
      claim: 'Out of the box on 12 Google robot tasks, five in-distribution and seven out-of-distribution, OpenVLA scored 85.0% versus 78.3% for RT-2-X.',
      sources: [P('App. B.2.2, Table 6'), P('Fig. 4')],
    },
    {
      benchmark: 'real-world',
      protocol: 'real-world/author-reported',
      metric: 'reported',
      value: 67.2,
      setting: 'fine-tuned',
      reportedBy: 'authors',
      variant: 'Full fine-tuning',
      trials: 99,
      claim: 'Fully fine-tuned on 10 to 150 demos per task, OpenVLA averaged 67.2% on six Franka-Tabletop tasks, versus 48.5% for Diffusion Policy.',
      sources: [P('App. B.3.2, Table 7'), P('Fig. 5')],
    },
    {
      benchmark: 'real-world',
      protocol: 'real-world/author-reported',
      metric: 'reported',
      value: 58.3,
      setting: 'fine-tuned',
      reportedBy: 'authors',
      variant: 'Full fine-tuning',
      trials: 30,
      claim: 'Fully fine-tuned for table wiping on the 15 Hz Franka-DROID setup, OpenVLA averaged 58.3%, versus 35.0% for Diffusion Policy.',
      sources: [P('App. B.3.2, Table 7'), P('Fig. 5')],
    },
  ],
  milestones: [
    {
      date: '2024-06-13',
      capability: 'cross-embodiment-control',
      claim: 'One checkpoint controlled a BridgeData V2 WidowX and the Google robot out of the box, scoring 70.6% and 85.0%.',
      sources: [P('§5.1'), P('Table 4'), P('Table 6')],
    },
  ],
  lineage: [
    {
      parent: 'rt-2',
      relation: 'inspired-by',
      delta: 'Open 7B VLA on Prismatic with fused SigLIP and DINOv2 features, fine-tuned only on robot data rather than co-fine-tuned with web data like RT-2.',
      sources: [
        P('§3.2', 'Following Brohan et al. [7], we discretize each dimension'),
        P('§5.1', 'is co-fine-tuned with both robot action data and Internet pretraining data'),
      ],
    },
    {
      parent: 'octo',
      relation: 'inspired-by',
      delta: "Reuses Octo's Open X-Embodiment mixture weights but replaces its scratch diffusion transformer with a fine-tuned 7B VLM emitting binned action tokens.",
      sources: [P('§3.3', 'we leverage the data mixture weights of Octo [5]'), P('§2', 'Prior works like Octo typically compose pretrained components')],
    },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2406.09246',
    project: 'https://openvla.github.io/',
    code: 'https://github.com/openvla/openvla',
    weights: 'https://huggingface.co/openvla/openvla-7b',
    license: reported('MIT', M('Front matter', 'license: mit'), {
      confidence: 'medium',
      note: 'The GitHub README says the weights derive from Llama 2 and may be subject to the Llama 2 Community License.',
    }),
    video: {
      url: "https://www.youtube.com/watch?v=-0s0v3q7mBk",
      title: "OpenVLA: LeRobot Research Presentation #5 by Moo Jin Kim",
      channel: "Hugging Face",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
