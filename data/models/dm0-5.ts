import { defineModel, reported, src } from '@/schema/define'

const H = (locator: string, quote?: string) => src('dexmal2026dm05card', locator, quote)
const C = (locator: string, quote?: string) => src('dexmal2026opendm', locator, quote)

export default defineModel({
  id: 'dm0-5',
  name: 'DM0.5',
  aliases: ['DM05', 'Dexmal DM0.5', 'OpenDM'],
  org: ['dexmal'],
  date: reported('2026-07-09', H('README: News', 'DM0.5 is officially released.'), { note: 'No arXiv paper; Dexmal published a technical blog the same day.' }),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'flow-matching', also: [] }, C('opendm/model/dm05/dm05_arch.py: forward()', 'training with flow matching.')),
    backbone: reported({ family: 'vlm', name: 'Gemma 3' }, C('opendm/model/dm05/dm05_arch.py: module docstring', 'DM05 model architecture built on a Gemma3 VLM and Action Expert.'), {
      note: 'The released config.json pairs a Gemma3ForConditionalGeneration VLM (34 text layers, width 2560, SigLIP vision tower) with a 34-layer Gemma 3 text-model action expert of width 1024. The model size is not named.',
    }),
  },
  summary:
    'Open VLA pairing a Gemma 3 VLM with a Gemma 3 flow-matching action expert, upgraded from DM0 for open-ended instructions, long-horizon tasks and multi-embodiment control.',
  delta: 'Upgrades DM0 for open-ended instructions, long-horizon tasks, dynamic disturbances and multi-embodiment control, on a Gemma 3 backbone.',
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(5_829_112_208, H('safetensors metadata: total')),
  },
  inference: {
    chunk: reported(50, [H('config.json: chunk_size'), C('opendm/model/dm05/dm05_arch.py: DM05Config', 'chunk_size: int = 50,')]),
  },
  lineage: [
    {
      parent: 'dm0',
      relation: 'successor',
      delta: 'Upgrades DM0 for open-ended instructions, long-horizon tasks, dynamic disturbances and multi-embodiment control, on a Gemma 3 backbone.',
      sources: [H('README: Introduction', 'It builds on the native embodied modeling approach introduced by DM0')],
    },
  ],
  links: {
    project: 'https://www.dexmal.com/blog/dm0.5/index_en.html',
    code: 'https://github.com/dexmal/opendm',
    weights: 'https://huggingface.co/Dexmal/DM05',
    license: reported('Gemma Terms of Use', H('model card: license', 'license: gemma'), { note: 'The OpenDM code repository is Apache-2.0.' }),
    video: {
      url: "https://www.youtube.com/watch?v=rD4IHc6o5oY",
      title: "OpenDM GitHub Explained: DM0.5 Vision-Language-Action Inference",
      channel: "Alex Hitt",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
