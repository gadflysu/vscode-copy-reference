const fs = require('node:fs');

function buildVersion(base, channel, runNumber) {
  if (!/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(base)) {
    throw new Error('Invalid manifest version');
  }
  const [major, minor, patch] = base.split('.');
  const expectedChannel = Number(minor) % 2 ? 'prerelease' : 'stable';
  if (channel !== expectedChannel) throw new Error('Release channel does not match manifest');
  if (channel === 'stable') return base;
  if (patch !== '0') throw new Error('Pre-release manifest patch must be 0; CI assigns the patch');
  if (!/^[1-9]\d*$/.test(runNumber) || !Number.isSafeInteger(Number(runNumber))) {
    throw new Error('Invalid workflow run number');
  }
  return [major, minor, runNumber].join('.');
}

function buildInfo(version, commit, runNumber, runId, workflow) {
  if (!/^[0-9a-f]{40}$/.test(commit)) throw new Error('Invalid source commit SHA');
  if (!/^[1-9]\d*$/.test(runNumber) || !/^[1-9]\d*$/.test(runId) || !workflow) {
    throw new Error('Invalid workflow provenance');
  }
  return { version, commit, shortCommit: commit.slice(0, 12), runNumber, runId, workflow };
}

function stamp(channel, env) {
  const manifest = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  const lock = JSON.parse(fs.readFileSync('package-lock.json', 'utf8'));
  if (lock.version !== manifest.version || lock.packages[''].version !== manifest.version) {
    throw new Error('Manifest and lockfile version mismatch');
  }
  const version = buildVersion(manifest.version, channel, env.GITHUB_RUN_NUMBER);
  const info = buildInfo(version, env.GITHUB_SHA, env.GITHUB_RUN_NUMBER, env.GITHUB_RUN_ID, env.GITHUB_WORKFLOW);
  manifest.version = version;
  lock.version = version;
  lock.packages[''].version = version;
  fs.writeFileSync('package.json', JSON.stringify(manifest, null, 2) + '\n');
  fs.writeFileSync('package-lock.json', JSON.stringify(lock, null, 2) + '\n');
  fs.writeFileSync('build-info.json', JSON.stringify(info, null, 2) + '\n');
  console.log(JSON.stringify(info));
  fs.appendFileSync(env.GITHUB_OUTPUT, 'version=' + version + '\n');
}

module.exports = { buildVersion, buildInfo };
if (require.main === module) stamp(process.argv[2], process.env);
