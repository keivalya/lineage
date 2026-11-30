import { defineModel, na, reported, src, undisclosed } from '@/schema/define'

const P = (locator: string, quote?: string) => src('nvidia2025gr00t', locator, quote)
const HF = (locator: string, quote?: string) => src('nvidia2025gr00tn12b', locator, quote)
const GH = (locator: string, quote?: string) => src('nvidia2025isaacgr00t', locator, quote)

const OBJ_NOTE =
  'Per-item labels (§2.3): human videos get latent actions only; robot datasets get ground-truth and latent actions; neural trajectories get latent and IDM pseudo-actions.'

export default defineModel({
  id: 'gr00t-n1',
  name: 'GR00T N1',
  aliases: ['GR00T-N1-2B', 'Isaac GR00T N1', 'groot n1', 'gr00t n1 2b', 'NVIDIA GR00T N1'],
  org: ['nvidia'],
  date: reported('2025-03-18', P('arXiv v1'), {
    note: "NVIDIA's research publication page for the whitepaper gives 2025-03-17 as its publication date.",
    confidence: 'medium',
  }),
  tier: 'A',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported(
      { primary: 'flow-matching', also: ['latent-actions'] },
      [
        P('§1', 'a Diffusion Transformer, trained with action flow-matching, serves as the System 1 action module'),
        P('§2.3', 'we extract learned latent actions and use them as flow-matching targets'),
      ],
      {
        note: 'Latent actions (a VQ-VAE encoder applied to frame pairs, treated as a separate "LAPA" embodiment) are pretraining targets only; the deployed model emits continuous actions.',
      },
    ),
    backbone: reported(
      { family: 'vlm', name: 'NVIDIA Eagle-2 VLM', ref: 'eagle-2' },
      P('§2', 'We use the NVIDIA Eagle-2 VLM (Li et al., 2025) as the vision-language backbone.'),
    ),
    control: reported(
      'multi-system',
      P('Abstract', 'GR00T N1 is a Vision-Language-Action (VLA) model with a dual-system architecture.'),
      { note: 'Both systems are one network trained jointly end-to-end (Abstract), so this is a single-model dual-system VLA.' },
    ),
    reasoning: reported([], P('§2.1'), { note: 'System 2 produces vision-language features for the action module, not text or subtasks.' }),
    memory: reported([], GH('gr00t/experiment/data_config.py: Gr1ArmsOnlyDataConfig.observation_indices', 'observation_indices = [0]'), {
      note: 'The released GR-1 data configs condition on the current frame only; the paper does not discuss history.',
      confidence: 'medium',
    }),
  },
  summary:
    'Dual-system humanoid VLA: an Eagle-2 VLM at 10 Hz feeds a flow-matching diffusion transformer at 120 Hz, pretrained on real, simulated, generated and human-video data.',
  delta:
    'Applies the π0 flow-matching action recipe in a diffusion transformer that cross-attends to middle-layer Eagle-2 features, with per-embodiment state and action encoders.',
  architecture: {
    components: [
      {
        id: 'vlm',
        kind: 'vlm',
        label: 'Eagle-2 VLM',
        params: reported(1.34e9, P('§2', 'with 1.34B in the VLM'), { asReported: '1.34B' }),
        initFrom: reported({ name: 'NVIDIA Eagle-2 VLM' }, P('§2.1', 'GR00T N1 uses the Eagle-2 (Li et al., 2025) vision-language model (VLM)')),
        note: 'The web vision-language data at the base of the data pyramid reaches GR00T N1 through Eagle-2 pretraining (§2.2); it is not sampled during GR00T N1 training.',
      },
      {
        id: 'vision-encoder',
        kind: 'vision-encoder',
        parent: 'vlm',
        label: 'SigLIP-2 image encoder',
        params: undisclosed({ checked: [P('§2'), P('§2.1'), HF('README'), HF('config.json')] }),
        initFrom: reported({ name: 'Eagle-2 (SigLIP-2 image encoder)' }, P('§2.1', 'a SigLIP-2 (Tschannen et al., 2025) image encoder')),
        note: '224×224 images, pixel shuffle, 64 image tokens per frame (§2.1). The vision config in the repo has hidden size 1152 and 27 layers.',
      },
      {
        id: 'language-model',
        kind: 'language-model',
        parent: 'vlm',
        label: 'SmolLM2 LLM, first 12 layers',
        params: undisclosed({ checked: [P('§2'), P('§2.1'), HF('README'), HF('config.json')] }),
        initFrom: reported(
          { name: 'Eagle-2 (SmolLM2-1.7B-Instruct LLM)' },
          [
            P('§2.1', 'Eagle-2 is finetuned from a SmolLM2 (Allal et al., 2025) LLM'),
            GH('gr00t/model/backbone/eagle2_hg_model/config.json: llm_config._name_or_path', 'SmolLM2-1_7B-Instruct'),
          ],
          { note: 'The paper names SmolLM2 without a size; the repo config names SmolLM2-1.7B-Instruct.' },
        ),
        note: 'Features come from the 12th LLM layer (§2.1, config.json select_layer 12); the code drops later layers. The repo LLM config has 24 layers.',
      },
      {
        id: 'action-expert',
        kind: 'action-expert',
        label: 'Diffusion transformer (System 1)',
        produces: 'flow-matching',
        params: undisclosed({
          checked: [P('§2'), HF('README'), HF('config.json')],
          note: 'The paper gives 2.2B total and 1.34B for the VLM; the remainder covers the DiT plus the state and action MLPs and is not split.',
        }),
        initFrom: undisclosed({ checked: [P('§2.1'), P('§2.3'), GH('README')] }),
        note: 'Alternating cross-attention (to VLM tokens) and self-attention (over state and noised action tokens) blocks with AdaLN timestep conditioning (§2.1). config.json: 16 layers, 32 heads.',
      },
      {
        id: 'proprio-encoder',
        kind: 'proprio-encoder',
        label: 'State encoder (MLP per embodiment)',
        params: undisclosed({ checked: [P('§2.1'), HF('config.json')] }),
        initFrom: undisclosed({ checked: [P('§2.1'), P('§2.3')] }),
        note: 'Embodiment-specific: one MLP per embodiment projects variable-dimension state to a shared embedding (§2.1). Selected by embodiment ID (model card).',
      },
      {
        id: 'action-encoder',
        kind: 'action-tokenizer',
        label: 'Action encoder (MLP per embodiment)',
        params: undisclosed({ checked: [P('§2.1'), HF('config.json')] }),
        initFrom: undisclosed({ checked: [P('§2.1'), P('§2.3')] }),
        note: 'Embodiment-specific MLP that embeds the noised action chunk together with the flow-matching timestep, as in π0 (§2.1).',
      },
      {
        id: 'action-decoder',
        kind: 'action-detokenizer',
        label: 'Action decoder (MLP per embodiment)',
        params: undisclosed({ checked: [P('§2.1'), HF('config.json')] }),
        initFrom: undisclosed({ checked: [P('§2.1'), P('§2.3')] }),
        note: 'Embodiment-specific MLP applied to the final H DiT tokens to predict the action velocity (§2.1).',
      },
    ],
    edges: [
      { from: 'in:rgb', to: 'vision-encoder', carries: 'image-tokens' },
      {
        from: 'vision-encoder',
        to: 'language-model',
        carries: 'image-tokens',
        shape: reported('64 tokens per frame', P('§2.1', 'resulting in 64 image token embeddings per frame')),
      },
      { from: 'in:language', to: 'language-model', carries: 'text-tokens' },
      {
        from: 'language-model',
        to: 'action-expert',
        carries: 'embedding',
        note: 'Layer-12 vision-language embeddings, read through cross-attention.',
      },
      { from: 'in:proprio', to: 'proprio-encoder', carries: 'state' },
      { from: 'proprio-encoder', to: 'action-expert', carries: 'embedding' },
      { from: 'action-encoder', to: 'action-expert', carries: 'embedding', note: 'Noised action chunk plus flow-matching timestep.' },
      { from: 'action-expert', to: 'action-decoder', carries: 'embedding' },
      {
        from: 'action-decoder',
        to: 'out:action-chunk',
        carries: 'action-chunk',
        shape: reported('16 × action dim', P('§2.1', 'We set H=16 in our implementation.')),
      },
    ],
    systems: [
      {
        id: 'system-2',
        label: 'System 2: vision-language module',
        components: ['vlm', 'vision-encoder', 'language-model'],
        rateHz: reported(10, P('§1', 'pre-trained Vision-Language Model (VLM) that runs at 10Hz on an NVIDIA L40 GPU'), {
          asReported: '10Hz',
        }),
      },
      {
        id: 'system-1',
        label: 'System 1: diffusion transformer action module',
        components: ['action-expert', 'proprio-encoder', 'action-encoder', 'action-decoder'],
        rateHz: reported(120, P('§1', 'It generates closed-loop motor actions at a higher frequency (120Hz).'), {
          asReported: '120Hz',
        }),
      },
    ],
    totalParams: reported(2.2e9, P('§2', 'our publicly released GR00T-N1-2B model has 2.2B parameters in total'), {
      asReported: '2.2B',
      note: 'Hugging Face lists 2,190,019,826 BF16 parameters for the released checkpoint, consistent with the paper.',
    }),
  },
  io: {
    inputs: [
      {
        modality: 'rgb',
        count: reported(1, P('§4.1', 'The observation space includes one RGB image captured from an egocentric camera'), {
          note: 'GR-1 setup. The number of views varies by embodiment; RoboCasa uses three cameras (§4.1).',
        }),
        placement: ['head'],
        resolution: reported('224 × 224', P('§2.1')),
      },
      { modality: 'language' },
      { modality: 'proprio' },
      { modality: 'metadata', detail: 'Embodiment ID (integer) that selects the per-embodiment state and action MLPs (model card, Input).' },
    ],
    outputs: [
      {
        kind: 'action-chunk',
        dims: reported(32, HF('config.json: action_dim', '"action_dim": 32'), {
          note: 'Maximum action dimension of the released head (max_action_dim 32); each embodiment uses its own subset, e.g. 26 for the GR-1 arms-and-hands config.',
          confidence: 'medium',
        }),
        horizon: reported(16, P('§2.1', 'We set H=16 in our implementation.')),
        space: reported('Per embodiment; on GR-1, joint positions of arms, hands, waist and neck', P('§4.1'), {
          note: 'Single-arm and bimanual Panda tasks use end-effector actions (§4.1); E.2 describes the cross-embodiment normalization.',
        }),
      },
    ],
  },
  inference: {
    controlHz: reported(120, P('§1', 'It generates closed-loop motor actions at a higher frequency (120Hz).'), {
      asReported: '120Hz',
      note: 'Stated rate of System 1. The GR-1 teleoperation data is recorded at 20 Hz (§3.1, Table 7); the paper does not describe how 16-step chunks are timed on the robot.',
      confidence: 'medium',
    }),
    chunk: reported(16, P('§2.1', 'We set H=16 in our implementation.')),
    executeSteps: undisclosed({
      checked: [P('§2.1'), P('§4.3'), GH('README'), GH('getting_started/examples/eval_gr00t_so100.py: action_horizon')],
      note: 'Not stated for the GR-1 setup. The repo SO-100 example executes 12 of the 16 actions per chunk.',
    }),
    denoiseSteps: reported(4, P('§2.1', 'In practice, we found K=4 inference steps to work well across all embodiments.'), {
      note: 'The released config.json sets num_inference_timesteps to 16 (Gr00tPolicy overrides it only when denoising_steps is passed); the n1-release README also says 4 steps suffice.',
      confidence: 'medium',
    }),
    latencyMs: reported(63.9, P('§2', 'sampling a chunk of 16 actions is 63.9ms on an L40 GPU using bf16'), {
      asReported: '63.9ms',
      note: 'The n1-release README benchmarks 62.53 ms for the full model on one L40 (VLM 22.92 ms, 4 DiT steps 39.61 ms).',
      confidence: 'medium',
    }),
    hardware: reported('NVIDIA L40 (bf16)', P('§2', 'sampling a chunk of 16 actions is 63.9ms on an L40 GPU using bf16')),
    async: undisclosed({ checked: [P('§1'), P('§2'), GH('README'), GH('getting_started/5_policy_deployment.md')] }),
    temporalEnsembling: undisclosed({ checked: [P('§2.1'), GH('README')] }),
    planning: na(),
  },
  training: [
    {
      id: 'pretrain',
      kind: 'pretrain',
      label: 'Pre-training',
      disclosure: 'disclosed',
      objective: reported(
        'Flow matching on action chunks across the data pyramid; latent actions for action-less video and IDM pseudo-actions for neural trajectories',
        [P('§2.3', 'we extract learned latent actions and use them as flow-matching targets'), P('§2.2')],
        {
          note: `${OBJ_NOTE} App. F also adds an auxiliary object-detection loss on the VLM output; the stages it applies to are not stated.`,
        },
      ),
      objectiveKinds: ['flow-matching', 'latent-action', 'inverse-dynamics', 'other'],
      trainable: ['vision-encoder', 'action-expert', 'proprio-encoder', 'action-encoder', 'action-decoder'],
      frozen: ['language-model'],
      mixture: [
        {
          dataset: 'gr00t-n1-humanoid-pretrain',
          share: undisclosed({ checked: [P('§2.3'), P('§3'), P('Table 7')] }),
          amount: reported({ value: 88.4, unit: 'hours' }, P('Table 7')),
          note: 'Real GR-1 teleoperation (Table 7: GR-1 Teleop Pre-Training). Shares are undisclosed for every item; the paper gives durations, not sampling weights.',
        },
        {
          dataset: 'droid',
          share: undisclosed({ checked: [P('§2.3'), P('Table 7')] }),
          amount: reported({ value: 428.3, unit: 'hours' }, P('Table 7')),
          note: 'Open X-Embodiment subset (§3.1).',
        },
        {
          dataset: 'rt-1-robot-data',
          share: undisclosed({ checked: [P('§2.3'), P('Table 7')] }),
          amount: reported({ value: 338.4, unit: 'hours' }, P('Table 7')),
          note: 'Open X-Embodiment subset (§3.1).',
        },
        {
          dataset: 'language-table',
          share: undisclosed({ checked: [P('§2.3'), P('Table 7')] }),
          amount: reported({ value: 195.7, unit: 'hours' }, P('Table 7')),
          note: 'Open X-Embodiment subset (§3.1).',
        },
        {
          dataset: 'bridge-v2',
          share: undisclosed({ checked: [P('§2.3'), P('Table 7')] }),
          amount: reported({ value: 111.1, unit: 'hours' }, P('Table 7')),
          note: 'Open X-Embodiment subset (§3.1).',
        },
        {
          dataset: 'roboset',
          share: undisclosed({ checked: [P('§2.3'), P('Table 7')] }),
          amount: reported({ value: 78.9, unit: 'hours' }, P('Table 7')),
          note: 'Open X-Embodiment subset (§3.1).',
        },
        {
          dataset: 'mutex',
          share: undisclosed({ checked: [P('§2.3'), P('Table 7')] }),
          amount: reported({ value: 5.0, unit: 'hours' }, P('Table 7')),
          note: 'Open X-Embodiment subset (§3.1).',
        },
        {
          dataset: 'plex',
          share: undisclosed({ checked: [P('§2.3'), P('Table 7')] }),
          amount: reported({ value: 1.1, unit: 'hours' }, P('Table 7')),
          note: 'Open X-Embodiment subset (§3.1). Table 7 labels it real robot; OXE distributes it as plex_robosuite.',
        },
        {
          dataset: 'agibot-world',
          share: undisclosed({ checked: [P('§2.3'), P('Table 7')] }),
          amount: reported({ value: 1979.4, unit: 'hours' }, P('Table 7'), {
            note: '§3.1: "We used the 140,000 trajectories available at the time of launching our training run."',
          }),
          note: 'The paper calls it AgiBot-Alpha (§3.1, Table 7).',
        },
        {
          dataset: 'rh20t',
          share: undisclosed({ checked: [P('§2.3'), P('Table 7')] }),
          amount: reported({ value: 62.5, unit: 'hours' }, P('Table 7')),
          note: 'RH20T-Robot in Table 7; listed as real-robot data there but not named in §3.1.',
        },
        {
          dataset: 'ego4d',
          share: undisclosed({ checked: [P('§2.3'), P('Table 7')] }),
          amount: reported({ value: 2144.7, unit: 'hours' }, P('Table 7')),
          note: 'Human video, latent-action labels only (§2.3).',
        },
        {
          dataset: 'holoassist',
          share: undisclosed({ checked: [P('§2.3'), P('Table 7')] }),
          amount: reported({ value: 169.6, unit: 'hours' }, P('Table 7')),
          note: 'Human video, latent-action labels only (§2.3).',
        },
        {
          dataset: 'ego-exo4d',
          share: undisclosed({ checked: [P('§2.3'), P('Table 7')] }),
          amount: reported({ value: 123.0, unit: 'hours' }, P('Table 7')),
          note: 'Human video, latent-action labels only (§2.3).',
        },
        {
          dataset: 'epic-kitchens',
          share: undisclosed({ checked: [P('§2.3'), P('Table 7')] }),
          amount: reported({ value: 31.7, unit: 'hours' }, P('Table 7')),
          note: 'Human video, latent-action labels only (§2.3).',
        },
        {
          dataset: 'assembly-101',
          share: undisclosed({ checked: [P('§2.3'), P('Table 7')] }),
          amount: reported({ value: 19.3, unit: 'hours' }, P('Table 7')),
          note: 'Human video, latent-action labels only (§2.3).',
        },
        {
          dataset: 'rh20t-human',
          share: undisclosed({ checked: [P('§2.3'), P('Table 7')] }),
          amount: reported({ value: 16.3, unit: 'hours' }, P('Table 7')),
          note: 'Human video, latent-action labels only (§2.3).',
        },
        {
          dataset: 'hoi4d',
          share: undisclosed({ checked: [P('§2.3'), P('Table 7')] }),
          amount: reported({ value: 12.4, unit: 'hours' }, P('Table 7')),
          note: 'Human video, latent-action labels only (§2.3).',
        },
        {
          dataset: 'gr00t-n1-gr1-sim',
          share: undisclosed({ checked: [P('§2.3'), P('Table 7')] }),
          amount: reported({ value: 1742.6, unit: 'hours' }, P('Table 7'), {
            note: '540k DexMimicGen demonstrations (§3.2). §2.2 reports 780,000 simulation trajectories across pre- and post-training, generated in 11 hours.',
          }),
          note: 'Simulation (RoboCasa scenes, DexMimicGen), GR-1 humanoid.',
        },
        {
          dataset: 'gr00t-n1-neural-trajectories',
          share: undisclosed({ checked: [P('§2.3'), P('Table 7')] }),
          amount: reported({ value: 827.3, unit: 'hours' }, P('Table 7')),
          note: 'Generated by WAN2.1-I2V-14B fine-tuned with LoRA on the GR-1 teleoperation data (App. F); labelled with latent actions and IDM pseudo-actions (§2.3). Generation took about 105k L40 GPU hours on 3,600 L40s (§3.2).',
        },
      ],
      compute: {
        hardware: reported('NVIDIA H100 GPUs, up to 1,024 per model', P('§2.3', 'We use up to 1024 GPUs for a single model.')),
        gpuHours: reported(50_000, P('§2.3', 'GR00T-N1-2B used roughly 50,000 H100 GPU hours for pretraining.'), {
          asReported: 'roughly 50,000',
          qualifier: 'about',
        }),
        steps: reported(200_000, P('Table 6'), { asReported: '200,000' }),
        batch: reported(16_384, P('Table 6'), { asReported: '16,384' }),
      },
      sources: [P('§2.3'), P('§3'), P('Table 6'), P('Table 7')],
    },
    {
      id: 'fine-tune',
      kind: 'fine-tune',
      label: 'Post-training',
      disclosure: 'disclosed',
      objective: reported('Flow matching on single-embodiment task data, optionally co-trained 1:1 with neural trajectories', P('§2.3', 'with neural trajectories with a 1:1 sampling ratio'), {
        note: 'The headline real-world results (Table 3) use real data only. Neural-trajectory co-training uses IDM labels on the real robot and LAPA or IDM labels in RoboCasa (Fig. 9).',
      }),
      objectiveKinds: ['flow-matching'],
      startsFrom: { stage: 'pretrain' },
      trainable: ['vision-encoder', 'action-expert', 'proprio-encoder', 'action-encoder', 'action-decoder'],
      frozen: ['language-model'],
      mixture: [],
      compute: {
        hardware: undisclosed({
          checked: [P('§2.3'), P('§4.3'), GH('README')],
          note: 'Compute-constrained fine-tuning was tested on a single A6000 (§2.3); the README used one H100 or L40 node.',
        }),
        gpuHours: undisclosed({ checked: [P('§2.3'), P('§4.3'), P('Table 6')] }),
        steps: reported(60_000, P('§4.3', 'By default we use a global batch size of 1024 and train for 60k steps.'), {
          asReported: '60k',
          note: 'Table 6 gives a 20,000–60,000 range for post-training.',
        }),
        batch: reported(1024, P('§4.3', 'By default we use a global batch size of 1024 and train for 60k steps.'), {
          note: 'DexMimicGen runs use 128 (§4.3, Table 6).',
        }),
      },
      sources: [P('§2.3'), P('§4.3'), P('Table 6')],
    },
  ],
  embodiments: reported(['fourier-gr1', 'franka-panda'], [P('§4.1'), P('§4.2')], {
    note: 'Evaluated embodiments: real and simulated GR-1, simulated single and bimanual Panda arms. Pretraining data also covers the OXE robots and AgiBot. NVIDIA\'s publication page also mentions 1X humanoids; the paper does not.',
  }),
  evals: [
    {
      benchmark: 'real-world',
      protocol: 'real-world/author-reported',
      metric: 'reported',
      value: 76.6,
      setting: 'zero-shot',
      reportedBy: 'authors',
      variant: 'GR00T-N1-2B pretrained checkpoint, no post-training',
      trials: 15,
      claim: 'The pretrained checkpoint hands an object from its left hand to its right and places it on a shelf on a real GR-1.',
      sources: [P('§4.4', 'GR00T-N1-2B achieves a success rate of 76.6% (11.5/15) in the first coordinated setting')],
      note: 'Five objects, three trials each; 0.5 credit for a correct grasp without placement.',
    },
    {
      benchmark: 'real-world',
      protocol: 'real-world/author-reported',
      metric: 'reported',
      value: 73.3,
      setting: 'zero-shot',
      reportedBy: 'authors',
      variant: 'GR00T-N1-2B pretrained checkpoint, no post-training',
      trials: 15,
      claim: 'The pretrained checkpoint places novel objects into an unseen target container on a real GR-1.',
      sources: [P('§4.4', '73.3% (11/15) in the second setting involving novel object manipulation')],
    },
    {
      benchmark: 'real-world',
      protocol: 'real-world/author-reported',
      metric: 'reported',
      value: 76.8,
      setting: 'fine-tuned',
      reportedBy: 'authors',
      variant: 'Post-trained on the full task datasets',
      claim: 'Post-trained on full task data, GR00T N1 averages 76.8% success over 13 real GR-1 tabletop tasks in four categories.',
      sources: [P('Table 3'), P('Table 5')],
      note: 'Categories: pick-and-place, articulated, industrial, multi-robot coordination. The average is over the 13 tasks of Table 5, each pick-and-place task counted once as the mean of its seen- and unseen-object rows; it is not the mean of the four category columns. Diffusion Policy with the same data: 46.4%. Partial scoring; 10 trials per task (5 for machinery packing).',
    },
    {
      benchmark: 'real-world',
      protocol: 'real-world/author-reported',
      metric: 'reported',
      value: 42.6,
      setting: 'fine-tuned',
      reportedBy: 'authors',
      variant: 'Post-trained on 10% of the task data',
      claim: 'Post-trained on 10% of the task data, GR00T N1 averages 42.6% success over the same 13 GR-1 tasks.',
      sources: [P('Table 3'), P('Table 5')],
      note: 'Mean over the 13 tasks of Table 5, as for the full-data value. Diffusion Policy with 10% of the data: 10.2%; with full data: 46.4%.',
    },
    {
      benchmark: 'real-world',
      protocol: 'real-world/author-reported',
      metric: 'reported',
      value: 72.0,
      setting: 'fine-tuned',
      reportedBy: 'authors',
      variant: 'Post-trained on the full task datasets',
      claim: 'After post-training, GR00T N1 puts unseen objects into containers on GR-1 with 72% average success.',
      sources: [P('Table 5')],
      note: 'Pick-and-Place Unseen Object Average over five tasks. Diffusion Policy: 30.0%.',
    },
  ],
  milestones: [
    {
      date: '2025-03-18',
      capability: 'humanoid-manipulation',
      claim: 'Post-trained GR00T N1 averaged 76.8% success on real GR-1 humanoid tabletop tasks, including two-robot handovers.',
      sources: [P('Table 3'), P('§4.2')],
    },
    {
      date: '2025-03-18',
      capability: 'cross-embodiment-control',
      claim: 'One set of weights generates manipulation behaviors for single-arm, bimanual and humanoid embodiments.',
      sources: [P('§1', 'With a unified model and single set of weights')],
    },
  ],
  lineage: [
    {
      parent: 'pi0',
      relation: 'inspired-by',
      delta:
        'Applies the π0 flow-matching action recipe in a diffusion transformer that cross-attends to middle-layer Eagle-2 features, with per-embodiment state and action encoders.',
      sources: [P('§2.1', 'As in Black et al. (2024), the Action Encoder MLP also encodes the diffusion timestep')],
    },
    { parent: 'flow-matching-2022', relation: 'built-on', delta: 'Trains the System 1 action module with conditional flow matching.', sources: [P('§2'), src('lipman2022flow', '§3')] },
    { parent: 'dit', relation: 'built-on', delta: 'Uses a Diffusion Transformer (DiT) to denoise robot action chunks.', sources: [P('§2')] },
    { parent: 'act', relation: 'inspired-by', delta: 'Processes continuous motor commands as temporal action chunks.', sources: [P('§2.1')] },
    { parent: 'lapa', relation: 'inspired-by', delta: 'Pretrains on human videos using VQ-VAE latent actions treated as a LAPA embodiment.', sources: [P('§2.2')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2503.14734',
    project: 'https://research.nvidia.com/publication/2025-03_nvidia-isaac-gr00t-n1-open-foundation-model-humanoid-robots',
    code: 'https://github.com/NVIDIA/Isaac-GR00T',
    weights: 'https://huggingface.co/nvidia/GR00T-N1-2B',
    license: reported(
      'NVIDIA License, non-commercial (weights); Apache-2.0 (code)',
      [HF('LICENSE §3.3', 'only may be used or intended for use non-commercially'), GH('LICENSE')],
    ),
    video: {
      url: "https://www.youtube.com/watch?v=mWKYvT9Lc50",
      title: "What Is a Humanoid Foundation Model? An Introduction to GR00T N1 - Annika & Aastha",
      channel: "AI Engineer",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
