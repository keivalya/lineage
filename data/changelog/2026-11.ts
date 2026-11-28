import { defineChangelog } from '@/schema/define'

export default defineChangelog([
  {
    date: '2026-11-28',
    kind: 'added',
    ids: ['rt-2', 'octo', 'openvla', 'pi0', 'pi0-fast', 'pi05', 'gr00t-n1', 'dreamzero'],
    note: 'First eight tier A models, each field sourced to a section, table, figure or file, or marked not disclosed.',
  },
  {
    date: '2026-11-28',
    kind: 'added',
    ids: ['rt-1', 'rt-2-palm-e', 'octo-small'],
    note: 'Tier C entries for the RT-2 parent and two released variants.',
  },
  {
    date: '2026-11-28',
    kind: 'added',
    ids: ['libero', 'libero-plus', 'libero-pro', 'calvin', 'simplerenv', 'robotwin-2', 'robocasa', 'rlbench', 'real-world'],
    note: 'Benchmarks with protocols and the conditions that decide which results are comparable.',
  },
  {
    date: '2026-11-28',
    kind: 'added',
    ids: ['mini-vla', 'pico-wam'],
    note: 'mini-VLA, a minimal teaching diffusion policy, and pico-WAM, a compact world action model built on it, from their repositories and the pico-WAM paper.',
  },
])
