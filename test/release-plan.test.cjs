const { test } = require('node:test');
const assert = require('node:assert/strict');
const { releasePlan } = require('../scripts/release-plan.cjs');

test('odd minor versions publish automatically', () => {
  assert.deepEqual(releasePlan('1.3.0', 'push'), { channel: 'prerelease', publish: true });
});
test('even minor versions never publish on push', () => {
  assert.deepEqual(releasePlan('1.4.0', 'push'), { channel: 'stable', publish: false });
});
test('stable publication requires explicit matching version', () => {
  assert.deepEqual(releasePlan('1.4.0', 'workflow_dispatch', '1.4.0'), { channel: 'stable', publish: true });
  assert.throws(() => releasePlan('1.4.0', 'workflow_dispatch', '1.4.1'));
  assert.throws(() => releasePlan('1.3.0', 'workflow_dispatch', '1.3.0'));
});
test('CI selects the package channel without publishing', () => {
  assert.deepEqual(releasePlan('1.3.0', 'ci'), { channel: 'prerelease', publish: false });
  assert.deepEqual(releasePlan('1.4.0', 'ci'), { channel: 'stable', publish: false });
});
test('invalid Marketplace version and unsupported events are rejected', () => {
  assert.throws(() => releasePlan('1.3.0-beta.1', 'push'));
  assert.throws(() => releasePlan('1.4.0', 'pull_request'));
});
