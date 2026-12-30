import test from 'node:test'
import assert from 'node:assert/strict'
import { plan, catalogs, markdown, validate } from '../src/index.mjs'

const run = (project, from, to, extras) => plan({ project, from, to, ...extras })
const versions = (p) => p.route.map((v) => v.version)
const has = (p, id) => p.items.some((i) => i.id === id)
const imm = (from, to, extras) => run('immich', from, to, extras)

test('a migration must actually run on the recommended Immich bridge', () => {
  const result = imm('v1.131.0', '1.137.0')
  assert.deepEqual(versions(result), ['1.131.0', '1.132.3', '1.137.0'])
  assert.equal(result.route[1].role, 'stop')
  assert.ok(result.route[1].url.includes('errors'))
  assert.ok(has(result, 'typeorm'))
  assert.ok(has(result, 'media-path'))
  assert.equal(versions(imm('1.132.0', '1.137.0')).length, 2)
  assert.equal(versions(imm('1.131.0', '1.135.0')).length, 2)
  assert.ok(has(imm('1.131.0', '1.136.0'), 'avoid-136'))
  assert.ok(!has(imm('1.137.0', '2.0.0'), 'typeorm'))
})

test('version boundaries and invalid selections fail closed', () => {
  for (const pair of [
    ['1.131.0', '1.131.0'],
    ['1.137.0', '1.131.0'],
    ['1.131.0', '2.0.0-beta'],
    ['1.x', '2.0.0'],
    ['1.99.0', '999.0.0'],
    ['1.131.0', '2.999.0'],
    ['1.131', '2.0.0'],
    ['1.131.0', '4.0.9'],
  ])
    assert.throws(() => imm(...pair))
  assert.throws(() => run('__proto__', '1.0.0', '2.0.0'))
  assert.throws(() => run('nextcloud', '29.0.0', '30.1.2'))
  assert.ok(has(imm('1.131.1', '1.137.0'), 'custom'))
})

test('each reviewed GitLab stop appears once, in order, including a patch of the current stop', () => {
  const p = run('gitlab', '17.5.1', '19.5.11')
  assert.deepEqual(versions(p), [
    '17.5.1',
    '17.5.5',
    '17.8.7',
    '17.11.7',
    '18.2.8',
    '18.5.7',
    '18.8.11',
    '18.11.15',
    '19.2.11',
    '19.5.11',
  ])
  assert.ok(has(p, 'pg19'))
  assert.deepEqual(versions(run('gitlab', '18.2.8', '18.5.7')), ['18.2.8', '18.5.7'])
  assert.ok(has(run('gitlab', '18.2.8', '18.5.0'), 'patch'))
})

test('Nextcloud patches the current major and never skips a major', () => {
  const p = run('nextcloud', '30.0.2', '35.0.4')
  assert.deepEqual(versions(p), ['30.0.2', '30.0.17', '31.0.14', '32.0.15', '33.0.12', '34.0.7', '35.0.4'])
  assert.ok(has(p, 'php35'))
  assert.ok(!has(run('nextcloud', '33.0.12', '34.0.7'), 'php35'))
  assert.ok(has(run('nextcloud', '33.0.12', '34.0.2'), 'patch'))
  assert.throws(() => run('nextcloud', '33.0.42', '35.0.4'))
})

test('bilingual exports contain evidence, selected state and no undefined text', () => {
  const p = imm('2.6.3', '4.0.1', { lang: 'zh' })
  assert.ok(has(p, 'mobile4'))
  assert.ok(has(p, 'vector'))
  assert.match(markdown(p, [p.items[0].id]), /\[x\]/)
  assert.match(markdown(p), /升级/)
  assert.match(markdown(p), /https:\/\//)
  assert.doesNotMatch(markdown(p), /undefined/)
})

test('all guide examples and every preset pair are well-formed', () => {
  assert.ok(catalogs.length >= 3)
  for (const c of catalogs) {
    validate(c)
    assert.throws(() => validate({ ...c, links: {} }))
    assert.throws(() => validate({ ...c, rules: c.rules.concat(c.rules[0]) }))
    for (let i = 0; i < c.versions.length; i++)
      for (const target of c.versions.slice(i + 1)) {
        const p = run(c.id, c.versions[i], target)
        assert.equal(p.to, target)
        assert.equal(new Set(versions(p)).size, p.route.length)
        assert.equal(new Set(p.items.map((i) => i.id)).size, p.items.length)
        assert.ok(p.items.length >= 2)
        for (const item of [...p.route, ...p.items]) assert.ok(item.url.startsWith('https://'))
      }
  }
})
