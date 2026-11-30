import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('oneill2023open', locator, quote)
const OXE = (locator: string, quote?: string) => src('gdm2024oxerepo', locator, quote)

export default defineModel({
  id: 'rt-1-x',
  name: 'RT-1-X',
  aliases: ['RT1-X', 'RT-1X'],
  org: ['google-deepmind', 'open-x-embodiment-collaboration'],
  date: reported('2023-10-13', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'generalist-policy', also: [] },
    actionRep: reported({ primary: 'discrete-bins', also: [] }, P('§IV')),
    backbone: reported({ family: 'vision-encoder', name: 'EfficientNet-B3 + FiLM' }, P('§IV')),
  },
  summary: '35M-parameter RT-1 architecture trained on the multi-robot Open X-Embodiment dataset for cross-embodiment transfer.',
  delta: 'Replaces single-robot RT-1 data with the multi-embodiment Open X-Embodiment mixture.',
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(
      35e6,
      [P('§IV-B', 'is a 35M parameter network built on a Transformer architecture'), P('Fig. 3 caption', 'RT-1 and RT-1-X have the same network architecture.')],
      {
        asReported: '35M',
        confidence: 'medium',
        note: 'The paper states 35M for RT-1 and the same architecture for RT-1-X; it gives no separate count for RT-1-X.',
      },
    ),
  },
  inference: {
    controlHz: reported(
      3,
      [
        OXE('README (main 9eeb68b): RT-1-X Model checkpoint', 'assuming the model runs at three hertz, every 333 milliseconds'),
        P('§IV-C', 'each model is run at the rate required for the robot (3-10 Hz)'),
      ],
      {
        confidence: 'medium',
        note: 'The paper gives 3–10 Hz across the evaluation robots without a per-robot list; the repository README assumes 3 Hz for the released checkpoint.',
      },
    ),
    chunk: reported(1, OXE('README (main 9eeb68b): RT-1-X Model checkpoint', 'into the model to obtain the next action to take'), {
      confidence: 'medium',
      note: 'One action per inference call, as in RT-1.',
    }),
    executeSteps: reported(1, OXE('README (main 9eeb68b): RT-1-X Model checkpoint', 'into the model to obtain the next action to take'), {
      confidence: 'medium',
    }),
  },
  lineage: [{ parent: 'rt-1', relation: 'variant', delta: 'Trains the RT-1 architecture on the multi-embodiment Open X-Embodiment dataset.', sources: [P('§IV')] }],
  links: {
    paper: 'https://arxiv.org/abs/2310.08864',
    code: 'https://github.com/google-deepmind/open_x_embodiment',
    weights: 'https://storage.googleapis.com/gdm-robotics-open-x-embodiment/open_x_embodiment_and_rt_x_oss/rt_1_x_tf_trained_for_002272480_step.zip',
    license: reported(
      'Apache-2.0 (software); CC-BY-4.0 (other materials)',
      OXE('README (main 9eeb68b): License and Disclaimer', 'All software is licensed under the Apache License, Version 2.0'),
      {
        confidence: 'medium',
        note: 'The README licenses software under Apache 2.0 and all other materials under CC BY 4.0, without saying which covers the RT-1-X checkpoints.',
      },
    ),
    video: {
      url: "https://www.youtube.com/watch?v=2PVf3TMjLhE",
      title: "EE89907 (Fall 2026): Open X-Embodiment: Robotic Learning Datasets and RT-X",
      channel: "IVY & IVL Lab in KAIST",
      kind: "lecture",
    },
  },
  lastVerified: '2026-11-28',
})
