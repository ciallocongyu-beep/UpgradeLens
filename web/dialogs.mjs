import { markdown, plan } from '../src/index.mjs'
import { icon as i } from './icons.mjs'

export function install({ $, t, notice, local, shareURL, get, set }) {
  const modal = $('modal'),
    body = $('dialog-body')
  let cycle = 0
  function show(title, html) {
    $('dialog-title').textContent = title
    body.innerHTML = html
    modal.showModal()
    modal.scrollTop = 0
  }
  $('close').onclick = () => modal.close()
  modal.onclose = () => {
    cycle++
    body.replaceChildren()
  }
  modal.onclick = (e) => {
    const r = modal.getBoundingClientRect()
    if (
      e.target === modal &&
      (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
    )
      modal.close()
  }
  function menu(open) {
    $('menu').hidden = !open
    $('export').setAttribute('aria-expanded', open)
  }
  $('export').onclick = () => menu($('menu').hidden)
  document.addEventListener('click', (e) => {
    if (!e.target.closest('#export')) menu(false)
  })
  document.addEventListener('focusin', (e) => {
    if (!e.target.closest('.export-box')) menu(false)
  })
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('menu').hidden) {
      menu(false)
      $('export').focus()
    }
  })
  async function copy(text, status) {
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      const box = document.createElement('textarea')
      box.value = text
      box.style.position = 'fixed'
      box.style.top = '0'
      document.body.append(box)
      box.select()
      const ok = document.execCommand('copy')
      box.remove()
      if (!ok) {
        show(t('Copy manually', '手动复制'), '<textarea id="manual" readonly></textarea>')
        $('manual').value = text
        $('manual').select()
        return
      }
    }
    notice(status)
  }
  $('share').onclick = () => {
    const { result, done } = get()
    if (local) copy(markdown(result, [...done]), t('Plan copied', '已复制升级计划'))
    else
      copy(shareURL(), t('Link copied. Files and progress stay private.', '链接已复制，不含配置与勾选进度。'))
  }
  function download(json) {
    const { result, done } = get()
    const text = json
      ? JSON.stringify({ ...result, completed: [...done] }, null, 2)
      : markdown(result, [...done])
    const a = document.createElement('a')
    a.href = URL.createObjectURL(
      new Blob([text], { type: json ? 'application/json' : 'text/markdown;charset=utf-8' }),
    )
    a.download =
      'upgradelens-' + result.project + '-' + result.from + '-to-' + result.to + (json ? '.json' : '.md')
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 30000)
  }
  $('save-md').onclick = () => download(false)
  $('save-json').onclick = () => download(true)
  $('get-source').onclick = () => {
    const a = document.createElement('a')
    const bytes = Uint8Array.from(atob($('source-data').textContent.trim()), (c) => c.charCodeAt(0))
    a.href = URL.createObjectURL(new Blob([bytes], { type: 'application/zip' }))
    a.download = 'UpgradeLens-source.zip'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 30000)
  }
  $('offline').onclick = () => {
    const a = document.createElement('a')
    a.href = location.href.split('#')[0]
    a.download = 'UpgradeLens.html'
    a.click()
  }
  $('print').onclick = () => window.print()
  $('license').onclick = () =>
    show(
      'UpgradeLens · MIT',
      '<p>Copyright © 2026 UpgradeLens contributors</p><p>' +
        t(
          'Use, modify and distribute this project under the MIT license. Bundled software includes yaml (ISC) and Instrument Sans (OFL). Full license texts are in the HTML source.',
          '本项目使用 MIT 许可证。随附 yaml（ISC）与 Instrument Sans（OFL）。完整许可文本内嵌在 HTML 源码中。',
        ) +
        '</p>',
    )
  $('guide').onclick = () => {
    const p = get().result
    show(
      t('Using UpgradeLens', '使用 UpgradeLens'),
      '<h3>' +
        t('Plan a route', '选择升级路线') +
        '</h3><p>' +
        t(
          'Start with the example or select your project. Choose a listed version or enter an exact stable version such as 1.131.0. The checklist updates immediately. Verify custom builds with the project.',
          '可使用示例，也可切换项目。从列表选择，或输入 1.131.0 这样的三段式稳定版本号。清单会即时更新。手动输入的版本请向上游核实。',
        ) +
        '</p><h3>' +
        t('Check each step', '逐步核对') +
        '</h3><p>' +
        t(
          'Open a task for its official source. Complete intermediate stops in order and review every intervening release. A blocker needs investigation even if checked. This tool never changes your deployment.',
          '展开任务即可查看官方依据。按顺序完成中转并核查途经版本说明。勾选阻塞项不会消除风险。工具不会修改部署。',
        ) +
        '</p><h3>' +
        t('Inspect local files', '检查本地配置') +
        '</h3><p>' +
        t(
          'Load a Compose file or .env. Add the proposed file to compare them. Include the original template to spot local overrides. Review effective mounts and environment changes yourself. No values are exported.',
          '选择 Compose 或 .env 文件。添加拟用配置可对比差异，再添加旧版官方模板可发现本地改动。请自行核实生效的挂载和环境变量。导出内容不含配置值。',
        ) +
        '</p><p>' +
        t(
          'Only theme, language and checklist progress without files are stored on this device. Checks with files last for this page only.',
          '仅在本机保存主题、语言和未加载文件时的清单进度。带文件的检查仅在当前页面有效。',
        ) +
        '</p><h3>' +
        t('Command line', '命令行') +
        '</h3><p>' +
        t('From the project folder with Node.js 22 or newer', '在项目目录中用 Node.js 22 或新版运行') +
        '</p><pre>node dist/cli.cjs ' +
        (p ? [p.project, p.from, p.to].join(' ') : 'immich 1.131.0 1.137.0') +
        t('', ' --lang zh') +
        '</pre>' +
        (p && !local ? '<h3>' + t('Embed this planner', '嵌入当前计划') + '</h3><pre id="embed"></pre>' : ''),
    )
    if ($('embed'))
      $('embed').textContent =
        '<iframe src="' + shareURL() + '&embed=1" title="UpgradeLens" width="100%" height="850"></iframe>'
  }

  $('open-config').onclick = () => {
    const current = get()
    const attached = current.result.configCount > 0
    const slots = [
      ['config', t('Current file', '当前配置')],
      ['candidate', t('Proposed file', '拟用的新配置')],
      ['base', t('Original upstream template', '旧版官方模板')],
    ]
    show(
      t('Check configuration', '检查配置'),
      '<p>' +
        t(
          'Choose one to three Compose files, or one to three .env files. Limit 256 KiB each. Files stay in memory.',
          '选择一至三个同类的 Compose 或 .env 文件，每个不超过 256 KiB。文件仅在内存中处理。',
        ) +
        '</p>' +
        slots
          .map(
            ([id, label], n) =>
              '<label class="file-label" for="' +
              id +
              '">' +
              label +
              (n ? '<span>' + t('Optional', '可选') + '</span>' : '') +
              '<input type="file" id="' +
              id +
              '"></label>',
          )
          .join('') +
        '<p class="hint">' +
        t(
          'Checks storage mappings, service images and environment changes. No external files, shell variables or running containers are read. Applying a new set resets progress.',
          '检查存储挂载、服务镜像和环境变量变化。不读取外部依赖文件、系统变量或运行中容器。应用新配置会重置勾选进度。',
        ) +
        '</p>' +
        '<p id="file-error" role="alert"></p><div class="actions"><button class="text" id="sample">' +
        t('Try sample files', '试用示例配置') +
        '</button>' +
        (attached ? '<button class="btn" id="clear">' + t('Remove files', '移除文件') + '</button>' : '') +
        '<button class="btn primary" id="apply-config">' +
        t('Run checks', '开始检查') +
        '</button></div>',
    )
    if (attached)
      $('clear').onclick = () => {
        set({})
        modal.close()
      }
    $('sample').onclick = () => {
      const example = (source) =>
        'services:\n  database:\n    image: postgres:16\n    volumes:\n      - ' +
        source +
        ':/var/lib/postgresql/data\n'
      set({ config: example('./local-db'), candidate: example('./postgres'), base: example('pgdata') })
      modal.close()
      notice(
        t('Sample loaded. See the storage conflict in the checklist.', '已载入示例。清单中会显示存储冲突。'),
      )
    }
    $('apply-config').onclick = async () => {
      const session = cycle
      $('apply-config').disabled = true
      try {
        const input = {}
        const selected = slots.map(([id]) => [id, $(id).files[0]])
        if (!selected[0][1]) throw new Error(t('Choose the current file first.', '请先选择当前配置。'))
        for (const [id, file] of selected) {
          if (!file) continue
          if (file.size > 262144)
            throw new Error(t('File too large. Maximum 256 KiB.', '文件过大，最多 256 KiB。'))
          input[id] = await file.text()
        }
        if (session !== cycle || !modal.open) return
        plan({
          project: current.result.project,
          from: current.result.from,
          to: current.result.to,
          lang: current.result.lang,
          ...input,
        })
        set(input)
        modal.close()
        notice(t('Configuration checked. Review the updated checklist.', '已检查配置，请核对更新后的清单。'))
      } catch (e) {
        if (session === cycle && modal.open) {
          $('file-error').textContent =
            e instanceof DOMException ? t('Could not read file.', '读取文件失败。') : e.message
          $('apply-config').disabled = false
        }
      }
    }
  }
}
