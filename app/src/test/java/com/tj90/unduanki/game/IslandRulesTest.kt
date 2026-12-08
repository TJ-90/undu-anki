package com.tj90.unduanki.game

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertSame
import org.junit.Assert.assertTrue
import org.junit.Test

/** The same cases as the page's `hostrules.test.js`, so the app and the browser preview keep one set of rules. */
class IslandRulesTest {
    private val rich = IslandSave(stars = 1000)

    /** A move that must be allowed. */
    private fun IslandSave.then(move: (IslandSave) -> IslandSave?): IslandSave = checkNotNull(move(this)) { "The move was refused" }

    /** Buys and places every decoration of the island she is on, one per spot. */
    private fun fill(save: IslandSave): IslandSave = ItemCatalog.island(save.current)!!.decorations.foldIndexed(save) { i, s, item ->
        s.then { IslandRules.buy(it, item.id) }.then { IslandRules.place(it, item.id, i + 1) }
    }

    @Test fun aFreshSaveIsOneOpenIslandNoStarsAndTheStarterOutfit() {
        val save = IslandSave()
        assertEquals(0, save.stars)
        assertEquals(setOf("jungle"), save.open)
        assertEquals("jungle", save.current)
        assertEquals("classic", save.outfit)
        assertEquals(setOf("classic"), save.owned)
        assertTrue(save.rescued.isEmpty() && save.placements.isEmpty())
        assertSame(save, IslandRules.opened(save))
    }

    @Test fun everyIslandCanBeFilledAndNoSavedIdIsUsedTwice() {
        val ids = ItemCatalog.outfits.map { it.id } + ItemCatalog.islands.flatMap { island -> island.decorations.map { it.id } }
        assertEquals(ids.size, ids.toSet().size)
        ItemCatalog.islands.forEach { assertEquals(it.id, ItemCatalog.SPOTS, it.decorations.size) }
        assertEquals(0, ItemCatalog.outfits.first().price)
    }

    @Test fun buyingTakesThePriceOnceAndRefusesWhatSheCannotHave() {
        var save = IslandSave(stars = 40).then { IslandRules.buy(it, "palm_tree") }
        assertEquals(15, save.stars)
        assertNull("already owned", IslandRules.buy(save, "palm_tree"))
        assertNull("too dear", IslandRules.buy(save, "treehouse"))
        assertNull("sold on another island", IslandRules.buy(save, "cabin"))
        assertNull(IslandRules.buy(save, "nothing"))
        save = save.then { IslandRules.buy(it, "lantern") }   // the exact price is enough
        assertEquals(0, save.stars)
        assertEquals(setOf("classic", "palm_tree", "lantern"), save.owned)
    }

    @Test fun aDecorationSitsInOneEmptySpotAtATime() {
        assertNull("not owned", IslandRules.place(rich, "flowers", 1))
        var save = rich.then { IslandRules.buy(it, "flowers") }.then { IslandRules.buy(it, "lantern") }
        assertNull(IslandRules.place(save, "flowers", 0))
        assertNull(IslandRules.place(save, "flowers", 7))
        save = save.then { IslandRules.place(it, "flowers", 2) }
        assertNull("spot taken", IslandRules.place(save, "lantern", 2))
        save = save.then { IslandRules.place(it, "flowers", 5) }   // moves
        assertEquals(mapOf(5 to "flowers"), save.spots())
        assertNull(IslandRules.unplace(save, 2))
        save = save.then { IslandRules.unplace(it, 5) }
        assertTrue(save.placements.isEmpty())
    }

    @Test fun fillingAllSixSpotsOpensTheNextIslandAndItStaysOpen() {
        val items = ItemCatalog.islands.first().decorations
        var save = items.take(5).foldIndexed(rich) { i, s, item ->
            s.then { IslandRules.buy(it, item.id) }.then { IslandRules.place(it, item.id, i + 1) }
        }
        save = save.then { IslandRules.buy(it, items[5].id) }
        assertEquals("owning all six is not enough", setOf("jungle"), IslandRules.opened(save).open)
        assertNull(IslandRules.travel(save, "snow"))
        save = save.then { IslandRules.place(it, items[5].id, 6) }
        assertEquals(setOf("jungle", "snow"), save.open)
        save = save.then { IslandRules.unplace(it, 6) }
        assertEquals(setOf("jungle", "snow"), IslandRules.opened(save).open)
        assertEquals("snow", save.then { IslandRules.travel(it, "snow") }.current)
        assertNull(IslandRules.travel(save, "nowhere"))
    }

    @Test fun aSaveWhoseIslandWasAlreadyFullOpensTheNextOneWhenItIsRead() {
        // As a save looks the day a second island arrives: six spots filled, only the first island open.
        val items = ItemCatalog.islands.first().decorations.map { it.id }
        val full = rich.copy(owned = rich.owned + items, placements = mapOf("jungle" to items.withIndex().associate { (i, id) -> i + 1 to id }))
        assertEquals(setOf("jungle", "snow"), IslandRules.opened(full).open)
        assertEquals("without being read first", "snow", IslandRules.travel(full, "snow")?.current)
        val five = full.copy(placements = mapOf("jungle" to full.spots() - 6))
        assertSame(five, IslandRules.opened(five))
        assertNull(IslandRules.travel(five, "snow"))
    }

    @Test fun eachIslandKeepsItsOwnShopSpotsAndRescue() {
        var save = IslandRules.settle(fill(rich), 14)
        assertEquals(1000 - 150 + 14, save.stars)
        assertEquals(setOf("jungle"), save.rescued)
        save = save.then { IslandRules.travel(it, "snow") }
        assertTrue(save.spots().isEmpty())
        assertFalse("the fox is still lost", save.current in save.rescued)
        assertNull("already owned, and not sold here", IslandRules.buy(save, "flowers"))
        assertNull("belongs to the other island", IslandRules.place(save, "flowers", 1))
        save = save.then { IslandRules.buy(it, "sled") }.then { IslandRules.buy(it, "cabin") }
            .then { IslandRules.place(it, "sled", 3) }.then { IslandRules.place(it, "cabin", 1) }
            .then { IslandRules.unplace(it, 1) }   // puts the cabin away, not the flowers in the same spot of the other island
        assertEquals(mapOf(3 to "sled"), save.spots())
        assertEquals(ItemCatalog.SPOTS, save.spots("jungle").size)
        save = IslandRules.settle(save, 10)
        assertEquals(setOf("jungle", "snow"), save.rescued)
        assertEquals(save.rescued, IslandRules.settle(save, 10).rescued)
        assertEquals("jungle", save.then { IslandRules.travel(it, "jungle") }.current)
    }

    @Test fun anOutfitIsBoughtOnceAnywhereAndWornOnlyWhenOwned() {
        assertNull("not owned", IslandRules.wear(IslandSave(stars = 50), "ninja"))
        var save = IslandSave(stars = 50).then { IslandRules.buy(it, "ninja") }
        assertEquals(20, save.stars)
        assertEquals("buying does not change clothes", "classic", save.outfit)
        save = save.then { IslandRules.wear(it, "ninja") }
        assertEquals("ninja", save.outfit)
        assertEquals("wearing is free", 20, save.stars)
        assertNull("hers already", IslandRules.buy(save, "classic"))
        assertEquals("classic", save.then { IslandRules.wear(it, "classic") }.outfit)
        assertNull("not an outfit", IslandRules.wear(save, "flowers"))
        assertNull("not a decoration", IslandRules.place(save, "ninja", 1))
    }
}
