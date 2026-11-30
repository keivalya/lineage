import { defineModel, na, reported, src, undisclosed } from '@/schema/define'

const P = (locator: string, quote?: string) => src('ye2026world', locator, quote)
const CODE = (locator: string, quote?: string) => src('nvidia2026dreamzerocode', locator, quote)
const DR = (locator: string, quote?: string) => src('nvidia2026dreamzerodroid', locator, quote)
const AG = (locator: string, quote?: string) => src('nvidia2026dreamzeroagibot', locator, quote)

const NEW_PARAMS = P('§3.1', 'we introduce minimal additional parameters: state encoders, action encoders, and decoders')
const FROZEN = P('§4.1', 'while freezing the text encoder, image encoder, and VAE')
const TRAINABLE = P('§4.1', 'We update all DiT blocks, the state encoder, action encoder, and action decoder')
const JOINT_TEXT =
  'Joint flow matching on video latents and normalized actions, chunk-wise autoregressive with teacher forcing and a timestep shared by both modalities'
const JOINT_OBJECTIVE = reported(JOINT_TEXT, [P('§3.1'), P('Eq. 3')])

export default defineModel({
  id: 'dreamzero',
  name: 'DreamZero',
  aliases: ['Dream Zero', 'DreamZero-DROID', 'DreamZero-AgiBot', 'World Action Models are Zero-shot Policies'],
  org: ['nvidia'],
  date: reported('2026-02-17', P('arXiv v1')),
  tier: 'A',
  facets: {
    class: { primary: 'wam', also: [] },
    actionRep: reported(
      { primary: 'joint-video-action', also: [] },
      P('§3', 'a single end-to-end model that jointly denoises video and action with a shared objective'),
    ),
    wamPattern: reported(
      [{ pattern: 'joint-generation', actionEncoding: 'separate-head', planSpace: 'latents' }],
      [P('§3.1'), P('Fig. 4'), P('App. C, Algorithm 2')],
      {
        note: 'Actions enter the DiT through their own encoder and leave through a separate action decoder (Fig. 4). Future frames are predicted as VAE latents and discarded in the control loop (Algorithm 2).',
        confidence: 'medium',
      },
    ),
    backbone: reported(
      { family: 'video-generation', name: 'Wan2.1-I2V-14B-480P', ref: 'wan2-1-i2v-14b' },
      P('§4.1', 'We use Wan2.1-I2V-14B-480P (Team Wan, 2025), a 14B image-to-video diffusion model'),
    ),
    control: reported('single-system', P('§6', 'Current DreamZero architecture functions primarily as a System 1 model.')),
    reasoning: reported([], P('§6', 'Current DreamZero architecture functions primarily as a System 1 model.')),
    memory: reported(['frame-history'], [P('§3.1', 'DreamZero can leverage visual history for tasks requiring memory'), P('App. C')], {
      note: 'Context of up to 8 latent frames (33 raw frames, 6.6 s) held in the KV cache; §6 calls this visual memory short-horizon.',
    }),
  },
  summary:
    'World action model fine-tuning the 14B Wan2.1 image-to-video diffusion transformer to jointly denoise future video latents and action chunks; its Flash variant runs at about 7 Hz on two GB200s.',
  architecture: {
    components: [
      {
        id: 'video-backbone',
        kind: 'video-backbone',
        label: 'Wan2.1-I2V-14B autoregressive DiT',
        produces: 'joint-video-action',
        params: reported(14e9, P('§3.2.1', 'the computational cost of a 14B parameter DiT backbone'), { asReported: '14B' }),
        initFrom: reported(
          { name: 'Wan2.1-I2V-14B-480P' },
          P('§4.1', 'We use Wan2.1-I2V-14B-480P (Team Wan, 2025), a 14B image-to-video diffusion model'),
        ),
        note: 'Trained chunk-wise autoregressively: each chunk is K=2 latent frames plus the matching actions and attends to clean earlier chunks (§3.1, App. C). config.json: 40 layers, width 5120.',
      },
      {
        id: 'text-encoder',
        kind: 'language-model',
        label: 'Wan2.1 text encoder (umT5-XXL tokenizer)',
        params: undisclosed({ checked: [P('§3.1'), P('§4.1'), CODE('README'), DR('README')] }),
        initFrom: reported(
          { name: 'Wan2.1-I2V-14B-480P text encoder' },
          [P('§4.1'), DR('config.json: action_head_cfg.config.text_encoder_cfg._target_', 'WanTextEncoder'), CODE('README: Training', 'uses the umt5-xxl tokenizer')],
          { confidence: 'medium', note: 'The paper names a frozen text encoder; the Wan origin comes from the code config and README.' },
        ),
      },
      {
        id: 'vision-encoder',
        kind: 'vision-encoder',
        label: 'Wan2.1 image encoder',
        params: undisclosed({ checked: [P('§4.1'), P('App. D.2'), DR('config.json')] }),
        initFrom: reported(
          { name: 'Wan2.1-I2V-14B-480P image encoder' },
          [P('§4.1'), DR('config.json: action_head_cfg.config.image_encoder_cfg._target_', 'WanImageEncoder')],
          { confidence: 'medium', note: 'The paper names a frozen image encoder; the Wan origin comes from the code config.' },
        ),
      },
      {
        id: 'vae',
        kind: 'video-decoder',
        label: 'Wan2.1 video VAE',
        params: undisclosed({ checked: [P('§4.1'), DR('config.json')] }),
        initFrom: reported(
          { name: 'Wan2.1-I2V-14B-480P VAE' },
          [P('§4.1'), DR('config.json: action_head_cfg.config.vae_cfg._target_', 'WanVideoVAE')],
          { confidence: 'medium', note: 'The paper names a frozen VAE; the Wan origin comes from the code config.' },
        ),
        note: 'Encodes observations into latents (Fig. 4, Algorithm 2) and can decode predicted latents into frames for viewing.',
      },
      {
        id: 'proprio-encoder',
        kind: 'proprio-encoder',
        label: 'State encoder',
        params: undisclosed({ checked: [P('§3.1'), DR('config.json')] }),
        initFrom: reported({ name: 'scratch' }, NEW_PARAMS, {
          confidence: 'medium',
          note: 'Described as newly introduced parameters; the initialization itself is not spelled out.',
        }),
      },
      {
        id: 'action-encoder',
        kind: 'action-tokenizer',
        label: 'Action encoder',
        params: undisclosed({ checked: [P('§3.1'), DR('config.json')] }),
        initFrom: reported({ name: 'scratch' }, NEW_PARAMS, {
          confidence: 'medium',
          note: 'Described as newly introduced parameters; the initialization itself is not spelled out.',
        }),
        note: 'Embeds the noisy normalized action chunk that the DiT denoises with the video latents.',
      },
      {
        id: 'action-decoder',
        kind: 'action-detokenizer',
        label: 'Action decoder',
        params: undisclosed({ checked: [P('§3.1'), DR('config.json')] }),
        initFrom: reported({ name: 'scratch' }, NEW_PARAMS, {
          confidence: 'medium',
          note: 'Described as newly introduced parameters; the initialization itself is not spelled out.',
        }),
      },
    ],
    edges: [
      { from: 'in:rgb', to: 'vae', carries: 'image-tokens', note: 'Multiple views are concatenated into one frame before encoding (§3.1).' },
      { from: 'vae', to: 'video-backbone', carries: 'video-latents' },
      { from: 'in:rgb', to: 'vision-encoder', carries: 'image-tokens' },
      { from: 'vision-encoder', to: 'video-backbone', carries: 'embedding' },
      { from: 'in:language', to: 'text-encoder', carries: 'text-tokens' },
      { from: 'text-encoder', to: 'video-backbone', carries: 'embedding' },
      { from: 'in:proprio', to: 'proprio-encoder', carries: 'state' },
      { from: 'proprio-encoder', to: 'video-backbone', carries: 'embedding' },
      {
        from: 'in:history',
        to: 'video-backbone',
        carries: 'kv-cache',
        note: 'Clean context chunks; after each executed chunk, ground-truth observations replace the predicted frames in the cache.',
      },
      { from: 'action-encoder', to: 'video-backbone', carries: 'embedding', note: 'Noisy action chunk at the shared flow-matching timestep.' },
      { from: 'video-backbone', to: 'action-decoder', carries: 'embedding' },
      {
        from: 'action-decoder',
        to: 'out:action-chunk',
        carries: 'action-chunk',
        shape: reported('48 × action dim', P('§3.2.2', 'we deploy policies at an action horizon of 48 steps at 30Hz control frequency')),
      },
      {
        from: 'video-backbone',
        to: 'out:video',
        carries: 'video-latents',
        note: 'Predicted future latents; discarded in the control loop and decoded only for viewing.',
      },
    ],
    systems: [],
    totalParams: reported(14e9, P('§1', 'DreamZero, a 14B robot foundation model built upon a pretrained image-to-video diffusion backbone'), {
      asReported: '14B',
      note: 'Hugging Face lists 22,924,172,115 BF16 parameters for both released checkpoints; the paper does not give sizes for the frozen text encoder, image encoder and VAE.',
      confidence: 'medium',
    }),
  },
  io: {
    inputs: [
      {
        modality: 'rgb',
        count: reported(3, AG('experiment_cfg/conf.yaml: agibot video modality_keys', 'video.top_head'), {
          note: 'AgiBot G1 head camera and two hand cameras, concatenated into one frame (§3.1). DreamZero-DROID uses two exterior cameras and one wrist camera (code README).',
          confidence: 'medium',
        }),
        placement: ['head', 'wrist'],
      },
      { modality: 'language' },
      { modality: 'proprio' },
      {
        modality: 'history',
        detail: 'Up to 8 latent frames of past observations (33 raw frames, about 6.6 s) kept in the KV cache (App. C).',
      },
    ],
    outputs: [
      {
        kind: 'action-chunk',
        dims: reported(32, DR('config.json: action_dim', '"action_dim": 32'), {
          note: 'Maximum action dimension of the released heads (max_action_dim 32); per-robot dimensions are not stated.',
          confidence: 'medium',
        }),
        horizon: reported(48, P('§3.2.2', 'we deploy policies at an action horizon of 48 steps at 30Hz control frequency'), {
          note: 'AgiBot G1. DROID uses H=24 at 15 Hz; both span 1.6 s (App. C).',
        }),
        space: reported('Relative joint positions', P('§4.1', 'use relative joint positions as the default action representation')),
      },
      {
        kind: 'video',
        detail: 'Future frames as Wan2.1 VAE latents, two latent frames per 1.6 s chunk (App. C).',
      },
    ],
  },
  inference: {
    controlHz: reported(30, P('§3.2.2', 'we deploy policies at an action horizon of 48 steps at 30Hz control frequency'), {
      asReported: '30Hz',
      note: 'AgiBot G1. DROID actions run at 15 Hz (App. C). New action chunks arrive at about 7 Hz with DreamZero-Flash on two GB200s (Abstract, Table 1, §6).',
    }),
    chunk: reported(48, P('§3.2.2', 'we deploy policies at an action horizon of 48 steps at 30Hz control frequency'), {
      note: 'DROID: 24 (App. C; DreamZero-DROID config.json action_horizon 24).',
    }),
    executeSteps: undisclosed({
      checked: [P('§3.2.2'), P('App. D.1'), CODE('README')],
      note: 'Execution is asynchronous: the controller always runs the newest action for the current timestamp, so the number executed per chunk depends on latency.',
    }),
    denoiseSteps: reported(4, [P('Table 3'), DR('config.json: action_head_cfg.config.num_inference_timesteps', '"num_inference_timesteps": 4')], {
      note: 'The naive setup uses 16 diffusion steps; DiT caching reuses velocities so about 4 DiT passes run (§3.2.1, §3.2.3). DreamZero-Flash runs 1 step (Table 3).',
      confidence: 'medium',
    }),
    latencyMs: reported(350, P('Table 3'), {
      asReported: '350ms',
      qualifier: 'about',
      note: 'Four-step DreamZero. DreamZero-Flash at one step takes about 150 ms, which gives the 7 Hz headline (Table 1, Table 3). Naive single-GPU inference takes about 5.7 s (§3.2.1). The code README quotes about 0.6 s on GB200 and 3 s on H100 for the released checkpoints with DiT caching.',
      confidence: 'medium',
    }),
    hardware: reported('Two NVIDIA GB200 GPUs (CFG parallelism)', [P('§6', 'we enable DreamZero to run at 7Hz using 2 GB200s'), P('§3.2.3')], {
      note: 'Table 3 does not name its hardware. The README lists GB200 and H100 as tested, with at least 2 GPUs.',
      confidence: 'medium',
    }),
    async: reported(true, P('§3.2.2', 'the motion controller continuously executes the most recent action chunk while inference runs concurrently')),
    temporalEnsembling: reported(false, P('App. D.1', 'The motion controller always executes the most recent action scheduled for the current timestamp'), {
      note: 'Chunks are smoothed internally with a Savitzky-Golay filter (App. D.3), not averaged across chunks.',
      confidence: 'medium',
    }),
    planning: na({
      sources: [P('App. A')],
      note: 'Predicted video acts as an implicit plan, but nothing is sampled, scored or optimized at test time.',
    }),
  },
  training: [
    {
      id: 'pretrain',
      kind: 'pretrain',
      label: 'Pretraining (AgiBot G1, DreamZero-AgiBot)',
      disclosure: 'disclosed',
      objective: JOINT_OBJECTIVE,
      objectiveKinds: ['flow-matching', 'video-latent'],
      trainable: ['video-backbone', 'proprio-encoder', 'action-encoder', 'action-decoder'],
      frozen: ['text-encoder', 'vision-encoder', 'vae'],
      mixture: [
        {
          dataset: 'dreamzero-agibot-data',
          share: reported(1, P('§4', 'We pretrain separately for each embodiment'), { note: 'Single-dataset run; data fraction.' }),
          amount: reported({ value: 500, unit: 'hours' }, P('§4.1', 'we collect approximately 500 hours of teleoperation data across 22 unique environments'), {
            asReported: 'approximately 500 hours',
            qualifier: 'about',
          }),
          note: 'Idle actions filtered out (§4.1).',
        },
      ],
      compute: {
        hardware: reported('128 GPUs (type not stated)', AG('experiment_cfg/conf.yaml: global_batch_size 128, per_device_train_batch_size 1, output_dir', 'gpus128'), {
          note: 'Read from the released run config; the paper names no training hardware.',
          confidence: 'medium',
        }),
        gpuHours: undisclosed({ checked: [P('§4.1'), CODE('README'), AG('experiment_cfg/conf.yaml')] }),
        steps: reported(100_000, P('§4.1', 'We train for 100K steps with a global batch size of 128 for AgiBot'), { asReported: '100K' }),
        batch: reported(128, P('§4.1', 'We train for 100K steps with a global batch size of 128 for AgiBot')),
      },
      sources: [P('§3.1'), P('§4.1'), TRAINABLE, FROZEN],
    },
    {
      id: 'pretrain-droid',
      kind: 'pretrain',
      label: 'Pretraining (DROID, DreamZero-DROID)',
      disclosure: 'disclosed',
      objective: JOINT_OBJECTIVE,
      objectiveKinds: ['flow-matching', 'video-latent'],
      trainable: ['video-backbone', 'proprio-encoder', 'action-encoder', 'action-decoder'],
      frozen: ['text-encoder', 'vision-encoder', 'vae'],
      mixture: [
        {
          dataset: 'droid',
          share: reported(1, P('§4', 'We pretrain separately for each embodiment'), { note: 'Single-dataset run; data fraction.' }),
          amount: reported({ value: 75_000, unit: 'episodes' }, DR('README: Model Details', '~75k episodes with language annotations'), {
            asReported: '~75k',
            qualifier: 'about',
          }),
          note: 'Preprocessed DROID 1.0.1: idle frames removed; only successful, language-annotated episodes; three cameras (code README).',
        },
      ],
      compute: {
        hardware: reported('128 GPUs (type not stated)', DR('experiment_cfg/conf.yaml: global_batch_size 128, output_dir', 'gpus128'), {
          note: 'Read from the released run config; the paper names no training hardware.',
          confidence: 'medium',
        }),
        gpuHours: undisclosed({ checked: [P('§4.1'), CODE('README'), DR('experiment_cfg/conf.yaml')] }),
        steps: reported(100_000, P('§4.1', '100K steps with a global batch size of 128 for DROID datasets'), { asReported: '100K' }),
        batch: reported(128, P('§4.1', '100K steps with a global batch size of 128 for DROID datasets')),
      },
      sources: [P('§4.1'), TRAINABLE, FROZEN],
    },
    {
      id: 'fine-tune',
      kind: 'fine-tune',
      label: 'Post-training (one model per AgiBot task)',
      disclosure: 'disclosed',
      objective: reported(JOINT_TEXT, P('§4.2'), {
        note: 'Same joint objective on task data. DreamZero-Flash, which samples video timesteps from Beta(7,1) and action timesteps uniformly, is applied as a final training stage for few-step inference (§3.2.5).',
      }),
      objectiveKinds: ['flow-matching', 'video-latent'],
      startsFrom: { stage: 'pretrain' },
      trainable: ['video-backbone', 'proprio-encoder', 'action-encoder', 'action-decoder'],
      frozen: ['text-encoder', 'vision-encoder', 'vae'],
      mixture: [
        {
          dataset: 'dreamzero-shirt-folding',
          share: na({ note: 'Each task is post-trained into its own model.' }),
          amount: reported({ value: 33, unit: 'hours' }, P('§4.2', 'Shirt folding (33 hrs)')),
        },
        {
          dataset: 'dreamzero-fruit-packing',
          share: na({ note: 'Each task is post-trained into its own model.' }),
          amount: reported({ value: 12, unit: 'hours' }, P('§4.2', 'Fruit packing (12 hrs)')),
        },
        {
          dataset: 'dreamzero-table-bussing',
          share: na({ note: 'Each task is post-trained into its own model.' }),
          amount: reported({ value: 40, unit: 'hours' }, P('§4.2', 'Table bussing (40 hrs)')),
        },
      ],
      compute: {
        hardware: undisclosed({ checked: [P('§4.2')] }),
        gpuHours: undisclosed({ checked: [P('§4.2')] }),
        steps: reported(50_000, P('§4.2', 'We post-train for 50K steps per task.'), { asReported: '50K' }),
        batch: undisclosed({ checked: [P('§4.2')] }),
      },
      sources: [P('§4.2', 'we update all parameters except the text encoder, image encoder, and VAE')],
    },
    {
      id: 'fine-tune-robot-video',
      kind: 'fine-tune',
      label: 'Robot-to-robot video transfer (YAM to AgiBot)',
      disclosure: 'disclosed',
      objective: reported(
        'Video-only flow matching on YAM clips, joint video-action flow matching on the AgiBot pretraining data, sampled 1:1',
        P('§5.1 Q4', 'we use only the video prediction objective for the cross-embodiment data'),
        { note: 'Which components were updated is not stated.' },
      ),
      objectiveKinds: ['video-latent', 'flow-matching'],
      startsFrom: { stage: 'pretrain' },
      trainable: [],
      frozen: [],
      mixture: [
        {
          dataset: 'dreamzero-agibot-data',
          share: reported(0.5, P('§5.1 Q4', 'on a 1:1 mix with pretraining data for 10K steps'), { note: 'Sampling ratio.' }),
          amount: reported({ value: 500, unit: 'hours' }, P('§4.1'), { asReported: 'approximately 500 hours', qualifier: 'about' }),
        },
        {
          dataset: 'dreamzero-yam-video',
          share: reported(0.5, P('§5.1 Q4', 'on a 1:1 mix with pretraining data for 10K steps'), { note: 'Sampling ratio.' }),
          amount: reported({ value: 72, unit: 'trajectories' }, P('§5.1 Q4', 'we collect 72 multi-view trajectories of the 9 unseen tasks'), {
            note: 'About 20 minutes of YAM video, used without actions.',
          }),
        },
      ],
      compute: {
        hardware: undisclosed({ checked: [P('§5.1 Q4')] }),
        gpuHours: undisclosed({ checked: [P('§5.1 Q4')] }),
        steps: reported(10_000, P('§5.1 Q4', 'on a 1:1 mix with pretraining data for 10K steps'), { asReported: '10K' }),
        batch: undisclosed({ checked: [P('§5.1 Q4')] }),
      },
      sources: [P('§5.1 Q4')],
    },
    {
      id: 'fine-tune-human-video',
      kind: 'fine-tune',
      label: 'Human-to-robot video transfer',
      disclosure: 'disclosed',
      objective: reported(
        'Video-only flow matching on egocentric human clips, joint video-action flow matching on the AgiBot pretraining data, sampled 1:1',
        P('§5.1 Q4', 'we use only the video prediction objective for the cross-embodiment data'),
        { note: 'Which components were updated is not stated.' },
      ),
      objectiveKinds: ['video-latent', 'flow-matching'],
      startsFrom: { stage: 'pretrain' },
      trainable: [],
      frozen: [],
      mixture: [
        {
          dataset: 'dreamzero-agibot-data',
          share: reported(0.5, P('§5.1 Q4', 'on a 1:1 mix with pretraining data for 10K steps'), { note: 'Sampling ratio.' }),
          amount: reported({ value: 500, unit: 'hours' }, P('§4.1'), { asReported: 'approximately 500 hours', qualifier: 'about' }),
        },
        {
          dataset: 'dreamzero-human-video',
          share: reported(0.5, P('§5.1 Q4', 'on a 1:1 mix with pretraining data for 10K steps'), { note: 'Sampling ratio.' }),
          amount: reported({ value: 72, unit: 'trajectories' }, P('§5.1 Q4', 'we collect 72 multi-view trajectories of the 9 unseen tasks'), {
            note: 'About 12 minutes of human video, used without actions.',
          }),
        },
      ],
      compute: {
        hardware: undisclosed({ checked: [P('§5.1 Q4')] }),
        gpuHours: undisclosed({ checked: [P('§5.1 Q4')] }),
        steps: reported(10_000, P('§5.1 Q4', 'on a 1:1 mix with pretraining data for 10K steps'), { asReported: '10K' }),
        batch: undisclosed({ checked: [P('§5.1 Q4')] }),
      },
      sources: [P('§5.1 Q4')],
    },
    {
      id: 'fine-tune-new-embodiment',
      kind: 'fine-tune',
      label: 'Few-shot embodiment adaptation (YAM)',
      disclosure: 'disclosed',
      objective: reported(JOINT_TEXT, P('§5.1 Q5'), {
        note: 'Post-training of the DreamZero-AgiBot checkpoint on YAM play data; which components were updated is not stated.',
        confidence: 'medium',
      }),
      objectiveKinds: ['flow-matching', 'video-latent'],
      startsFrom: { stage: 'pretrain' },
      trainable: [],
      frozen: [],
      mixture: [
        {
          dataset: 'dreamzero-yam-play',
          share: reported(1, P('§5.1 Q5', 'using only 55 trajectories across 11 unique tasks'), { note: 'Single-dataset run; data fraction.' }),
          amount: reported({ value: 55, unit: 'trajectories' }, P('§5.1 Q5', 'using only 55 trajectories across 11 unique tasks'), {
            note: 'About 30 minutes of play data.',
          }),
        },
      ],
      compute: {
        hardware: undisclosed({ checked: [P('§5.1 Q5'), CODE('README')] }),
        gpuHours: undisclosed({ checked: [P('§5.1 Q5')] }),
        steps: undisclosed({ checked: [P('§5.1 Q5'), CODE('README')] }),
        batch: undisclosed({ checked: [P('§5.1 Q5')] }),
      },
      sources: [P('§5.1 Q5')],
    },
  ],
  embodiments: reported(['agibot-g1', 'franka-panda', 'yam'], [P('§4'), P('§5.1 Q4'), P('§5.1 Q5')], {
    note: 'AgiBot G1 (main, described as a mobile bimanual manipulator) and Franka via DROID are pretrained separately; YAM is used for video transfer and few-shot adaptation.',
  }),
  evals: [
    {
      benchmark: 'real-world',
      protocol: 'real-world/author-reported',
      metric: 'reported',
      value: 62.2,
      setting: 'zero-shot',
      reportedBy: 'authors',
      variant: 'DreamZero-AgiBot pretrained, no post-training',
      trials: 80,
      claim: 'Out of the box, DreamZero reaches 62.2% average task progress on ten seen AgiBot G1 tasks in unseen environments with unseen objects.',
      sources: [P('§5.1 Q1', 'DreamZero successfully learns from heterogeneous data, achieving 62.2% average task progress'), P('§4.1')],
      note: 'Task progress with partial credit, 8 rollouts per task across 4 robots. Best pretrained VLA baseline: 27.4%.',
    },
    {
      benchmark: 'real-world',
      protocol: 'real-world/author-reported',
      metric: 'reported',
      value: 39.5,
      setting: 'zero-shot',
      reportedBy: 'authors',
      variant: 'DreamZero-AgiBot pretrained, no post-training',
      trials: 80,
      claim: 'DreamZero reaches 39.5% average task progress on ten AgiBot G1 tasks absent from its training data, such as untying shoelaces and ironing.',
      sources: [P('§5.1 Q2', 'while DreamZero reaches 39.5% on average')],
      note: 'Best pretrained VLA baseline, π0.5: 16.3% (GR00T N1.6 pretrained: 5%, Fig. 9); from-scratch VLAs: under 1%.',
    },
    {
      benchmark: 'real-world',
      protocol: 'real-world/author-reported',
      metric: 'reported',
      value: 49,
      setting: 'zero-shot',
      reportedBy: 'authors',
      variant: 'DreamZero-DROID',
      trials: 40,
      claim: 'Trained only on DROID, DreamZero reaches 49% task progress on 20 unseen-verb tasks on a Franka arm.',
      sources: [P('§5.1 Q2', 'DreamZero significantly outperforms (49% task progress, 22.5% success rate)'), P('§4.1')],
      note: 'Success rate 22.5%. π0.5-DROID: 33% progress, 7.5% success; GR00T N1.6-DROID: 31% progress, 12.5% success. Two rollouts per task.',
    },
    {
      benchmark: 'real-world',
      protocol: 'real-world/author-reported',
      metric: 'reported',
      value: 55.4,
      setting: 'fine-tuned',
      reportedBy: 'authors',
      variant: 'Co-trained with 20 minutes of video-only YAM demonstrations',
      claim: 'Adding 20 minutes of video-only YAM demonstrations raises AgiBot G1 unseen-task progress from 38.3% to 55.4%.',
      sources: [P('Table 2')],
      note: 'Nine unseen tasks, ± 9.5% standard error. Baseline DreamZero: 38.3% ± 7.6%.',
    },
    {
      benchmark: 'real-world',
      protocol: 'real-world/author-reported',
      metric: 'reported',
      value: 54.3,
      setting: 'fine-tuned',
      reportedBy: 'authors',
      variant: 'Co-trained with 12 minutes of video-only human demonstrations',
      claim: 'Adding 12 minutes of video-only egocentric human demonstrations raises AgiBot G1 unseen-task progress from 38.3% to 54.3%.',
      sources: [P('Table 2')],
      note: 'Nine unseen tasks, ± 10.4% standard error.',
    },
    {
      benchmark: 'real-world',
      protocol: 'real-world/author-reported',
      metric: 'reported',
      value: 74,
      setting: 'fine-tuned',
      reportedBy: 'authors',
      variant: 'DreamZero-Flash, 1 denoising step, post-trained on table bussing',
      trials: 10,
      claim: 'With one denoising step, DreamZero-Flash keeps 74% task progress on AgiBot table bussing, versus 83% for four-step DreamZero.',
      sources: [P('Table 3'), P('§5.1 Q6', 'DreamZero-Flash achieves a higher average success rate (74%) at single-step inference')],
      note: 'One-step DreamZero without Flash: 52%. Ten rollouts per task (§4.2).',
    },
  ],
  milestones: [
    {
      date: '2026-02-17',
      capability: 'zero-shot-from-video-model',
      claim: 'Reached 39.5% average task progress on ten AgiBot G1 tasks absent from its training data, using a video-model backbone.',
      sources: [P('§5.1 Q2', 'while DreamZero reaches 39.5% on average')],
    },
  ],
  lineage: [],
  links: {
    paper: 'https://arxiv.org/abs/2602.15922',
    project: 'https://dreamzero0.github.io',
    code: 'https://github.com/dreamzero0/dreamzero',
    weights: 'https://huggingface.co/GEAR-Dreams/DreamZero-DROID',
    license: reported(
      'Apache-2.0 (code and DreamZero-AgiBot weights); CC BY-NC 4.0 (DreamZero-DROID weights)',
      [CODE('LICENSE'), DR('README: license', 'license: cc-by-nc-4.0'), AG('README: license', 'license: apache-2.0')],
    ),
    video: {
      url: "https://www.youtube.com/watch?v=MPZ35itWOOk",
      title: "Ep#68: DreamZero: World Action Models are Zero-Shot Policies",
      channel: "RoboPapers",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
