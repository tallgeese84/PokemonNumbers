const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');

test('Jonah can open Practise and Games without a grown-up', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const adventure = fs.readFileSync(path.join(root, 'adventure.js'), 'utf8');
  const worker = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  const homeChoices = html.match(/<div class="home-choices">([\s\S]*?)<\/div>/);

  assert.match(html, /id="practiceBtn" aria-controls="scr-practice"/);
  assert.ok(homeChoices, 'practice choices container should exist');
  assert.match(homeChoices[1], /id="gamesBtn"/, 'Games should remain in Practise');
  assert.doesNotMatch(adventure, /append\(\$\('gamesBtn'\)\)/, 'Games must not be moved into the Grown-ups panel');
  assert.doesNotMatch(adventure, /Grown-up choice: maths games/, 'The obsolete gated maths panel should be absent');
  // The restored home code arrived in v97.4; later releases may stamp a newer version.
  const pageV = html.match(/adventure\.js\?v=([0-9.]+)/)?.[1], cacheV = worker.match(/\.\/adventure\.js\?v=([0-9.]+)/)?.[1];
  assert.ok(pageV && Number(pageV) >= 97.4, 'the page should request the restored home code');
  assert.equal(cacheV, pageV, 'the offline cache should save the same home code the page requests');
  assert.match(worker, /const CACHE = 'pokemath-v97'/, 'existing sound and picture downloads should be reused');
});
