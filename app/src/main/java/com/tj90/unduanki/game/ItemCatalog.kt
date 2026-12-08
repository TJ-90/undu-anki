package com.tj90.unduanki.game

data class Item(val id: String, val label: String, val price: Int)
data class Island(val id: String, val label: String, val decorations: List<Item>)

/**
 * What can be earned. IDs are persisted and must not change when labels or artwork change. The game page's
 * `hostrules.js` holds the same tables for the browser preview; `catalog.test.js` keeps the two equal.
 */
object ItemCatalog {
    /** Decoration spots on every island. */
    const val SPOTS = 6

    /** In the order they open. */
    val islands = listOf(
        Island("jungle", "Palm Island", listOf(
            Item("flowers", "Flowers", 10), Item("lantern", "Lantern", 15), Item("beach_ball", "Beach ball", 20),
            Item("palm_tree", "Palm tree", 25), Item("hammock", "Hammock", 30), Item("treehouse", "Treehouse", 50),
        )),
        Island("snow", "Snowcap Island", listOf(
            Item("snowman", "Snowman", 20), Item("crystals", "Ice crystals", 25), Item("sled", "Sled", 30),
            Item("campfire", "Campfire", 35), Item("light_tree", "Light tree", 45), Item("cabin", "Log cabin", 70),
        )),
    )

    /** The first outfit is hers from the start. */
    val outfits = listOf(
        Item("classic", "Trail Runner", 0), Item("sunset", "Sunset Sprinter", 15), Item("ranger", "Forest Ranger", 20),
        Item("scout", "Snow Scout", 25), Item("ninja", "Night Ninja", 30), Item("pilot", "Star Pilot", 40),
        Item("champion", "Gold Champion", 60),
    )

    fun island(id: String): Island? = islands.find { it.id == id }
    fun outfit(id: String): Item? = outfits.find { it.id == id }
}
