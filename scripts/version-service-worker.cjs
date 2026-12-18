const { createHash } = require('node:crypto');
const { readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

const buildDir = join(__dirname, '../build');
const indexPath = join(buildDir, 'index.html');
const html = readFileSync(indexPath, 'utf8');
const revision = createHash('sha256')
  .update(html)
  .update(readFileSync(join(buildDir, 'asset-manifest.json')))
  .update(readFileSync(join(buildDir, 'sw-register.js')))
  .digest('hex')
  .slice(0, 16);

const workerPath = join(buildDir, 'service-worker.js');
const worker = readFileSync(workerPath, 'utf8');
writeFileSync(indexPath, html.replace('sw-register.js?v=dev', `sw-register.js?v=${revision}`));
// A different build must change the worker script so browsers install the update.
writeFileSync(workerPath, `// Build ${revision}\n${worker}`);
