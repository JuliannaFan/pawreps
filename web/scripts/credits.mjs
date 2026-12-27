// Run from any directory after npm ci. Build in memory and preserve upstream notices.
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { build } from 'vite'

process.chdir(fileURLToPath(new URL('..', import.meta.url)))
const read = (path) => readFileSync(path, 'utf8')
const json = (path) => JSON.parse(read(path))
const { packages } = json('package-lock.json')
const { dependencies, devDependencies } = json('package.json')
const destination = 'public/licenses.txt'
const existing = existsSync(destination) ? read(destination) : ''
const table = new Map()
const allows = new Set([
  'MIT',
  'Apache-2.0',
  'BSD-3-Clause',
  'BSD-2-Clause',
  '0BSD',
  'ISC',
  'OFL-1.1',
])
const source = (name, version) =>
  'https://www.npmjs.com/package/' + name + '/v/' + version

// These extra files are omitted from the corresponding npm tarballs. Retain the verified
// sections of the prior licenses file for offline regeneration after an ordinary checkout.
const extras = {
  'ort-mit': [
    'microsoft/onnxruntime/v1.22.0/LICENSE',
    '2f07c72751aed99790b8a4869cf2311df85a860b22ded05fa22803587a48922c',
  ],
  'ort-third': [
    'microsoft/onnxruntime/v1.22.0/ThirdPartyNotices.txt',
    'e9e90971a8e75a9a8ac0c6412e29c1202d079998389915aa485f46c816c3b4cc',
  ],
  'mediapipe-license': [
    'google-ai-edge/mediapipe/v0.10.22/LICENSE',
    '8707eef0533987efc5b155d64761eeb6e20793f50b9bd1a68dad1cf4719d0ed8',
  ],
  qr: [
    'zpao/qrcode.react/v4.2.0/src/third-party/qrcodegen/LICENSE',
    'ba5a977288ff7463c51ea0cc5bf5a34372707985655c1ccc054f2a0caa3d9bff',
  ],
}
function verify(body, sha) {
  return body && createHash('sha256').update(body).digest('hex') === sha
}
async function supplement(key) {
  const [path, hash] = extras[key]
  const link = 'https://raw.githubusercontent.com/' + path
  const start = '----- BEGIN ' + key + ' -----\n'
  const end = '\n----- END ' + key + ' -----'
  let body = existing.split(start)[1]?.split(end)[0]
  if (!verify(body, hash)) {
    const res = await fetch(link, { signal: AbortSignal.timeout(30000) })
    if (!res.ok) throw Error('Failed to read ' + link)
    body = await res.text()
    if (!verify(body, hash))
      throw Error('Review changed license text at ' + link)
  }
  return link + '\n' + start + body + end
}
for (const [name, expected] of Object.entries({
  '@mediapipe/tasks-vision': '0.10.22-rc.20250304',
  'onnxruntime-common': '1.22.0',
  'onnxruntime-web': '1.22.0',
  'qrcode.react': '4.2.0',
  'guid-typescript': '1.0.9',
})) {
  if (packages['node_modules/' + name]?.version !== expected)
    throw Error('Review supplemental notices for ' + name + ' after upgrading.')
}
const runtime = Object.entries(packages).filter(
  ([key, meta]) => key && !meta.dev,
)
for (const [folder, meta] of runtime) {
  const { name, version, license } = json(folder + '/package.json')
  if (version !== meta.version || !license || !allows.has(license))
    throw Error('Review ' + folder)
  const label = name + '@' + version
  const files = readdirSync(folder)
    .filter((s) =>
      /^(?:licen[cs]e|notice|copyrightnotice|copying|thirdpartynoticetext)(?:\..+)?$/i.test(
        s,
      ),
    )
    .sort()
  let body = files.map((f) => read(folder + '/' + f).trimEnd()).join('\n\n')
  if (name === '@mediapipe/tasks-vision') {
    const headers = [
      ...new Set(read(folder + '/vision.d.ts').match(/Copyright [^\n\r]+/g)),
    ]
    body = headers.join('\n') + '\n\n' + (await supplement('mediapipe-license'))
  }
  if (name === 'onnxruntime-common' || name === 'onnxruntime-web') {
    body =
      'Copyright (c) Microsoft Corporation. All rights reserved.\n\n' +
      (await supplement('ort-mit'))
  }
  if (name === 'qrcode.react') {
    body +=
      '\n\nBundled QR Code generator by Project Nayuki\n' +
      (await supplement('qr'))
  }
  if (name === 'guid-typescript') {
    // No separate copyright file in this release. Preserve the exact author field.
    const isc = read('node_modules/canvas-confetti/LICENSE')
    if (!isc.includes('Permission to use')) throw Error('ISC template changed')
    body =
      'ISC License\n\nPackage author: ' +
      json(folder + '/package.json').author +
      '\nNo separate copyright notice in the npm release. Standard ISC terms follow.\n\n' +
      isc.slice(isc.indexOf('Permission to use')).trimEnd()
  }
  if (!body || body.length < 200) throw Error('Missing notice for ' + label)
  if (!table.has(body)) table.set(body, [])
  table.get(body).push(label + '  [' + license + ']  ' + source(name, version))
}
// Include notices for CSS and helper code produced by the build tools.
table.set(read('node_modules/tailwindcss/LICENSE').trimEnd(), [
  'Tailwind CSS · generated CSS',
])
table.set(
  read('node_modules/vite/LICENSE.md')
    .split('\n## ')[0]
    .split('\n# Licenses')[0]
    .trimEnd(),
  ['Vite · module loading helpers'],
)
const rule = '\n\n' + '='.repeat(78) + '\n\n'
const text =
  [
    'PawReps | Browser dependency notices\n\n' +
      'The following notices cover the npm runtime dependency graph, including unused\n' +
      'peer and optional code. Identical licenses are grouped with all package names.\n' +
      'Project notices may cover additional upstream build variants. The site uses\n' +
      'the ONNX Runtime Web WASM build. See pose/NOTICE.txt for motion code credits.',
    ...Array.from(table, ([body, names]) => names.join('\n') + '\n\n' + body),
    'ONNX Runtime v1.22.0 | upstream third-party notices for all variants\n\n' +
      (await supplement('ort-third')),
  ].join(rule) + '\n'

// Split each compressed Vite chunk according to Rollup's rendered module lengths.
// This is an estimate of attribution, not a byte-exact marginal removal experiment.
const result = await build({
  build: { write: false, reportCompressedSize: false },
  logLevel: 'error',
})
const gzip = (value) => gzipSync(value, { level: 9 }).length
const getName = (id) =>
  id
    .replaceAll('\\', '/')
    .split('node_modules/')
    .slice(1)
    .at(-1)
    ?.match(/^((?:@[^/]+\/)?[^/?]+)/)?.[1]
const byName = new Map()
const add = (name, bytes) => byName.set(name, (byName.get(name) || 0) + bytes)
let bundledJS = 0,
  bundledCSS = 0
for (const output of result.output) {
  if (output.type === 'chunk') {
    const size = gzip(output.code)
    bundledJS += size
    const modules = Object.entries(output.modules)
    const aggregate = modules.reduce(
      (n, [, entry]) => n + entry.renderedLength,
      0,
    )
    for (const [id, entry] of modules) {
      const name = getName(id)
      if (name && entry.renderedLength > 0)
        add(name, (size * entry.renderedLength) / aggregate)
    }
  } else {
    const name = getName(output.originalFileNames?.[0] ?? '')
    if (name) add(name, gzip(output.source))
    if (output.fileName.endsWith('.css')) bundledCSS += gzip(output.source)
  }
}
const mpDir = 'node_modules/@mediapipe/tasks-vision/wasm'
const branch = (nosimd) =>
  readdirSync(mpDir)
    .filter((s) => s.includes('nosimd') === nosimd && /\.(js|wasm)$/.test(s))
    .reduce((n, s) => n + gzip(readFileSync(mpDir + '/' + s)), 0)
const simd = branch(false),
  baseline = branch(true)
if (!simd || !baseline) throw Error('Check MediaPipe runtime layout')
add('@mediapipe/tasks-vision', simd)
const direct = Object.keys(dependencies).sort()
const dev = Object.keys(devDependencies).sort()
const pkgRow = (name, meta, isDev = false) => {
  const cost = isDev ? 0 : Math.round(byName.get(name) || 0)
  return (
    '| [' +
    name +
    '](' +
    source(name, meta.version) +
    ') | ' +
    meta.version +
    ' | ' +
    meta.license +
    ' | ' +
    cost +
    ' |'
  )
}
const header = [
  '| Package | Version | Declared license | Estimated gzip bytes |',
  '|---|---|---|---:|',
]
const lines = [
  '# npm dependencies and bundle estimates',
  '',
  'Regenerate after installing the locked dependencies with `npm ci` in `web/`. Run `node scripts/credits.mjs` before rebuilding the static site. It uses the installed packages and a production Vite build in memory. The [full notices](../web/public/licenses.txt) ship at `./licenses.txt`.',
  '',
  '## Runtime packages',
  '',
  'These are unmodified npm releases. Each JavaScript chunk is compressed by Node.js at gzip level 9 and apportioned by the length of tree-shaken modules before minification. Shared compression makes package values approximate. Transitive code has its own rows. The radix-ui entry can be zero because its exports resolve to individual @radix-ui packages.',
  '',
  'Emitted fonts, WASM and module loaders are measured separately and attributed to their source packages. All font subsets are counted, although a browser may load fewer. MediaPipe includes its SIMD loader and WASM (' +
    simd +
    ' bytes). A device without SIMD loads the alternate pair (' +
    baseline +
    ' bytes) instead. The pose weights, CareNeed models and site assets have separate notices.',
  '',
  'The compiled application across all routes contains ' +
    bundledJS +
    ' gzip bytes of JavaScript and ' +
    bundledCSS +
    ' gzip bytes of CSS. This includes first-party code. Shared CSS is excluded from per-package estimates. Lazy routes defer substantial transfers. The sum of rows is unsuitable as a homepage transfer estimate.',
  '',
  ...header,
  ...direct.map((name) => pkgRow(name, packages['node_modules/' + name])),
  '',
  '## Production transitive dependencies',
  '',
  'The lockfile marks ' +
    runtime.length +
    ' package entries as production, including some type-only peers. Entries with no rendered module contribute zero estimated bytes. Each upstream package keeps its original license.',
  '',
  ...header,
  ...runtime
    .filter(
      ([folder]) =>
        !direct.includes(folder.slice('node_modules/'.length)) &&
        !dev.includes(folder.slice('node_modules/'.length)),
    )
    .map(([folder, meta]) => pkgRow(json(folder + '/package.json').name, meta)),
  '',
  '## Direct development dependencies',
  '',
  'These tools are used for checks, builds, type information and tests. They incur zero package runtime bytes. The emitted stylesheet and small Vite helpers are included in the application totals. The MPL-2.0 accessibility runner stays in the test environment.',
  '',
  ...header,
  ...dev.map((name) => pkgRow(name, packages['node_modules/' + name], true)),
  '',
  '## Supplementary credits',
  '',
  '* Both fonts retain their SIL Open Font License notices. Lucide includes the Feather MIT notice and qrcode.react includes Project Nayuki’s MIT-licensed generator.',
  '* The package metadata for [guid-typescript](https://github.com/NicolasDeveloper/guid-typescript) gives ISC and the author name nicolas. Version 1.0.9 ships no separate copyright text. The aggregate preserves the author field and the standard ISC license terms.',
  '* The following upstream files supplement the package contents. Microsoft’s combined notices cover multiple build variants, including components outside the browser build.',
  '',
  ...Object.entries(extras).map(
    ([key, [path]]) =>
      '- [' + key + '](https://raw.githubusercontent.com/' + path + ')',
  ),
  '',
]
writeFileSync(destination, text)
writeFileSync('../docs/NPM.md', lines.join('\n'))
console.log(
  'Wrote',
  runtime.length,
  'production entries,',
  dev.length,
  'dev entries and',
  Buffer.byteLength(text),
  'notice bytes.',
)
