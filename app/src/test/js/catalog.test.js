// The app's own catalogue (Kotlin) against the reference rules the page is previewed and tested with.
// Run with: node --test app/src/test/js/*.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Rules = require('../../main/assets/game/hostrules.js');

const kotlin = (name) => fs.readFileSync(path.join(__dirname, '../../main/java/com/tj90/unduanki/game', name), 'utf8');

test('the app sells the same islands, decorations and outfits at the same prices', () => {
  const islands = [], outfits = [];
  let into = null;
  for (const m of kotlin('ItemCatalog.kt').matchAll(/Island\("([^"]+)", "([^"]+)"|Item\("([^"]+)", "([^"]+)", (\d+)\)|val (outfits)\b/g)) {
    if (m[1]) { into = []; islands.push({ id: m[1], label: m[2], catalog: into }); }
    else if (m[6]) into = outfits;
    else into.push({ id: m[3], label: m[4], price: +m[5] });
  }
  assert.deepEqual(islands, Rules.ISLANDS);
  assert.deepEqual(outfits, Rules.OUTFITS);
  assert.equal(+/const val SPOTS = (\d+)/.exec(kotlin('ItemCatalog.kt'))[1], Rules.SPOTS);
});

test('the app pays a won mission what the reference rules pay', () => {
  const source = kotlin('RewardService.kt');
  const flat = +/COMPLETION_STARS = (\d+)/.exec(source)[1], cap = +/MAX_COLLECTED_STARS = (\d+)/.exec(source)[1];
  assert.equal(Rules.settle(Rules.fresh(), true, 0, true).reward, flat);
  assert.equal(Rules.settle(Rules.fresh(), true, cap + 50, true).reward, flat + cap);
  assert.equal(Rules.settle(Rules.fresh(), true, cap - 1, true).reward, flat + cap - 1);
});
