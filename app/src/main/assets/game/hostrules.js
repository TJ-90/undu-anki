// What a host must keep for the islands: what things cost, what is owned, worn and placed, and which islands
// are open. The Android app is the real host. This copy of the rules runs the browser preview, the demo and
// the tests, and is the reference for the app's own save.
(function (root) {
  'use strict';
  var SPOTS = 6, COMPLETION_STARS = 10, MAX_COLLECTED_STARS = 20;

  function items(rows) { return rows.map(function (r) { return { id: r[0], label: r[1], price: r[2] }; }); }
  function find(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function has(list, id) { return list.indexOf(id) >= 0; }

  // Ids are saved, so they never change.
  var ISLANDS = [
    { id: 'jungle', label: 'Palm Island', catalog: items([['flowers', 'Flowers', 10], ['lantern', 'Lantern', 15], ['beach_ball', 'Beach ball', 20],
      ['palm_tree', 'Palm tree', 25], ['hammock', 'Hammock', 30], ['treehouse', 'Treehouse', 50]]) },
    { id: 'snow', label: 'Snowcap Island', catalog: items([['snowman', 'Snowman', 20], ['crystals', 'Ice crystals', 25], ['sled', 'Sled', 30],
      ['campfire', 'Campfire', 35], ['light_tree', 'Light tree', 45], ['cabin', 'Log cabin', 70]]) }
  ];
  // The first outfit is hers from the start.
  var OUTFITS = items([['classic', 'Trail Runner', 0], ['sunset', 'Sunset Sprinter', 15], ['ranger', 'Forest Ranger', 20], ['scout', 'Snow Scout', 25],
    ['ninja', 'Night Ninja', 30], ['pilot', 'Star Pilot', 40], ['champion', 'Gold Champion', 60]]);

  function fresh() {
    var placements = {};
    ISLANDS.forEach(function (i) { placements[i.id] = {}; });
    return { stars: 0, owned: [OUTFITS[0].id], placements: placements, unlocked: [ISLANDS[0].id], rescued: [], current: ISLANDS[0].id, outfit: OUTFITS[0].id };
  }

  // A save written before an island existed has no spots for it yet.
  function spots(save, id) { return save.placements[id] || (save.placements[id] = {}); }

  // An island opens once every spot on the one before it has been filled, and then stays open, even if a
  // decoration is put away later. This runs on every read as well as on every placement, so a save whose
  // island was already full before the next one existed opens it too.
  function open(save) {
    for (var i = 1; i < ISLANDS.length; i++) {
      var before = ISLANDS[i - 1].id, next = ISLANDS[i].id;
      if (has(save.unlocked, before) && Object.keys(spots(save, before)).length === SPOTS && !has(save.unlocked, next)) save.unlocked.push(next);
    }
  }

  // What Host.islandState() answers. The first five fields describe the island she is on, as they always have.
  function view(save) {
    open(save);
    var here = find(ISLANDS, save.current);
    return {
      stars: save.stars, rescued: has(save.rescued, here.id), owned: save.owned.slice(), placements: spots(save, here.id), catalog: here.catalog,
      current: here.id, outfit: save.outfit, outfits: OUTFITS,
      islands: ISLANDS.map(function (i) {
        return { id: i.id, label: i.label, unlocked: has(save.unlocked, i.id), rescued: has(save.rescued, i.id), placed: Object.keys(spots(save, i.id)).length, spots: SPOTS };
      })
    };
  }

  // Decorations are sold on their own island; outfits anywhere.
  function buy(save, id) {
    var item = find(find(ISLANDS, save.current).catalog, id) || find(OUTFITS, id);
    if (!item || has(save.owned, id) || save.stars < item.price) return false;
    save.stars -= item.price; save.owned.push(id);
    return true;
  }

  function place(save, id, slot) {
    var here = find(ISLANDS, save.current), placed = spots(save, here.id);
    if (!find(here.catalog, id) || !has(save.owned, id) || slot !== Math.floor(slot) || slot < 1 || slot > SPOTS || placed[slot]) return false;
    Object.keys(placed).forEach(function (s) { if (placed[s] === id) delete placed[s]; });
    placed[slot] = id;
    open(save);
    return true;
  }

  function unplace(save, slot) {
    var placed = spots(save, save.current);
    if (!placed[slot]) return false;
    delete placed[slot];
    return true;
  }

  function travel(save, id) {
    open(save);
    if (!find(ISLANDS, id) || !has(save.unlocked, id)) return false;
    save.current = id;
    return true;
  }

  function wear(save, id) {
    if (!find(OUTFITS, id) || !has(save.owned, id)) return false;
    save.outfit = id;
    return true;
  }

  // Only a won mission pays. The first win on an island rescues the animal lost there.
  function settle(save, won, stars, mission) {
    if (!won || !mission || !(stars >= 0)) return { settled: false, reward: 0, rescued: false };
    var reward = COMPLETION_STARS + Math.min(MAX_COLLECTED_STARS, stars), first = !has(save.rescued, save.current);
    save.stars += reward;
    if (first) save.rescued.push(save.current);
    return { settled: true, reward: reward, rescued: first };
  }

  var api = { SPOTS: SPOTS, ISLANDS: ISLANDS, OUTFITS: OUTFITS, fresh: fresh, view: view, buy: buy, place: place, unplace: unplace, travel: travel, wear: wear, settle: settle };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.HostRules = api;
})(this);
