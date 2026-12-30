import immich from '../guides/immich.json' with { type: 'json' }
import gitlab from '../guides/gitlab.json' with { type: 'json' }
import nextcloud from '../guides/nextcloud.json' with { type: 'json' }
import { inspect } from './config.mjs'

export const catalogs = [immich, gitlab, nextcloud]

const stable = /^(?:0|[1-9]\d{0,4})(?:\.(?:0|[1-9]\d{0,4})){2}$/
export function compare(a, b) {
  const x = a.split('.').map(Number),
    y = b.split('.').map(Number)
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]
}
const minor = (v) => v.slice(0, v.lastIndexOf('.'))
const lt = (a, b) => compare(a, b) < 0
const pair = (a) =>
  Array.isArray(a) && a.length === 2 && a.every((x) => typeof x === 'string' && x.trim().length)
export function validate(c) {
  const demand = (ok) => {
    if (!ok) throw new Error('Invalid upgrade guide: ' + c.id)
  }
  const ordered = (list) => list.every((v, i) => stable.test(v) && (!i || lt(list[i - 1], v)))
  demand(/^[a-z][a-z0-9-]+$/.test(c.id) && c.name && /^\d{4}-\d\d-\d\d$/.test(c.reviewed))
  demand(c.versions.length >= 2 && ordered(c.versions) && c.sample.length === 2 && ordered(c.sample))
  demand(
    c.sample.every((v) => c.versions.includes(v)) &&
      c.versions.every((v) => +v.split('.')[1] <= c.series[v.split('.')[0]]),
  )
  demand(
    c.links.guide &&
      c.links.releases &&
      Object.values(c.links).every((v) => new URL(v).protocol === 'https:'),
  )
  demand(ordered(c.stops.map((s) => s.version)))
  const ids = new Set()
  for (const x of [...c.stops, ...c.rules]) {
    demand(Object.hasOwn(c.links, x.link))
    for (const key of ['before', 'cross', 'target', 'atLeast']) if (key in x) demand(stable.test(x[key]))
    if (c.stops.includes(x)) {
      demand(c.versions.includes(x.version))
      if (x.cross) demand(x.before && !lt(x.version, x.before) && lt(x.version, x.cross))
    } else {
      demand(/^[a-z][a-z0-9-]+$/.test(x.id) && !ids.has(x.id))
      ids.add(x.id)
      demand(
        pair(x.title) && pair(x.detail) && ['required', 'review', 'optional', 'blocker'].includes(x.type),
      )
      if (x.flag) demand(['legacyVector', 'clip', 'oldML'].includes(x.flag))
    }
  }
}
export const labels = {
  required: ['Required', '必做'],
  review: ['Review', '待核对'],
  optional: ['Optional', '可选'],
  blocker: ['Blocked', '阻塞'],
  from: ['Current', '当前版本'],
  stop: ['Required stop', '中转版本'],
  to: ['Target', '目标版本'],
}
export function plan({ project, from, to, lang = 'en', config, candidate, base }) {
  const cn = lang === 'zh',
    t = (en, zh) => (cn ? zh : en)
  const c = catalogs.find((x) => x.id === project)
  if (!c) throw new Error(t('Unknown project.', '未知项目。'))
  const range = c.versions[0] + ' – ' + c.versions.at(-1)
  function parse(input) {
    const v = String(input ?? '')
      .trim()
      .replace(/^v/i, '')
    if (!stable.test(v))
      throw new Error(t('Use three numbers, such as ', '请输入三段式稳定版本号，例如 ') + c.sample[0])
    const [major, m] = v.split('.')
    const bound = c.stops.find((s) => minor(s.version) === minor(v) && !s.cross)
    if (
      lt(v, c.versions[0]) ||
      lt(c.versions.at(-1), v) ||
      !(+m <= c.series[major]) ||
      (bound && lt(bound.version, v))
    )
      throw new Error(
        t(
          'Outside the reviewed releases. Choose a listed version in ',
          '超出已核查的版本范围，请从列表中选择 ',
        ) + range,
      )
    return v
  }
  from = parse(from)
  to = parse(to)
  if (!lt(from, to))
    throw new Error(t('Choose a target newer than the current version.', '目标版本必须高于当前版本。'))
  const scan = inspect({ config, candidate, base, cn })
  const matches = (x) =>
    (!x.cross || (lt(from, x.cross) && !lt(to, x.cross))) &&
    (!x.before || lt(from, x.before)) &&
    (!x.target || x.target === to) &&
    (!x.atLeast || !lt(to, x.atLeast)) &&
    (!x.flag || scan.flags.has(x.flag))
  const stops = c.stops.filter((s) => matches(s) && lt(from, s.version) && lt(s.version, to))
  const route = [
    { role: 'from', version: from, url: c.links.releases },
    ...stops.map((s) => ({ role: 'stop', version: s.version, url: c.links[s.link] })),
    { role: 'to', version: to, url: c.links.releases },
  ]
  const items = c.rules.filter(matches).map((x) => ({
    id: x.id,
    type: x.type,
    title: t(...x.title),
    detail: t(...x.detail),
    url: c.links[x.link],
  }))
  const upper = c.stops.find((s) => !s.cross && minor(s.version) === minor(to) && lt(to, s.version))
  if (upper)
    items.unshift({
      id: 'patch',
      type: 'blocker',
      url: c.links.guide,
      title: t('Check the destination patch', '核对目标补丁版本'),
      detail:
        t('The reviewed patch for this series is ', '该系列已核查的补丁版本为 ') +
        upper.version +
        t(
          '. Choose this patch or verify newer releases upstream.',
          '。请改选此版本，或向上游确认是否有更新补丁。',
        ),
    })
  if (![from, to].every((v) => c.versions.includes(v)))
    items.unshift({
      id: 'custom',
      type: 'review',
      title: t('Confirm custom version numbers', '核实手动输入的版本'),
      detail: t(
        'The rules use your numbers. Check that these exact builds exist for your platform.',
        '路径按输入的版本号计算，请核实对应版本已在你的平台发布。',
      ),
      url: c.links.releases,
    })
  items.unshift(...scan.findings)
  const order = ['blocker', 'required', 'review', 'optional']
  items.sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type))
  return {
    project: c.id,
    name: c.name,
    from,
    to,
    lang,
    reviewed: c.reviewed,
    route,
    items,
    configCount: scan.count,
    blocked: items.some((x) => x.type === 'blocker'),
    guide: c.links.guide,
    caveat: t(
      'Selected migration rules only. Check all intervening release notes and patch availability before upgrading.',
      '仅覆盖已整理的迁移规则。升级前请核对途经版本的官方说明和可用补丁。',
    ),
  }
}

export function markdown(p, done = []) {
  const cn = p.lang === 'zh',
    t = (a, b) => (cn ? b : a),
    label = (k) => t(...labels[k])
  const lines = [
    '# ' + p.name + ' · ' + t('Upgrade plan', '升级计划'),
    '',
    p.route.map((v) => 'v' + v.version).join(' → '),
    '',
  ]
  if (p.blocked)
    lines.push(
      '**' +
        t('Blocked. Resolve the flagged issues before proceeding.', '存在阻塞项。请先解决标记的问题。') +
        '**',
      '',
    )
  lines.push(
    p.caveat,
    '',
    t('Rules reviewed ', '规则核查日期 ') +
      p.reviewed +
      ' · [' +
      t('Upgrade guide', '升级指南') +
      '](' +
      p.guide +
      ')',
    '',
  )
  for (const r of p.route) lines.push('- ' + label(r.role) + ' [v' + r.version + '](' + r.url + ')')
  lines.push('', '## ' + t('Checklist', '检查清单'), '')
  for (const x of p.items)
    lines.push(
      '- [' + (done.includes(x.id) ? 'x' : ' ') + '] **' + label(x.type) + ' · ' + x.title + '**  ',
      '  ' + x.detail + ' [' + t('Source', '依据') + '](' + x.url + ')',
      '',
    )
  return lines.join('\n')
}
