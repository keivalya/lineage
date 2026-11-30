import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('wu2026vlanext', locator, quote)
const C = (locator: string, quote?: string) => src('wu2026vlanextcode', locator, quote)
const M = (locator: string, quote?: string) => src('wu2025vlanextcard', locator, quote)

export default defineModel({
  id: 'vlanext',
  name: 'VLANeXt',
  aliases: ['VLANeXt-B', 'VLANeXt Base', 'VLANeXt Family'],
  org: ['shanghai-ai-lab'],
  date: reported('2026-02-20', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'flow-matching', also: [] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'Qwen3-VL-2B', ref: 'qwen3-vl-2b' }, [
      P('§III-A', 'we use Qwen3-VL-2B as an effective and efficient choice'),
      P('§V-A', 'we replace the original Qwen3-VL-2B backbone'),
      C('config/VLANeXt-B_config.yaml: lmm_path', 'lmm_path: "Qwen/Qwen3-VL-2B-Instruct"'),
    ], { note: 'Base VLANeXt. The family adds VLANeXt-S on Qwen3.5-0.8B and VLANeXt-L, the 4B variant, on Qwen3-VL-4B (§V-A).' }),
  },
  summary: 'Modular VLA family distilled from systematic architecture ablations pairing Qwen3-VL backbones with continuous flow-matching heads.',
  lineage: [{ parent: 'pi05', relation: 'inspired-by', delta: 'Systematically ablates VLM conditioning and flow-matching action heads on Qwen3-VL.', sources: [P('§2')] }],
  inference: {
    chunk: reported(8, [
      P('§III-A', 'We therefore adopt action chunking with a chunk size of 8.'),
      C('config/VLANeXt-B_config.yaml: future_len', 'future_len: 8'),
    ], { note: 'The same value appears in the VLANeXt-L config (config/VLANeXt-L_config.yaml: future_len).' }),
  },
  links: {
    paper: 'https://arxiv.org/abs/2602.18532',
    project: 'https://dravenalg.github.io/projects/VLANeXt/',
    code: 'https://github.com/DravenALG/VLANeXt',
    weights: 'https://huggingface.co/DravenALG/VLANeXt',
    license: reported('NTU S-Lab License 1.0', M('License', 'This project is licensed under the NTU S-Lab License 1.0')),
    video: {
      url: "https://www.youtube.com/watch?v=bJNv9KkBVIw",
      title: "VLANeXt：12条设计准则，从入门到精通的 VLA 终极“配方” ｜ 青稞Talk 120期",
      channel: "青稞社区",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
