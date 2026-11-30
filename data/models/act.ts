import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('zhao2023learning', locator, quote)
const C = (locator: string, quote?: string) => src('zhao2023actrepo', locator, quote)

export default defineModel({
  id: 'act',
  name: 'ACT',
  aliases: ['Action Chunking with Transformers', 'ALOHA ACT'],
  org: ['stanford', 'uc-berkeley'],
  date: reported('2023-04-23', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'generalist-policy', also: [] },
    actionRep: reported({ primary: 'continuous-regression', also: [] }, P('§3')),
    backbone: reported({ family: 'scratch', name: 'CVAE Transformer' }, P('§3')),
  },
  summary: 'Action Chunking with Transformers predicting horizons of continuous bimanual actions with temporal ensembling for fine-grained manipulation.',
  lineage: [
    { parent: 'vae', relation: 'built-on', delta: 'Formulates multimodal action-chunk prediction as a conditional variational autoencoder (CVAE).', sources: [P('§3'), src('kingma2013vae', '§2')] },
    { parent: 'transformer-2017', relation: 'built-on', delta: 'Uses a Transformer encoder-decoder inside a CVAE to predict temporal action chunks.', sources: [P('§3')] },
    { parent: 'resnet', relation: 'built-on', delta: 'Encodes multi-view RGB camera observations with ResNet-18 backbones.', sources: [P('§3')] },
  ],
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(80e6, P('§IV-C', 'The model has around 80M parameters'), { asReported: 'around 80M', qualifier: 'about' }),
  },
  inference: {
    controlHz: reported(50, P('§V-B', 'which translates to 400-700 time steps given the control frequency of 50Hz')),
    chunk: reported(100, [P('App. D, Table III', 'chunk size 100'), C('README: training command', '--chunk_size 100')]),
    executeSteps: reported(1, [P('§IV-A', 'we query the policy at every timestep'), C('imitate_episodes.py: query_frequency', 'query_frequency = 1')], {
      note: 'With temporal ensembling, which the paper uses by default. Without it, the policy executes all k actions of a chunk before querying again (§IV-A).',
    }),
  },
  links: {
    paper: 'https://arxiv.org/abs/2304.13705',
    code: 'https://github.com/tonyzhaozh/act',
    license: reported('MIT', C('LICENSE', 'MIT License')),
    video: {
      url: "https://www.youtube.com/watch?v=ft73x0LfGpM",
      title: "ALOHA and ACT: LeRobot Research Presentation #1 by Alexander Soare",
      channel: "Hugging Face",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
