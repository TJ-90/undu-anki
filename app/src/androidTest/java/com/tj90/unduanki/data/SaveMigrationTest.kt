package com.tj90.unduanki.data

import android.database.sqlite.SQLiteDatabase
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import com.tj90.unduanki.game.IslandSave
import com.tj90.unduanki.island.IslandRepository
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import java.util.UUID

/** Builds older saves exactly as the shipped code of that schema created them, then upgrades them in place. */
@RunWith(AndroidJUnit4::class)
class SaveMigrationTest {
    private val context = InstrumentationRegistry.getInstrumentation().targetContext
    private val name = "migration-${UUID.randomUUID()}.db"
    private val fresh = "migration-fresh-${UUID.randomUUID()}.db"

    @After fun cleanup() { context.deleteDatabase(name); context.deleteDatabase(fresh) }

    /** Schema 2 as shipped. Schema 1 differs only in [attemptColumns]. */
    private fun createOldSave(version: Int, attemptColumns: String = "note_id INTEGER NOT NULL, ord INTEGER NOT NULL, card_id INTEGER NOT NULL"): SQLiteDatabase {
        val db = SQLiteDatabase.openOrCreateDatabase(context.getDatabasePath(name), null)
        db.execSQL("CREATE TABLE batches (id TEXT PRIMARY KEY, connection_id TEXT NOT NULL, target INTEGER NOT NULL CHECK(target BETWEEN 3 AND 10), seed INTEGER NOT NULL, difficulty TEXT NOT NULL, state TEXT NOT NULL CHECK(state IN ('active','completed','abandoned'))) ")
        db.execSQL("CREATE UNIQUE INDEX one_active_batch ON batches(state) WHERE state = 'active'")
        db.execSQL("CREATE TABLE attempts (id TEXT PRIMARY KEY, batch_id TEXT REFERENCES batches(id), $attemptColumns, pre_reps INTEGER NOT NULL, pre_review_time INTEGER NOT NULL, rating TEXT NOT NULL, elapsed_ms INTEGER NOT NULL, status TEXT NOT NULL CHECK(status IN ('pending','confirmed','uncertain','abandoned'))) ")
        db.execSQL("CREATE UNIQUE INDEX one_unresolved_attempt ON attempts((1)) WHERE status IN ('pending','uncertain')")
        db.execSQL("CREATE TABLE credits (batch_id TEXT NOT NULL REFERENCES batches(id), card_id INTEGER NOT NULL, PRIMARY KEY(batch_id, card_id))")
        db.execSQL("CREATE TABLE tickets (id TEXT PRIMARY KEY, batch_id TEXT NOT NULL UNIQUE REFERENCES batches(id), seed INTEGER NOT NULL, difficulty TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('earned','settled'))) ")
        db.execSQL("CREATE UNIQUE INDEX one_earned_ticket ON tickets(status) WHERE status = 'earned'")
        db.execSQL("CREATE TABLE island_wallet (id INTEGER PRIMARY KEY CHECK(id=1), stars INTEGER NOT NULL CHECK(stars>=0), rescued INTEGER NOT NULL CHECK(rescued IN (0,1)))")
        db.execSQL("INSERT INTO island_wallet VALUES (1, 0, 0)")
        db.execSQL("CREATE TABLE island_owned (item_id TEXT PRIMARY KEY)")
        db.execSQL("CREATE TABLE island_placements (slot INTEGER PRIMARY KEY CHECK(slot BETWEEN 1 AND 6), item_id TEXT NOT NULL UNIQUE REFERENCES island_owned(item_id))")
        db.execSQL("CREATE TABLE island_receipts (ticket_id TEXT PRIMARY KEY REFERENCES tickets(id), collected INTEGER NOT NULL, reward INTEGER NOT NULL, rescue INTEGER NOT NULL)")
        db.version = version
        return db
    }

    @Test fun versionOneSaveUpgradesWithoutLosingProgressAndRoutesOldAttemptsToAParent() {
        createOldSave(1, attemptColumns = "card_id INTEGER NOT NULL").apply {
            execSQL("INSERT INTO batches VALUES ('b1','synthetic',3,42,'easy','active')")
            execSQL("INSERT INTO attempts VALUES ('old-pending','b1',7,1,10,'good',100,'pending')")
            execSQL("UPDATE island_wallet SET stars=33, rescued=1")
            close()
        }
        val helper = GameDatabase(context, databaseName = name)
        val progress = ProgressRepository(helper)
        val old = progress.unresolvedAttempts().single()
        assertEquals("old-pending", old.id)
        assertEquals(7L, old.cardId)
        assertEquals(0L, old.noteId)
        assertEquals(-1, old.ordinal)
        assertEquals(IslandSave(stars = 33, rescued = setOf("jungle")), IslandRepository(helper).snapshot())
        assertEquals(GameDatabase.VERSION, helper.readableDatabase.version)
        // An upgraded save can resolve the old attempt and record new ones with a readable reference.
        progress.abandonUnresolved("old-pending")
        progress.recordPending("new", "b1", 70, 0, 8, 0, 0, "easy", 5)
        assertEquals(70L, progress.unresolvedAttempts().single().noteId)
        helper.close()
    }

    @Test fun aOneIslandSaveKeepsEverythingAndBecomesTheFirstIsland() {
        val decorations = listOf("flowers", "lantern", "beach_ball", "palm_tree", "hammock", "treehouse")
        createOldSave(2).apply {
            execSQL("INSERT INTO batches VALUES ('b1','synthetic',3,42,'easy','completed')")
            execSQL("INSERT INTO batches VALUES ('b2','synthetic',3,43,'easy','completed')")
            execSQL("INSERT INTO tickets VALUES ('t1','b1',42,'easy','settled')")
            execSQL("INSERT INTO tickets VALUES ('t2','b2',43,'easy','earned')")
            execSQL("INSERT INTO island_receipts VALUES ('t1',13,23,1)")
            execSQL("UPDATE island_wallet SET stars=57, rescued=1")
            decorations.forEachIndexed { i, item ->
                execSQL("INSERT INTO island_owned VALUES ('$item')")
                execSQL("INSERT INTO island_placements VALUES (${i + 1}, '$item')")
            }
            close()
        }
        val helper = GameDatabase(context, databaseName = name)
        val island = IslandRepository(helper)
        // Her island was already full, so the next one is open the first time the upgraded save is read.
        assertEquals(
            IslandSave(stars = 57, owned = decorations.toSet() + "classic", placements = mapOf("jungle" to decorations.withIndex().associate { (i, item) -> i + 1 to item }),
                open = setOf("jungle", "snow"), rescued = setOf("jungle")),
            island.snapshot())
        assertEquals(0, island.bestScore())
        assertEquals(GameDatabase.VERSION, helper.readableDatabase.version)
        // The paid ticket stays paid, and the mission she had already earned can still be played and paid once.
        assertNull(island.settle("t1", 5, won = true, practice = false))
        assertEquals(IslandRepository.Settlement(reward = 15, rescued = false), island.settle("t2", 5, won = true, practice = false))
        assertEquals(72, island.snapshot().stars)
        assertTrue(island.travel("snow"))
        // An upgraded save has the same tables as one created today.
        val today = GameDatabase(context, databaseName = fresh)
        assertEquals(islandTables(today.readableDatabase), islandTables(helper.readableDatabase))
        today.close()
        helper.close()
    }

    @Test fun aHalfDecoratedIslandKeepsItsSpotsAndIsStillWaitingForItsRescue() {
        createOldSave(2).apply {
            execSQL("INSERT INTO batches VALUES ('b1','synthetic',3,42,'easy','completed')")
            execSQL("INSERT INTO tickets VALUES ('t1','b1',42,'easy','earned')")
            execSQL("UPDATE island_wallet SET stars=12")
            execSQL("INSERT INTO island_owned VALUES ('flowers'), ('lantern'), ('hammock')")
            execSQL("INSERT INTO island_placements VALUES (2, 'lantern'), (5, 'flowers')")
            close()
        }
        val helper = GameDatabase(context, databaseName = name)
        val island = IslandRepository(helper)
        assertEquals(
            IslandSave(stars = 12, owned = setOf("flowers", "lantern", "hammock", "classic"), placements = mapOf("jungle" to mapOf(2 to "lantern", 5 to "flowers"))),
            island.snapshot())
        // The second island stays shut until this one is full, and her first win is still the rescue.
        assertFalse(island.travel("snow"))
        assertEquals(IslandRepository.Settlement(reward = 15, rescued = true), island.settle("t1", 5, won = true, practice = false))
        assertEquals(setOf("jungle"), island.snapshot().rescued)
        helper.close()
    }

    /** Each island table's definition, without the quoting and spacing SQLite adds when it renames a table. */
    private fun islandTables(db: SQLiteDatabase): Map<String, String> =
        db.rawQuery("SELECT name, sql FROM sqlite_master WHERE type='table' AND name LIKE 'island_%'", null).use { cursor ->
            buildMap<String, String> { while (cursor.moveToNext()) put(cursor.getString(0), cursor.getString(1).replace(Regex("[\"'`\\s]"), "")) }
        }
}
