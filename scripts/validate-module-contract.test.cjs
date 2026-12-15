const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { modulePath, readPackageManifest, requiredPackages, validatePackageManifest } = require('./validate-module-contract.cjs');

test('package.json is the single source of exact UI module versions', () => {
  const packageManifest = readPackageManifest();
  const packages = requiredPackages(packageManifest);
  assert.deepEqual(validatePackageManifest(packageManifest), []);
  // The C3PO monitor keeps only these community packages (ControleOnline/app-monitor#11).
  assert.deepEqual([...packages].sort(), [
    '@controleonline/ui-common',
    '@controleonline/ui-config',
    '@controleonline/ui-default',
    '@controleonline/ui-layout',
    '@controleonline/ui-login',
    '@controleonline/ui-people',
    '@controleonline/ui-translate',
    '@controleonline/ui-users',
  ]);
  for (const packageName of packages) assert.match(packageManifest.dependencies[packageName], /^\d+\.\d+\.\d+$/);
});

test('production cannot silently fall back to source modules', () => {
  const root = path.resolve(__dirname, '..');
  const name = '@controleonline/ui-common';
  assert.equal(modulePath(name, 'development'), path.join(root, 'modules', 'controleonline', 'ui-common'));
  assert.equal(modulePath(name, 'production'), path.join(root, 'node_modules', '@controleonline', 'ui-common'));
});
