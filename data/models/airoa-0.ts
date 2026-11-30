import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('wu2026airoa0', locator, quote)
const H = (locator: string, quote?: string) => src('airoa2026airoa0card', locator, quote)

export default defineModel({
  id: 'airoa-0',
  name: 'AIRoA-0',
  aliases: ['A-0', 'AIRoA 0'],
  org: ['airoa'],
  date: reported('2026-11-02', P('arXiv v1'), { note: 'The airoa-org/AIRoA-0 repository was created on 2026-11-03.' }),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'flow-matching', also: [] }, P('§4.1', 'a 300M action expert trained by flow matching')),
    backbone: reported({ family: 'vlm', name: 'π0.5 backbone (SigLIP So400m/14 + Gemma 2B)', ref: 'paligemma-3b' }, P('§4.1', 'A-0 takes its backbone from π0.5'), {
      confidence: 'medium',
      note: 'The paper names a SigLIP So400m/14 image encoder and a Gemma 2B vision-language backbone taken from the π0.5 base checkpoint; the PaliGemma reference follows π0.5.',
    }),
  },
  summary:
    'π0.5-initialized bimanual VLA pre-trained on 16,151 hours of handheld YUBI gripper demonstrations with no robot data, run with only two wrist cameras.',
  delta: 'Retrains π0.5 on 16,151 hours of handheld-gripper data with anchored actions, a visual evidence budget gate and stage prediction.',
  inference: {
    chunk: reported(32, P('§4.1', 'it outputs a chunk of 32 future actions on a 20 Hz grid')),
    controlHz: reported(20, P('§4.1', 'it outputs a chunk of 32 future actions on a 20 Hz grid'), {
      confidence: 'medium',
      note: 'Rate of the pre-training action grid; the paper text read here does not state the robot command rate separately.',
    }),
  },
  lineage: [
    {
      parent: 'pi05',
      relation: 'built-on',
      delta: 'Retrains π0.5 on 16,151 hours of handheld-gripper data with anchored actions, a visual evidence budget gate and stage prediction.',
      sources: [P('§4.1', 'initialised from the public π0.5 base checkpoint')],
    },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2611.03815',
    weights: 'https://huggingface.co/airoa-org/AIRoA-0',
    license: reported('Gemma Terms of Use', H('model card metadata: license', 'gemma')),
    video: {
      url: "https://www.youtube.com/watch?v=AqZY1ESVRZQ",
      title: "AIRoA-0 （A-0）A Robot Foundation Model by AIRoA【Short ver.】",
      channel: "AIRoA",
      kind: "spotlight",
    },
  },
  lastVerified: '2026-11-28',
})
