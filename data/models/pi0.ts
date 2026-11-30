import { defineModel, na, reported, src, undisclosed } from '@/schema/define'

/**
 * π0 base model (arXiv 2410.24164). Section, figure and appendix numbers follow the arXiv HTML (v4).
 * The paper does not size PaliGemma's two parts; those come from the PaliGemma, Gemma and SoViT papers.
 */
const P = (locator: string, quote?: string) => src('black2024pi0', locator, quote)
const B = (locator: string, quote?: string) => src('pi2024pi0blog', locator, quote)
const O = (locator: string, quote?: string) => src('pi2025openpi', locator, quote)
const PG = (locator: string, quote?: string) => src('beyer2024paligemma', locator, quote)
const G = (locator: string, quote?: string) => src('gemmateam2024gemma', locator, quote)
const SO = (locator: string, quote?: string) => src('alabdulmohsin2023getting', locator, quote)

const fromPaliGemma = reported({ name: 'PaliGemma 3B' }, P('App. A-B', 'routed to the larger VLM backbone, which we initialize from PaliGemma'))

const libero = (protocol: string, value: number, suite: string) => ({
  benchmark: 'libero',
  protocol,
  metric: 'success-rate',
  value,
  setting: 'fine-tuned' as const,
  reportedBy: 'authors' as const,
  variant: 'openpi pi0_libero, 30k fine-tuning steps from pi0_base',
  conditions: { training: 'multi-suite' },
  sources: [
    O(`examples/libero/README.md @ c015073: Results table, ${suite}`, 'π0 @ 30k (finetuned)'),
    O('src/openpi/training/config.py: pi0_libero', 'repo_id="physical-intelligence/libero"'),
    O('examples/libero/convert_libero_data_to_lerobot.py: RAW_DATASET_NAMES', 'we will combine multiple Libero datasets into one training dataset'),
  ],
  note: 'openpi LIBERO README from Feb to Sep 2025, which calls the hyperparameters "not tuned". One policy is fine-tuned on all four suites combined. Commit 35106c9 (2025-09-08) replaced the table with π0.5 results.',
})

const outOfBox = (value: number, task: string, claim: string) => ({
  benchmark: 'real-world',
  protocol: 'real-world/author-reported',
  metric: 'reported',
  value,
  setting: 'in-distribution' as const,
  reportedBy: 'authors' as const,
  variant: 'π0 base, 700k pre-training steps, prompted directly (no post-training)',
  claim,
  sources: [B('Performance Comparison Across Tasks', task), P('Fig. 7')],
  note: 'Normalized rubric score (fraction of points) x100, averaged over 10 episodes (§VI-A). The task is in the pre-training mixture.',
})

export default defineModel({
  id: 'pi0',
  name: 'π0',
  aliases: ['pi0', 'pi-zero', 'pi zero', 'pi_0'],
  org: ['physical-intelligence'],
  date: reported('2024-10-31', [P('arXiv v1'), B('header', 'Published October 31, 2024')]),
  tier: 'A',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'flow-matching', also: [] }, P('§IV', 'uses conditional flow matching [28, 32] to model the continuous distribution of actions')),
    backbone: reported({ family: 'vlm', name: 'PaliGemma 3B', ref: 'paligemma-3b' }, P('§IV', 'in practice we use PaliGemma [5] as our base model')),
    control: reported('single-system', P('App. A-B', 'is implemented as a single transformer with two sets of weights')),
    reasoning: reported([], P('§V-B', 'we can use a high-level VLM to make these semantic inferences'), {
      note: 'Subtask decomposition comes from a separate high-level VLM in some experiments (π0-HL), not from π0 itself.',
    }),
    memory: reported([], P('§IV', 'The observation consists of multiple RGB images, a language command'), {
      note: 'The observation is the current images, command and joint angles; no frame history is described.',
    }),
  },
  summary:
    'Adds a 300M flow-matching action expert to the PaliGemma 3B vision-language model and trains it on 10,000 hours of cross-embodiment robot data to emit 50-step action chunks.',
  architecture: {
    components: [
      {
        id: 'vlm',
        kind: 'vlm',
        label: 'PaliGemma 3B',
        params: reported(3e9, P('§IV', 'PaliGemma is an open-source 3 billion parameter VLM'), { asReported: '3 billion' }),
        initFrom: fromPaliGemma,
      },
      {
        id: 'vision-encoder',
        kind: 'vision-encoder',
        parent: 'vlm',
        label: 'SigLIP So400m/14',
        params: reported(428e6, [SO('Table 1', 'SoViT-400m/14'), PG('§3.1', 'specifically the “shape optimized” [5] ViT-So400m image encoder')], {
          asReported: '428M',
          confidence: 'medium',
          note: 'Count is the SoViT-400m/14 classifier in the SoViT paper; PaliGemma uses a SigLIP encoder of this shape (openpi siglip.py: width 1152, depth 27, mlp 4304).',
        }),
        initFrom: fromPaliGemma,
      },
      {
        id: 'language-model',
        kind: 'language-model',
        parent: 'vlm',
        label: 'Gemma 2B',
        params: reported(2506434560, [G('Table 2', 'Parameter counts for the Gemma models'), P('App. A-B', 'PaliGemma is based on the Gemma 2B [49] language model')], {
          asReported: '524,550,144 embedding + 1,981,884,416 non-embedding',
          confidence: 'medium',
          note: 'Sum of the two counts in the Gemma report; PaliGemma uses Gemma-2B v1.0 (PaliGemma §3.1).',
        }),
        initFrom: fromPaliGemma,
      },
      {
        id: 'action-expert',
        kind: 'action-expert',
        label: 'Flow-matching action expert',
        produces: 'flow-matching',
        params: reported(3e8, [P('§IV', 'We add 300M parameters for the action expert'), P('App. A-B', 'resulting in a parameter count of')], {
          asReported: '300M',
          note: 'Gemma-style expert with width 1024 and mlp_dim 4096 (App. A-B); openpi gemma.py labels this config "311M params".',
        }),
        initFrom: reported({ name: 'scratch' }, P('§IV', 'which is initialized from scratch')),
        note: 'Processes state and noisy-action tokens; shares self-attention layers with the VLM backbone.',
      },
    ],
    edges: [
      { from: 'in:rgb', to: 'vision-encoder', carries: 'image-tokens' },
      { from: 'vision-encoder', to: 'language-model', carries: 'image-tokens' },
      { from: 'in:language', to: 'language-model', carries: 'text-tokens' },
      {
        from: 'in:proprio',
        to: 'action-expert',
        carries: 'state',
        note: 'Joint-angle vector mapped by a linear projection and routed to the action expert as its own attention block (App. A-B).',
      },
      {
        from: 'language-model',
        to: 'action-expert',
        carries: 'kv-cache',
        note: 'Action tokens attend to the image, language and state tokens through shared self-attention; the image and language block cannot attend to them. Prefix keys and values are cached across the 10 integration steps (§IV, App. A-B).',
      },
      { from: 'action-expert', to: 'out:action-chunk', carries: 'action-chunk' },
    ],
    systems: [],
    totalParams: reported(3.3e9, P('§IV', 'for a total of 3.3 billion parameters'), { asReported: '3.3 billion' }),
  },
  io: {
    inputs: [
      {
        modality: 'rgb',
        count: reported(3, P('§IV', 'with 2 or 3 images per robot'), { qualifier: 'at-most' }),
        placement: ['wrist', 'third-person'],
        resolution: reported('224x224', O('src/openpi/models/model.py: IMAGE_RESOLUTION'), {
          note: 'From the released code; the paper does not give the input resolution.',
        }),
        detail: 'Wrist cameras plus an over-the-shoulder or base camera depending on the robot; missing image slots are masked (§V-A, §V-C).',
      },
      { modality: 'language' },
      { modality: 'proprio', detail: 'Joint angles, zero-padded to the largest robot (18 dims).' },
    ],
    outputs: [
      {
        kind: 'action-chunk',
        dims: reported(18, P('§V-A', 'the dimensionality of the largest robot in the dataset (18 in our case'), {
          confidence: 'medium',
          note: 'Paper value for its experiments. The openpi release pads to 32 dims (pi0_config.py: action_dim = 32).',
        }),
        horizon: reported(50, P('§IV', 'corresponds to an action chunk of future actions'), { note: 'H = 50 for all tasks (§IV, App. A-B).' }),
        space: reported(
          'Configuration-space actions padded to 18 dims: two 6-DoF arms, 2 grippers, a mobile base and a vertically actuated torso',
          P('§V-A', 'to accommodate two 6-DoF arms, 2 grippers, a mobile base, and a vertically actuated torso'),
        ),
      },
    ],
  },
  inference: {
    controlHz: reported(50, P('App. A-D', 'for all other robots, which run at 50Hz'), { note: 'The UR5e and Franka robots run at 20 Hz.' }),
    chunk: reported(50, P('App. A-B', 'with the number of tokens equal to the action horizon'), { note: 'H = 50.' }),
    executeSteps: reported(25, P('App. A-D', 'we run inference every 0.5 seconds (after executing 25 actions)'), {
      note: 'On the 20 Hz UR5e and Franka robots, inference runs every 0.8 s after 16 actions.',
    }),
    denoiseSteps: reported(10, P('§IV', 'We use 10 integration steps'), { note: 'Forward Euler from τ = 0 to 1 with step 0.1.' }),
    latencyMs: reported(73, P('Table I', 'total on-board inference'), {
      note: 'With 3 camera images: 14 ms image encoders, 32 ms observation pass, 27 ms for ten action passes. Off-board over Wi-Fi: 86 ms.',
    }),
    hardware: reported('NVIDIA GeForce RTX 4090', P('Table I', 'Inference time of our model on an NVIDIA GeForce RTX 4090 GPU')),
    async: undisclosed({
      checked: [P('App. A-D')],
      note: 'Chunks are executed open-loop; the paper does not say whether the next inference overlaps execution.',
    }),
    temporalEnsembling: reported(false, P('App. A-D', 'so we opted not to aggregate actions')),
    planning: na(),
  },
  training: [
    {
      id: 'pretrain',
      kind: 'pretrain',
      label: 'pre-training',
      disclosure: 'disclosed',
      objective: reported(
        'Conditional flow matching on 50-step action chunks, with task names and segment annotations as language labels',
        [P('§IV', 'we supervise these action tokens using a conditional flow matching loss'), P('§III', 'combining task names and segment annotations')],
      ),
      objectiveKinds: ['flow-matching'],
      trainable: ['vision-encoder', 'language-model', 'action-expert'],
      frozen: [],
      mixture: [
        {
          dataset: 'pi-dataset',
          share: reported(0.909, P('§V-A', '9.1% of the training mixture consists of open-source datasets'), {
            confidence: 'medium',
            note: 'Complement of the stated 9.1% open-source share. Fig. 4 (right) gives per-robot weights from 3.9% to 34.2%.',
          }),
          amount: reported({ value: 903e6, unit: 'timesteps' }, P('§V-A', 'we also use 903M timesteps of data from our own datasets'), {
            asReported: '903M timesteps',
          }),
          note: 'Sampling weight by timestep. Task-robot combinations are weighted by n^0.43 to down-weight over-represented ones.',
        },
        {
          dataset: 'open-x-embodiment',
          share: reported(0.091, P('§V-A', '9.1% of the training mixture consists of open-source datasets'), {
            confidence: 'medium',
            note: 'Covers all open-source data: the OXE Magic Soup subset, Bridge v2 and DROID. The Fig. 4 pie labels OXE Magic Soup 4 (weight) and 5 (size).',
          }),
          amount: undisclosed({ checked: [P('§V-A'), P('Fig. 4')] }),
          note: 'Open-source data, mostly 2 to 10 Hz control with one or two cameras (§V-A).',
        },
      ],
      compute: {
        hardware: undisclosed({ checked: [P('§V'), P('§VI-A'), P('App. A-B')] }),
        gpuHours: undisclosed({ checked: [P('§V'), P('§VI-A')] }),
        steps: reported(700000, P('§VI-A', 'as opposed to 700k steps for our main model'), { asReported: '700k' }),
        batch: undisclosed({ checked: [P('§V'), P('§VI-A'), P('App. A-B')] }),
      },
      sources: [P('§V-A'), P('Fig. 4')],
    },
    {
      id: 'post-train',
      kind: 'post-train',
      label: 'post-training',
      disclosure: 'disclosed',
      objective: reported(
        'Flow-matching fine-tuning on a smaller, curated task-specific dataset',
        P('§V-A', 'we fine-tune our model with a smaller task-specific dataset'),
      ),
      objectiveKinds: ['flow-matching'],
      startsFrom: { stage: 'pretrain' },
      trainable: ['vision-encoder', 'language-model', 'action-expert'],
      frozen: [],
      mixture: [
        {
          dataset: 'pi-dataset',
          share: reported(1, P('§V-A', 'we fine-tune our model with a smaller task-specific dataset'), {
            confidence: 'medium',
            note: 'The only data source named for this stage.',
          }),
          amount: undisclosed({
            checked: [P('§V-A')],
            note: 'Per task, from 5 hours for the simplest tasks to 100 or more hours for the most complex.',
          }),
          note: 'High-quality, task-specific data from PI robots; the paper does not say whether it overlaps the pre-training set.',
        },
      ],
      compute: {
        hardware: undisclosed({ checked: [P('§V-A'), P('§VI')] }),
        gpuHours: undisclosed({ checked: [P('§V-A'), P('§VI')] }),
        steps: undisclosed({ checked: [P('§V-A'), P('§VI')] }),
        batch: undisclosed({ checked: [P('§V-A'), P('§VI')] }),
      },
      sources: [P('§V-A'), P('§VI-C'), P('§VI-D')],
    },
  ],
  embodiments: reported(
    ['ur5e', 'bimanual-ur5e', 'franka-panda', 'aloha', 'bimanual-arx', 'bimanual-agilex', 'mobile-trossen', 'mobile-arx', 'mobile-fibocom'],
    P('§V-C', 'Our dexterous manipulation datasets include 7 different robot configurations and 68 tasks'),
    {
      confidence: 'medium',
      note: 'PI robots only; the OXE data adds 22 more. "Franka" is mapped to franka-panda and "Bimanual Trossen" to aloha.',
    },
  ),
  evals: [
    outOfBox(97.1, 'Bussing Easy (UR5e)', 'Prompted directly after pre-training, π0 scores 0.971 on easy table bussing with a UR5e arm.'),
    outOfBox(87.5, 'Bussing Hard (UR5e)', 'Prompted directly after pre-training, π0 scores 0.875 on hard table bussing with a UR5e arm.'),
    outOfBox(100, 'Shirt Folding (Bi-ARX)', 'Prompted directly after pre-training, π0 scores 1.0 on shirt folding with a bimanual ARX robot.'),
    outOfBox(78.6, 'Grocery Bagging (UR5e)', 'Prompted directly after pre-training, π0 scores 0.786 on grocery bagging with a UR5e arm.'),
    outOfBox(75, 'Toast out of Toaster (Bi-Trossen)', 'Prompted directly after pre-training, π0 scores 0.75 on taking toast out of a toaster with a bimanual Trossen robot.'),
    {
      benchmark: 'real-world',
      protocol: 'real-world/author-reported',
      metric: 'reported',
      setting: 'fine-tuned',
      reportedBy: 'authors',
      variant: 'π0 pre-trained, then post-trained per task',
      claim:
        'After post-training, π0 exceeds half the maximum score on all seven complex multi-stage tasks, including laundry folding, dryer unloading, box building and egg packing.',
      sources: [P('Fig. 13', 'attains more than 50% of the maximum score across all of the tasks'), P('§VI-D')],
      note: 'Average task progress over 10 trials per task; the paper gives values only as bars.',
    },
    libero('libero/spatial', 96.8, 'Libero Spatial'),
    libero('libero/object', 98.8, 'Libero Object'),
    libero('libero/goal', 95.8, 'Libero Goal'),
    libero('libero/long', 85.2, 'Libero 10'),
    libero('libero/avg-4-suites', 94.15, 'Average'),
  ],
  milestones: [
    {
      date: '2024-10-31',
      capability: 'laundry-folding',
      claim: 'Takes crumpled shirts and shorts from a bin, flattens, folds and stacks them, on a static bimanual robot and a mobile robot.',
      sources: [P('§VI-D'), P('Fig. 13'), B('Post-training for dexterous manipulation')],
    },
    {
      date: '2024-10-31',
      capability: 'cross-embodiment-control',
      claim: 'One pre-trained checkpoint is prompted to perform tasks on UR5e, bimanual ARX and bimanual Trossen robots.',
      sources: [P('§VI-A'), P('Fig. 7'), P('Fig. 5', 'is trained jointly on all of these platforms')],
    },
    {
      date: '2024-10-31',
      capability: 'bimanual-dexterity',
      claim: 'Assembles a flattened cardboard box with two arms, bracing it against the table while folding and tucking the flaps.',
      sources: [P('§VI-D'), B('Post-training for dexterous manipulation')],
    },
  ],
  lineage: [
    { parent: 'flow-matching-2022', relation: 'built-on', delta: 'Trains a continuous action expert with conditional flow matching over robot action chunks.', sources: [P('§I'), src('lipman2022flow', '§3')] },
    { parent: 'rectified-flow', relation: 'built-on', delta: 'Uses straight-path flow matching trajectories for 10-step high-frequency action generation.', sources: [P('§IV', 'a simple linear-Gaussian (or optimal transport) probability path'), src('liu2022rectified', '§2')] },
    { parent: 'act', relation: 'inspired-by', delta: 'Adopts action chunking to control dexterous manipulation at up to 50 Hz.', sources: [P('§I')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2410.24164',
    project: 'https://www.pi.website/blog/pi0',
    code: 'https://github.com/Physical-Intelligence/openpi',
    weights: 'https://github.com/Physical-Intelligence/openpi#base-models',
    license: reported('Apache-2.0', O('LICENSE; LICENSE_GEMMA.txt'), {
      confidence: 'medium',
      note: 'The repo is Apache-2.0 and also ships the Gemma Terms of Use; the README does not say which governs the pi0_base checkpoint.',
    }),
    video: {
      url: "https://www.youtube.com/watch?v=bRD8g7oMRHE",
      title: "Physical Intelligence: Building the Foundation Model for Powering Robots",
      channel: "Peak XV",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
