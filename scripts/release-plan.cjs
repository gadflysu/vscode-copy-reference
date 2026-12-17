const fs = require('node:fs');

function releasePlan(version, event, requestedVersion) {
  if (!/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(version)) {
    throw new Error('Marketplace versions must use major.minor.patch');
  }
  const channel = Number(version.split('.')[1]) % 2 ? 'prerelease' : 'stable';
  if (event === 'workflow_dispatch') {
    if (requestedVersion !== version || channel !== 'stable') {
      throw new Error('Manual stable release requires the exact even-minor manifest version');
    }
  } else if (!['push', 'ci'].includes(event)) {
    throw new Error('Unsupported release event');
  }
  return { channel, publish: event === 'workflow_dispatch' || (event === 'push' && channel === 'prerelease') };
}

module.exports = { releasePlan };

if (require.main === module) {
  const { version } = require('../package.json');
  const plan = releasePlan(version, process.argv[2], process.env.RELEASE_VERSION);
  const output = Object.entries(plan).map(([key, value]) => `${key}=${value}\n`).join('');
  fs.appendFileSync(process.env.GITHUB_OUTPUT, output);
}
