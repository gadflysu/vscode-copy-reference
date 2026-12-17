const { test } = require('node:test');
const assert = require('node:assert/strict');
const { buildVersion, buildInfo } = require('../scripts/stamp-build.cjs');

test('new runs get increasing pre-release patch numbers', () => {
  assert.equal(buildVersion('1.3.0', 'prerelease', '5'), '1.3.5');
  assert.equal(buildVersion('1.3.0', 'prerelease', '6'), '1.3.6');
});
test('reruns of the same run are idempotent', () => {
  assert.equal(buildVersion('1.3.0', 'prerelease', '5'), buildVersion('1.3.0', 'prerelease', '5'));
});
test('stable versions are not changed by workflow counters', () => {
  assert.equal(buildVersion('1.4.2', 'stable', '99'), '1.4.2');
});
test('rejects invalid versions, counters, channel and nonzero pre-release base patch', () => {
  for (const run of ['0', '-1', '01', 'abc', '9007199254740992']) {
    assert.throws(() => buildVersion('1.3.0', 'prerelease', run));
  }
  assert.throws(() => buildVersion('1.3.0-beta', 'prerelease', '1'));
  assert.throws(() => buildVersion('1.3.1', 'prerelease', '1'));
  assert.throws(() => buildVersion('1.4.0', 'prerelease', '1'));
  assert.throws(() => buildVersion('1.3.0', 'stable', '1'));
});
test('records full and short source hashes and rejects invalid provenance', () => {
  const sha = '0123456789abcdef0123456789abcdef01234567';
  assert.deepEqual(buildInfo('1.3.5', sha, '5', '12345', 'Publish'), {
    version: '1.3.5', commit: sha, shortCommit: '0123456789ab', runNumber: '5', runId: '12345', workflow: 'Publish'
  });
  assert.throws(() => buildInfo('1.3.5', 'abcd', '5', '12345', 'Publish'));
});
