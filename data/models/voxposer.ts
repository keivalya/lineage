import { defineModel, na, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('huang2023voxposer', locator, quote)
const C = (locator: string, quote?: string) => src('huang2023voxposercode', locator, quote)

export default defineModel({
  id: 'voxposer',
  name: 'VoxPoser',
  aliases: ['VoxPoser 3D'],
  org: ['stanford'],
  date: reported('2023-07-12', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'hierarchical-system', also: [] },
    actionRep: reported({ primary: 'continuous-regression', also: [] }, P('§3')),
  },
  summary: 'Zero-shot robot harness where LLMs and VLMs synthesize code that composes 3D affordance and constraint voxel value maps for motion planning.',
  lineage: [{ parent: 'code-as-policies', relation: 'inspired-by', delta: 'Synthesizes 3D affordance and constraint value maps instead of direct API waypoints.', sources: [P('§2')] }],
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: na({
      sources: [P('§4: LLMs and Prompting', 'We use GPT-4 [2] from OpenAI API')],
      note: 'No trainable policy of its own: GPT-4 writes the value-map code, and OWL-ViT, Segment Anything and XMem handle perception (§4). §3.4 can optionally learn a dynamics model from online interaction.',
    }),
  },
  links: {
    paper: 'https://arxiv.org/abs/2307.05973',
    code: 'https://github.com/huangwl18/VoxPoser',
    license: reported('MIT', C('LICENSE')),
    video: {
      url: "https://www.youtube.com/watch?v=Yvn4eR05A3M",
      title: "VoxPoser: Composable 3D Value Maps for Robotic Manipulation with Language Models",
      channel: "Wenlong Huang",
      kind: "spotlight",
    },
  },
  lastVerified: '2026-11-28',
})
