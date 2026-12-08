package com.tj90.unduanki.data

import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import com.tj90.unduanki.island.IslandRepository
import org.junit.After
import org.junit.Assert.*
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import java.util.UUID

@RunWith(AndroidJUnit4::class)
class IslandPersistenceTest {
    private val context = InstrumentationRegistry.getInstrumentation().targetContext
    private val name = "island-test-${UUID.randomUUID()}.db"
    private lateinit var db: GameDatabase
    private lateinit var island: IslandRepository

    @Before fun setup() { open() }
    @After fun cleanup() { db.close(); context.deleteDatabase(name) }

    private fun open() {
        db = GameDatabase(context, databaseName = name)
        island = IslandRepository(db)
    }

    @Test fun ticketSettlementPurchaseAndPlacementSurviveReopenWithoutDuplication() {
        val progress = ProgressRepository(db)
        val batch = progress.startBatch("synthetic", 3, 42, "easy")
        for (card in 1..3) {
            progress.recordPending("attempt-$card", batch, card.toLong(), 0, card.toLong(), 0, 0, "again", 50)
            progress.confirm("attempt-$card")
        }
        val ticket = db.readableDatabase.rawQuery("SELECT id FROM tickets WHERE status='earned'", null).use {
            assertTrue(it.moveToFirst()); it.getString(0)
        }
        assertNull(island.settle(ticket, 13, won = false, practice = false))
        assertNull(island.settle(ticket, 13, won = true, practice = true))
        assertEquals(0, island.snapshot().stars)
        assertEquals(IslandRepository.Settlement(reward = 23, rescued = true), island.settle(ticket, 13, won = true, practice = false))
        assertNull(island.settle(ticket, 13, won = true, practice = false))
        assertEquals(23, island.snapshot().stars)
        assertTrue(island.buy("flowers"))
        assertFalse(island.buy("flowers"))
        assertFalse(island.buy("treehouse"))
        assertTrue(island.place("flowers", 1))
        db.close()
        open()
        val restored = island.snapshot()
        assertEquals(13, restored.stars)
        assertEquals(setOf("jungle"), restored.rescued)
        assertEquals(setOf("classic", "flowers"), restored.owned)
        assertEquals(mapOf(1 to "flowers"), restored.spots())
        assertTrue(island.place("flowers", 2))
        assertTrue(island.unplace(2))
        assertEquals(setOf("classic", "flowers"), island.snapshot().owned)
        assertTrue(island.snapshot().placements.isEmpty())
        assertNull(island.settle(ticket, 13, won = true, practice = false))
        assertEquals(13, island.snapshot().stars)
    }

    @Test fun aSecondIslandAnOutfitAndTheBestScoreSurviveReopen() {
        db.writableDatabase.execSQL("UPDATE island_wallet SET stars=400")
        listOf("flowers", "lantern", "beach_ball", "palm_tree", "hammock", "treehouse").forEachIndexed { i, item ->
            assertFalse("Snowcap opened with ${i} spots filled", island.travel("snow"))
            assertTrue(island.buy(item))
            assertTrue(island.place(item, i + 1))
        }
        assertTrue(island.buy("ninja"))
        assertTrue(island.wear("ninja"))
        assertTrue(island.travel("snow"))
        assertFalse("Palm Island's decorations are not sold or placed on Snowcap", island.place("flowers", 2))
        assertTrue(island.buy("sled"))
        assertTrue(island.place("sled", 1))
        assertEquals(0, island.bestScore())
        island.recordScore(1200)
        island.recordScore(900)
        db.close()
        open()
        val restored = island.snapshot()
        assertEquals("snow", restored.current)
        assertEquals("ninja", restored.outfit)
        assertEquals(setOf("jungle", "snow"), restored.open)
        assertEquals(mapOf(1 to "sled"), restored.spots())
        assertEquals(6, restored.spots("jungle").size)
        assertEquals(400 - 150 - 30 - 30, restored.stars)
        assertEquals(1200, island.bestScore())
        // Spot 1 exists on both islands; putting one away leaves the other, and an opened island stays open.
        assertTrue(island.travel("jungle"))
        assertTrue(island.unplace(1))
        val after = island.snapshot()
        assertEquals(mapOf(1 to "sled"), after.spots("snow"))
        assertEquals(5, after.spots("jungle").size)
        assertEquals(setOf("jungle", "snow"), after.open)
        assertTrue("the flowers are still hers", "flowers" in after.owned)
    }
}
