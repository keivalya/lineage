import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('jiang2022vima', locator, quote)
const M = (locator: string, quote?: string) => src('vima2022vimacard', locator, quote)

export default defineModel({
  id: 'vima',
  name: 'VIMA',
  aliases: ['VIMA-200M'],
  org: ['nvidia', 'stanford'],
  date: reported('2022-10-06', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'generalist-policy', also: [] },
    actionRep: reported({ primary: 'discrete-bins', also: [] }, P('§3')),
    backbone: reported({ family: 'llm', name: 'T5-Base', ref: 't5-base' }, P('§3.2')),
  },
  summary: 'Multimodal-prompted robot manipulation transformer conditioning visuomotor policies on interleaved text and image prompts.',
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(200e6, [P('§5.2: Model Scaling', 'model capacities from 2M to 200M parameters'), M('Model Versions', 'covering a spectrum of model capacity from 2M to 200M')], {
      asReported: '200M',
      note: 'Excludes the T5-Base prompt encoder (111M), which the paper keeps fixed and leaves out of every parameter count (§5.2).',
    }),
  },
  inference: {
    chunk: reported(1, [
      P('§1', 'decodes robot control actions autoregressively for each environment interaction step'),
      P('App. C.2.5', 'After obtaining the predicted action token, we map it to the action space'),
    ], {
      confidence: 'medium',
      note: 'VIMA decodes one action per environment step: a pick-and-place or push primitive given by two SE(2) poses (§3, App. C.2.5).',
    }),
  },
  links: {
    paper: 'https://arxiv.org/abs/2210.03094',
    code: 'https://github.com/vimalabs/VIMA',
    weights: 'https://huggingface.co/VIMA/VIMA',
    license: reported('MIT', M('model card: license', 'license: mit')),
    video: {
      url: "https://www.youtube.com/watch?v=wkohxouy5F8",
      title: "VIMA: Multi-Modal LLM Prompts for Robotics (Stanford, NVIDIA)",
      channel: "Discover AI",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
