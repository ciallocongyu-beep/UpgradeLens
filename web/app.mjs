import { catalogs, plan, labels } from '../src/index.mjs'
import { icon as i, projectIcon, waves } from './icons.mjs'
import { install } from './dialogs.mjs'

const $ = (id) => document.getElementById(id)
const read = (key) => {
  try {
    return localStorage.getItem('ul-' + key)
  } catch {
    return null
  }
}
const save = (key, val) => {
  try {
    localStorage.setItem('ul-' + key, val)
  } catch {}
}
let params, lang
let dark = read('theme') === 'dark'
let c
let result,
  files = {},
  done = new Set(),
  filter = 'all',
  open = new Set(),
  key = '',
  timer
const t = (en, zh) => (lang === 'zh' ? zh : en)
const label = (k) => t(...labels[k])
const btn = (id, glyph, text) => ($(id).innerHTML = i(glyph) + text)
const link = (href, text) =>
  '<a target="_blank" rel="noopener noreferrer" href="' + href + '">' + text + i('external', 14) + '</a>'
const fields = [$('from'), $('to')]
const local = location.protocol === 'file:'

function notice(message) {
  clearTimeout(timer)
  $('toast').textContent = message
  $('toast').hidden = false
  timer = setTimeout(() => ($('toast').hidden = true), 3200)
}
function paintTheme() {
  document.documentElement.classList.toggle('dark', dark)
  $('theme').innerHTML = i(dark ? 'sun' : 'moon', 19)
  $('theme').title = dark ? t('Light theme', '浅色模式') : t('Dark theme', '深色模式')
}
function translate() {
  document.documentElement.lang = t('en', 'zh-CN')
  const title = t('Upgrade planner', '升级规划')
  document.title = title + ' · UpgradeLens'
  document.querySelector('h1').textContent = title
  btn('guide', 'book', t('Guide', '使用指南'))
  btn('get-source', 'code', t('Source code', '下载源码'))
  $('get-source').title = t('Download the full source ZIP', '下载完整源码 ZIP')
  btn('offline', 'export', t('Offline HTML', '离线网页版'))
  $('offline').hidden = local
  btn('language', 'globe', t('中文', 'English'))
  paintTheme()
  btn('share', local ? 'copy' : 'link', local ? t('Copy plan', '复制计划') : t('Share plan', '分享计划'))
  btn('export', 'export', t('Export', '导出') + i('down', 15))
  btn('save-md', 'file', 'Markdown')
  btn('save-json', 'code', 'JSON')
  btn('print', 'print', t('Print / PDF', '打印 / PDF'))
  for (const [id, name] of [
    ['project', t('Project', '项目')],
    ['from', t('Current version', '当前版本')],
    ['to', t('Target version', '目标版本')],
  ]) {
    document.querySelector('label[for=' + id + ']').textContent = name
  }
  document.querySelector('.down').innerHTML = i('down', 17)
  $('direction').innerHTML = i('right', 20)
  for (const el of fields) {
    el.nextElementSibling.innerHTML = i('down', 17)
    el.nextElementSibling.title = t('Choose version', '选择版本')
    el.setAttribute('aria-label', el.labels[0].textContent)
    el.placeholder = t('Choose or type', '选择或输入')
  }
  btn('path-title', 'path', t('Upgrade path', '升级路径'))
  btn('check-title', 'checkList', t('Upgrade checklist', '升级清单'))
  btn('reset', 'reset', t('Reset', '重置'))
  btn('config-title', 'settings', t('Configuration check', '配置检查'))
  btn('privacy', 'lock', t('Processed locally in your browser', '仅在当前浏览器内处理'))
  btn('source-title', 'book', t('Official sources', '官方资料'))
  $('license').textContent = t('MIT License', 'MIT 许可证')
  $('close').innerHTML = i('x')
  $('close').title = t('Close', '关闭')
}
function renderPath(p) {
  const count = p.route.length - 2
  $('route').classList.toggle('long', count > 3)
  const cols = Math.ceil(p.route.length / Math.ceil(p.route.length / 6))
  $('route').style.setProperty('--columns', cols)
  $('route').innerHTML = p.route
    .map(
      (v, j) =>
        '<li class="' +
        v.role +
        ((j + 1) % cols === 0 ? ' row-end' : '') +
        '"><span class="station">' +
        (v.role === 'to' ? i('flag', 15) : '<b></b>') +
        '</span><div><strong>v' +
        v.version +
        '</strong><small>' +
        label(v.role) +
        (count > 1 && v.role === 'stop' ? ' ' + j : '') +
        '</small></div></li>',
    )
    .join('')
  $('status').className = p.blocked ? 'block' : count ? 'wait' : ''
  $('status').innerHTML = p.blocked
    ? i('stop', 15) + t('Action needed', '存在阻塞项')
    : count
      ? i('stop', 15) + t(count + ' required stop' + (count === 1 ? '' : 's'), '需中转 ' + count + ' 次')
      : i('info', 15) + t('No known stops', '未发现中转要求')
  $('route-note').innerHTML = p.blocked
    ? t('Resolve blockers before following this path.', '执行计划前，请先解决阻塞项。')
    : count
      ? t(
          'Complete each migration before moving to the next version.',
          '每一步都要等迁移完成，再进入下一版本。',
        )
      : t('Check the release notes for any additional requirements.', '继续前请核对版本说明中的其他要求。')
}
function renderList() {
  const types = ['all', ...new Set(result.items.map((x) => x.type))]
  if (!types.includes(filter)) filter = 'all'
  $('filters').innerHTML = types
    .map(
      (k) =>
        '<button data-type="' +
        k +
        '" aria-pressed="' +
        (k === filter) +
        '">' +
        (k === 'all' ? t('All', '全部') : label(k)) +
        ' <span>' +
        result.items.filter((x) => k === 'all' || k === x.type).length +
        '</span></button>',
    )
    .join('')
  $('checks').innerHTML = result.items
    .filter((x) => filter === 'all' || filter === x.type)
    .map((x) => {
      const expanded = open.has(x.id)
      return (
        '<article data-id="' +
        x.id +
        '"><div class="task"><label class="check"><input type="checkbox" aria-label="' +
        x.title +
        '" ' +
        (done.has(x.id) ? 'checked' : '') +
        '><span>' +
        i('check', 15) +
        '</span></label>' +
        '<button class="task-toggle" aria-controls="note-' +
        x.id +
        '" aria-expanded="' +
        expanded +
        '"><span class="task-title">' +
        x.title +
        '</span>' +
        '<small class="tag ' +
        x.type +
        '">' +
        label(x.type) +
        '</small>' +
        i('down', 17) +
        '</button></div>' +
        '<div class="note" id="note-' +
        x.id +
        '" ' +
        (expanded ? '' : 'hidden') +
        '><p>' +
        x.detail +
        '</p>' +
        link(x.url, t('View source', '查看依据')) +
        '</div></article>'
      )
    })
    .join('')
  progress()
}
function progress() {
  const bar = document.querySelector('progress')
  bar.max = result.items.length
  bar.value = done.size
  $('completed').textContent = t(
    done.size + ' of ' + bar.max + ' done',
    '已完成 ' + done.size + ' / ' + bar.max,
  )
  bar.setAttribute('aria-label', $('completed').textContent)
  $('reset').disabled = !done.size
  if (!result.configCount) save(key, JSON.stringify([...done]))
}
function calculate() {
  $('project-symbol').innerHTML = projectIcon(c.id)
  try {
    const p = plan({ project: c.id, from: $('from').value, to: $('to').value, lang, ...files })
    const nextKey = 'tasks-1-' + [p.project, p.from, p.to, p.reviewed, p.configCount].join('-')
    if (key !== nextKey) {
      key = nextKey
      let prior = []
      try {
        prior = JSON.parse(read(key) || '[]')
      } catch {}
      done = new Set(
        p.items.map((x) => x.id).filter((id) => !p.configCount && Array.isArray(prior) && prior.includes(id)),
      )
      filter = 'all'
      open = new Set([p.items[0].id])
    }
    result = p
    renderPath(p)
    renderList()
    $('config-text').textContent = p.configCount
      ? t(
          p.configCount + ' local file(s) checked. Findings are included in the checklist.',
          '已检查 ' + p.configCount + ' 个本地文件，结果已加入清单。',
        )
      : t(
          'Check your Compose or .env files for changes that affect this upgrade.',
          '检查 Compose 或 .env 文件中影响本次升级的配置变更。',
        )
    btn(
      'open-config',
      p.configCount ? 'settings' : 'upload',
      p.configCount ? t('Manage files', '管理文件') : t('Check local files', '检查本地文件'),
    )
    const sourceNames = {
      guide: t('Upgrade guide', '升级指南'),
      releases: t('Release history', '版本记录'),
      backup: t('Backup guide', '备份指南'),
      bridge: t('Migration requirements', '迁移要求'),
      migrate: t('Background migrations', '后台迁移'),
      req: t('System requirements', '系统要求'),
    }
    const links = ['guide', c.id === 'immich' ? 'bridge' : c.id === 'gitlab' ? 'migrate' : 'req', 'releases']
    $('sources').innerHTML = links.map((k) => link(c.links[k], sourceNames[k])).join('')
    $('reviewed').textContent = t('Rules reviewed · ', '规则核查日期 · ') + p.reviewed
    $('disclaimer').textContent = p.caveat
    $('error').hidden = true
  } catch (e) {
    result = null
    $('error').textContent = e.message
    $('error').hidden = false
  }
  for (const id of ['workspace', 'path', 'disclaimer']) $(id).hidden = !result
  for (const id of ['export', 'share']) $(id).disabled = !result
}
function selectProject(initial = false) {
  c = catalogs.find((g) => g.id === $('project').value)
  files = {}
  fields.forEach((el, j) => {
    el.value = initial && params.has(el.id) ? params.get(el.id) : c.sample[j]
  })
  if (initial && params.has('project') && !catalogs.some((g) => g.id === params.get('project')))
    $('from').value = ''
  calculate()
}
$('project').innerHTML = catalogs.map((g) => '<option value="' + g.id + '">' + g.name + '</option>').join('')
$('project').onchange = () => selectProject()
$('theme').onclick = () => {
  dark = !dark
  save('theme', dark ? 'dark' : 'light')
  paintTheme()
}
$('language').onclick = () => {
  lang = t('zh', 'en')
  save('lang', lang)
  translate()
  calculate()
}
$('waves').innerHTML = waves()
$('picker').onsubmit = (e) => {
  e.preventDefault()
  hideChoices()
  calculate()
}
$('filters').onclick = (e) => {
  const b = e.target.closest('button')
  if (!b) return
  filter = b.dataset.type
  renderList()
  $('filters').querySelector('[aria-pressed=true]').focus({ preventScroll: true })
}
$('checks').onclick = (e) => {
  const btn = e.target.closest('.task-toggle')
  if (!btn) return
  const article = btn.closest('article'),
    id = article.dataset.id
  if (open.has(id)) open.delete(id)
  else open.add(id)
  btn.setAttribute('aria-expanded', open.has(id))
  article.querySelector('.note').hidden = !open.has(id)
}
$('checks').onchange = (e) => {
  const id = e.target.closest('article').dataset.id
  if (e.target.checked) done.add(id)
  else done.delete(id)
  progress()
}
$('reset').onclick = () => {
  done.clear()
  renderList()
}
let beforePrint
window.addEventListener('beforeprint', () => {
  if (result) {
    beforePrint = filter
    filter = 'all'
    renderList()
  }
})
window.addEventListener('afterprint', () => {
  if (result && beforePrint) {
    filter = beforePrint
    renderList()
    beforePrint = null
  }
})

function hideChoices() {
  for (const field of fields) {
    field.setAttribute('aria-expanded', 'false')
    field.removeAttribute('aria-activedescendant')
    $(field.id + '-list').hidden = true
  }
}
for (const el of fields) {
  const list = $(el.id + '-list')
  let index = -1,
    options = []
  function show(search = '') {
    hideChoices()
    options = c.versions
      .slice()
      .reverse()
      .filter((v) => v.startsWith(search.replace(/^v/i, '')))
    index = -1
    if (!options.length) return
    list.innerHTML = options
      .map(
        (v, k) =>
          '<div role="option" id="' +
          el.id +
          '-o' +
          k +
          '" data-version="' +
          v +
          '" aria-selected="' +
          (v === el.value) +
          '">v' +
          v +
          (v === el.value ? i('check', 16) : '') +
          '</div>',
      )
      .join('')
    list.hidden = false
    list.scrollTop = 0
    el.setAttribute('aria-expanded', 'true')
  }
  function choose(v) {
    el.value = v
    hideChoices()
    calculate()
    el.focus()
  }
  el.onclick = () => {
    el.select()
    show()
  }
  el.oninput = () => {
    show(el.value)
    calculate()
  }
  el.onblur = hideChoices
  el.nextElementSibling.onmousedown = (e) => e.preventDefault()
  el.nextElementSibling.onclick = () => {
    if (list.hidden) {
      el.focus()
      show()
    } else hideChoices()
  }
  list.onmousedown = (e) => e.preventDefault()
  list.onclick = (e) => {
    const item = e.target.closest('[data-version]')
    if (item) choose(item.dataset.version)
  }
  el.onkeydown = (e) => {
    if (e.key === 'Escape') hideChoices()
    if (e.key === 'Enter') {
      e.preventDefault()
      if (!list.hidden && index >= 0) choose(options[index])
      else {
        hideChoices()
        calculate()
      }
      return
    }
    if (['ArrowUp', 'ArrowDown'].includes(e.key)) {
      e.preventDefault()
      if (list.hidden) show()
      index = (index + (e.key === 'ArrowDown' ? 1 : index < 0 ? 0 : -1) + options.length) % options.length
      for (const [k, row] of [...list.children].entries()) row.classList.toggle('selected', k === index)
      const row = list.children[index]
      el.setAttribute('aria-activedescendant', row.id)
      row.scrollIntoView({ block: 'nearest' })
    }
  }
}
function shareURL() {
  const url = new URL(location.href)
  url.search = ''
  url.hash = new URLSearchParams({ project: c.id, from: result.from, to: result.to, lang }).toString()
  return url.href
}
install({
  $,
  t,
  notice,
  local,
  shareURL,
  get: () => ({ result, files, done }),
  set: (newFiles) => {
    files = newFiles
    key = ''
    calculate()
  },
})
function loadRoute() {
  params = new URLSearchParams(location.hash.slice(1))
  document.body.classList.toggle('embed', params.get('embed') === '1')
  lang = params.get('lang') || read('lang') || (navigator.language.startsWith('zh') ? 'zh' : 'en')
  if (lang !== 'zh') lang = 'en'
  const project = catalogs.find((g) => g.id === params.get('project')) ?? catalogs[0]
  $('project').value = project.id
  if ($('modal').open) $('modal').close()
  hideChoices()
  translate()
  selectProject(true)
}
window.addEventListener('hashchange', loadRoute)
loadRoute()
