import fs from 'node:fs'
import path from 'node:path'
import { parseArgs } from 'node:util'

const modes = ['standard', 'trim', 'aot', 'aot-trim']
const targets = [
  'bun-linux-x64',
  'bun-linux-arm64',
  'bun-linux-x64-musl',
  'bun-linux-arm64-musl',
  'bun-darwin-x64',
  'bun-darwin-arm64',
  'bun-windows-x64',
  'bun-windows-arm64',
]
const platform = process.platform === 'win32' ? 'windows' : process.platform
const arch = process.arch === 'x64' ? 'x86_64' : 'aarch64'
const musl =
  platform === 'linux' &&
  (fs.existsSync('/etc/alpine-release') || fs.existsSync(`/lib/ld-musl-${arch}.so.1`))
const host = `bun-${platform}-${process.arch}${musl ? '-musl' : ''}`

// Dynamic property lookups in dependencies make Bun retain these unused subsystems.
const unused: Bun.Build.TrimFeature[] = [
  'interpreter',
  'jit',
  'webassembly',
  'bundler',
  'image',
  'sqlite',
  'sql',
  'inspector',
  'profiler',
  'test',
  'native-code',
]

const bundle = {
  entrypoints: ['./src/index.ts'],
  minify: true,
  plugins: [
    {
      name: 'cfonts',
      setup(build) {
        // cfonts normally resolves the font filename at runtime.
        build.onLoad({ filter: /cfonts[\\/]lib[\\/]GetFont\.js$/ }, () => ({
          loader: 'js',
          contents: `const fonts = { block: require('../fonts/block.json'), tiny: require('../fonts/tiny.json') }
                     exports.GetFont = font => fonts[font]`,
        }))
      },
    },
  ],
} satisfies Bun.BuildConfig

export async function buildPackage(outdir = 'dist') {
  const { outputs } = await Bun.build({ ...bundle, target: 'node', format: 'cjs' })
  const file = path.resolve(outdir, 'soccer-go.cjs')
  await Bun.write(file, outputs[0])
  return file
}

type Options = { target?: string; mode?: string; locales?: string; outdir?: string }

export async function buildStandalone({
  target = host,
  mode = target === host ? 'aot-trim' : 'trim',
  locales,
  outdir = 'dist',
}: Options) {
  if (!targets.includes(target)) throw new Error(`Unsupported target: ${target}`)
  if (!modes.includes(mode)) throw new Error(`Unsupported mode: ${mode}`)
  const aot = mode.startsWith('aot')
  const trim = mode.endsWith('trim')
  if (aot && target !== host) throw new Error(`AOT requires the host target ${host}`)
  if (locales && !trim) throw new Error('--locales requires a trim mode')

  const ext = target.includes('windows') ? '.exe' : ''
  const outfile = path.resolve(outdir, `soccer-go-${target.slice(4)}${ext}`)
  const result = await Bun.build({
    ...bundle,
    target: 'bun',
    compile: {
      target: target as Bun.Build.CompileTarget,
      outfile,
      autoloadDotenv: false,
      autoloadBunfig: false,
      autoloadTsconfig: false,
      autoloadPackageJson: false,
      ...(aot && { aot, functionSource: false }),
      trim: trim && {
        locales: locales?.split(',').map((s) => s.trim()),
        remove: aot ? unused : [],
      },
    },
  })
  for (const log of result.logs) {
    if (log.level === 'warning' || log.level === 'error') throw log
  }
  return { outfile, bytes: Bun.file(outfile).size }
}

if (import.meta.main) {
  const { values } = parseArgs({
    options: {
      help: { type: 'boolean', short: 'h' },
      npm: { type: 'boolean' },
      target: { type: 'string' },
      mode: { type: 'string' },
      locales: { type: 'string' },
      outdir: { type: 'string' },
    },
  })
  if (values.help) {
    console.log(`bun run build [--npm] [--target T] [--mode M] [--locales en,de] [--outdir dist]
Targets: ${targets.join(', ')} (default: ${host})
Modes: ${modes.join(', ')} (default: aot-trim on host, trim elsewhere)`)
  } else if (values.npm) {
    console.log(await buildPackage(values.outdir))
  } else {
    const { outfile, bytes } = await buildStandalone(values)
    console.log(`${outfile} (${(bytes / 1024 ** 2).toFixed(1)} MiB)`)
  }
}
