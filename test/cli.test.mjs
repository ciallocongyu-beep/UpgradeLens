import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'

test('standalone ES module imports in a fresh process and parses YAML', () => {
  const source = [
    "import { plan } from './dist/index.mjs'",
    "const p=plan({project:'immich',from:'2.6.3',to:'3.0.0',config:'services: {db: {image: tensorchord/pgvecto-rs}}'})",
    "console.log(p.items.some(x=>x.id==='legacy-vector'))",
  ].join('\n')
  const run = spawnSync(process.execPath, ['--input-type=module', '-e', source], { encoding: 'utf8' })
  assert.equal(
    run.status,
    0,
    run.stderr.split('\n').find((s) => s.startsWith('Error:')),
  )
  assert.equal(run.stdout.trim(), 'true')
})

const exec = (args, opts = {}) =>
  spawnSync(process.execPath, ['dist/cli.cjs', ...args], { encoding: 'utf8', ...opts })
test('standalone CLI documents usage, lists projects, and exports JSON', () => {
  assert.match(exec(['--help']).stdout, /--candidate/)
  assert.match(exec(['list']).stdout, /nextcloud/)
  const out = exec(['immich', 'v1.131.0', '1.137.0', '--json'])
  assert.equal(out.status, 0)
  assert.equal(JSON.parse(out.stdout).route[1].version, '1.132.3')
})
test('the CLI returns different status for invalid input and a blocked upgrade', () => {
  assert.equal(exec(['gitlab', '19.6.4', '18.5.7']).status, 1)
  assert.equal(exec(['immich', '1.131.0', '1.137.0', '--typo']).status, 1)
  const check = exec(['immich', '2.6.3', '3.0.0', '--config', '-', '--lang', 'zh'], {
    input: 'DB_VECTOR_EXTENSION=pgvecto.rs\nPRIVATE=hidden-marker',
  })
  assert.equal(check.status, 2)
  assert.match(check.stdout, /阻塞/)
  assert.doesNotMatch(check.stdout, /hidden-marker/)
})
test('Action generates a summary and exposes stable outputs', async () => {
  const fs = await import('node:fs')
  const os = await import('node:os')
  const path = await import('node:path')
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'upgradelens-'))
  const summary = path.join(dir, 'summary'),
    output = path.join(dir, 'output')
  const r = spawnSync(process.execPath, ['dist/action.cjs'], {
    env: {
      ...process.env,
      INPUT_PROJECT: 'immich',
      INPUT_FROM: '1.131.0',
      INPUT_TO: '1.137.0',
      GITHUB_OUTPUT: output,
      GITHUB_STEP_SUMMARY: summary,
    },
  })
  assert.equal(r.status, 0)
  assert.match(fs.readFileSync(summary, 'utf8'), /1\.132\.3/)
  assert.match(fs.readFileSync(output, 'utf8'), /stops=1/)
  fs.rmSync(dir, { recursive: true })
})
