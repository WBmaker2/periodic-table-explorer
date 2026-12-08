import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const isFile = (path) => statSync(new URL(path, root)).isFile();

test('매니페스트에 설치 가능한 앱 정보가 있다', () => {
  const manifest = JSON.parse(read('manifest.webmanifest'));

  assert.equal(manifest.lang, 'ko');
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.start_url, './');
  assert.equal(manifest.scope, './');
  assert.ok(manifest.name && manifest.short_name && manifest.description);
  assert.match(manifest.theme_color, /^#[0-9a-f]{6}$/i);
  assert.match(manifest.background_color, /^#[0-9a-f]{6}$/i);
});

test('192·512·마스커블 아이콘이 존재하고 크기가 맞다', () => {
  const manifest = JSON.parse(read('manifest.webmanifest'));
  const sizes = manifest.icons.map((icon) => icon.sizes);
  assert.ok(sizes.includes('192x192'));
  assert.ok(sizes.includes('512x512'));
  assert.ok(manifest.icons.some((icon) => icon.purpose === 'maskable'));

  for (const icon of manifest.icons) {
    assert.ok(isFile(icon.src), icon.src);
    const buffer = readFileSync(new URL(icon.src, root));
    assert.equal(buffer.toString('ascii', 1, 4), 'PNG', icon.src);
    const [width, height] = icon.sizes.split('x').map(Number);
    assert.equal(buffer.readUInt32BE(16), width, `${icon.src} width`);
    assert.equal(buffer.readUInt32BE(20), height, `${icon.src} height`);
  }
});

test('서비스 워커가 앱의 모든 자산을 미리 캐시한다', () => {
  const source = read('service-worker.js');
  const block = source.match(/const ASSETS = \[([\s\S]*?)\];/)?.[1];
  assert.ok(block, 'ASSETS 목록');

  const assets = [...block.matchAll(/'([^']+)'/g)]
    .map((match) => match[1].replace(/^\.\//, ''))
    .filter(Boolean);

  assert.equal(new Set(assets).size, assets.length, '중복 자산');

  const required = [
    'index.html',
    'styles.css',
    'manifest.webmanifest',
    ...readdirSync(new URL('js/', root)).filter((file) => file.endsWith('.js')).map((file) => `js/${file}`),
    ...readdirSync(new URL('data/', root)).filter((file) => file.endsWith('.js')).map((file) => `data/${file}`),
    ...readdirSync(new URL('icons/', root)).filter((file) => file.endsWith('.png')).map((file) => `icons/${file}`)
  ];

  for (const file of required) {
    assert.ok(assets.includes(file), `${file}이(가) 캐시 목록에 없음`);
  }
});

test('서비스 워커가 업데이트 메시지를 처리하고 배너가 있다', () => {
  const sw = read('service-worker.js');
  assert.match(sw, /SKIP_WAITING/);
  assert.match(sw, /self\.skipWaiting\(\)/);
  assert.doesNotMatch(sw, /\.then\(\(\) => self\.skipWaiting\(\)\)/);

  const html = read('index.html');
  assert.match(html, /id="update-banner"/);
  assert.match(html, /id="update-apply"/);
  assert.match(html, /id="update-dismiss"/);

  assert.match(read('js/app.js'), /registration\.waiting\.postMessage/);
});

test('index.html이 매니페스트를 연결하고 app.js가 서비스 워커를 등록한다', () => {
  const html = read('index.html');
  assert.match(html, /rel="manifest" href="manifest\.webmanifest"/);
  assert.match(html, /rel="apple-touch-icon"/);
  assert.match(read('js/app.js'), /serviceWorker\.register\('\.\/service-worker\.js'\)/);
});
