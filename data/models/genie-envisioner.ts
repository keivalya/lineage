import { defineModel, reported, src, undisclosed } from '@/schema/define'

const P = (locator: string, quote?: string) => src('liao2025genieenvisioner', locator, quote)
const C = (locator: string, quote?: string) => src('agibot2025genieenvisionercode', locator, quote)

export default defineModel({
  id: 'genie-envisioner',
  name: 'Genie Envisioner',
  aliases: ['GE-Act', 'AgiBot Genie Envisioner'],
  org: ['agibot'],
  date: reported('2025-08-07', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'wam', also: [] },
    actionRep: reported({ primary: 'video-then-idm', also: [] }, P('§3')),
    backbone: reported({ family: 'video-generation', name: 'LTX-Video', ref: 'ltx-video' }, P('§3.1')),
  },
  summary: 'Unified world foundation platform pairing an LTX-Video diffusion base with a flow-matching action decoder and simulator.',
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: undisclosed({
      checked: [P('§2.1', 'we select LTX-Video 2B'), P('§3', 'a lightweight 160M-parameter autoregressive action decoder'), C('README')],
      note: 'No total is stated: GE-Act adds a 160M-parameter action decoder (§3) to the LTX-Video 2B GE-Base backbone (§2.1).',
    }),
  },
  inference: {
    chunk: reported(54, [
      P('§3.2', 'predicts high-frequency action sequences comprising 54 steps at 30 Hz'),
      C('configs/ltx_model/policy_model.yaml: action_chunk', 'action_chunk: 54'),
    ]),
    controlHz: reported(30, P('§3.3', 'while the action model runs at 30 Hz'), {
      note: 'The video branch runs at 5 Hz, one sixth of the action rate (§3.3).',
    }),
  },
  links: {
    paper: 'https://arxiv.org/abs/2508.05635',
    code: 'https://github.com/AgibotTech/Genie-Envisioner-V1',
    weights: 'https://huggingface.co/agibot-world/Genie-Envisioner-v1.0',
    license: reported('CC-BY-NC-SA-4.0', C('README: License', 'Other data and codes within this repo are under CC BY-NC-SA 4.0'), {
      confidence: 'medium',
      note: 'Mixed licensing: code adapted from Diffusers, LTX-Video, Cosmos and openpi stays Apache-2.0, and the GE-Base weights follow the ltx-video-2b-v0.9 license.',
    }),
    video: {
      url: "https://www.youtube.com/watch?v=EiCwyq6H808",
      title: "Genie Envisioner: A Unified World Foundation Platform for Robotic Manipulation (Aug 2025)",
      channel: "AI Paper Slop",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
