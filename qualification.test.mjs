import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

// Match the complete TAP report. Only timings, the optional type field,
// paths (checked below), and Node's internal runner frames may vary.
const report = new RegExp(String.raw`^TAP version 13
# Subtest: empty input totals zero
ok 1 - empty input totals zero
  ---
  duration_ms: \d+(?:\.\d+)?
(?:  type: 'test'\n)?  \.\.\.
# Subtest: adds signed integers
ok 2 - adds signed integers
  ---
  duration_ms: \d+(?:\.\d+)?
(?:  type: 'test'\n)?  \.\.\.
# Subtest: decimal sum equals three tenths
not ok 3 - decimal sum equals three tenths
  ---
  duration_ms: \d+(?:\.\d+)?
(?:  type: 'test'\n)?  location: '([^\r\n]+)'
  failureType: 'testCodeFailure'
  error: \|-
    Expected values to be strictly equal:
    \+ actual - expected
[ ]{4}
    \+ 0\.30000000000000004
    - 0\.3
[ ]{9}\^
[ ]{4}
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected: 0\.3
  actual: 0\.30000000000000004
  operator: 'strictEqual'
  stack: \|-
    ([^\r\n]+)\n(?:    (?:async )?[\w.<>]+ \(node:internal/[\w/]+:\d+:\d+\)\n)*  \.\.\.
1\.\.3
# tests 3
# suites 0
# pass 2
# fail 1
# cancelled 0
# skipped 0
# todo 0
# duration_ms \d+(?:\.\d+)?\n(?![\s\S])`)

test('the CI command reports exactly the approved decimal assertion failure', () => {
  const env = { ...process.env, NODE_OPTIONS: '--test-reporter=tap', NO_COLOR: '1' }
  delete env.NODE_TEST_CONTEXT
  delete env.FORCE_COLOR

  const child = spawnSync(process.execPath, ['--test', 'sum.test.mjs'], {
    cwd: fileURLToPath(new URL('.', import.meta.url)),
    env,
    encoding: 'utf8',
    timeout: 10_000,
  })

  assert.ifError(child.error)
  assert.equal(child.signal, null)
  assert.equal(child.stderr, '')
  assert.equal(child.status, 1)

  const match = report.exec(child.stdout)
  assert.ok(match, `Unexpected TAP report:\n${child.stdout}`)
  const testFile = new URL('sum.test.mjs', import.meta.url)
  assert.equal(match[1], `${fileURLToPath(testFile)}:7:1`, 'test declaration location')
  assert.equal(match[2], `TestContext.<anonymous> (${testFile.href}:7:54)`, 'assertion stack frame')
})
