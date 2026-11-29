import { Fragment } from 'react'
import type { TreeEdge, TreeNode } from '@/lib/tree/graph'
import styles from './lineage-tree.module.css'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const

export function formatMonthYear(date?: string): string | null {
  if (!date) return null
  const match = /^(\d{4})(?:-(\d{2}))?/.exec(date)
  if (!match) return date
  const year = match[1] ?? date
  const monthIdx = match[2] ? Number.parseInt(match[2], 10) - 1 : -1
  if (monthIdx >= 0 && monthIdx < 12) return `${MONTHS[monthIdx]} ${year}`
  return year
}

const labels: Record<TreeEdge['relation'], [string, string]> = {
  backbone: ['Built on', 'Backbone for'],
  'built-on': ['Built on', 'Built upon by'],
  component: ['Includes', 'Component of'],
  successor: ['Successor of', 'Succeeded by'],
  variant: ['Variant of', 'Variants'],
  'inspired-by': ['Inspired by', 'Inspired'],
  other: ['Related to', 'Related to'],
}

type GroupItem = {
  id: string
  name: string
  source?: string
  hasNode: boolean
}

function groupEdges(edges: TreeEdge[], direction: 0 | 1, nodes: Map<string, TreeNode>): Array<{ label: string; items: GroupItem[] }> {
  const order: string[] = []
  const byLabel = new Map<string, GroupItem[]>()
  for (const edge of edges) {
    const label = labels[edge.relation][direction]
    const targetId = direction === 0 ? edge.from : edge.to
    const node = nodes.get(targetId)
    let list = byLabel.get(label)
    if (!list) {
      list = []
      byLabel.set(label, list)
      order.push(label)
    }
    const existing = list.find((item) => item.id === targetId)
    if (existing) {
      if (!existing.source && edge.source) existing.source = edge.source
      continue
    }
    list.push({
      id: targetId,
      name: node?.name ?? targetId,
      source: edge.source ?? node?.source,
      hasNode: Boolean(node),
    })
  }
  return order.map((label) => ({ label, items: byLabel.get(label)! }))
}

function separator(index: number, length: number, useConjunction: boolean): string {
  if (index === 0) return ''
  if (!useConjunction) return ', '
  if (length === 2) return ' and '
  if (index === length - 1) return ', and '
  return ', '
}

/** Direct ancestry and outgoing descendants formatted as compact inline sentences. */
export function Relationships({ incoming, outgoing, nodes, choose }: {
  incoming: TreeEdge[]; outgoing: TreeEdge[]; nodes: Map<string, TreeNode>; choose: (id: string) => void
}) {
  const inGroups = groupEdges(incoming, 0, nodes)
  const outGroups = groupEdges(outgoing, 1, nodes)

  const renderGroup = (group: { label: string; items: GroupItem[] }, key: string, useConjunction: boolean) => (
    <p className={styles.relLine} key={key}>
      <span className={styles.relVerb}>{group.label} </span>
      {group.items.map((item, i) => (
        <Fragment key={item.id}>
          {separator(i, group.items.length, useConjunction)}
          {item.source ? (
            <a href={item.source} target="_blank" rel="noreferrer" className={styles.relLink}>
              {item.name}
            </a>
          ) : (
            <button type="button" className={styles.nodeJump} onClick={() => item.hasNode && choose(item.id)}>
              {item.name}
            </button>
          )}
        </Fragment>
      ))}
    </p>
  )

  return (
    <div className={styles.relationships}>
      {inGroups.length
        ? inGroups.map((g, i) => renderGroup(g, `in-${i}`, true))
        : <p className={styles.meta}>No direct ancestry documented.</p>}
      {outGroups.map((g, i) => renderGroup(g, `out-${i}`, false))}
    </div>
  )
}
