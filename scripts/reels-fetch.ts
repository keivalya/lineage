/**
 * pnpm reels:fetch — before a build, put every shown reel's served assets into public/reels/.
 * Video and posters come from the storage release named in reels/registry.json (never from git
 * history); captions come from git. Every file is checked against its sha256, and a missing or
 * mismatched asset fails the build rather than shipping a broken video.
 * Needs the GitHub CLI and GH_TOKEN (the deploy workflow passes its own token).
 */
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync } from 'node:fs'
import path from 'node:path'

type Asset = { sha256: string; bytes: number; site: string | null; release: string | null; git?: string | null }
type Registry = {
  storage: { kind: 'github-release'; repo: string; tag: string }
  reels: { reel_id: string; shown: boolean; assets: Record<string, Asset> }[]
}

const root = process.cwd()
const registryFile = path.join(root, 'reels', 'registry.json')
if (!existsSync(registryFile)) {
  console.log('reels: no registry, nothing to fetch')
  process.exit(0)
}
const registry = JSON.parse(readFileSync(registryFile, 'utf8')) as Registry
const sha = (file: string) => createHash('sha256').update(readFileSync(file)).digest('hex')
const tmp = path.join(root, '.reels-fetch')
let fetched = 0
let present = 0

for (const reel of registry.reels.filter((r) => r.shown)) {
  for (const [name, asset] of Object.entries(reel.assets)) {
    if (!asset.site) continue
    const target = path.join(root, 'public', asset.site)
    if (existsSync(target) && sha(target) === asset.sha256) {
      present++
      continue
    }
    mkdirSync(path.dirname(target), { recursive: true })
    if (asset.release) {
      rmSync(tmp, { recursive: true, force: true })
      mkdirSync(tmp)
      const { repo, tag } = registry.storage
      execFileSync('gh', ['release', 'download', tag, '--repo', repo, '--pattern', asset.release, '--dir', tmp], { stdio: 'inherit' })
      renameSync(path.join(tmp, asset.release), target)
    } else if (asset.git) {
      copyFileSync(path.join(root, asset.git), target)
    } else {
      throw new Error(`reel ${reel.reel_id}: ${name} has neither a release asset nor a git path`)
    }
    if (sha(target) !== asset.sha256) throw new Error(`reel ${reel.reel_id}: ${name} does not match its sha256`)
    fetched++
  }
}
rmSync(tmp, { recursive: true, force: true })
console.log(`reels: ${fetched} assets fetched, ${present} already present`)
