import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');

test('monorepo workspace has web and api apps', () => {
  assert.equal(fs.existsSync(path.join(root, 'apps', 'web', 'package.json')), true);
  assert.equal(fs.existsSync(path.join(root, 'apps', 'api', 'package.json')), true);
});

test('api bootstrap defaults to 0.0.0.0 host', () => {
  const mainSource = fs.readFileSync(path.join(root, 'apps', 'api', 'src', 'main.ts'), 'utf8');
  assert.match(mainSource, /API_HOST\s*=\s*process\.env\.API_HOST\s*\?\?\s*'0\.0\.0\.0'/);
});

test('web app reads API base URL from VITE_API_BASE_URL', () => {
  const appSource = fs.readFileSync(path.join(root, 'apps', 'web', 'src', 'App.tsx'), 'utf8');
  assert.match(appSource, /VITE_API_BASE_URL/);
});
