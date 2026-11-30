import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('liu2024rdt1b', locator, quote)
const M = (locator: string, quote?: string) => src('rdt2024rdt1bcard', locator, quote)
const C = (locator: string, quote?: string) => src('thuml2024rdtrepo', locator, quote)

export default defineModel({
  id: 'rdt-1b',
  name: 'RDT-1B',
  aliases: ['RDT 1B', 'Robotics Diffusion Transformer'],
  org: ['tsinghua'],
  date: reported('2024-10-10', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'generalist-policy', also: [] },
    actionRep: reported({ primary: 'diffusion', also: [] }, P('§3')),
    backbone: reported({ family: 'llm', name: 'T5-XXL', ref: 't5-xxl' }, P('§3.2')),
  },
  summary: '1.2B-parameter diffusion transformer pretrained on 46 multi-robot datasets in a unified action space for bimanual manipulation.',
  lineage: [
    { parent: 'diffusion-policy', relation: 'inspired-by', delta: 'Scales visuomotor action diffusion to a 1.2B multi-robot DiT.', sources: [P('§2')] },
    { parent: 'dit', relation: 'built-on', delta: 'Uses a Diffusion Transformer with QKNorm, RMSNorm, and cross-attention for bimanual actions.', sources: [P('§3.3')] },
    { parent: 'ddpm', relation: 'built-on', delta: 'Trains continuous bimanual action generation with a denoising diffusion objective.', sources: [P('§3.1'), src('ho2020denoising', '§2')] },
    { parent: 'dpm-solver-pp', relation: 'built-on', delta: 'Uses DPM-Solver++ to cut inference sampling from 100 steps to 5 steps at 6 Hz chunks.', sources: [P('§4'), src('lu2022dpmsolverpp', '§3')] },
    { parent: 'siglip-so400m', relation: 'built-on', delta: 'Encodes multi-view camera observations with a frozen SigLIP vision encoder.', sources: [P('§3.2')] },
  ],
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(1.2e9, [P('§5.1', 'We scale the size of RDT up to 1.2B parameters'), P('App. H, Table 9')], {
      asReported: '1.2B',
      note: 'Counts the diffusion transformer; the frozen T5-XXL and SigLIP encoders (Table 8) load separately. The model card calls it a "1B-parameter" model; its pytorch_model.bin has no safetensors parameter count.',
    }),
  },
  inference: {
    controlHz: reported(25, [
      C('scripts/agilex_inference.py: --ctrl_freq', "help='The control frequency of the robot', default=25"),
      M('Uses: example', 'control_frequency=25'),
    ], {
      confidence: 'medium',
      note: 'The paper does not state the Mobile ALOHA control rate. The official deployment script feeds 25 Hz to the model (configs/dataset_control_freq.json lists agilex at 25) but publishes actions with --publish_rate defaulting to 30.',
    }),
    chunk: reported(64, [
      P('App. H', 'the action chunk size is Ta = 64'),
      M('Uses', 'predicts the next 64 robot actions'),
      C('configs/base.yaml: action_chunk_size', 'action_chunk_size: 64'),
    ]),
    executeSteps: reported(64, C('scripts/agilex_inference.py: inference loop', 'if t % chunk_size == 0:'), {
      note: 'The deployment loop runs inference only when the previous 64-step chunk is used up.',
    }),
  },
  links: {
    paper: 'https://arxiv.org/abs/2410.07864',
    code: 'https://github.com/thu-ml/RoboticsDiffusionTransformer',
    weights: 'https://huggingface.co/robotics-diffusion-transformer/rdt-1b',
    license: reported('MIT', [M('model card: license', 'license: mit'), C('LICENSE', 'MIT License')]),
    video: {
      url: "https://www.youtube.com/watch?v=8pGpCjjZZU0",
      title: "RDT-1B: a Diffusion Foundation Model for Bimanual Manipulation",
      channel: "AI Illuminated",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
