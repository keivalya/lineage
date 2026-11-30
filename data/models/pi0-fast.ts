import { defineModel, na, reported, src, undisclosed } from '@/schema/define'

/**
 * π0-FAST: the autoregressive π0 trained on FAST action tokens (arXiv 2501.09747, §VI-E and §VI-F).
 * Section and appendix labels follow the arXiv HTML. PaliGemma part sizes come from the PaliGemma, Gemma and SoViT papers.
 */
const F = (locator: string, quote?: string) => src('pertsch2025fast', locator, quote)
const FB = (locator: string, quote?: string) => src('pi2025fastblog', locator, quote)
const K = (locator: string, quote?: string) => src('driess2025knowledge', locator, quote)
const O = (locator: string, quote?: string) => src('pi2025openpi', locator, quote)
const PG = (locator: string, quote?: string) => src('beyer2024paligemma', locator, quote)
const G = (locator: string, quote?: string) => src('gemmateam2024gemma', locator, quote)
const SO = (locator: string, quote?: string) => src('alabdulmohsin2023getting', locator, quote)

const fromPaliGemma = reported({ name: 'PaliGemma 3B' }, F('§VI-A', 'a VLA based on PaliGemma-3B'), {
  note: 'π0-FAST starts from π0’s PaliGemma backbone; the paper does not say whether it was initialized from a π0 checkpoint.',
})

const fastPlus = reported({ name: 'FAST+ universal tokenizer', ref: 'fast' }, O('src/openpi/models/tokenizer.py: FASTTokenizer', 'fast_tokenizer_path: str = "physical-intelligence/fast"'), {
  confidence: 'medium',
  note: 'openpi default for fine-tuning the released checkpoint; the paper does not say which FAST tokenizer the generalist π0-FAST used.',
})

const libero = (protocol: string, value: number, suite: string) => ({
  benchmark: 'libero',
  protocol,
  metric: 'success-rate',
  value,
  setting: 'fine-tuned' as const,
  reportedBy: 'authors' as const,
  variant: 'openpi pi0_fast_libero, 30k fine-tuning steps from pi0_fast_base',
  conditions: { training: 'multi-suite' },
  sources: [
    O(`examples/libero/README.md @ c015073: Results table, ${suite}`, 'π0-FAST @ 30k (finetuned)'),
    O('src/openpi/training/config.py: pi0_fast_libero', 'repo_id="physical-intelligence/libero"'),
    O('examples/libero/convert_libero_data_to_lerobot.py: RAW_DATASET_NAMES', 'we will combine multiple Libero datasets into one training dataset'),
  ],
  note: 'openpi LIBERO README from Feb to Sep 2025: hyperparameters "not tuned" and the FAST tokenizer was not optimized for LIBERO. One policy on all four suites combined.',
})

export default defineModel({
  id: 'pi0-fast',
  name: 'π0-FAST',
  aliases: ['pi0-FAST', 'pi0 FAST', 'pi zero fast', 'pi0_fast'],
  org: ['physical-intelligence'],
  date: reported('2025-01-16', [F('arXiv v1'), FB('header', 'Published January 16, 2025')]),
  tier: 'A',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'compressed-tokens', also: [] }, F('§VI-E', 'with FAST and uses autoregressive decoding'), {
      note: 'Actions are DCT-compressed, quantized and BPE-encoded into tokens that the language model predicts autoregressively.',
    }),
    backbone: reported({ family: 'vlm', name: 'PaliGemma 3B', ref: 'paligemma-3b' }, F('§VI-A', 'a VLA based on PaliGemma-3B')),
    control: reported('single-system', F('§VI-E', 'use the full 2B parameter language model backbone for autoregressive decoding')),
    reasoning: reported([], F('App. -C', 'We additionally condition on a natural language task instruction')),
    memory: reported([], F('App. -C', 'policies are conditioned on two or three inputs images'), {
      note: 'Inputs are the current images, instruction and state; no frame history is described.',
    }),
  },
  summary:
    'Trains the π0 PaliGemma backbone to predict FAST tokens, DCT-and-BPE-compressed action chunks, autoregressively; it matches diffusion π0 with 5x fewer training GPU hours.',
  delta:
    'Drops the flow-matching action expert: the language model predicts FAST-compressed action tokens autoregressively, on the same backbone and training data as π0.',
  architecture: {
    components: [
      {
        id: 'vlm',
        kind: 'vlm',
        label: 'PaliGemma 3B',
        params: reported(3e9, F('§VI-A', 'a VLA based on PaliGemma-3B'), { asReported: '3B' }),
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
        params: reported(2506434560, [G('Table 2', 'Parameter counts for the Gemma models'), F('§VI-E', 'the full 2B parameter language model backbone')], {
          asReported: '524,550,144 embedding + 1,981,884,416 non-embedding',
          confidence: 'medium',
          note: 'Sum of the two counts in the Gemma report; the FAST paper calls it a 2B backbone.',
        }),
        initFrom: fromPaliGemma,
        note: 'FAST tokens overwrite the least used tokens of the VLM vocabulary (FAST §VI-A).',
      },
      {
        id: 'action-tokenizer',
        kind: 'action-tokenizer',
        label: 'FAST tokenizer (DCT + BPE)',
        method: 'fast',
        params: na({ note: 'Analytic DCT plus a learned BPE vocabulary; no neural network weights.' }),
        initFrom: fastPlus,
        note: 'Turns 1-second action chunks into training targets.',
      },
      {
        id: 'action-detokenizer',
        kind: 'action-detokenizer',
        label: 'FAST detokenizer (inverse BPE + inverse DCT)',
        method: 'fast',
        params: na({ note: 'Inverts the tokenizer; no neural network weights.' }),
        initFrom: fastPlus,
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
        note: 'State is discretized into 256 bins and tokenized as text (FAST App. -C).',
      },
      { from: 'action-tokenizer', to: 'language-model', carries: 'action-tokens', note: 'Training targets for next-token prediction.' },
      {
        from: 'language-model',
        to: 'action-detokenizer',
        carries: 'action-tokens',
        note: 'Typically 30 to 60 tokens per chunk, decoded greedily (temperature 0.7 on bimanual tasks).',
      },
      { from: 'action-detokenizer', to: 'out:action-chunk', carries: 'action-chunk' },
    ],
    systems: [],
    totalParams: reported(3e9, F('App. -D', 'for the 3B parameter VLAs we are using'), {
      asReported: '3B',
      note: 'Stated for the π0-FAST DROID policy, which uses the same architecture.',
    }),
  },
  io: {
    inputs: [
      {
        modality: 'rgb',
        count: reported(3, F('App. -C', 'policies are conditioned on two or three inputs images'), { qualifier: 'at-most' }),
        placement: ['third-person', 'wrist'],
        resolution: reported('224x224', F('App. -C', 'using a resolution of 224x224 pixels')),
        detail: 'One third-person camera and one wrist camera per arm.',
      },
      { modality: 'language' },
      { modality: 'proprio', detail: 'Discretized into 256 bins and fed as text tokens.' },
    ],
    outputs: [
      {
        kind: 'action-chunk',
        dims: reported(32, O('src/openpi/models/pi0_fast.py: Pi0FASTConfig.action_dim', 'action_dim: int = 32'), {
          confidence: 'medium',
          note: 'Released-code default; the paper pads tokenizer training actions to 32 dims (App. -A) but gives no figure for the policy.',
        }),
        horizon: reported(50, F('§VI-A', 'we tokenize 1-second action chunks'), {
          confidence: 'medium',
          note: '1-second chunks: 50 actions on the 50 Hz robots, 20 on the 20 Hz UR5e. openpi defaults to action_horizon 32.',
        }),
        space: undisclosed({
          checked: [F('§VI-F'), F('App. -A')],
          note: 'Trained on the π0 mixture, whose action spaces the paper does not restate.',
        }),
      },
    ],
  },
  inference: {
    controlHz: reported(50, F('§VI-A', 'T-Shirt folding [7] (50 Hz)'), {
      confidence: 'medium',
      note: 'Per-robot rate: 50 Hz bimanual ARX and Trossen tasks, 20 Hz UR5e tasks, 15 Hz DROID.',
    }),
    chunk: reported(50, F('§VI-A', 'we tokenize 1-second action chunks'), {
      confidence: 'medium',
      note: 'One second of actions; 50 at 50 Hz.',
    }),
    executeSteps: undisclosed({
      checked: [F('§VI-E'), F('App. -C'), F('App. -D')],
      note: 'Only the DROID policy is specified: 8 or 15 of 15 predicted steps executed open-loop.',
    }),
    denoiseSteps: na({ note: 'Autoregressive token decoding, no denoising.' }),
    latencyMs: reported(750, [F('§VI-E', 'needs approximately 750ms of inference time per chunk'), K('§4', '750 ms on an RTX4090 GPU')], {
      qualifier: 'about',
      asReported: 'approximately 750ms',
    }),
    hardware: reported('NVIDIA RTX 4090', [F('§VI-E', 'within 100ms on an NVIDIA 4090 GPU'), K('§4', '750 ms on an RTX4090 GPU')]),
    async: undisclosed({ checked: [F('§VI-E'), F('App. -C')] }),
    temporalEnsembling: undisclosed({ checked: [F('§VI-E'), F('App. -C'), F('App. -D')] }),
    planning: na(),
  },
  training: [
    {
      id: 'pretrain',
      kind: 'pretrain',
      label: 'training on the π0 mixture',
      disclosure: 'disclosed',
      objective: reported('Next-token prediction of FAST action tokens', [
        F('§VI-F', 'on the cross-embodied robot data mixture used by'),
        F('§VI-A', 'We fine-tune the VLA models for robot action prediction, without weight freezing'),
      ]),
      objectiveKinds: ['next-token'],
      method: 'fast',
      trainable: ['vision-encoder', 'language-model'],
      frozen: [],
      mixture: [
        {
          dataset: 'pi-dataset',
          share: reported(0.909, F('§VI-F', '9.1% of the training mixture consists of the open-source datasets'), {
            confidence: 'medium',
            note: 'Complement of the stated 9.1% open-source share.',
          }),
          amount: reported({ value: 903e6, unit: 'timesteps' }, F('§VI-F', 'It includes 903M timesteps from our own datasets'), {
            asReported: '903M timesteps',
          }),
        },
        {
          dataset: 'open-x-embodiment',
          share: reported(0.091, F('§VI-F', '9.1% of the training mixture consists of the open-source datasets'), {
            confidence: 'medium',
            note: 'Covers BRIDGE v2, DROID and OXE together.',
          }),
          amount: undisclosed({ checked: [F('§VI-F')] }),
        },
      ],
      compute: {
        hardware: undisclosed({ checked: [F('§VI-F'), F('App. -C')] }),
        gpuHours: undisclosed({
          checked: [F('§VI-F', 'required 5x fewer GPU hours for training than the')],
          note: 'Given only relative to π0: 5x fewer GPU hours.',
        }),
        steps: undisclosed({ checked: [F('§VI-F'), F('App. -C')] }),
        batch: undisclosed({ checked: [F('§VI-F'), F('App. -C')] }),
      },
      sources: [F('§VI-F'), FB('Scaling Up', 'uses the same model backbone and training dataset')],
    },
    {
      id: 'post-train',
      kind: 'post-train',
      label: 'task fine-tuning (laundry folding)',
      disclosure: 'disclosed',
      objective: reported(
        'Next-token prediction of FAST tokens on a small, high-quality laundry-folding dataset',
        F('App. -E', 'fine-tuned with a small amount of high-quality, task-specific data'),
      ),
      objectiveKinds: ['next-token'],
      method: 'fast',
      startsFrom: { stage: 'pretrain' },
      trainable: ['vision-encoder', 'language-model'],
      frozen: [],
      mixture: [
        {
          dataset: 'pi-dataset',
          share: reported(1, F('App. -E', 'fine-tuned with a small amount of high-quality, task-specific data'), {
            confidence: 'medium',
            note: 'The only data named for this stage, following the π0 recipe.',
          }),
          amount: undisclosed({ checked: [F('App. -E')] }),
          note: 'Used only for the laundry folding evaluation; other tasks were evaluated without it.',
        },
      ],
      compute: {
        hardware: undisclosed({ checked: [F('App. -E')] }),
        gpuHours: undisclosed({ checked: [F('App. -E')] }),
        steps: undisclosed({ checked: [F('App. -E')] }),
        batch: undisclosed({ checked: [F('App. -E')] }),
      },
      sources: [F('App. -E')],
    },
  ],
  embodiments: reported(
    ['ur5e', 'bimanual-ur5e', 'franka-panda', 'aloha', 'bimanual-arx', 'bimanual-agilex', 'mobile-trossen', 'mobile-arx', 'mobile-fibocom'],
    [F('§VI-F', 'on the cross-embodied robot data mixture used by'), FB('figure: Dexterous Robot Data', 'Mobile Fibocom')],
    {
      confidence: 'medium',
      note: 'Same robot data as π0; the blog figure lists seven of these platforms. Evaluations used UR5e, bimanual ARX and bimanual Trossen.',
    },
  ),
  evals: [
    {
      benchmark: 'real-world',
      protocol: 'real-world/author-reported',
      metric: 'reported',
      setting: 'in-distribution',
      reportedBy: 'authors',
      variant: 'π0-FAST trained on the π0 mixture; laundry folding after task fine-tuning',
      claim:
        'Averaged over bussing, shirt folding, grocery bagging, toast and laundry folding, π0-FAST matches diffusion π0, while training with 5x fewer GPU hours.',
      sources: [
        F('Fig. 11', 'matches the performance of diffusion'),
        F('§VI-F', 'Overall, we find that the autoregressive π0-FAST model matches the performance'),
        F('§VI-F', 'required 5x fewer GPU hours for training than the'),
      ],
      note: 'Mean and 95% CI shown only as bars. The match is overall: per task the means differ, and on toast π0-FAST is clearly lower, with overlapping intervals.',
    },
    {
      benchmark: 'real-world',
      protocol: 'real-world/author-reported',
      metric: 'reported',
      setting: 'in-distribution',
      reportedBy: 'authors',
      variant: 'π0-FAST vs a compute-matched π0 checkpoint',
      claim: 'Against a compute-matched π0 checkpoint on the same tasks, π0-FAST performs clearly better because it converges faster.',
      sources: [F('§VI-F', 'clearly outperforms compute matched'), F('Fig. 15')],
    },
    libero('libero/spatial', 96.4, 'Libero Spatial'),
    libero('libero/object', 96.8, 'Libero Object'),
    libero('libero/goal', 88.6, 'Libero Goal'),
    libero('libero/long', 60.2, 'Libero 10'),
    libero('libero/avg-4-suites', 85.5, 'Average'),
  ],
  milestones: [],
  lineage: [
    {
      parent: 'pi0',
      relation: 'variant',
      delta:
        'Drops the flow-matching action expert: the language model predicts FAST-compressed action tokens autoregressively, on the same backbone and training data as π0.',
      sources: [FB('Scaling Up', 'It builds on our previous π0 model'), F('§VI-E')],
    },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2501.09747',
    project: 'https://www.pi.website/research/fast',
    code: 'https://github.com/Physical-Intelligence/openpi',
    weights: 'https://github.com/Physical-Intelligence/openpi#base-models',
    license: reported('Apache-2.0', O('LICENSE; LICENSE_GEMMA.txt'), {
      confidence: 'medium',
      note: 'The repo is Apache-2.0 and also ships the Gemma Terms of Use; the README does not say which governs the pi0_fast_base checkpoint.',
    }),
    video: {
      url: "https://www.youtube.com/watch?v=vDeuS7V1VqY",
      title: "Robot Learning 2025: Unlocking Scalable Robot Learning in the Real World with Karl Pertsch",
      channel: "Montreal Robotics",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
