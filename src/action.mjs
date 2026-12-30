import { appendFileSync } from 'node:fs'
import { plan, markdown } from './index.mjs'

const env = process.env
try {
  const p = plan({
    project: env.INPUT_PROJECT,
    from: env.INPUT_FROM,
    to: env.INPUT_TO,
    lang: env.INPUT_LANG || 'en',
  })
  const report = markdown(p)
  console.log(report)
  if (env.GITHUB_STEP_SUMMARY) appendFileSync(env.GITHUB_STEP_SUMMARY, report + '\n')
  if (env.GITHUB_OUTPUT)
    appendFileSync(
      env.GITHUB_OUTPUT,
      [
        'stops=' + (p.route.length - 2),
        'blocked=' + p.blocked,
        'path=' + p.route.map((v) => v.version).join(','),
        '',
      ].join('\n'),
    )
  if (p.blocked && env.INPUT_STRICT === 'true') process.exitCode = 1
} catch (e) {
  console.error(e.message)
  process.exitCode = 1
}
