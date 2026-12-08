// Island save rules. Run with: node --test app/src/test/js/*.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const Rules = require('../../main/assets/game/hostrules.js');

const rich = (stars = 1000) => Object.assign(Rules.fresh(), { stars });
// Buys and places every decoration of the island she is on, one per spot.
const fill = (save) => Rules.view(save).catalog.forEach((item, i) => {
  assert.equal(Rules.buy(save, item.id), true);
  assert.equal(Rules.place(save, item.id, i + 1), true);
});

test('a fresh save is one open island, no stars, and the starter outfit', () => {
  const state = Rules.view(Rules.fresh());
  assert.equal(state.stars, 0);
  assert.equal(state.rescued, false);
  assert.deepEqual(state.placements, {});
  assert.equal(state.catalog.length, Rules.SPOTS);
  assert.equal(state.current, 'jungle');
  assert.deepEqual(state.islands.map((i) => [i.id, i.unlocked, i.placed, i.spots]), [['jungle', true, 0, 6], ['snow', false, 0, 6]]);
  assert.equal(state.outfit, 'classic');
  assert.ok(state.owned.includes('classic'));
});

test('every island can be filled, and no saved id is used twice', () => {
  const ids = Rules.OUTFITS.map((o) => o.id);
  for (const island of Rules.ISLANDS) {
    assert.equal(island.catalog.length, Rules.SPOTS, island.id);
    ids.push(...island.catalog.map((c) => c.id));
  }
  assert.equal(new Set(ids).size, ids.length);
});

test('buying takes the price once and refuses what she cannot have', () => {
  const save = rich(40);
  assert.equal(Rules.buy(save, 'palm_tree'), true);
  assert.equal(save.stars, 15);
  assert.equal(Rules.buy(save, 'palm_tree'), false, 'already owned');
  assert.equal(Rules.buy(save, 'treehouse'), false, 'too dear');
  assert.equal(Rules.buy(save, 'cabin'), false, 'sold on another island');
  assert.equal(Rules.buy(save, 'nothing'), false);
  assert.equal(save.stars, 15);
  assert.deepEqual(Rules.view(save).owned.sort(), ['classic', 'palm_tree']);
  assert.equal(Rules.buy(save, 'lantern'), true, 'the exact price is enough');
  assert.equal(save.stars, 0);
});

test('a decoration sits in one empty spot at a time', () => {
  const save = rich();
  assert.equal(Rules.place(save, 'flowers', 1), false, 'not owned');
  Rules.buy(save, 'flowers'); Rules.buy(save, 'lantern');
  assert.equal(Rules.place(save, 'flowers', 0), false);
  assert.equal(Rules.place(save, 'flowers', 7), false);
  assert.equal(Rules.place(save, 'flowers', 1.5), false);
  assert.equal(Rules.place(save, 'flowers', 2), true);
  assert.equal(Rules.place(save, 'lantern', 2), false, 'spot taken');
  assert.equal(Rules.place(save, 'flowers', 5), true, 'moves');
  assert.deepEqual(Rules.view(save).placements, { 5: 'flowers' });
  assert.equal(Rules.unplace(save, 2), false);
  assert.equal(Rules.unplace(save, 5), true);
  assert.deepEqual(Rules.view(save).placements, {});
});

test('filling all six spots opens the next island, and it stays open', () => {
  const save = rich();
  const items = Rules.view(save).catalog;
  items.slice(0, 5).forEach((item, i) => { Rules.buy(save, item.id); Rules.place(save, item.id, i + 1); });
  Rules.buy(save, items[5].id);
  assert.equal(Rules.view(save).islands[1].unlocked, false, 'owning all six is not enough');
  assert.equal(Rules.travel(save, 'snow'), false);
  assert.equal(Rules.place(save, items[5].id, 6), true);
  assert.equal(Rules.view(save).islands[1].unlocked, true);
  Rules.unplace(save, 6);
  assert.equal(Rules.view(save).islands[1].unlocked, true);
  assert.equal(Rules.travel(save, 'snow'), true);
  assert.equal(Rules.travel(save, 'nowhere'), false);
});

test('a save whose island was already full opens the next one when it is read', () => {
  // As the app's save looks the day a second island arrives: six spots filled, nothing about other islands.
  const full = () => {
    const save = rich();
    save.placements = { jungle: { 1: 'flowers', 2: 'lantern', 3: 'beach_ball', 4: 'palm_tree', 5: 'hammock', 6: 'treehouse' } };
    save.owned.push('flowers', 'lantern', 'beach_ball', 'palm_tree', 'hammock', 'treehouse');
    return save;
  };
  const state = Rules.view(full());
  assert.deepEqual(state.islands.map((i) => [i.id, i.unlocked, i.placed]), [['jungle', true, 6], ['snow', true, 0]]);
  assert.equal(Rules.travel(full(), 'snow'), true, 'without being read first');
  const five = full();
  delete five.placements.jungle[6];
  assert.equal(Rules.view(five).islands[1].unlocked, false);
  assert.equal(Rules.travel(five, 'snow'), false);
});

test('each island keeps its own shop, spots and rescue', () => {
  const save = rich();
  fill(save);
  assert.deepEqual(Rules.settle(save, true, 4, true), { settled: true, reward: 14, rescued: true });
  Rules.travel(save, 'snow');
  let state = Rules.view(save);
  assert.equal(state.current, 'snow');
  assert.equal(state.rescued, false, 'the fox is still lost');
  assert.deepEqual(state.placements, {});
  assert.ok(state.catalog.some((c) => c.id === 'cabin'));
  assert.equal(Rules.buy(save, 'flowers'), false, 'already owned, and not sold here');
  assert.equal(Rules.place(save, 'flowers', 1), false, 'belongs to the other island');
  Rules.buy(save, 'sled'); Rules.buy(save, 'cabin'); Rules.place(save, 'sled', 3); Rules.place(save, 'cabin', 1);
  assert.equal(Rules.unplace(save, 1), true, 'puts the cabin away, not the flowers in the same spot of the other island');
  assert.deepEqual(Rules.view(save).placements, { 3: 'sled' });
  assert.deepEqual(Rules.settle(save, true, 0, true), { settled: true, reward: 10, rescued: true });
  assert.deepEqual(Rules.settle(save, true, 0, true), { settled: true, reward: 10, rescued: false });
  Rules.travel(save, 'jungle');
  state = Rules.view(save);
  assert.equal(Object.keys(state.placements).length, 6);
  assert.deepEqual(state.islands.map((i) => [i.placed, i.rescued]), [[6, true], [1, true]]);
});

test('only a won mission pays, and picked-up stars count up to twenty', () => {
  const save = Rules.fresh();
  const nothing = { settled: false, reward: 0, rescued: false };
  assert.deepEqual(Rules.settle(save, false, 9, true), nothing, 'lost');
  assert.deepEqual(Rules.settle(save, true, 9, false), nothing, 'practice');
  assert.deepEqual(Rules.settle(save, true, -1, true), nothing);
  assert.deepEqual(Rules.settle(save, true, NaN, true), nothing);
  assert.equal(save.stars, 0);
  assert.deepEqual(save.rescued, []);
  assert.equal(Rules.settle(save, true, 35, true).reward, 30);
  assert.equal(save.stars, 30);
});

test('an outfit is bought once anywhere and worn only when owned', () => {
  const save = rich(50);
  assert.equal(Rules.wear(save, 'ninja'), false, 'not owned');
  assert.equal(Rules.buy(save, 'ninja'), true);
  assert.equal(save.stars, 20);
  assert.equal(Rules.view(save).outfit, 'classic', 'buying does not change clothes');
  assert.equal(Rules.wear(save, 'ninja'), true);
  assert.equal(Rules.view(save).outfit, 'ninja');
  assert.equal(save.stars, 20, 'wearing is free');
  assert.equal(Rules.buy(save, 'classic'), false, 'hers already');
  assert.equal(Rules.wear(save, 'classic'), true);
  assert.equal(Rules.wear(save, 'flowers'), false, 'not an outfit');
  assert.equal(Rules.place(save, 'ninja', 1), false, 'not a decoration');
});
