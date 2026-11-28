/**
 * A complete, synthetic catalog used by tests and as the template for real data files.
 * Every name and number here is fake. Real data lives in /data, one entity per file.
 */
import {
  defineBenchmark,
  defineDataset,
  defineEmbodiment,
  defineModel,
  defineOrg,
  defineSource,
  derived,
  na,
  reported,
  src,
  undisclosed,
} from '@/schema/define'

export const exampleSource = defineSource({
  id: 'doe2025example',
  kind: 'paper',
  title: 'Example VLA: A Synthetic Model for Tests',
  authors: ['Jane Doe', 'John Roe'],
  date: '2025-01-15',
  venue: 'arXiv',
  url: 'https://arxiv.org/abs/2501.00001',
  arxiv: '2501.00001',
  accessed: '2026-11-28',
  bibtex: '@article{doe2025example,\n  title={Example VLA},\n  author={Doe, Jane and Roe, John},\n  journal={arXiv preprint arXiv:2501.00001},\n  year={2025}\n}',
})

export const benchSource = defineSource({
  id: 'roe2024bench',
  kind: 'paper',
  title: 'A Synthetic Benchmark',
  authors: ['John Roe'],
  date: '2024-06',
  url: 'https://arxiv.org/abs/2406.00001',
  accessed: '2026-11-28',
  bibtex: '@article{roe2024bench, title={A Synthetic Benchmark}, author={Roe, John}, year={2024}}',
})

export const exampleOrg = defineOrg({
  id: 'example-lab',
  name: 'Example Lab',
  kind: 'academic',
  url: 'https://example.org',
  aliases: [],
})

export const exampleArm = defineEmbodiment({
  id: 'example-arm',
  name: 'Example Arm',
  aliases: [],
  category: 'single-arm',
  maker: 'Example Robotics',
})

export const exampleData = defineDataset({
  id: 'example-teleop',
  name: 'Example Teleop',
  aliases: [],
  types: ['robot-teleop'],
  access: 'public',
  summary: 'Synthetic teleoperation data used only in tests.',
  size: { episodes: reported(1000, src('doe2025example', 'Table 1')) },
  links: {},
  tier: 'C',
  lastVerified: '2026-11-28',
})

export const exampleWeb = defineDataset({
  id: 'example-web',
  name: 'Example Web VL',
  aliases: [],
  types: ['web-vl'],
  access: 'private',
  summary: 'Synthetic web vision-language data used only in tests.',
  size: {},
  links: {},
  tier: 'C',
  lastVerified: '2026-11-28',
})

export const exampleBench = defineBenchmark({
  id: 'example-bench',
  name: 'Example Bench',
  aliases: [],
  kind: 'sim',
  summary: 'Synthetic simulation benchmark used only in tests.',
  protocols: [
    {
      id: 'example-bench/average',
      label: 'Average over suites',
      definition: 'Mean success over all suites, one policy per suite.',
      metric: { id: 'success-rate', label: 'Success rate', unit: '%', range: [0, 100], higherIsBetter: true },
      setting: 'fine-tuned',
      conditions: [{ key: 'training', label: 'Training regime', values: ['per-suite', 'multi-suite', 'not-stated'] }],
      comparable: true,
      pitfalls: ['Some papers train one policy per suite, others one for all suites.'],
      sources: [src('roe2024bench', '§4')],
    },
  ],
  links: {},
  sources: [src('roe2024bench', 'abstract')],
  lastVerified: '2026-11-28',
})

const S = (locator: string, quote?: string) => src('doe2025example', locator, quote)

/** A complete Tier A model. Copy this shape for real models. */
export const exampleModel = defineModel({
  id: 'example-vla',
  name: 'Example VLA',
  aliases: ['example vla', 'examplevla'],
  org: ['example-lab'],
  date: reported('2025-01-15', S('arXiv v1')),
  tier: 'A',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'flow-matching', also: [] }, S('§3.2')),
    backbone: reported({ family: 'vlm', name: 'Some VLM 2B' }, S('§3.1')),
    control: reported('single-system', S('§3')),
    reasoning: reported([], S('§3')),
    memory: reported([], S('§3')),
  },
  summary: 'A synthetic flow-matching VLA used to test the schema and diff engine.',
  architecture: {
    components: [
      {
        id: 'vlm',
        kind: 'vlm',
        label: 'Some VLM 2B',
        params: derived(2.3e9, 'vision-encoder + language-model', [
          'architecture.components.vision-encoder.params',
          'architecture.components.language-model.params',
        ]),
        initFrom: reported({ name: 'Some VLM 2B' }, S('§3.1')),
      },
      {
        id: 'vision-encoder',
        kind: 'vision-encoder',
        parent: 'vlm',
        label: 'ViT',
        params: reported(3e8, S('Table 1'), { asReported: '300M' }),
        initFrom: reported({ name: 'Some VLM 2B' }, S('§3.1')),
      },
      {
        id: 'language-model',
        kind: 'language-model',
        parent: 'vlm',
        label: 'LM 2B',
        params: reported(2e9, S('Table 1'), { asReported: '2B' }),
        initFrom: reported({ name: 'Some VLM 2B' }, S('§3.1')),
      },
      {
        id: 'action-expert',
        kind: 'action-expert',
        label: 'Flow-matching action expert',
        produces: 'flow-matching',
        params: reported(3e8, S('§3.2'), { asReported: '300M' }),
        initFrom: reported({ name: 'scratch' }, S('§3.2')),
      },
    ],
    edges: [
      { from: 'in:rgb', to: 'vision-encoder', carries: 'image-tokens' },
      { from: 'vision-encoder', to: 'language-model', carries: 'image-tokens' },
      { from: 'in:language', to: 'language-model', carries: 'text-tokens' },
      { from: 'in:proprio', to: 'action-expert', carries: 'state' },
      { from: 'language-model', to: 'action-expert', carries: 'kv-cache' },
      { from: 'action-expert', to: 'out:action-chunk', carries: 'action-chunk', shape: reported('50 × 7', S('§3.2')) },
    ],
    systems: [],
    totalParams: derived(2.6e9, 'Σ leaf params', [
      'architecture.components.vision-encoder.params',
      'architecture.components.language-model.params',
      'architecture.components.action-expert.params',
    ]),
  },
  io: {
    inputs: [
      { modality: 'rgb', count: reported(2, S('§4')), placement: ['third-person', 'wrist'] },
      { modality: 'language' },
      { modality: 'proprio' },
    ],
    outputs: [
      {
        kind: 'action-chunk',
        dims: reported(7, S('§4')),
        horizon: reported(50, S('§3.2')),
        space: reported('end-effector delta pose + gripper', S('§4')),
      },
    ],
  },
  inference: {
    controlHz: reported(50, S('§4')),
    chunk: reported(50, S('§3.2')),
    executeSteps: reported(25, S('§4')),
    denoiseSteps: reported(10, S('§3.2')),
    latencyMs: undisclosed({ checked: [S('§4')] }),
    hardware: reported('One consumer GPU', S('§4')),
    async: reported(false, S('§4')),
    temporalEnsembling: reported(false, S('§4')),
    planning: na(),
  },
  training: [
    {
      id: 'pretrain',
      kind: 'pretrain',
      disclosure: 'disclosed',
      objective: reported('Flow matching on action chunks', S('§3.3')),
      objectiveKinds: ['flow-matching', 'vl-cotraining'],
      trainable: ['vision-encoder', 'language-model', 'action-expert'],
      frozen: [],
      mixture: [
        {
          dataset: 'example-teleop',
          share: reported(0.9, S('Table 2')),
          amount: reported({ value: 1000, unit: 'episodes' }, S('Table 2')),
        },
        {
          dataset: 'example-web',
          share: reported(0.1, S('Table 2')),
          amount: undisclosed({ checked: [S('Table 2')] }),
        },
      ],
      compute: {
        hardware: reported('64 GPUs', S('§5')),
        gpuHours: undisclosed({ checked: [S('§5')] }),
        steps: reported(100000, S('§5')),
        batch: reported(1024, S('§5')),
      },
      sources: [S('§3.3')],
    },
  ],
  embodiments: reported(['example-arm'], S('§4')),
  evals: [
    {
      benchmark: 'example-bench',
      protocol: 'example-bench/average',
      metric: 'success-rate',
      value: 90,
      setting: 'fine-tuned',
      reportedBy: 'authors',
      trials: 500,
      conditions: { training: 'per-suite' },
      sources: [S('Table 3')],
    },
  ],
  milestones: [],
  lineage: [],
  links: {
    paper: 'https://arxiv.org/abs/2501.00001',
    license: reported('Apache-2.0', S('README')),
  },
  lastVerified: '2026-11-28',
})
