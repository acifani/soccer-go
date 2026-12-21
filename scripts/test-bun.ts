import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const home = mkdtempSync(join(tmpdir(), 'soccer-go-'))
try {
  const tests = Bun.spawn(
    [process.execPath, 'test', '--isolate', 'lib_test/src', ...process.argv.slice(2)],
    {
      stdio: ['inherit', 'inherit', 'inherit'],
      env: {
        PATH: process.env.PATH,
        SystemRoot: process.env.SystemRoot,
        TZ: process.env.TZ,
        HOME: home,
        USERPROFILE: home,
        TMPDIR: home,
        TEMP: home,
        TMP: home,
        SOCCER_GO_TEST_SCRATCH: home,
      },
    },
  )
  process.exitCode = await tests.exited
} finally {
  rmSync(home, { recursive: true, force: true })
}
