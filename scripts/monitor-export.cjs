#!/usr/bin/env node
// Builds the C3PO admin (web, /admin): config/env.monitor.js becomes config/env.local.js for the build.
const {execSync} = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const target = path.join(root, 'config', 'env.local.js');
const backup = fs.existsSync(target) ? fs.readFileSync(target) : null;
fs.copyFileSync(path.join(root, 'config', 'env.monitor.js'), target);
try {
  execSync('npx expo export --platform web --output-dir dist --clear', {
    cwd: root,
    stdio: 'inherit',
    env: {...process.env, CI: '1', EXPO_PUBLIC_SHENLONG_EXPERIMENT: '0', EXPO_PUBLIC_MANAGER_LAYOUT: 'legacy'},
  });
} finally {
  if (backup) fs.writeFileSync(target, backup);
  else fs.unlinkSync(target);
}
