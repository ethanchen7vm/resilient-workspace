import { test } from 'node:test'
import assert from 'node:assert/strict'
import { openService } from './service.mjs'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
test('Reject invalid writes and read committed state after reopening', () => {
  const dir = mkdtempSync(join(tmpdir(), 'vm-service-'))
  const path = join(dir, 'test.sqlite')
  let s = openService(path)
  const { run } = s
  try {
    assert.equal(run({ q: 'support' }).projects.length, 1)
    assert.throws(() => run({ action: 'save', name: '  ' }), /1 to 55/)
    assert.throws(() => run({ action: 'save', name: '9'.repeat(56) }))
    assert.equal(run({ action: 'save', name: '  North studio ' }).name, 'North studio')
    s.close()
    s = openService(path)
    assert.equal(s.run({}).name, 'North studio')
  } finally {
    s.close()
    rmSync(dir, { recursive: true, force: true })
  }
})
