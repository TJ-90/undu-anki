package com.tj90.unduanki.game

/**
 * Everything the islands keep. [owned] holds decorations and outfits alike, [open] the islands she can sail
 * to, and [placements] each island's filled spots (an island with nothing placed has no entry).
 */
data class IslandSave(
    val stars: Int = 0,
    val owned: Set<String> = setOf(ItemCatalog.outfits.first().id),
    val placements: Map<String, Map<Int, String>> = emptyMap(),
    val open: Set<String> = setOf(ItemCatalog.islands.first().id),
    val rescued: Set<String> = emptySet(),
    val current: String = ItemCatalog.islands.first().id,
    val outfit: String = ItemCatalog.outfits.first().id
) {
    fun spots(island: String = current): Map<Int, String> = placements[island].orEmpty()
}

/**
 * Pure rules, the same as the game page's `hostrules.js`. Each move answers the save as it is afterwards, or
 * null when it is refused; the caller stores the answer in the same durable transaction.
 */
object IslandRules {
    /**
     * An island opens once every spot on the one before it has been filled, and then stays open, even if a
     * decoration is put away later. This is applied on every read as well as on every placement, so a save
     * whose island was already full before the next one existed opens it too.
     */
    fun opened(save: IslandSave): IslandSave {
        var open = save.open
        for ((before, next) in ItemCatalog.islands.zipWithNext()) {
            if (before.id in open && save.spots(before.id).size == ItemCatalog.SPOTS) open = open + next.id
        }
        return if (open == save.open) save else save.copy(open = open)
    }

    /** Decorations are sold on their own island; outfits anywhere. */
    fun buy(save: IslandSave, id: String): IslandSave? {
        val item = ItemCatalog.island(save.current)?.decorations?.find { it.id == id } ?: ItemCatalog.outfit(id) ?: return null
        if (id in save.owned || save.stars < item.price) return null
        return save.copy(stars = save.stars - item.price, owned = save.owned + id)
    }

    /** Puts an owned decoration of this island in an empty spot, moving it if it already stood somewhere. */
    fun place(save: IslandSave, id: String, slot: Int): IslandSave? {
        val here = ItemCatalog.island(save.current) ?: return null
        val spots = save.spots()
        if (here.decorations.none { it.id == id } || id !in save.owned || slot !in 1..ItemCatalog.SPOTS || slot in spots) return null
        return opened(save.withSpots(spots.filterValues { it != id } + (slot to id)))
    }

    fun unplace(save: IslandSave, slot: Int): IslandSave? {
        val spots = save.spots()
        return if (slot in spots) save.withSpots(spots - slot) else null
    }

    fun travel(save: IslandSave, id: String): IslandSave? {
        val ready = opened(save)
        return if (ItemCatalog.island(id) != null && id in ready.open) ready.copy(current = id) else null
    }

    fun wear(save: IslandSave, id: String): IslandSave? =
        if (ItemCatalog.outfit(id) != null && id in save.owned) save.copy(outfit = id) else null

    /** A won mission pays [reward] stars, and the first one on an island rescues the animal lost there. */
    fun settle(save: IslandSave, reward: Int): IslandSave = save.copy(stars = save.stars + reward, rescued = save.rescued + save.current)

    private fun IslandSave.withSpots(spots: Map<Int, String>) =
        copy(placements = if (spots.isEmpty()) placements - current else placements + (current to spots))
}
