import path from 'node:path'
import { parseArgs } from 'node:util'

// Dynamic property lookups in dependencies make Bun retain these unused subsystems.
const unused: Bun.Build.TrimFeature[] = [
  'interpreter',
  'webassembly',
  'bundler',
  'image',
  'inspector',
  'native-code',
]

const bundle = { entrypoints: ['./src/index.ts'], minify: true } satisfies Bun.BuildConfig

export async function buildPackage(outdir = 'dist') {
  const { outputs } = await Bun.build({ ...bundle, target: 'node', format: 'cjs' })
  const file = path.resolve(outdir, 'soccer-go.cjs')
  await Bun.write(file, outputs[0])
  return file
}

/** Builds for this machine, or without AOT compilation for another `target`. */
export async function buildStandalone(outdir = 'dist', target?: string) {
  const name = target ? target.replace('bun-', 'soccer-go-') : 'soccer-go'
  const { outputs, logs } = await Bun.build({
    ...bundle,
    target: 'bun',
    compile: {
      outfile: path.resolve(outdir, name),
      autoloadDotenv: false,
      ...(target
        ? { target: target as Bun.Build.CompileTarget, trim: true }
        : { aot: true, functionSource: false, trim: { remove: unused } }),
    },
  })
  // A warning means that something may be missing from the executable.
  for (const log of logs) {
    if (log.level === 'warning' || log.level === 'error') throw log
  }
  return outputs[0].path
}

if (import.meta.main) {
  const { values } = parseArgs({
    options: { npm: { type: 'boolean' }, target: { type: 'string' } },
  })
  const file = values.npm ? await buildPackage() : await buildStandalone('dist', values.target)
  console.log(`${file} (${(Bun.file(file).size / 1024 ** 2).toFixed(1)} MiB)`)
}
