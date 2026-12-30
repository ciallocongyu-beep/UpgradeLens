import test from 'node:test'
import assert from 'node:assert/strict'
import { plan } from '../src/index.mjs'
const check = (config, candidate, base) =>
  plan({ project: 'immich', from: '2.6.3', to: '4.0.1', config, candidate, base })
const has = (p, id) => p.items.some((i) => i.id === id)
const stack = (dir, env = '') => `services:
  db:
    image: postgres:16
    volumes:
      - ${dir}:/var/lib/postgresql/data
    environment:
      PASSWORD: example-private-password
${env}`

test('old Immich settings produce actionable version-specific findings without secrets', () => {
  const p = check(
    'DB_VECTOR_EXTENSION=pgvecto.rs\nMACHINE_LEARNING_PRELOAD__CLIP="ViT"\nOTHER_TOKEN=do-not-print',
  )
  assert.ok(has(p, 'legacy-vector'))
  assert.ok(has(p, 'old-clip'))
  assert.doesNotMatch(JSON.stringify(p), /do-not-print|ViT|OTHER_TOKEN/)
  assert.ok(!has(check('DB_VECTOR_EXTENSION=vectorchord'), 'legacy-vector'))
  assert.ok(
    has(check('services:\n  app:\n    environment: ["DB_VECTOR_EXTENSION=pgvecto.rs"]'), 'legacy-vector'),
  )
})
test('three-way mount conflicts are distinguished from an upstream edit', () => {
  const p = check(stack('/private/current'), stack('./postgres'), stack('pgdata'))
  assert.ok(has(p, 'mount-conflict'))
  assert.match(p.items.find((x) => x.id === 'mount-conflict').detail, /L5/)
  assert.doesNotMatch(JSON.stringify(p), /example-private-password|private\/current|pgdata/)
  assert.ok(has(check(stack('pgdata'), stack('./postgres'), stack('pgdata')), 'mount-changed'))
  assert.ok(!has(check(stack('pgdata'), stack('pgdata')), 'mount-changed'))
  assert.ok(has(check(stack('pgdata'), 'services: {db: {image: postgres}}'), 'mount-removed'))
})

test('three-way review points to affected YAML and env lines without disclosing keys', () => {
  const p = check('FOO=abc\n\nMAX=42', 'FOO=abc\nMAX=0', 'FOO=abc\nMAX=0')
  assert.match(p.items.find((x) => x.id === 'env-changed').detail, /L3/)
  assert.doesNotMatch(JSON.stringify(p), /MAX=42/)
  assert.ok(
    has(
      check(stack('data'), stack('data') + '\n    # kept\n  worker:\n    volumes: [cache:/cache]'),
      'mount-added',
    ),
  )
  assert.ok(
    has(
      check(
        stack('pgdata') + '\nvolumes:\n  pgdata: {}',
        stack('pgdata') + '\nvolumes:\n  pgdata: {name: new}',
      ),
      'mount-changed',
    ),
  )
})
test('normalized volume names, target identity, and unresolved configuration', () => {
  const named = (alias, name) => stack(alias) + '\nvolumes:\n  ' + alias + ':\n    name: ' + name
  assert.ok(!has(check(named('foo', 'real'), named('bar', 'real')), 'mount-changed'))
  assert.ok(has(check(named('foo', 'real'), named('foo', 'new')), 'mount-changed'))
  assert.ok(has(check(stack('${DB_DATA_LOCATION}')), 'incomplete'))
  assert.ok(has(check('services: {db: {env_file: .env}}'), 'incomplete'))
})
test('unsafe, ambiguous, mixed and excessively large inputs cannot silently pass', () => {
  for (const input of [
    'not a valid input',
    'services: [',
    'x: &x [*x]',
    'services: {}',
    'services:\n  db: {image: abc, image: xyz}',
    'a'.repeat(300000),
    'FOO=' + '图'.repeat(99000),
  ]) {
    assert.throws(() => check(input))
  }
  assert.throws(() => check(stack('./x'), 'FOO=bar'))
  assert.throws(() => check(undefined, stack('pgdata')))
  assert.throws(
    () => check('services: [private-token-123'),
    (e) => !e.message.includes('private-token-123'),
  )
})
