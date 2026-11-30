import { defineModel, reported, src } from '@/schema/define'

/** Octo-Small (27M), the smaller of the two initial Octo checkpoints. Tier C variant of octo. */
const P = (locator: string, quote?: string) => src('octomodelteam2024octo', locator, quote)
const C = (locator: string, quote?: string) => src('octomodels2023octocode', locator, quote)
const W = (locator: string, quote?: string) => src('octomodels2024octoproject', locator, quote)
const M = (locator: string, quote?: string) => src('octomodels2023octosmallcard', locator, quote)

export default defineModel({
  id: 'octo-small',
  name: 'Octo-Small',
  aliases: ['Octo Small', 'octo-small', 'Octo-S', 'Octo 27M'],
  org: ['uc-berkeley', 'stanford', 'cmu', 'google-deepmind'],
  date: reported('2023-12-14', [
    C('Releases: v0.1.0', 'Creating this to document the initial release version of Octo (12/14/23).'),
    W('Introduction', 'two initial versions of Octo, Octo-Small (27M parameters) and Octo-Base (93M parameters)'),
  ], {
    confidence: 'medium',
    note: 'The release note does not name the sizes; the project page says both sizes were the initial versions.',
  }),
  tier: 'C',
  facets: {
    class: { primary: 'generalist-policy', also: [] },
    actionRep: reported({ primary: 'diffusion', also: [] }, P('§III-C', 'We use a conditional diffusion decoding head to predict continuous, multi-modal action distributions')),
    backbone: reported({ family: 'scratch', name: 'Octo transformer (ViT-S size)' }, P('§III-D', 'Octo-Small with a transformer backbone that mirrors the size of a ViT-S')),
  },
  summary:
    '27M-parameter Octo variant with a ViT-S-sized transformer backbone, pretrained on the same Open X-Embodiment mixture as Octo-Base.',
  delta: 'Halves the transformer width to ViT-S size, 384 instead of 768, cutting parameters from 93M to 27M.',
  lineage: [
    {
      parent: 'octo',
      relation: 'variant',
      delta: 'Halves the transformer width to ViT-S size, 384 instead of 768, cutting parameters from 93M to 27M.',
      sources: [P('Table V'), P('§III-E', 'Pretrained Octo checkpoints for Octo-Small (27M params) and Octo-Base (93M params).')],
    },
  ],
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(27e6, [
      P('§III-E', 'Pretrained Octo checkpoints for Octo-Small (27M params) and Octo-Base (93M params).'),
      M('Model description', 'The model is a Transformer with 27M parameters (equivalent to a ViT-S).'),
    ], {
      asReported: '27M',
      note: 'The JAX checkpoint has no safetensors count. Language goes through a frozen T5-Base encoder (config.json: finetune_encoder false).',
    }),
  },
  inference: {
    chunk: reported(4, [
      M('Model description', 'predicting 7-dimensional actions 4 steps into the future using a diffusion policy'),
      M('config.json: model.heads.action.kwargs.pred_horizon', '"pred_horizon": 4'),
    ]),
    executeSteps: reported(1, C('examples/04_eval_finetuned_on_robot.py: TemporalEnsembleWrapper', 'env = TemporalEnsembleWrapper(env, FLAGS.action_horizon)'), {
      confidence: 'medium',
      note: 'The official WidowX eval ensembles overlapping 4-step chunks and executes one action per query; the README allows executing all 4 instead.',
    }),
    controlHz: reported(5, C('examples/04_eval_finetuned_on_robot.py: STEP_DURATION', 'STEP_DURATION = 0.2'), {
      confidence: 'medium',
      note: 'WidowX BridgeV2 eval script shared by both Octo sizes; a 0.2 s step is 5 Hz.',
    }),
  },
  links: {
    paper: 'https://arxiv.org/abs/2405.12213',
    project: 'https://octo-models.github.io/',
    code: 'https://github.com/octo-models/octo',
    weights: 'https://huggingface.co/rail-berkeley/octo-small',
    license: reported('MIT', C('LICENSE', 'MIT License')),
    video: {
      url: "https://www.youtube.com/watch?v=99667VDGWMg",
      title: "Octo: An Open-Source Generalist Robot Policy",
      channel: "RAIL",
      kind: "spotlight",
    },
  },
  lastVerified: '2026-11-28',
})
