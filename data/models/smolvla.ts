import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('shukor2025smolvla', locator, quote)
const M = (locator: string, quote?: string) => src('huggingface2025smolvlabasecard', locator, quote)
const L = (locator: string, quote?: string) => src('huggingface2024lerobotcode', locator, quote)

export default defineModel({
  id: 'smolvla',
  name: 'SmolVLA',
  aliases: ['Smol-VLA'],
  org: ['huggingface'],
  date: reported('2025-06-02', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'flow-matching', also: [] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'SmolVLM2-500M', ref: 'smolvlm2-500m' }, P('§3')),
  },
  summary: 'Compact 450M open VLA pairing SmolVLM2 with a flow-matching action expert and asynchronous inference for consumer hardware.',
  delta: 'Scales the VLM plus flow-matching expert recipe down to 450M parameters trained on community LeRobot datasets.',
  lineage: [
    { parent: 'pi0', relation: 'inspired-by', delta: 'Adapts the VLM plus flow-matching action expert design to a 450M SmolVLM2 backbone.', sources: [P('§3')] },
    { parent: 'flow-matching-2022', relation: 'built-on', delta: 'Trains the interleaved-attention action expert with conditional flow matching.', sources: [P('§3.1'), src('lipman2022flow', '§3')] },
    { parent: 'rectified-flow', relation: 'built-on', delta: 'Uses rectified-flow linear interpolation paths for continuous action chunk generation.', sources: [P('§3.1'), src('liu2022rectified', '§2')] },
  ],
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(450e6, [P('§4.3', 'Our main model, contains 450 million parameters'), M('safetensors metadata: total')], {
      asReported: '450M',
      note: 'The smolvla_base checkpoint holds 450,046,176 parameters in safetensors; about 100M of them are the action expert (§4.3).',
    }),
  },
  inference: {
    chunk: reported(50, [
      P('§4.3', 'The action expert is trained with flow matching to output chunks of n=50 actions'),
      L('src/lerobot/policies/smolvla/configuration_smolvla.py: chunk_size', 'chunk_size: int = 50'),
    ]),
    executeSteps: reported(50, [
      P('§4.3', 'the model samples new observations only after executing the full chunk of actions'),
      L('src/lerobot/policies/smolvla/configuration_smolvla.py: n_action_steps', 'n_action_steps: int = 50'),
    ], { note: 'Real-world synchronous setup. In simulation a new chunk is predicted after every executed action (§4.3); asynchronous inference (§3.3) overlaps prediction and execution.' }),
    controlHz: reported(30, [
      M('Real-World Inference & Evaluation', 'to run inference and evaluate your policy'),
      L('src/lerobot/configs/dataset.py: fps', 'fps: int = 30'),
      L('src/lerobot/scripts/lerobot_record.py: CycleTimer', 'timer = CycleTimer(cfg.dataset.fps)'),
    ], {
      confidence: 'medium',
      note: 'The paper gives no rate. The model card runs real-robot inference with lerobot-record, whose loop ticks at dataset.fps (default 30); the SO-100 evaluation datasets such as lerobot/svla_so100_pickplace are recorded at 30 fps.',
    }),
  },
  links: {
    paper: 'https://arxiv.org/abs/2506.01844',
    code: 'https://github.com/huggingface/lerobot',
    weights: 'https://huggingface.co/lerobot/smolvla_base',
    license: reported('Apache-2.0', M('model card: license', 'license: apache-2.0')),
    video: {
      url: "https://www.youtube.com/watch?v=bIlEsJQiBIo",
      title: "SmolVLA: Affordable, Efficient Robotics with a 450M Parameter VLA Model",
      channel: "Foundation Models For Robotics",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
