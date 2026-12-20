import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

test('CI fails only on the deliberate decimal assertion', () => {
  // Run the CI command in a fresh test runner with stable TAP diagnostics.
  const { NODE_TEST_CONTEXT, ...env } = process.env
  env.NODE_OPTIONS = '--test-reporter=tap'
  const result = spawnSync(process.execPath, ['--test', 'sum.test.mjs'], {
    cwd: new URL('.', import.meta.url),
    env,
    encoding: 'utf8',
    timeout: 15000
  })
  assert.ifError(result.error)
  assert.equal(result.signal, null)
  assert.equal(result.status, 1, result.stderr)
  assert.equal(result.stderr, '')

  const lines = result.stdout.split(/\r?\n/)
  assert.deepEqual(lines.filter(line => /^(not )?ok /.test(line)), [
    'ok 1 - empty input totals zero',
    'ok 2 - adds signed integers',
    'not ok 3 - decimal sum equals three tenths'
  ])
  assert.ok(lines.includes('1..3'))
  for (const count of ['tests 3', 'pass 2', 'fail 1', 'skipped 0', 'cancelled 0', 'todo 0']) {
    assert.ok(lines.includes('# ' + count), count)
  }
  const start = lines.indexOf('not ok 3 - decimal sum equals three tenths')
  const end = lines.indexOf('  ...', start)
  assert.ok(end > start, 'decimal failure diagnostics are present')
  const failure = lines.slice(start + 1, end).join('\n')
  const source = new URL('sum.test.mjs', import.meta.url)
  assert.ok(failure.split('\n').includes(`  location: '${fileURLToPath(source)}:7:1'`))
  assert.match(failure, /^  failureType: 'testCodeFailure'$/m)
  assert.match(failure, /^  name: 'AssertionError'$/m)
  assert.match(failure, /^  code: 'ERR_ASSERTION'$/m)
  assert.match(failure, /^  operator: 'strictEqual'$/m)
  assert.match(failure, /^  expected: 0\.3$/m)
  assert.match(failure, /^  actual: 0\.30000000000000004$/m)
  assert.ok(failure.includes(`\n  stack: |-\n    TestContext.<anonymous> (${source.href}:7:54)\n`))
})
