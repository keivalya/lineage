import { defineModel, na, reported, src, undisclosed } from '@/schema/define'

/**
 * π0.5 (arXiv 2504.16054). Section, figure and appendix labels follow the arXiv HTML (v1).
 * Pre-training uses FAST tokens only; post-training adds the flow-matching action expert used at deployment.
 */
const P = (locator: string, quote?: string) => src('pi2025pi05', locator, quote)
const B = (locator: string, quote?: string) => src('pi2025pi05blog', locator, quote)
const P0 = (locator: string, quote?: string) => src('black2024pi0', locator, quote)
const O = (locator: string, quote?: string) => src('pi2025openpi', locator, quote)
const PG = (locator: string, quote?: string) => src('beyer2024paligemma', locator, quote)
const G = (locator: string, quote?: string) => src('gemmateam2024gemma', locator, quote)
const SO = (locator: string, quote?: string) => src('alabdulmohsin2023getting', locator, quote)

const fromPaliGemma = reported({ name: 'PaliGemma 3B' }, P('App. A-E', 'for the 2B VLM initialized from PaliGemma weights'))

const libero = (protocol: string, value: number, suite: string) => ({
  benchmark: 'libero',
  protocol,
  metric: 'success-rate',
  value,
  setting: 'fine-tuned' as const,
  reportedBy: 'authors' as const,
  variant: 'openpi pi05_libero, 30k fine-tuning steps from pi05_base',
  conditions: { training: 'multi-suite' },
  sources: [
    O(`examples/libero/README.md @ 215abfb: Results table, ${suite}`, 'π0.5 @ 30k (finetuned)'),
    O('src/openpi/training/config.py: pi05_libero', 'repo_id="physical-intelligence/libero"'),
    O('examples/libero/convert_libero_data_to_lerobot.py: RAW_DATASET_NAMES', 'we will combine multiple Libero datasets into one training dataset'),
  ],
  note: 'The openpi pi05_base checkpoint is trained with knowledge insulation (openpi README), a later recipe than the π0.5 paper. One policy on all four suites combined.',
})

const languageFollowing = (value: number, metric: string, claim: string) => ({
  benchmark: 'real-world',
  protocol: 'real-world/author-reported',
  metric: 'reported',
  value,
  setting: 'zero-shot' as const,
  reportedBy: 'authors' as const,
  variant: 'full π0.5 training mixture, mock homes not seen in training',
  claim,
  sources: [B('Evaluating the full π0.5 training mixture chart', metric), P('Fig. 11'), P('App. A-C')],
  note: 'Language-following experiment: pick the object named in the prompt and place it in a drawer or sink. In-distribution means new instances of seen categories.',
})

export default defineModel({
  id: 'pi05',
  name: 'π0.5',
  aliases: ['pi05', 'pi0.5', 'pi 0.5', 'pi oh five', 'pi_05'],
  org: ['physical-intelligence'],
  date: reported('2025-04-22', [P('arXiv v1'), B('header', 'Published April 22, 2025')]),
  tier: 'A',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'flow-matching', also: ['compressed-tokens'] }, [
      P('§IV-B', 'we use flow-matching [50] to predict continuous actions in the final model'),
      P('§IV', 'During pre-training, all tasks, including tasks with robot actions, are represented with discrete tokens'),
    ]),
    backbone: reported({ family: 'vlm', name: 'PaliGemma 3B', ref: 'paligemma-3b' }, P('App. A-E', 'adopts the PaliGemma VLM [5] as the backbone')),
    control: reported('single-system', P('§IV-A', 'with both distributions represented by the same model'), {
      confidence: 'medium',
      note: 'One network does subtask and action inference. §I says each inference step does both, but §II says the high-level inference "runs at a lower frequency"; no rate is given.',
    }),
    reasoning: reported(['subtask-prediction'], P('§IV', 'the model first produces a high-level subtask for the robot to perform')),
    memory: reported([], P('§VI', 'The model also uses a relatively modest context')),
  },
  summary:
    'Co-trains a π0-style VLA on mobile, static and lab robot data, web data and subtask labels, then predicts a text subtask before flow-matching actions to clean unseen homes.',
  delta:
    'Adds web, subtask and verbal-instruction co-training, FAST-token pre-training before the action expert, and runtime text subtask prediction ahead of each action chunk.',
  architecture: {
    components: [
      {
        id: 'vlm',
        kind: 'vlm',
        label: 'PaliGemma 3B',
        params: reported(3e9, [P0('§IV', 'PaliGemma is an open-source 3 billion parameter VLM'), P('App. A-E', 'The dimensions of the two transformers are the same as')], {
          asReported: '3 billion',
          confidence: 'medium',
          note: 'The π0.5 paper calls the backbone a 2B VLM (its Gemma part) and states the dimensions equal π0’s; the 3B figure is from the π0 paper.',
        }),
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
          note: 'Count is the SoViT-400m/14 classifier in the SoViT paper; PaliGemma uses a SigLIP encoder of this shape.',
        }),
        initFrom: fromPaliGemma,
      },
      {
        id: 'language-model',
        kind: 'language-model',
        parent: 'vlm',
        label: 'Gemma 2B',
        produces: 'compressed-tokens',
        params: reported(2506434560, [G('Table 2', 'Parameter counts for the Gemma models'), P('App. A-E', 'for the 2B VLM initialized from PaliGemma weights')], {
          asReported: '524,550,144 embedding + 1,981,884,416 non-embedding',
          confidence: 'medium',
          note: 'Sum of the two counts in the Gemma report.',
        }),
        initFrom: fromPaliGemma,
        note: 'Emits subtask text at inference. It emits FAST action tokens only as a training target, mainly in pre-training.',
      },
      {
        id: 'action-expert',
        kind: 'action-expert',
        label: 'Flow-matching action expert',
        produces: 'flow-matching',
        params: reported(3e8, [P('App. A-E', 'for the action expert with 300M parameters'), B('figure: inference procedure', 'ACTION EXPERT (300M)')], {
          asReported: '300M',
        }),
        initFrom: reported({ name: 'scratch' }, P('§IV-D', 'which is initialized with random weights at the beginning of post-training')),
        note: 'Added in post-training. Unlike π0, the flow-matching timestep enters each layer through adaptive RMSNorm (App. A-E).',
      },
      {
        id: 'action-tokenizer',
        kind: 'action-tokenizer',
        label: 'FAST tokenizer (DCT + BPE)',
        method: 'fast',
        params: na({ note: 'Analytic DCT plus a learned BPE vocabulary; no neural network weights.' }),
        initFrom: undisclosed({
          checked: [P('§III'), P('§IV-B'), P('App. A-E')],
          note: 'The paper cites FAST but does not say whether it used FAST+ or a tokenizer fitted to its own data.',
        }),
        note: 'Training only: produces discrete action targets for the language model.',
      },
    ],
    edges: [
      { from: 'in:rgb', to: 'vision-encoder', carries: 'image-tokens' },
      { from: 'vision-encoder', to: 'language-model', carries: 'image-tokens' },
      { from: 'in:language', to: 'language-model', carries: 'text-tokens' },
      {
        from: 'in:proprio',
        to: 'language-model',
        carries: 'text-tokens',
        note: 'The proprioceptive state is discretized and fed as text tokens (§IV-A).',
      },
      {
        from: 'action-tokenizer',
        to: 'language-model',
        carries: 'action-tokens',
        note: 'FAST action targets; they attend to the prefix and causally to earlier action tokens (App. A-E).',
      },
      { from: 'language-model', to: 'out:subtask-text', carries: 'subtask-text' },
      {
        from: 'language-model',
        to: 'action-expert',
        carries: 'kv-cache',
        note: 'Action-expert tokens attend to images, prompt, state and the predicted subtask, but not to FAST tokens; no VLM token attends to the action expert (App. A-E).',
      },
      { from: 'action-expert', to: 'out:action-chunk', carries: 'action-chunk' },
    ],
    systems: [],
    totalParams: reported(3.3e9, [P('App. A-E', 'The dimensions of the two transformers are the same as'), P0('§IV', 'for a total of 3.3 billion parameters')], {
      asReported: '3.3 billion',
      confidence: 'medium',
      note: 'The π0.5 paper gives no total; it states both transformers match π0, whose total is 3.3B.',
    }),
  },
  io: {
    inputs: [
      {
        modality: 'rgb',
        count: reported(4, P('§IV-E', 'We use all four cameras for high-level inference')),
        placement: ['wrist'],
        resolution: reported('224x224', O('src/openpi/models/model.py: IMAGE_RESOLUTION'), {
          note: 'From the released code; the paper does not give the input resolution.',
        }),
        detail: 'Two wrist cameras plus forward- and backward-facing cameras between the arms. All four feed subtask inference; wrist and forward cameras feed action inference.',
      },
      { modality: 'language' },
      {
        modality: 'proprio',
        detail: 'Joint angles, gripper pose, torso lift pose and base velocity, discretized into text tokens.',
      },
    ],
    outputs: [
      {
        kind: 'action-chunk',
        dims: reported(32, O('src/openpi/training/config.py: pi05_droid_finetune.model.action_dim', 'pi05 is trained with 32-dim actions'), {
          confidence: 'medium',
          note: 'Released-code value. The paper pads to the largest action space without a number; its mobile robots use 18 or 19 dims (§IV-E).',
        }),
        horizon: reported(50, [P('App. A-E', 'for an action horizon of 50'), B('Training and inference', 'in the form of a 50-step (1-second)')], {
          note: 'App. A-E also writes the chunk index as H = 49.',
        }),
        space: reported(
          'Target poses for the arm joints, grippers and torso lift, plus target base velocities',
          P('§IV-E', 'directly commands target poses for the arms, gripper, and torso lift'),
          { note: 'Pre-training also uses end-effector targets, flagged by a control-mode token in the prompt (§IV-C).' },
        ),
      },
      { kind: 'subtask-text', detail: 'A high-level subtask such as "pick up the plate", decoded autoregressively before each action chunk.' },
    ],
  },
  inference: {
    controlHz: reported(50, P('§IV-E', 'and the target base velocities at 50 Hz (with action chunking)')),
    chunk: reported(50, [P('App. A-E', 'for an action horizon of 50'), B('Training and inference', 'in the form of a 50-step (1-second)')]),
    executeSteps: undisclosed({ checked: [P('§IV-B'), P('§IV-E'), P('App. A-E')] }),
    denoiseSteps: reported(10, P('§IV-B', 'standard autoregressive decoding for text tokens'), { note: 'Text decoding is followed by 10 denoising steps.' }),
    latencyMs: undisclosed({ checked: [P('§IV-B'), P('§IV-E'), P('App. A-E'), B('Training and inference')] }),
    hardware: undisclosed({ checked: [P('§IV-E'), P('App. A-E'), B('Training and inference')] }),
    async: undisclosed({ checked: [P('§IV-E'), P('App. A-E')] }),
    temporalEnsembling: undisclosed({ checked: [P('§IV-E'), P('App. A-E')] }),
    planning: na(),
  },
  training: [
    {
      id: 'pretrain',
      kind: 'pretrain',
      label: 'pre-training',
      disclosure: 'disclosed',
      objective: reported(
        'Next-token prediction of text, object locations and FAST action tokens across robot, subtask and web data',
        P('§IV-C', 'performing next-token prediction of text, object locations, and FAST encoded action tokens'),
      ),
      objectiveKinds: ['next-token', 'vl-cotraining'],
      actionRep: 'compressed-tokens',
      method: 'fast',
      trainable: ['vision-encoder', 'language-model'],
      frozen: [],
      mixture: [
        {
          dataset: 'pi05-mobile-manipulator-data',
          share: reported(0.024, P('§I', '97.6% during the first training phase'), {
            confidence: 'medium',
            note: 'Complement of the 97.6% of training examples that do not come from mobile manipulators doing household tasks.',
          }),
          amount: reported({ value: 400, unit: 'hours' }, P('§IV-C', 'We use about 400 hours of data of mobile manipulators'), {
            qualifier: 'about',
            asReported: 'about 400 hours',
          }),
        },
        {
          dataset: 'pi05-multi-environment-data',
          share: undisclosed({ checked: [P('§IV-C'), P('Fig. 4')] }),
          amount: undisclosed({ checked: [P('§IV-C')] }),
        },
        {
          dataset: 'pi05-cross-embodiment-lab-data',
          share: undisclosed({ checked: [P('§IV-C'), P('Fig. 4')] }),
          amount: undisclosed({ checked: [P('§IV-C')] }),
          note: 'Includes Open X-Embodiment; an extended version of the π0 training data.',
        },
        {
          dataset: 'pi05-high-level-subtask-data',
          share: undisclosed({ checked: [P('§IV-C'), P('Fig. 4')] }),
          amount: undisclosed({ checked: [P('§IV-C')] }),
        },
        {
          dataset: 'pi05-web-data',
          share: undisclosed({ checked: [P('§IV-C'), P('Fig. 4')] }),
          amount: undisclosed({ checked: [P('§IV-C')] }),
        },
      ],
      compute: {
        hardware: undisclosed({ checked: [P('§IV-C'), P('§IV-D'), P('App. A-E')] }),
        gpuHours: undisclosed({ checked: [P('§IV-C'), P('§IV-D'), P('App. A-E')] }),
        steps: reported(280000, P('§IV-D', 'After pre-training the model with discrete tokens for 280k gradient steps'), { asReported: '280k' }),
        batch: undisclosed({ checked: [P('§IV-C'), P('§IV-D'), P('App. A-E')] }),
      },
      sources: [P('§IV-C'), P('Fig. 3'), P('Fig. 4')],
    },
    {
      id: 'post-train',
      kind: 'post-train',
      label: 'post-training',
      disclosure: 'disclosed',
      objective: reported(
        'Next-token prediction plus flow matching (α = 10) with a newly added action expert, specializing to mobile manipulation',
        P('§IV-D', 'jointly trains with next-token prediction, to preserve text prediction capabilities, and flow matching'),
      ),
      objectiveKinds: ['next-token', 'flow-matching', 'vl-cotraining'],
      startsFrom: { stage: 'pretrain' },
      trainable: ['vision-encoder', 'language-model', 'action-expert'],
      frozen: [],
      mixture: [
        {
          dataset: 'pi05-mobile-manipulator-data',
          share: undisclosed({ checked: [P('§IV-D')] }),
          amount: undisclosed({ checked: [P('§IV-D')] }),
          note: 'Filtered to successful episodes below a fixed length threshold.',
        },
        {
          dataset: 'pi05-multi-environment-data',
          share: undisclosed({ checked: [P('§IV-D')] }),
          amount: undisclosed({ checked: [P('§IV-D')] }),
          note: 'Filtered to successful episodes below a fixed length threshold.',
        },
        {
          dataset: 'pi05-web-data',
          share: undisclosed({ checked: [P('§IV-D')] }),
          amount: undisclosed({ checked: [P('§IV-D')] }),
          note: 'Kept to preserve semantic and visual capabilities.',
        },
        {
          dataset: 'pi05-high-level-subtask-data',
          share: undisclosed({ checked: [P('§IV-D')] }),
          amount: undisclosed({ checked: [P('§IV-D')] }),
          note: 'Only the slice for the multi-environment datasets.',
        },
        {
          dataset: 'pi05-verbal-instructions',
          share: undisclosed({ checked: [P('§IV-D'), P('§V-E')] }),
          amount: undisclosed({ checked: [P('§IV-D'), P('§V-E')] }),
          note: 'About 11% of the high-level mobile manipulation examples (§V-E).',
        },
      ],
      compute: {
        hardware: undisclosed({ checked: [P('§IV-D'), P('App. A-E')] }),
        gpuHours: undisclosed({ checked: [P('§IV-D'), P('App. A-E')] }),
        steps: reported(80000, P('§IV-D', 'for 80k additional steps'), { asReported: '80k' }),
        batch: undisclosed({ checked: [P('§IV-D'), P('App. A-E')] }),
      },
      sources: [P('§IV-D'), P('Fig. 4')],
    },
  ],
  embodiments: reported(
    [
      'pi05-mobile-manipulator',
      'ur5e',
      'bimanual-ur5e',
      'franka-panda',
      'aloha',
      'bimanual-arx',
      'bimanual-agilex',
      'mobile-trossen',
      'mobile-arx',
      'mobile-fibocom',
    ],
    [P('§IV-E', 'We conducted all of our experiments using two types of mobile manipulators'), P('§IV-C', 'This dataset is an extended version of the dataset used by')],
    {
      confidence: 'medium',
      note: 'Evaluated only on the two mobile manipulators. The π0 robots are listed because CE extends the π0 data; the ME arms are not named.',
    },
  ),
  evals: [
    {
      benchmark: 'real-world',
      protocol: 'real-world/author-reported',
      metric: 'reported',
      setting: 'zero-shot',
      reportedBy: 'authors',
      variant: 'full π0.5, three real homes not seen in training',
      claim: 'In three real homes absent from training, π0.5 completes kitchen and bedroom cleaning tasks such as dishes in sink and laundry in basket.',
      sources: [P('§V-A', 'was able to consistently succeed on a variety of tasks in each home'), P('Fig. 7'), P('App. B', 'a subset of four tasks that are included in the training dataset')],
      note: 'Task progress averaged over 10 trials per task and home, shown only as bars. The tasks are in the training data; the homes are not (App. B).',
    },
    {
      benchmark: 'real-world',
      protocol: 'real-world/author-reported',
      metric: 'reported',
      setting: 'zero-shot',
      reportedBy: 'authors',
      variant: 'reduced study recipe: pre-trained without mobile manipulation data, post-trained on mobile data from 104 locations; mock test homes',
      claim: 'In a reduced-recipe scaling study, the model post-trained on mobile data from 104 locations performs about as well in unseen mock homes as a control trained on data from the test homes.',
      sources: [
        P('§V-B', 'This control attains similar performance as the final 104-location model'),
        P('§V-B', 'pre-train on the mixture of robot action prediction data without mobile manipulation data'),
        P('Fig. 8'),
        P('App. B', 'a subset of four tasks that are included in the training dataset'),
      ],
      note: 'A study variant, not the full π0.5 recipe: each location split is post-trained for 40k steps (§V-B). The four tasks are in the training data; the mock homes are not.',
    },
    {
      benchmark: 'real-world',
      protocol: 'real-world/author-reported',
      metric: 'reported',
      setting: 'zero-shot',
      reportedBy: 'authors',
      variant: 'π0.5 vs π0 and π0-FAST+Flow on the same robot data, mock homes',
      claim: 'π0.5 significantly outperforms π0, even π0 trained for 300k steps, on four household tasks in unseen mock homes.',
      sources: [P('Fig. 12', 'Our full model significantly outperforms both'), P('§V-D', 'up to 300k training steps of'), P('App. B', 'a subset of four tasks that are included in the training dataset')],
      note: 'The tasks are in the training data; the mock homes are not (App. B).',
    },
    languageFollowing(83, 'In-distribution Success Rate', 'π0.5 places the object named in the prompt correctly 83% of the time for new instances of seen object categories.'),
    languageFollowing(94, 'OOD Success Rate', 'π0.5 places the object named in the prompt correctly 94% of the time for object categories unseen in training.'),
    languageFollowing(94, 'OOD Follow Rate', 'π0.5 picks the object named in the prompt 94% of the time for object categories unseen in training.'),
    libero('libero/spatial', 98.8, 'Libero Spatial'),
    libero('libero/object', 98.2, 'Libero Object'),
    libero('libero/goal', 98, 'Libero Goal'),
    libero('libero/long', 92.4, 'Libero 10'),
    libero('libero/avg-4-suites', 96.85, 'Average'),
  ],
  milestones: [
    {
      date: '2025-04-22',
      capability: 'mobile-manipulation-unseen-homes',
      claim: 'Controls mobile manipulators to clean kitchens and bedrooms in three real homes that were not in the training data.',
      sources: [P('§V-A'), P('Fig. 7')],
    },
    {
      date: '2025-04-22',
      capability: 'long-horizon-multistage',
      claim: 'Cleans an entire kitchen or bedroom from one high-level prompt, in tasks lasting 10 to 15 minutes.',
      sources: [P('§I', 'can carry out long-horizon manipulation skills 10 to 15 minutes in length')],
    },
    {
      date: '2025-04-22',
      capability: 'novel-object-generalization',
      claim: 'Picks and places objects from categories absent from its training data when named in a language prompt.',
      sources: [P('§V-B'), P('Fig. 9'), B('Evaluating the full π0.5 training mixture chart', 'OOD Success Rate')],
    },
  ],
  lineage: [
    {
      parent: 'pi0',
      relation: 'successor',
      delta:
        'Adds web, subtask and verbal-instruction co-training, FAST-token pre-training before the action expert, and runtime text subtask prediction ahead of each action chunk.',
      sources: [P('Abstract', 'that uses co-training on heterogeneous tasks to enable broad generalization'), P('§I', 'Building on the')],
    },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2504.16054',
    project: 'https://www.pi.website/blog/pi05',
    code: 'https://github.com/Physical-Intelligence/openpi',
    weights: 'https://github.com/Physical-Intelligence/openpi#base-models',
    license: reported('Apache-2.0', O('LICENSE; LICENSE_GEMMA.txt'), {
      confidence: 'medium',
      note: 'The repo is Apache-2.0 and also ships the Gemma Terms of Use. The released pi05_base is trained with knowledge insulation (openpi README), unlike the paper model.',
    }),
    video: {
      url: "https://www.youtube.com/watch?v=Zn8yMaepzVk",
      title: "π0.5: a VLA with Open-World Generalization",
      channel: "Physical Intelligence",
      kind: "spotlight",
    },
  },
  lastVerified: '2026-11-28',
})
