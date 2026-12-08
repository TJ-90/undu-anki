// The page must be able to draw everything the host can sell. Run with: node --test app/src/test/js/*.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const Rules = require('../../main/assets/game/hostrules.js');

// The page scripts are plain browser globals, so they are loaded the way a page loads them.
const game = path.join(__dirname, '../../main/assets/game');
const page = vm.createContext({});
for (const file of ['gl.js', 'models.js', 'actors.js', 'runner.js', 'island.js']) {
  vm.runInContext(fs.readFileSync(path.join(game, file), 'utf8'), page, { filename: file });
}
const { Models, Actors, Runner, Island } = vm.runInContext('({ Models: Models, Actors: Actors, Runner: Runner, Island: Island })', page);
const renderer = { mesh: (builder) => builder.data.length / 9 };   // a mesh is stood in for by its vertex count
const exact = { mesh: (builder) => Array.from(builder.data).join() };   // or by every vertex, where colours matter

test('every island has its own world, look, animal and decorations', () => {
  for (const island of Rules.ISLANDS) {
    const world = Models.world(island.id);
    assert.equal(world.id, island.id, 'no world for ' + island.id);
    assert.ok(Runner.WORLDS.includes(island.id), 'no run look for ' + island.id);
    assert.ok(Island.WORLDS.includes(island.id), 'no island look for ' + island.id);
    assert.equal(typeof Actors[world.animal], 'function', 'no actor for ' + world.animal);
    const meshes = Models.build(renderer, island.id);
    for (const item of island.catalog) {
      assert.ok(meshes['deco_' + item.id] > 0, 'no model for ' + item.id);
      assert.equal(world.fit[item.id].length, 2, 'no fit for ' + item.id);
    }
  }
});

test('every outfit has its own look', () => {
  const seen = new Set();
  for (const outfit of Rules.OUTFITS) {
    assert.ok(Models.OUTFITS.includes(outfit.id), 'no outfit ' + outfit.id);
    const kit = Models.kit(exact, outfit.id);
    assert.deepEqual(Object.keys(kit).sort(), ['arm', 'head', 'leg', 'torso']);
    seen.add(kit.head + kit.torso);
  }
  assert.equal(seen.size, Rules.OUTFITS.length, 'two outfits look the same');
});

test('an island or outfit this page does not know falls back to the first one', () => {
  assert.equal(Models.world('atlantis').id, Rules.ISLANDS[0].id);
  assert.equal(Models.world(undefined).id, Rules.ISLANDS[0].id);
  assert.deepEqual(Models.kit(exact, 'tuxedo'), Models.kit(exact, Rules.OUTFITS[0].id));
  assert.deepEqual(Models.build(renderer, 'atlantis'), Models.build(renderer, Rules.ISLANDS[0].id));
});
