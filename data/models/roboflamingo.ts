import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('li2023roboflamingo', locator, quote)
const M = (locator: string, quote?: string) => src('li2023roboflamingocard', locator, quote)

export default defineModel({
  id: 'roboflamingo',
  name: 'RoboFlamingo',
  aliases: ['Robo-Flamingo'],
  org: ['bytedance'],
  date: reported('2023-11-02', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'continuous-regression', also: [] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'OpenFlamingo', ref: 'openflamingo' }, P('§3')),
  },
  summary: 'Adapts open-source OpenFlamingo vision-language models into robot manipulation policies via a lightweight recurrent policy head.',
  lineage: [{ parent: 'rt-2', relation: 'inspired-by', delta: 'Demonstrates open-source VLM-to-action adaptation without proprietary PaLI-X weights.', sources: [P('§1')] }],
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(3e9, [P('Table 2'), P('§5.2', 'We train RoboFlamingo (with the M-3B-IFT backbone)')], {
      asReported: '3B',
      confidence: 'medium',
      note: 'Total for the MPT-based 3B backbone (1B LLM, 1B trainable) that the main M-3B-IFT results use; Table 2 also lists G-4B (4B) and L-9B (9B) variants.',
    }),
  },
  inference: {
    chunk: reported(1, P('§5.5', 'Instead of taking only the next action to execute'), {
      confidence: 'medium',
      note: 'The default LSTM policy head predicts one action per step (§4.3); §5.5 tests open-loop variants that predict stacked action sequences.',
    }),
  },
  links: {
    paper: 'https://arxiv.org/abs/2311.01378',
    project: 'https://roboflamingo.github.io/',
    code: 'https://github.com/RoboFlamingo/RoboFlamingo',
    weights: 'https://huggingface.co/robovlms/RoboFlamingo',
    license: reported('MIT', M('model card: license', 'license: mit')),
    video: {
      url: "https://www.youtube.com/watch?v=RDFsZejAIm0",
      title: "1일 1 논문 #85-RoboFlamingo",
      channel: "hooney_skywalker",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
