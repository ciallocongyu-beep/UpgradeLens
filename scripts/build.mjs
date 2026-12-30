import { build } from 'esbuild'
import { mkdirSync, readFileSync, writeFileSync, chmodSync } from 'node:fs'
import { catalogs, validate } from '../src/index.mjs'
import { fileURLToPath } from 'node:url'
import { zipSync } from 'fflate'
import { existsSync, readdirSync, lstatSync } from 'node:fs'
process.chdir(fileURLToPath(new URL('..', import.meta.url)))
catalogs.forEach(validate)
if (new Set(catalogs.map((c) => c.id)).size !== catalogs.length) throw new Error('Duplicate project')
mkdirSync('dist/site', { recursive: true })
const read = (name) => readFileSync(name, 'utf8').replace(/\r\n/g, '\n')
const licenses = ['LICENSE', 'node_modules/yaml/LICENSE'].map(read).join('\n')
const banner = '/*\n' + licenses + '*/'
const common = { bundle: true, minify: true, charset: 'utf8', legalComments: 'inline', target: 'es2022' }
for (const [name, format] of [
  ['cli', 'cjs'],
  ['action', 'cjs'],
  ['index', 'esm'],
]) {
  await build({
    ...common,
    // yaml's browser export uses native ESM and works in Node without a require shim.
    platform: format === 'esm' ? 'browser' : 'node',
    format,
    entryPoints: ['src/' + name + '.mjs'],
    banner: { js: (name === 'cli' ? '#!/usr/bin/env node\n' : '') + banner },
    outfile: 'dist/' + name + '.' + (format === 'esm' ? 'mjs' : 'cjs'),
  })
}
chmodSync('dist/cli.cjs', 0o755)
if (!process.argv.includes('--node-only')) {
  // A fixed list keeps private files and local build state out of the public archive.
  const entries = {}
  const names = [
    '.gitignore',
    '.gitattributes',
    'LICENSE',
    'README.md',
    'README.zh-CN.md',
    'CONTRIBUTING.md',
    'THIRD_PARTY.md',
    'SECURITY.md',
    'package.json',
    'pnpm-lock.yaml',
    'action.yml',
    'dist/cli.cjs',
    'dist/action.cjs',
    'dist/index.mjs',
  ]
  for (const dir of ['web', 'scripts', 'src', 'test', 'guides', 'docs', 'examples', '.github']) {
    if (!existsSync(dir)) continue
    for (const filename of readdirSync(dir, { recursive: true }).sort()) {
      const f = dir + '/' + filename.replaceAll('\\', '/')
      if (
        !f
          .split('/')
          .slice(1)
          .some((k) => k.startsWith('.')) &&
        /\.(?:mjs|js|html|css|md|txt|json|ya?ml|py|png|jpg)$/.test(f) &&
        lstatSync(f).isFile()
      )
        names.push(f)
    }
  }
  for (const f of names) {
    if (!existsSync(f)) continue
    entries['UpgradeLens/' + f] = [
      readFileSync(f),
      { mtime: new Date(2026, 0, 1), os: 3, attrs: (f.endsWith('cli.cjs') ? 0o100755 : 0o100644) << 16 },
    ]
  }
  const archive = Buffer.from(zipSync(entries, { level: 9 }))
  const bundle = await build({
    ...common,
    platform: 'browser',
    format: 'iife',
    entryPoints: ['web/app.mjs'],
    write: false,
  })
  const html = read('web/index.html')
    .replace('<!--bundle-->', () => archive.toString('base64'))
    .replace('<!--css-->', () => '<style>' + read('web/font.css') + '\n' + read('web/app.css') + '</style>')
    .replace(
      '<!--app-->',
      () => '<script>\n' + bundle.outputFiles[0].text.replace(/<\/script/gi, '<\\/script') + '</script>',
    )
    .replace('<!--licenses-->', () => '<!--\n' + licenses + read('web/OFL.txt') + '\n-->')
  writeFileSync('dist/site/index.html', html)
  console.log('Offline build: dist/site/index.html (' + Math.round(Buffer.byteLength(html) / 1024) + ' KiB)')
}
