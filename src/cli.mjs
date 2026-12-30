import { readFileSync, statSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { catalogs, plan, markdown } from './index.mjs'

const help = [
  'UpgradeLens · Offline upgrade planner',
  '  upgradelens list',
  '  upgradelens <project> <current> <target> [--lang en|zh] [--json]',
  '              [--config current.yml [--candidate new.yml [--base old.yml]]]',
  '  upgradelens immich 1.131.0 1.137.0',
  'Use "-" once to read a configuration from stdin. Use matching Compose or .env files.',
  'Exit codes: 0 plan generated, 1 invalid input, 2 blocker reported.',
].join('\n')
try {
  const string = { type: 'string' }
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      lang: string,
      config: string,
      candidate: string,
      base: string,
      json: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    },
  })
  const [project, from, to] = positionals
  if (values.help || (!project && process.argv.length === 2)) console.log(help)
  else if (project === 'list' && positionals.length === 1) {
    for (const c of catalogs)
      console.log(c.id.padEnd(14), c.versions[0], '–', c.versions.at(-1), '  ', c.reviewed)
  } else {
    if (positionals.length !== 3 || !['zh', 'en'].includes(values.lang ?? 'en')) throw new Error(help)
    let stdin = false
    for (const key of ['config', 'candidate', 'base']) {
      const f = values[key]
      if (f === undefined) continue
      try {
        if (f === '-') {
          if (stdin) throw new Error()
          stdin = true
        } else {
          const st = statSync(f)
          if (!st.isFile() || st.size > 262144) throw new Error()
        }
        values[key] = readFileSync(f === '-' ? 0 : f, 'utf8')
        if (Buffer.byteLength(values[key]) > 262144) throw new Error()
      } catch {
        throw new Error('Cannot read --' + key + '. Use one local UTF-8 file up to 256 KiB or stdin once.')
      }
    }
    const p = plan({ project, from, to, ...values })
    console.log(values.json ? JSON.stringify(p, null, 2) : markdown(p))
    if (p.blocked) process.exitCode = 2
  }
} catch (e) {
  console.error(e.code?.startsWith('ERR_PARSE_ARGS') ? help : e.message)
  process.exitCode = 1
}
