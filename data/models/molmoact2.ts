import { defineModel, derived, na, reported, src } from '@/schema/define'

/**
 * MolmoAct2 post-trained base checkpoint (allenai/MolmoAct2), arXiv 2605.02881 v2.
 * Section, table and appendix numbers follow the arXiv HTML. Component sizes come from Table 15.
 */
const P = (locator: string, quote?: string) => src('fang2026molmoact2', locator, quote)
const B = (locator: string, quote?: string) => src('allenai2026molmoact2blog', locator, quote)
const H = (locator: string, quote?: string) => src('allenai2026molmoact2card', locator, quote)
const C = (locator: string, quote?: string) => src('allenai2026molmoact2code', locator, quote)

const fromMolmo2ER = reported({ name: 'Molmo2-ER', ref: 'molmo2-er' }, P('§4.1.2', 'We initialize from the Molmo2-ER checkpoint'))

const libero = (protocol: string, value: number, suite: string) => ({
  benchmark: 'libero',
  protocol,
  metric: 'success-rate',
  value,
  setting: 'fine-tuned' as const,
  reportedBy: 'authors' as const,
  variant: 'MolmoAct2-LIBERO (one policy fine-tuned on all four suites, best checkpoint at 40K updates)',
  conditions: { training: 'multi-suite' },
  sources: [P(`Table 8: ${suite}`), P('§4.3.1', 'combining the Spatial, Object, Goal, and Long suites')],
})

/** Robot mixture shared by pre-training and post-training (§4.1.2; post-training keeps the same data construction, §4.2.2). */
const robotMixture = [
  {
    dataset: 'molmoact2-bimanual-yam',
    share: reported(0.27, P('§4.1.2', 'YAM, SO-100/101, and DROID each receive 30% of the robot sampling weight'), {
      confidence: 'medium',
      note: '30% of the 90% robot share. Sampling weight.',
    }),
  },
  {
    dataset: 'molmoact2-so100-101',
    share: reported(0.27, P('§4.1.2', 'YAM, SO-100/101, and DROID each receive 30% of the robot sampling weight'), {
      confidence: 'medium',
      note: '30% of the 90% robot share. Sampling weight.',
    }),
  },
  {
    dataset: 'droid',
    share: reported(0.27, P('§4.1.2', 'YAM, SO-100/101, and DROID each receive 30% of the robot sampling weight'), {
      confidence: 'medium',
      note: '30% of the 90% robot share. Sampling weight.',
    }),
    note: 'Filtered and re-annotated MolmoAct2-DROID subset with 74,604 valid episodes (§3.3).',
  },
  {
    dataset: 'bridge-v2',
    note: 'Shares the remaining 10% of robot sampling with BC-Z, RT-1 and the MolmoAct Dataset (§4.1.2); no per-dataset weight is given.',
  },
  {
    dataset: 'rt-1-robot-data',
    note: 'Shares the remaining 10% of robot sampling with BC-Z, BridgeData V2 and the MolmoAct Dataset (§4.1.2); no per-dataset weight is given.',
  },
]

export default defineModel({
  id: 'molmoact2',
  name: 'MolmoAct2',
  aliases: ['MolmoAct 2', 'MolmoAct2-Post', 'MolmoAct-2'],
  org: ['allenai'],
  date: reported('2026-05-04', P('arXiv v1'), { note: 'The Ai2 blog post followed on 2026-05-05.' }),
  tier: 'B',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported(
      { primary: 'flow-matching', also: ['compressed-tokens'] },
      [P('Fig. 4', 'The expert is trained with flow matching'), P('§6.8', 'MolmoAct2 also exposes a discrete action path')],
      { note: 'The continuous flow-matching expert is the default path; the VLM can also decode MolmoAct2-FAST action tokens, which pre-training uses alone.' },
    ),
    backbone: reported({ family: 'vlm', name: 'Molmo2-ER', ref: 'molmo2-er' }, P('§4.1.2', 'We initialize from the Molmo2-ER checkpoint')),
    control: reported('single-system', P('§4.2', 'adds a flow-matching action expert to the pre-trained VLM')),
    reasoning: reported([], P('§5'), {
      note: 'The base checkpoint acts without intermediate reasoning; the separate MolmoAct2-Think variant re-predicts depth tokens before acting.',
    }),
    memory: reported([], P('§4.2.1'), {
      confidence: 'medium',
      note: 'The expert conditions on the task, current observations, setup and control descriptors and state tokens; no frame history is described.',
    }),
  },
  summary:
    'Open action reasoning model that grafts a 621M flow-matching action expert onto the Molmo2-ER embodied-reasoning VLM through per-layer key-value conditioning.',
  delta: 'Adds a per-layer flow-matching action expert, the Molmo2-ER backbone, an open FAST-style tokenizer and new open YAM, SO-100/101 and DROID training data.',
  architecture: {
    components: [
      { id: 'vlm', kind: 'vlm', label: 'Molmo2-ER', initFrom: fromMolmo2ER },
      {
        id: 'vision-encoder',
        kind: 'vision-encoder',
        parent: 'vlm',
        label: 'SigLIP2 ViT',
        params: reported(380e6, P('Table 15: Image Encoder, Params'), { asReported: '380M' }),
        initFrom: fromMolmo2ER,
        note: '27 layers, width 1152, 384×384 input, patch size 14 (Table 15).',
      },
      {
        id: 'connector',
        kind: 'other',
        parent: 'vlm',
        label: 'Vision-language connector',
        params: reported(57e6, P('Table 15: V/L Connector, Params'), { asReported: '57M' }),
        initFrom: fromMolmo2ER,
        note: 'Pools features from the third-to-last and ninth-from-last ViT layers (2×2 for images, 3×3 for video frames) and projects them into the LLM (§4.1.2).',
      },
      {
        id: 'language-model',
        kind: 'language-model',
        parent: 'vlm',
        label: 'Molmo2-ER LLM',
        params: reported(4e9, P('Table 15: LLM, Params'), { asReported: '4.0B' }),
        initFrom: fromMolmo2ER,
        produces: 'compressed-tokens',
        note: '36 layers, width 2560, 151,936-token embedding (Table 15). The Molmo2-4B model card names Qwen3-4B-Instruct-2507 as its language model.',
      },
      {
        id: 'action-detokenizer',
        kind: 'action-detokenizer',
        label: 'MolmoAct2-FAST Tokenizer',
        method: 'fast',
        note: 'Open FAST-style tokenizer with a 2048-token action vocabulary, trained on trajectories from five embodiments (§4.1.1).',
      },
      {
        id: 'action-expert',
        kind: 'action-expert',
        label: 'DiT-style flow-matching action expert',
        params: reported(621e6, P('Table 15: Action Expert, Params'), { asReported: '621M' }),
        produces: 'flow-matching',
        note: '36 blocks of width 768, one per VLM layer; each block has action self-attention, cross-attention to the VLM and an MLP, with AdaRMS time modulation (App. A.2).',
      },
    ],
    edges: [
      { from: 'in:rgb', to: 'vision-encoder', carries: 'image-tokens' },
      { from: 'vision-encoder', to: 'connector', carries: 'embedding' },
      { from: 'connector', to: 'language-model', carries: 'image-tokens' },
      { from: 'in:language', to: 'language-model', carries: 'text-tokens' },
      {
        from: 'in:proprio',
        to: 'language-model',
        carries: 'state',
        note: 'Each normalized state value is discretized into one of 256 state tokens and appended to the prompt (§4.1.2).',
      },
      {
        from: 'language-model',
        to: 'action-expert',
        carries: 'kv-cache',
        note: 'Per-layer KV conditioning: each expert block cross-attends to projected keys and values of the matching VLM layer; the target action-token span is masked out (§4.2.1).',
      },
      { from: 'language-model', to: 'action-detokenizer', carries: 'action-tokens', note: 'Discrete action path (§6.8).' },
      { from: 'action-expert', to: 'out:action-chunk', carries: 'action-chunk' },
      { from: 'action-detokenizer', to: 'out:action-chunk', carries: 'action-chunk' },
    ],
    systems: [],
    totalParams: derived(
      5.058e9,
      'vision-encoder + connector + language-model + action-expert',
      [
        'architecture.components.vision-encoder.params',
        'architecture.components.connector.params',
        'architecture.components.language-model.params',
        'architecture.components.action-expert.params',
      ],
      {
        sources: [P('Table 15'), H('safetensors metadata: total')],
        confidence: 'medium',
        note: 'Sum of the Table 15 component sizes. The released allenai/MolmoAct2 checkpoint holds 5,442,196,272 parameters (safetensors metadata, F32); the paper does not explain the difference.',
      },
    ),
  },
  io: {
    inputs: [
      {
        modality: 'rgb',
        count: reported(3, P('§4.3.1', 'The camera order is fixed as top, left, and right'), {
          qualifier: 'at-most',
          confidence: 'medium',
          note: 'Three views for bimanual YAM; DROID fine-tunes use one exterior and one wrist camera. Pre-training randomizes camera order per episode.',
        }),
        placement: ['wrist', 'third-person'],
        resolution: reported('384×384', P('Table 15: Image Size')),
        detail: 'Single resized crop per camera during robot training (§4.1.2).',
      },
      { modality: 'language', detail: 'Instruction plus setup and control descriptors, e.g. robot type and absolute joint pose control (§4.1.2).' },
      { modality: 'proprio', detail: 'Normalized state discretized into 256 state tokens per dimension (§4.1.2).' },
    ],
    outputs: [
      {
        kind: 'action-chunk',
        dims: reported(32, P('App. A.2', 'is the shared maximum action width'), {
          note: 'Padded width; each embodiment slices its own width. The code README gives 14 dims for bimanual YAM and 8 for DROID (7 joints and gripper).',
        }),
        horizon: reported(30, P('App. A.2', 'The released MolmoAct2 checkpoint uses H=30 for post-training')),
        space: reported('Embodiment-specific, e.g. absolute joint poses for YAM, DROID and SO-100/101', P('§4.3.1', 'absolute joint-pose actions'), {
          note: 'LIBERO fine-tunes use relative end-effector control.',
        }),
      },
    ],
  },
  inference: {
    controlHz: reported(30, P('§4.3.1', 'corresponding to the 30 Hz control rate of the dataset'), {
      note: 'Bimanual YAM and SO-100/101 run at 30 Hz; DROID at 15 Hz with 15-step chunks; LIBERO at 10 Hz with 10-step chunks (App. E).',
    }),
    chunk: reported(30, P('App. A.2', 'The released MolmoAct2 checkpoint uses H=30 for post-training'), {
      note: 'The chunk covers one second at the dataset control rate.',
    }),
    executeSteps: reported(30, P('App. E', 'executes them open-loop before re-querying the policy'), {
      confidence: 'medium',
      note: 'The whole fixed-horizon chunk is executed before the next query.',
    }),
    denoiseSteps: reported(10, P('App. A.2', 'The released checkpoints use N=10 inference steps.')),
    latencyMs: reported(180, B('inference speed', 'A single action call takes about 180 ms in the base model'), {
      qualifier: 'about',
      note: 'Measured on LIBERO on one H100. The paper reports an amortized 55.79 Hz with horizon 10 after caching and CUDA Graphs (§6.8).',
    }),
    hardware: reported('NVIDIA H100', P('§6.8', 'using a single H100 GPU')),
    async: reported(false, P('App. E', 'executes them open-loop before re-querying the policy'), {
      confidence: 'medium',
      note: 'App. E lists the absence of real-time re-chunking as a limitation.',
    }),
    planning: na(),
  },
  training: [
    {
      id: 'pretrain',
      kind: 'pretrain',
      label: 'Pre-training (discrete autoregressive)',
      disclosure: 'disclosed',
      objective: reported(
        'Next-token prediction of MolmoAct2-FAST action tokens for one-second chunks, co-trained with multimodal data (10% of samples)',
        [P('§4.1.2', 'This stage is deliberately limited to discrete autoregressive supervision'), P('§4.1.2', 'We allocate 10% of sampling to multimodal data')],
      ),
      objectiveKinds: ['next-token', 'vl-cotraining'],
      actionRep: 'compressed-tokens',
      trainable: ['vision-encoder', 'connector', 'language-model'],
      frozen: [],
      mixture: robotMixture,
      compute: {
        hardware: reported('64 NVIDIA H100 GPUs', P('§4.1.2', 'a global batch size of 128 across 64 H100 GPUs')),
        gpuHours: reported(5760, P('§4.1.2', 'for around 5,760 GPU hours'), { qualifier: 'about' }),
        steps: reported(200000, P('§4.1.2', 'We train for 200K steps'), { asReported: '200K' }),
        batch: reported(128, P('§4.1.2', 'a global batch size of 128 across 64 H100 GPUs')),
      },
      sources: [P('§4.1.2'), P('§3')],
    },
    {
      id: 'post-train',
      kind: 'post-train',
      label: 'Post-training (flow-matching expert)',
      disclosure: 'disclosed',
      objective: reported(
        'Autoregressive action-token loss plus flow-matching loss on continuous chunks, with knowledge insulation of the VLM from the flow loss',
        [P('§4.2.2', 'The post-training objective combines the autoregressive loss from pre-training with the flow-matching loss'), P('§4.2.2', 'We also apply knowledge insulation')],
      ),
      objectiveKinds: ['flow-matching', 'next-token', 'vl-cotraining'],
      startsFrom: { stage: 'pretrain' },
      trainable: ['vision-encoder', 'connector', 'language-model', 'action-expert'],
      frozen: [],
      mixture: robotMixture,
      compute: {
        hardware: reported('64 NVIDIA H100 GPUs', P('§4.2.2', 'device batch size of 2 across 64 H100 GPUs')),
        gpuHours: reported(2304, P('§4.2.2', 'for around 2,304 GPU hours'), { qualifier: 'about' }),
        steps: reported(100000, P('§4.2.2', 'We train for 100K updates'), { asReported: '100K' }),
        batch: reported(128, P('§4.2.2', 'with a global batch size of 128')),
      },
      sources: [P('§4.2.2')],
    },
    {
      id: 'fine-tune',
      kind: 'fine-tune',
      label: 'Embodiment-specific fine-tuning (BimanualYAM shown)',
      disclosure: 'disclosed',
      objective: reported(
        'Robot-only co-training of discrete action tokens and the flow-matching expert, with 8 flow samples per chunk and no knowledge insulation',
        P('§4.3.1', 'we do not use knowledge insulation during fine-tuning'),
      ),
      objectiveKinds: ['flow-matching', 'next-token'],
      startsFrom: { stage: 'post-train' },
      trainable: ['vision-encoder', 'connector', 'language-model', 'action-expert'],
      frozen: [],
      mixture: [
        {
          dataset: 'molmoact2-bimanual-yam',
          share: reported(1, P('§4.3.1', 'fine-tuned on the bimanual YAM mixture'), { confidence: 'medium', note: 'Each fine-tuning run is robot-only.' }),
        },
      ],
      compute: {
        hardware: reported('64 NVIDIA H100 GPUs', P('§4.3.1', '100K updates on 64 H100 GPUs')),
        gpuHours: reported(2304, P('§4.3.1', 'for roughly 2,304 GPU hours'), { qualifier: 'about' }),
        steps: reported(100000, P('§4.3.1', '100K updates on 64 H100 GPUs'), { asReported: '100K' }),
        batch: reported(128, P('§4.3.1', 'global batch size 128')),
      },
      sources: [P('§4.3.1')],
    },
  ],
  evals: [
    libero('libero/spatial', 97.8, 'Spatial'),
    libero('libero/object', 100, 'Object'),
    libero('libero/goal', 97.8, 'Goal'),
    libero('libero/long', 93.2, 'Long'),
    libero('libero/avg-4-suites', 97.2, 'Average'),
  ],
  milestones: [],
  lineage: [
    {
      parent: 'molmoact',
      relation: 'successor',
      delta: 'Adds a per-layer flow-matching action expert, the Molmo2-ER backbone, an open FAST-style tokenizer and new open YAM, SO-100/101 and DROID training data.',
      sources: [P('§1', 'MolmoAct2 improves over its predecessor MolmoAct')],
    },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2605.02881',
    project: 'https://allenai.org/blog/molmoact2',
    code: 'https://github.com/allenai/molmoact2',
    weights: 'https://huggingface.co/allenai/MolmoAct2',
    license: reported('Apache-2.0', C('README: License', 'This model is licensed under Apache 2.0.'), {
      note: 'The Hugging Face model card sets no license field; the repository LICENSE file is Apache-2.0.',
    }),
    video: {
      url: "https://www.youtube.com/watch?v=Mqvyffwguls",
      title: "Jiafei Duan - MolmoAct2: Action Reasoning Models for Real-World Deployments",
      channel: "Talking Robotics",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
