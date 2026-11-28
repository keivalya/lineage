import type { TreeEdge, TreeNode } from '@/lib/tree/graph'
import styles from './lineage-tree.module.css'

const labels: Record<TreeEdge['relation'], [string, string]> = {
  backbone: ['Built on', 'Backbone for'],
  'built-on': ['Built on', 'Built upon by'],
  component: ['Includes', 'Component of'],
  successor: ['Successor of', 'Succeeded by'],
  variant: ['Variant of', 'Variants'],
  'inspired-by': ['Inspired by', 'Inspired'],
  other: ['Related to', 'Related to'],
}

/** Direct evidence stays visible; descendants are available without filling the panel. */
export function Relationships({ incoming, outgoing, nodes, choose }: {
  incoming: TreeEdge[]; outgoing: TreeEdge[]; nodes: Map<string, TreeNode>; choose: (id: string) => void
}) {
  const row = (edge: TreeEdge, direction: 0 | 1, i: number) => {
    const node = nodes.get(direction === 0 ? edge.from : edge.to)
    return <div className={styles.relItem} key={`${direction}-${i}`}>
      <span>{labels[edge.relation][direction]} </span>
      <button type="button" className={styles.nodeJump} onClick={() => node && choose(node.id)}>{node?.name ?? (direction === 0 ? edge.from : edge.to)}</button>
      {edge.source && <a href={edge.source} target="_blank" rel="noreferrer" className={styles.sourceLink} aria-label={`Source for ${labels[edge.relation][direction].toLowerCase()} ${node?.name ?? 'model'}`}>source</a>}
    </div>
  }
  return <div className={styles.relationships}>
    {incoming.length ? incoming.map((e, i) => row(e, 0, i)) : <p className={styles.meta}>No direct ancestry documented.</p>}
    {!!outgoing.length && <details className={styles.descendants}><summary>Related models <span>({outgoing.length})</span></summary>{outgoing.map((e, i) => row(e, 1, i))}</details>}
  </div>
}
