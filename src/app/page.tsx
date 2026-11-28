import { getSite } from '@/lib/site-data'
import styles from './home.module.css'
import { LineageTree } from '@/components/field/LineageTree'
import { buildTreeGraph } from '@/lib/tree/graph'

export default function Home() {
  const site = getSite()
  return (
    <div className={styles.page}>
      <h1 className={styles.h1}>Robotics models and their foundations.</h1>
      <p className={styles.coverage}>{site.models.length} robot models · {site.foundations.length} named foundations</p>
      <LineageTree graph={buildTreeGraph(site.models, site.sources, site.foundations)} />
    </div>
  )
}
