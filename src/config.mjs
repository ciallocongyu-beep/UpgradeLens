import { parseDocument, LineCounter } from 'yaml'

const doc = 'https://docs.docker.com/reference/compose-file/'
const object = (o) => o !== null && typeof o === 'object' && !Array.isArray(o)
const MAX = 256 * 1024
const invalid = () => {
  throw new Error('invalid')
}

// Only internal comparisons see values. A finding never contains a value, key, path or parser error.
function read(text) {
  if (
    typeof text !== 'string' ||
    text.length > MAX ||
    new TextEncoder().encode(text).length > MAX ||
    !text.trim() ||
    text.includes('\0')
  )
    invalid()
  const lines = text
    .split(/\r?\n/)
    .map((line, n) => ({ line, n: n + 1 }))
    .filter((x) => x.line.trim() && !x.line.trim().startsWith('#'))
  const positions = { env: new Map(), mounts: new Map(), services: new Map() }
  const env = new Map(),
    flags = new Set(),
    mounts = new Map(),
    services = new Map()
  let partial = false
  function remember(service, k, value, line) {
    if (!/^[A-Za-z_][A-Za-z0-9_.-]*$/.test(k)) invalid()
    const path = service + '\0' + k
    if (env.has(path)) invalid()
    env.set(path, value)
    positions.env.set(path, line)
    if (value == null || /\$\{|\$[A-Za-z_]/.test(String(value))) partial = true
    if (k === 'DB_VECTOR_EXTENSION' && String(value).toLowerCase().includes('pgvecto.rs'))
      flags.add('legacyVector')
    if (k === 'MACHINE_LEARNING_PRELOAD__CLIP') flags.add('clip')
    if (['IMMICH_MACHINE_LEARNING_PING_TIMEOUT', 'MACHINE_LEARNING_PRELOAD__FACIAL_RECOGNITION'].includes(k))
      flags.add('oldML')
  }
  const isEnv = lines.length && lines.every(({ line }) => /^\s*(?:export\s+)?[A-Za-z_][\w.-]*\s*=/.test(line))
  if (isEnv) {
    for (const { line, n } of lines) {
      const [, k, v] = line.match(/^\s*(?:export\s+)?([\w.-]+)\s*=(.*)$/)
      remember('', k, v.trim().replace(/^(['"])(.*)\1$/, '$2'), n)
    }
    return { kind: 'env', env, flags, mounts, services, partial, positions }
  }
  const lineCounter = new LineCounter()
  const parsed = parseDocument(text, {
    schema: 'core',
    uniqueKeys: true,
    prettyErrors: false,
    strict: true,
    lineCounter,
  })
  const lineAt = (...path) =>
    lineCounter.linePos(parsed.getIn(['services', ...path], true)?.range?.[0] ?? 0).line
  if (parsed.errors.length || parsed.warnings.length) invalid()
  const root = parsed.toJS({ maxAliasCount: 0 })
  if (!object(root?.services) || !Object.keys(root.services).length) invalid()
  if (root.include || root.secrets || root.configs || /\$\{|\$[A-Za-z_]/.test(text)) partial = true
  for (const [name, svc] of Object.entries(root.services)) {
    if (!object(svc) || !name) invalid()
    services.set(name, svc.image)
    positions.services.set(name, lineAt(name))
    if (svc.env_file || svc.extends || svc.profiles || svc.volumes_from || svc.build) partial = true
    if (String(svc.image ?? '').includes('tensorchord/pgvecto-rs')) flags.add('legacyVector')
    const variables = svc.environment ?? {}
    if (Array.isArray(variables)) {
      for (const [index, pair] of variables.entries()) {
        if (typeof pair !== 'string') invalid()
        const i = pair.indexOf('=')
        remember(
          name,
          i < 0 ? pair : pair.slice(0, i),
          i < 0 ? null : pair.slice(i + 1),
          lineAt(name, 'environment', index),
        )
      }
    } else if (object(variables)) {
      for (const [k, v] of Object.entries(variables)) {
        if (typeof v === 'object' && v !== null) invalid()
        remember(name, k, v, lineAt(name, 'environment', k))
      }
    } else invalid()
    if (svc.volumes != null && !Array.isArray(svc.volumes)) invalid()
    for (const [index, spec] of (svc.volumes ?? []).entries()) {
      let source, target, type
      if (typeof spec === 'string') {
        // A Windows drive prefix is part of the source, never a separator.
        const pieces = spec.split(':')
        const drive = /^[A-Za-z]:[\\/]/.test(spec)
        if (drive && pieces.length > 1) pieces.splice(0, 2, pieces[0] + ':' + pieces[1])
        if (pieces.length === 1) {
          partial = true
          continue
        }
        if (pieces.length > 3) {
          partial = true
          continue
        }
        ;[source, target] = pieces
        type = /^(?:[./~]|[A-Za-z]:[\\/])/.test(source) ? 'bind' : 'volume'
      } else if (object(spec)) {
        ;({ source, target, type } = spec)
        if (spec.volume?.subpath || spec.bind?.propagation) partial = true
        if (!source || !['volume', 'bind'].includes(type)) {
          partial = true
          continue
        }
      } else invalid()
      if (typeof source !== 'string' || typeof target !== 'string' || !source || !target) invalid()
      const vol = Object.hasOwn(root.volumes ?? {}, source) ? root.volumes[source] : null
      if (type === 'volume' && (vol?.driver || vol?.driver_opts)) partial = true
      const real =
        type === 'bind'
          ? source
          : (vol?.name ?? (vol?.external ? source : (root.name ?? '<project>') + '_' + source))
      const key = name + '\0' + target
      if (mounts.has(key)) invalid()
      mounts.set(key, type + '\0' + real)
      positions.mounts.set(key, lineAt(name, 'volumes', index))
    }
  }
  return { kind: 'compose', env, flags, mounts, services, partial, positions }
}

export function inspect({ config, candidate, base, cn }) {
  const findings = [],
    flags = new Set()
  const t = (en, zh) => (cn ? zh : en)
  const add = (id, type, section, title, detail) =>
    findings.push({ id, type, url: doc + section + '/', title: t(...title), detail: t(...detail) })
  const count = [config, candidate, base].filter((x) => x != null).length
  if (!count) return { count, findings, flags }
  let current, proposed, original
  try {
    current = read(config)
    if (candidate != null) proposed = read(candidate)
    if (base != null) original = read(base)
    if ((original && !proposed) || [original, proposed].some((x) => x && x.kind !== current.kind)) invalid()
  } catch {
    throw new Error(
      t(
        'Use matching Compose files or matching .env files, up to 256 KiB each. Check syntax, aliases and duplicate keys.',
        '请使用同类的 Compose 或 .env 文件，每个最多 256 KiB。请检查语法、别名和重复键。',
      ),
    )
  }
  for (const f of (proposed ?? current).flags) flags.add(f)
  if ([current, proposed, original].some((x) => x?.partial))
    add(
      'incomplete',
      'review',
      'interpolation',
      ['Verify unresolved settings', '核对未解析的设置'],
      [
        'Some values depend on variables, external files or advanced options. Inspect the effective configuration locally.',
        '部分值依赖变量、外部文件或高级选项，请在本机核实生效的配置。',
      ],
    )
  if (proposed) {
    const changes = new Map()
    const record = (name, k) => {
      if (!changes.has(name)) changes.set(name, [])
      changes.get(name).push(k)
    }
    for (const [key, old] of current.mounts) {
      if (!proposed.mounts.has(key)) record('mount-removed', key)
      else if (proposed.mounts.get(key) !== old) {
        if (
          original &&
          original.mounts.get(key) !== old &&
          original.mounts.get(key) !== proposed.mounts.get(key)
        )
          record('mount-conflict', key)
        else record('mount-changed', key)
      }
    }
    for (const k of proposed.mounts.keys()) if (!current.mounts.has(k)) record('mount-added', k)
    const conflict = changes.has('mount-conflict'),
      removed = changes.has('mount-removed'),
      changed = changes.has('mount-changed')
    if (conflict)
      add(
        'mount-conflict',
        'blocker',
        'volumes',
        ['Resolve a three-way storage conflict', '处理三方存储配置冲突'],
        [
          'Both the local and new templates changed the same mount differently. Keep the intended data source and verify the migration manually.',
          '本地与新模板对同一挂载做了不同修改。请确认要保留的数据源，手动核实迁移方案。',
        ],
      )
    if (removed)
      add(
        'mount-removed',
        'blocker',
        'volumes',
        ['A mount is missing in the new configuration', '新配置缺少原有挂载'],
        [
          'A service or its mount destination changed or disappeared. Locate the original data before switching.',
          '服务或挂载目标被改名或移除，请在切换前核实原有数据。',
        ],
      )
    if (changed)
      add(
        'mount-changed',
        'blocker',
        'volumes',
        ['Storage would point somewhere else', '存储指向发生改变'],
        [
          'The same container path points to a different source. Check that data was migrated or preserve the local mapping.',
          '同一容器路径指向了不同数据源。请核对数据迁移情况或保留本地映射。',
        ],
      )
    if (changes.has('mount-added'))
      add(
        'mount-added',
        'review',
        'volumes',
        ['Review new mount destinations', '检查新增挂载目标'],
        ['Check what the new mount will cover inside the container.', '请核实新挂载将覆盖容器内的哪些位置。'],
      )
    for (const [kind, id] of [
      ['env', 'env-changed'],
      ['services', 'service-changes'],
    ]) {
      const a = current[kind],
        b = proposed[kind]
      for (const k of new Set([...a.keys(), ...b.keys()]))
        if (a.has(k) !== b.has(k) || a.get(k) !== b.get(k)) record(id, k)
    }
    if (changes.has('env-changed')) {
      const local =
        original &&
        [...current.env].some(
          ([key, value]) => original.env.get(key) !== value && proposed.env.get(key) !== value,
        )
      add(
        'env-changed',
        'review',
        'services',
        local
          ? ['Preserve local settings', '保留本地设置']
          : ['Review environment changes', '核对环境变量变化'],
        local
          ? [
              'The proposed file would replace local overrides. Compare the affected settings before switching.',
              '新文件会覆盖本地改动。请在切换前核对这些设置。',
            ]
          : [
              'Environment keys or values differ. Review changes locally. Values are omitted from this report.',
              '环境变量名或值有变化，请在本机核对。报告不包含变量值。',
            ],
      )
    }
    if (changes.has('service-changes'))
      add(
        'service-changes',
        'review',
        'services',
        ['Review service changes', '核对服务变化'],
        [
          'The service list or image tags changed. Check the new images against your upgrade path.',
          '服务清单或镜像标签发生变化。请核对新镜像与升级路径。',
        ],
      )
    for (const item of findings) {
      const list = changes.get(item.id)
      if (!list) continue
      const group = item.id === 'env-changed' ? 'env' : item.id === 'service-changes' ? 'services' : 'mounts'
      const refs = [
        [current, t('Current', '当前')],
        [proposed, t('Proposed', '拟用')],
        [original, t('Original', '原模板')],
      ]
      for (const [doc, label] of refs) {
        if (!doc) continue
        const locs = list.map((k) => doc.positions[group].get(k)).filter(Boolean)
        if (locs.length)
          item.detail +=
            ' ' +
            label +
            ' ' +
            locs
              .slice(0, 6)
              .map((n) => 'L' + n)
              .join(', ') +
            (locs.length > 6 ? '…' : '') +
            '.'
      }
    }
  }
  return { count, findings, flags }
}
