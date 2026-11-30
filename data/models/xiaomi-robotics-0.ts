import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('xiaomi2026robotics0', locator, quote)
const M = (locator: string, quote?: string) => src('xiaomi2026robotics0pretraincard', locator, quote)

export default defineModel({
  id: 'xiaomi-robotics-0',
  name: 'Xiaomi-Robotics-0',
  aliases: ['Xiaomi Robotics 0'],
  org: ['xiaomi'],
  date: reported('2026-02-13', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'flow-matching', also: [] }, [
      P('§2.2', 'The DiT generates a T-step action chunk at:t+T [75] via flow-matching'),
      P('§2.3', 'We then perform 5 flow-matching steps'),
    ]),
    backbone: reported({ family: 'vlm', name: 'Qwen3-VL-4B', ref: 'qwen3-vl-4b' }, P('§3')),
  },
  summary: '4.7B open VLA combining a Qwen3-VL-4B backbone with a 16-layer DiT action expert in a Mixture-of-Transformers layout.',
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(4.7e9, P('§2.2', 'In total, the model has 4.7B parameters'), {
      asReported: '4.7B',
      note: 'The Pretrain checkpoint stores 4,716,274,176 BF16 parameters (safetensors metadata: parameters.BF16). Its metadata total, 5,105,230,336, exceeds that by 151,936 × 2,560, the tied word-embedding matrix in config.json.',
    }),
  },
  inference: {
    controlHz: reported(30, [
      P('§3.2.2', 'We set the action chunk length T = 30, corresponding to 1 second of actions'),
      P('§2.3', 'resampling them to a unified 30Hz timeline using timestamps'),
    ], {
      confidence: 'medium',
      note: 'Real-robot setup (Lego disassembly, towel folding); 30 actions per second follows from the chunk length and its 1 s span.',
    }),
    chunk: reported(30, [
      P('§3.2.2', 'We set the action chunk length T = 30, corresponding to 1 second of actions'),
      M('config.json: action_length', '"action_length": 30'),
    ], { note: 'Real-robot setup. The simulation benchmarks use T = 10 (LIBERO, CALVIN) and T = 4 (SimplerEnv) (§3.1).' }),
  },
  links: {
    paper: 'https://arxiv.org/abs/2602.12684',
    code: 'https://github.com/XiaomiRobotics/Xiaomi-Robotics-0',
    weights: 'https://huggingface.co/XiaomiRobotics/Xiaomi-Robotics-0-Pretrain',
    license: reported('Apache-2.0', M('model card: license', 'license: apache-2.0')),
    video: {
      url: "https://www.youtube.com/watch?v=xD7iw8cDpyE",
      title: "Xiaomi-Robotics-0 - Live Demonstration | Based on VLA large model With 4.7 billion parameters",
      channel: "Sparrows News",
      kind: "spotlight",
    },
  },
  lastVerified: '2026-11-28',
})
