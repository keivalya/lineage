import { getSite } from '@/lib/site-data'
import styles from './home.module.css'
import { LineageTree } from '@/components/field/LineageTree'
import { buildTreeGraph } from '@/lib/tree/graph'
import { getReels } from '@/lib/reels'

export default function Home() {
  const site = getSite()
  const graph = buildTreeGraph(site.models, site.sources, site.foundations)
  const reels = getReels()
  for (const node of graph.nodes) {
    const reel = reels.get(node.id)
    if (reel && node.href) node.reel = `${node.href}#reel`
  }
  return (
    <div className={styles.page}>
      <h1 className={styles.h1}>robot learning timeline</h1>
      <LineageTree graph={graph} />
    </div>
  )
}
