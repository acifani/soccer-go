import { styleText } from 'node:util'
import updateCheck from 'update-check'

let didCheckForUpdate = false

export async function checkForUpdates(manifest: Record<string, unknown>) {
  if (didCheckForUpdate) return

  try {
    const result = await updateCheck(manifest)
    if (result) {
      console.log(
        '\n',
        styleText('bgRed', styleText('bold', ' UPDATE ')),
        `📦 Update available for ${styleText('bold', 'soccer-go')}: ${manifest.version} → ${result.latest}\n`,
      )
    }
  } catch {
    // Don't do anything
  } finally {
    didCheckForUpdate = true
  }
}
