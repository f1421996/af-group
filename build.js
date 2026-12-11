#!/usr/bin/env node
// Builds index.html from the files in src/ (listed, in order, in src/manifest.json).
//
//   node build.js           write index.html
//   node build.js --check   exit 1 if index.html differs from what src/ would build
//
// index.html is what the site serves. It is plain concatenation: every part is joined with a
// newline in manifest order, nothing is minified or rewritten, so the built file is exactly the
// source. Edit the files in src/, run `node build.js`, commit both.
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const SRC = path.join(ROOT, 'src');
const OUT = path.join(ROOT, 'index.html');

const parts = JSON.parse(fs.readFileSync(path.join(SRC, 'manifest.json'), 'utf8')).parts;
const missing = parts.filter((p) => !fs.existsSync(path.join(SRC, p)));
if (missing.length) { console.error('missing source files:\n  ' + missing.join('\n  ')); process.exit(1); }

const listed = new Set(parts);
const stray = [];
(function walk(dir) {
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, f.name), rel = path.relative(SRC, full).split(path.sep).join('/');
    if (f.isDirectory()) walk(full);
    else if (rel !== 'manifest.json' && rel !== 'README.md' && !listed.has(rel)) stray.push(rel);
  }
})(SRC);
if (stray.length) { console.error('files in src/ that are not in manifest.json (they would be left out of the build):\n  ' + stray.join('\n  ')); process.exit(1); }

const built = parts.map((p) => fs.readFileSync(path.join(SRC, p), 'utf8')).join('\n');

if (process.argv.includes('--check')) {
  const current = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
  if (current !== built) { console.error('index.html is out of date: run `node build.js`'); process.exit(1); }
  console.log('index.html matches src/ (' + parts.length + ' parts, ' + Math.round(Buffer.byteLength(built) / 1024) + ' KB)');
} else {
  fs.writeFileSync(OUT, built);
  console.log('built index.html from ' + parts.length + ' parts (' + Math.round(Buffer.byteLength(built) / 1024) + ' KB)');
}
