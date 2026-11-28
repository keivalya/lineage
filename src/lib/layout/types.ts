/** Precomputed graph layouts. Produced at build time (scripts/gen.ts); figures only read them. */
import type { ActionRep, Carries, ComponentKind, Status } from '@/schema'

export interface ArchNode {
  id: string
  role: 'component' | 'input' | 'output'
  x: number
  y: number
  w: number
  h: number
  parent?: string
  compound: boolean
  label: string
  /** Second line: params as reported, or the input/output detail. */
  sub?: string
  componentKind?: ComponentKind
  produces?: ActionRep
  paramsStatus?: Status | 'absent'
  /** 0–1 position on the log-params scale; null when params are unknown. */
  size: number | null
}

export interface ArchEdge {
  id: string
  from: string
  to: string
  carries: Carries
  points: [number, number][]
  label?: { x: number; y: number; w: number; h: number; text: string }
  shape?: string
}

export interface ArchSystem {
  id: string
  label: string
  rate?: string
  x: number
  y: number
  w: number
  h: number
}

export interface ArchLayout {
  direction: 'RIGHT' | 'DOWN'
  width: number
  height: number
  nodes: ArchNode[]
  edges: ArchEdge[]
  systems: ArchSystem[]
}

export interface ModelLayouts {
  right: ArchLayout
  down: ArchLayout
}
