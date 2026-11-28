import { defineDataset, derived, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('liu2023libero', locator, quote)
const R = (locator: string, quote?: string) => src('libero2025repo', locator, quote)

export default defineDataset({
  id: 'libero-demos',
  name: 'LIBERO demonstrations',
  aliases: ['LIBERO datasets', 'LIBERO demos'],
  org: ['ut-austin'],
  date: reported('2023-06-05', P('arXiv v1')),
  types: ['sim'],
  access: 'public',
  summary:
    'Human-teleoperated simulation demonstrations, 50 per task, for the 130 LIBERO tasks across the Spatial, Object, Goal and LIBERO-100 suites.',
  embodiments: reported(['franka-panda'], R('libero/libero/envs/env_wrapper.py: robots', 'robots=["Panda"]'), {
    note: 'Default robot of the environment wrapper; the paper text does not name the arm.',
    confidence: 'medium',
  }),
  size: {
    tasks: reported(130, P('Abstract', 'we create four task suites (130 tasks in total)')),
    trajectories: derived(6_500, '50 demonstrations per task × size.tasks', ['size.tasks'], {
      sources: [P('§4.4', '50 trajectories of high-quality demonstrations for every single task')],
      confidence: 'medium',
    }),
  },
  license: reported('CC-BY-4.0', R('README: License table, Datasets row', 'Creative Commons Attribution 4.0 International (CC BY 4.0)'), {
    note: 'The Hugging Face dataset card (yifengzhu-hf/LIBERO-datasets) declares apache-2.0.',
    confidence: 'medium',
  }),
  links: {
    paper: 'https://arxiv.org/abs/2306.03310',
    project: 'https://libero-project.github.io',
    data: 'https://huggingface.co/datasets/yifengzhu-hf/LIBERO-datasets',
  },
  tier: 'B',
  lastVerified: '2026-11-28',
})
