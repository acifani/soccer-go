import { spawn, spawnSync } from 'node:child_process'

const tsc = ['node_modules/typescript/bin/tsc', '-p', 'tsconfig.test.json', '--pretty']

if (spawnSync(process.execPath, tsc, { stdio: 'inherit' }).status !== 0) {
  process.exit(1)
}

const children = [
  spawn(process.execPath, [...tsc, '--watch', '--preserveWatchOutput'], { stdio: 'inherit' }),
  spawn(process.execPath, ['--test', '--watch', 'lib_test/src/**/*.test.js'], { stdio: 'inherit' }),
]

let stopping = false
function stop() {
  if (stopping) return
  stopping = true
  for (const child of children) child.kill()
}

for (const child of children) {
  child.on('exit', (code) => {
    process.exitCode = code ?? 1
    stop()
  })
}

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    stop()
    process.exit(0)
  })
}
