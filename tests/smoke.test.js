import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('index.html has the required document skeleton', () => {
  assert.match(html, /<!doctype html>/i);
  assert.match(html, /<html lang="ko">/);
  assert.match(html, /name="viewport"/);
  assert.match(html, /class="skip-link"/);
  assert.match(html, /<header/);
  assert.match(html, /<main id="explore-screen"/);
  assert.match(html, /<footer/);
  assert.match(html, /id="periodic-table"[^>]*role="grid"/);
  assert.match(html, /id="updates-dialog"/);
  assert.match(html, /type="module" src="js\/app\.js"/);
});

test('stylesheet defines the base design tokens', () => {
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  for (const token of ['--color-text', '--space-4', '--radius-panel', '--font-sans']) {
    assert.match(css, new RegExp(token.replace(/[-]/g, '\\-') + ':'));
  }
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.match(css, /@keyframes btn-pulse/);
});

test('js modules are valid ES modules', async () => {
  for (const name of ['app', 'table', 'detail', 'search', 'quiz', 'storage']) {
    await assert.doesNotReject(() => import(`../js/${name}.js`), `${name}.js`);
  }
});
