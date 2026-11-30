import { defineModel, derived, na, reported, src, undisclosed } from '@/schema/define'

/**
 * RT-2 flagship: RT-2-PaLI-X-55B.
 * Table and figure numbers follow the arXiv HTML view; the PDF numbers them differently (given in brackets).
 */
const P = (locator: string, quote?: string) => src('brohan2023rt2', locator, quote)
const W = (locator: string, quote?: string) => src('brohan2023rt2project', locator, quote)
const X = (locator: string, quote?: string) => src('chen2023palix', locator, quote)

const fromPaliX = reported({ name: 'PaLI-X 55B' }, P('App. E', 'We perform co-fine-tuning on pre-trained models from the PaLI-X'))

export default defineModel({
  id: 'rt-2',
  name: 'RT-2',
  aliases: ['RT2', 'RT-2-PaLI-X', 'RT-2-PaLI-X-55B', 'Robotics Transformer 2'],
  org: ['google-deepmind'],
  date: reported('2023-07-28', P('arXiv v1')),
  tier: 'A',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'discrete-bins', also: [] }, P('§3.2', 'are discretized into 256 bins uniformly')),
    backbone: reported({ family: 'vlm', name: 'PaLI-X 55B', ref: 'pali-x-55b' }, P('§4', 'RT-2-PaLI-X is built from 5B and 55B PaLI-X')),
    control: reported('single-system', P('Abstract', 'a single end-to-end trained model')),
    reasoning: reported([], P('§4.4', 'we fine-tune a variant of RT-2 with PaLM-E'), {
      note: 'Chain-of-thought planning was shown only for a further fine-tuned RT-2-PaLM-E variant, not for RT-2-PaLI-X.',
    }),
    memory: reported([], [P('§3.2', 'our inputs include robot camera image and textual task description'), W('Approach Overview', 'The robot data includes the current image')], {
      confidence: 'medium',
      note: 'Both sources describe one current camera image per step; neither mentions a frame history.',
    }),
  },
  summary:
    'Co-fine-tunes the 55B PaLI-X vision-language model on robot demonstrations and web data, emitting discretized end-effector actions as text tokens.',
  delta:
    "Replaces RT-1's 35M-parameter transformer with a co-fine-tuned 55B PaLI-X vision-language model that emits RT-1-style action bins as text tokens.",
  architecture: {
    components: [
      {
        id: 'vlm',
        kind: 'vlm',
        label: 'PaLI-X 55B',
        params: reported(55e9, P('§3.3', 'the 55B parameter RT-2-PaLI-X-55B model'), {
          asReported: '55B',
          note: 'The two parts the paper sizes sum to 54B; it does not size the projection layer between them or the remainder.',
        }),
        initFrom: fromPaliX,
      },
      {
        id: 'vision-encoder',
        kind: 'vision-encoder',
        parent: 'vlm',
        label: 'ViT-22B',
        params: reported(22e9, [P('App. D', 'The PaLI-X model architecture consists of a ViT-22B'), X('§3.1', 'Our visual backbone is scaled to 22B parameters')], {
          asReported: '22B',
        }),
        initFrom: fromPaliX,
        note: 'RT-2 does not say whether ViT-22B was frozen during co-fine-tuning; PaLI-X keeps it frozen for its own downstream fine-tuning.',
      },
      {
        id: 'language-model',
        kind: 'language-model',
        parent: 'vlm',
        label: 'UL2-style encoder-decoder 32B',
        produces: 'discrete-bins',
        params: reported(32e9, [P('App. D', 'an encoder-decoder backbone of 32B parameters and 50 layers'), X('§3.1', 'a variant of the UL2 [7] encoder-decoder model that uses 32B parameters')], {
          asReported: '32B',
        }),
        initFrom: fromPaliX,
        note: 'Each action bin maps to the existing PaLI-X token for that integer (§3.2); decoding is constrained to valid action tokens on robot tasks.',
      },
      {
        id: 'action-detokenizer',
        kind: 'action-detokenizer',
        label: 'Action de-tokenizer (256 uniform bins)',
        params: na({
          sources: [P('§1', 'trained without any new parameters to output text-encoded actions')],
          note: 'A fixed mapping from bin tokens back to action values; RT-2 adds no new parameters.',
        }),
        initFrom: na({ sources: [P('§1')], note: 'No learned weights.' }),
        note: 'During inference the text tokens are de-tokenized into robot actions (Fig. 1).',
      },
    ],
    edges: [
      { from: 'in:rgb', to: 'vision-encoder', carries: 'image-tokens' },
      { from: 'vision-encoder', to: 'language-model', carries: 'image-tokens', note: 'Through a projection layer (App. D).' },
      {
        from: 'in:language',
        to: 'language-model',
        carries: 'text-tokens',
        note: 'VQA-style prompt: "Q: what action should the robot take to [task instruction]? A:"',
      },
      {
        from: 'language-model',
        to: 'action-detokenizer',
        carries: 'action-tokens',
        shape: reported('8 tokens', P('§3.2', 'represented using ordinals of the discrete bins as 8 integer numbers')),
      },
      { from: 'action-detokenizer', to: 'out:action-chunk', carries: 'action-chunk' },
    ],
    systems: [],
    totalParams: reported(55e9, P('§3.3', 'The largest model trained in this work uses 55B parameters'), { asReported: '55B' }),
  },
  io: {
    inputs: [
      {
        modality: 'rgb',
        count: reported(1, [P('§3.2', 'our inputs include robot camera image and textual task description'), W('Approach Overview', 'The robot data includes the current image')], {
          confidence: 'medium',
          note: 'Read from singular wording; the camera placement is not stated.',
        }),
        resolution: undisclosed({
          checked: [P('§3.2'), P('App. D'), P('App. E'), X('§3.3')],
          note: 'PaLI-X pretrains at 224 × 224 and raises resolution in later stages; RT-2 does not give its input resolution.',
        }),
        detail: 'Current robot camera image',
      },
      { modality: 'language', detail: 'Task instruction inside a VQA-style prompt' },
    ],
    outputs: [
      {
        kind: 'action-chunk',
        dims: reported(8, P('§3.2', 'represented using ordinals of the discrete bins as 8 integer numbers')),
        horizon: reported(1, W('Approach Overview', 'the robot action at the particular time step'), {
          confidence: 'medium',
          note: 'Each query decodes a single action vector.',
        }),
        space: reported(
          'End-effector position and rotation deltas (6-DoF), gripper extension, terminate flag',
          P('§3.2', '6-DoF positional and rotational displacement of the robot end-effector'),
        ),
        detail: 'Each continuous dimension uses 256 uniform bins; terminate is a discrete command.',
      },
    ],
  },
  inference: {
    controlHz: reported(3, P('§3.3', 'the 55B parameter RT-2-PaLI-X-55B model, can run at a frequency of 1-3 Hz'), {
      asReported: '1-3 Hz',
      qualifier: 'at-most',
      confidence: 'medium',
      note: 'The paper gives a 1–3 Hz range; stored as the upper bound. The 5B PaLI-X version runs at around 5 Hz.',
    }),
    chunk: reported(1, W('Approach Overview', 'the robot action at the particular time step'), {
      confidence: 'medium',
      note: 'One 8-token action vector per query (§3.2).',
    }),
    executeSteps: reported(1, W('Approach Overview', 'the robot action at the particular time step'), {
      confidence: 'medium',
      note: 'Closed-loop control with one action per query.',
    }),
    denoiseSteps: na(),
    latencyMs: undisclosed({ checked: [P('§3.3'), P('§5')], note: 'Only the control frequency is reported.' }),
    hardware: reported('Multi-TPU cloud service queried over the network', P('§3.3', 'deploying them in a multi-TPU cloud service and querying this service over the network')),
    async: undisclosed({ checked: [P('§3.3')] }),
    temporalEnsembling: na({ note: 'Single-step actions; there are no overlapping chunks to average.' }),
    planning: na(),
  },
  training: [
    {
      id: 'pretrain',
      kind: 'pretrain',
      label: 'Co-fine-tuning',
      disclosure: 'disclosed',
      objective: reported(
        'Next-token prediction on robot action strings and web vision-language tasks',
        P('App. E', 'Both models are trained with the next token prediction objective'),
      ),
      objectiveKinds: ['next-token', 'vl-cotraining'],
      trainable: ['language-model'],
      frozen: [],
      mixture: [
        {
          dataset: 'rt-1-robot-data',
          share: reported(0.5, P('App. B', 'weights the robotics dataset such that it makes up about 50%'), {
            asReported: 'about 50%',
            qualifier: 'about',
          }),
          amount: undisclosed({
            checked: [P('§4'), P('App. B')],
            note: 'RT-2 reuses the RT-1 demonstrations (13 robots, 17 months) without a count; RT-1 reports about 130k episodes.',
          }),
          note: 'Sampling weight: robot data is upweighted in each batch (§3.2, "increasing the sampling weight on the robot dataset").',
        },
        {
          dataset: 'webli',
          share: derived(0.5, '1 − rt-1-robot-data share', ['training.pretrain.mixture.rt-1-robot-data.share'], {
            qualifier: 'about',
            confidence: 'medium',
            note: 'Covers the whole web portion. WebLI is its bulk; other captioning and VQA sets from the PaLI mixture are included too.',
          }),
          amount: undisclosed({
            checked: [P('App. B')],
            note: 'App. B gives WebLI as about 1B filtered examples but not how much co-fine-tuning used.',
          }),
          note: 'App. B: "The bulk of this data consists of the WebLI dataset". Episodic WebLI is excluded.',
        },
      ],
      compute: {
        hardware: undisclosed({ checked: [P('App. E'), P('§3.3')], note: 'Only the inference setup (multi-TPU cloud) is described.' }),
        gpuHours: undisclosed({ checked: [P('App. E')] }),
        steps: reported(80000, P('App. E', 'co-fine-tune the model for 80K gradient steps'), { asReported: '80K' }),
        batch: reported(2048, P('App. E', 'For RT-2-PaLI-X-55B, we use learning rate 1e-3 and batch size 2048')),
        tokens: undisclosed({ checked: [P('App. E')] }),
      },
      sources: [P('§3.2'), P('§4'), P('App. B'), P('App. E')],
    },
  ],
  embodiments: reported(['google-robot'], [P('§4', 'Unless specified otherwise, we use a 7DoF mobile manipulator'), src('brohan2022rt1', '§4', 'We use mobile manipulators from Everyday Robots')], {
    confidence: 'medium',
    note: 'RT-2 names only a 7-DoF mobile manipulator; RT-1, whose data and seen-task suite RT-2 reuses, identifies it as the Everyday Robots robot.',
  }),
  evals: [
    {
      benchmark: 'real-world',
      protocol: 'real-world/author-reported',
      metric: 'reported',
      value: 91,
      setting: 'in-distribution',
      reportedBy: 'authors',
      claim: 'Succeeded on 91% of seen RT-1 training tasks with varied object placement, time of day and robot position, versus 92% for RT-1.',
      sources: [P('Table 6 (HTML; PDF Table 4)'), P('§4.1')],
    },
    {
      benchmark: 'real-world',
      protocol: 'real-world/author-reported',
      metric: 'reported',
      value: 62,
      setting: 'zero-shot',
      reportedBy: 'authors',
      claim: 'Averaged 62% success over unseen objects, backgrounds and environments, versus 32% for RT-1 on the same evaluation.',
      sources: [P('Table 6 (HTML; PDF Table 4)')],
      note: 'Unweighted mean of six easy and hard splits. Table 8 (HTML; PDF Table 6) lists the same 55B co-fine-tuned model at 63%.',
    },
    {
      benchmark: 'real-world',
      protocol: 'real-world/author-reported',
      metric: 'reported',
      value: 60,
      setting: 'zero-shot',
      reportedBy: 'authors',
      claim: 'Averaged 60% on emergent symbol, reasoning and person-recognition instructions absent from robot data, versus 17% for RT-1.',
      sources: [P('Table 7 (HTML; PDF Table 5)'), P('§4.2')],
      note: 'A/B evaluation against RT-1, VC-1 and RT-2-PaLM-E; Table 5 (HTML; PDF Table 3) lists 38 instructions, each run 5 times.',
    },
    {
      benchmark: 'real-world',
      protocol: 'real-world/author-reported',
      metric: 'reported',
      value: 82,
      setting: 'zero-shot',
      reportedBy: 'authors',
      claim: 'Averaged 82% on symbol-understanding instructions such as moving a can near a letter or number, versus 16% for RT-1.',
      sources: [P('Table 7 (HTML; PDF Table 5)')],
      note: 'Mean of three symbol groups (10 instructions, 5 runs each).',
    },
    {
      benchmark: 'real-world',
      protocol: 'real-world/author-reported',
      metric: 'reported',
      value: 46,
      setting: 'zero-shot',
      reportedBy: 'authors',
      claim: 'Averaged 46% on reasoning instructions covering math, logos, nutrition, colour and multilingual commands, versus 16% for RT-1.',
      sources: [P('Table 7 (HTML; PDF Table 5)')],
      note: 'Mean of four reasoning groups (22 instructions, 5 runs each). RT-2-PaLM-E scores higher on math (35% vs 25%).',
    },
    {
      benchmark: 'real-world',
      protocol: 'real-world/author-reported',
      metric: 'reported',
      value: 53,
      setting: 'zero-shot',
      reportedBy: 'authors',
      claim: 'Averaged 53% on person-recognition instructions, such as moving a can to a named celebrity or a person with glasses, versus 20% for RT-1.',
      sources: [P('Table 7 (HTML; PDF Table 5)')],
      note: 'Mean of two groups (6 instructions, 5 runs each).',
    },
  ],
  milestones: [
    {
      date: '2023-07-28',
      capability: 'semantic-generalization',
      claim: 'Followed instructions that rely on web knowledge, such as placing objects onto particular numbers or icons, which never appear in its robot data.',
      sources: [P('Abstract', 'the ability to interpret commands not present in the robot training data'), P('Table 7 (HTML; PDF Table 5)')],
    },
    {
      date: '2023-07-28',
      capability: 'novel-object-generalization',
      claim: 'Reached 70% and 62% success on easy and hard unseen-object tasks, versus 31% and 43% for RT-1.',
      sources: [P('Table 6 (HTML; PDF Table 4)')],
    },
  ],
  lineage: [
    {
      parent: 'rt-1',
      relation: 'successor',
      delta:
        "Replaces RT-1's 35M-parameter transformer with a co-fine-tuned 55B PaLI-X vision-language model that emits RT-1-style action bins as text tokens.",
      sources: [P('§1', 'building on the protocol proposed for RT-1'), P('§3.2', 'We base our action encoding on the discretization proposed by')],
    },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2307.15818',
    project: 'https://robotics-transformer2.github.io/',
    license: na({
      sources: [W('header links')],
      note: 'No RT-2 code or weights were released; the project page links only the paper, blog post, demo, videos and RT-1.',
    }),
    video: {
      url: "https://www.youtube.com/watch?v=o5ONDdbReAA",
      title: "Yevgen Chebotar: RT-2- Vision-Language-Action Models Transfer Web Knowledge to Robotic Control",
      channel: "Montreal Robotics",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
