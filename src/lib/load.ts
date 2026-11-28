/** Node-only: reads every data file. Used by scripts and tests; Next pages get data through generated modules. */
import { existsSync } from 'node:fs'
import { readdir } from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { ENTITY_DIRS, emptyRaw, type RawCatalog, type RawEntry } from './catalog'

async function importDefault(abs: string, root: string): Promise<RawEntry> {
  const mod = (await import(pathToFileURL(abs).href)) as { default?: unknown }
  return { file: path.relative(path.dirname(root), abs), data: mod.default }
}

async function tsFiles(dir: string): Promise<string[]> {
  if (!existsSync(dir)) return []
  const names = await readdir(dir)
  return names
    .filter((n) => n.endsWith('.ts') && !n.startsWith('_') && !n.endsWith('.d.ts'))
    .sort()
    .map((n) => path.join(dir, n))
}

export async function loadRawCatalog(root = path.resolve('data')): Promise<RawCatalog> {
  const raw = emptyRaw()
  for (const kind of ENTITY_DIRS) {
    const files = await tsFiles(path.join(root, kind))
    raw.entities[kind] = await Promise.all(files.map((f) => importDefault(f, root)))
  }
  const single = async (name: string) => {
    const abs = path.join(root, name)
    return existsSync(abs) ? importDefault(abs, root) : null
  }
  raw.lanes = await single('lanes.ts')
  raw.capabilities = await single('capabilities.ts')
  raw.changelog = await Promise.all((await tsFiles(path.join(root, 'changelog'))).map((f) => importDefault(f, root)))
  return raw
}
