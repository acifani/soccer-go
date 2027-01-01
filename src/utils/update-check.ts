import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { styleText } from 'node:util'

const CHECK_INTERVAL = 60 * 60 * 1000 // 1 hour

async function getLatestVersion(name: string): Promise<string> {
  const file = path.join(os.tmpdir(), 'update-check', `${name}-latest.json`)
  try {
    const { latest, lastUpdate } = JSON.parse(fs.readFileSync(file, 'utf8'))
    if (lastUpdate + CHECK_INTERVAL > Date.now()) return latest
  } catch {
    // There is no usable cached version, so ask the registry.
  }

  const registry = process.env.npm_registry || 'https://registry.npmjs.org/'
  const response = await fetch(`${registry.replace(/\/$/, '')}/${name}`, {
    headers: { accept: 'application/vnd.npm.install-v1+json; q=1.0, application/json; q=0.8, */*' },
    signal: AbortSignal.timeout(2000),
  })
  const spec = (await response.json()) as { 'dist-tags'?: { latest?: string } }
  const latest = spec['dist-tags']?.latest
  if (!response.ok || !latest) throw new Error('The registry did not return a version')

  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, JSON.stringify({ latest, lastUpdate: Date.now() }))
  return latest
}

export async function checkForUpdates({ name, version }: { name: string; version: string }) {
  try {
    const latest = await getLatestVersion(name)
    if (version.localeCompare(latest, 'en-US', { numeric: true }) < 0) {
      console.log(
        '\n',
        styleText('bgRed', styleText('bold', ' UPDATE ')),
        `📦 Update available for ${styleText('bold', 'soccer-go')}: ${version} → ${latest}\n`,
      )
    }
  } catch {
    // A failed update check must not affect the command.
  }
}
