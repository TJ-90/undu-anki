package com.tj90.unduanki.island

import android.content.ContentValues
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper
import com.tj90.unduanki.game.IslandRules
import com.tj90.unduanki.game.IslandSave
import com.tj90.unduanki.game.RewardService

/**
 * Keeps the islands' save. Every change reads the save, applies one rule from [IslandRules] and writes the
 * answer back, all inside one SQLite transaction; so does the ticket receipt.
 */
class IslandRepository(private val helper: SQLiteOpenHelper) {
    data class Settlement(val reward: Int, val rescued: Boolean)

    companion object {
        /** A row in `island_progress` means that island is open. */
        fun createSchema(db: SQLiteDatabase) {
            db.execSQL("CREATE TABLE island_wallet (id INTEGER PRIMARY KEY CHECK(id=1), stars INTEGER NOT NULL CHECK(stars>=0), current TEXT NOT NULL, outfit TEXT NOT NULL, best INTEGER NOT NULL CHECK(best>=0))")
            db.execSQL("INSERT INTO island_wallet VALUES (1, 0, 'jungle', 'classic', 0)")
            db.execSQL("CREATE TABLE island_owned (item_id TEXT PRIMARY KEY)")
            db.execSQL("INSERT INTO island_owned VALUES ('classic')")
            db.execSQL("CREATE TABLE island_progress (island_id TEXT PRIMARY KEY, rescued INTEGER NOT NULL CHECK(rescued IN (0,1)))")
            db.execSQL("INSERT INTO island_progress VALUES ('jungle', 0)")
            db.execSQL("CREATE TABLE island_placements (island_id TEXT NOT NULL, slot INTEGER NOT NULL CHECK(slot BETWEEN 1 AND 6), item_id TEXT NOT NULL UNIQUE REFERENCES island_owned(item_id), PRIMARY KEY(island_id, slot))")
            db.execSQL("CREATE TABLE island_receipts (ticket_id TEXT PRIMARY KEY REFERENCES tickets(id), collected INTEGER NOT NULL, reward INTEGER NOT NULL, rescue INTEGER NOT NULL)")
        }

        /**
         * Schema 2 knew one island: its rescue lived in the wallet and its spots had no island. That island
         * becomes the first island with everything on it kept, and she is given the starter outfit. The
         * statements are spelled out here, not shared with [createSchema], so this step stays what it was
         * when the schema changes again.
         */
        fun upgradeToManyIslands(db: SQLiteDatabase) {
            db.execSQL("CREATE TABLE island_progress (island_id TEXT PRIMARY KEY, rescued INTEGER NOT NULL CHECK(rescued IN (0,1)))")
            db.execSQL("INSERT INTO island_progress SELECT 'jungle', rescued FROM island_wallet")
            db.execSQL("CREATE TABLE new_wallet (id INTEGER PRIMARY KEY CHECK(id=1), stars INTEGER NOT NULL CHECK(stars>=0), current TEXT NOT NULL, outfit TEXT NOT NULL, best INTEGER NOT NULL CHECK(best>=0))")
            db.execSQL("INSERT INTO new_wallet SELECT id, stars, 'jungle', 'classic', 0 FROM island_wallet")
            db.execSQL("DROP TABLE island_wallet")
            db.execSQL("ALTER TABLE new_wallet RENAME TO island_wallet")
            db.execSQL("INSERT OR IGNORE INTO island_owned VALUES ('classic')")
            db.execSQL("CREATE TABLE new_placements (island_id TEXT NOT NULL, slot INTEGER NOT NULL CHECK(slot BETWEEN 1 AND 6), item_id TEXT NOT NULL UNIQUE REFERENCES island_owned(item_id), PRIMARY KEY(island_id, slot))")
            db.execSQL("INSERT INTO new_placements SELECT 'jungle', slot, item_id FROM island_placements")
            db.execSQL("DROP TABLE island_placements")
            db.execSQL("ALTER TABLE new_placements RENAME TO island_placements")
        }
    }

    private inline fun <T> transaction(block: (SQLiteDatabase) -> T): T {
        val db = helper.writableDatabase
        db.beginTransaction()
        try {
            val result = block(db)
            db.setTransactionSuccessful()
            return result
        } finally { db.endTransaction() }
    }

    /** Applies one rule to the save. A refused move (null) changes nothing. */
    private fun change(rule: (IslandSave) -> IslandSave?): IslandSave? = transaction { db ->
        val old = load(db)
        val new = rule(old) ?: return@transaction null
        if (new != old) store(db, new)
        new
    }

    /** The save as it stands. Reading also opens an island she has already earned; see [IslandRules.opened]. */
    fun snapshot(): IslandSave = checkNotNull(change { IslandRules.opened(it) })

    fun buy(itemId: String): Boolean = change { IslandRules.buy(it, itemId) } != null
    fun place(itemId: String, slot: Int): Boolean = change { IslandRules.place(it, itemId, slot) } != null
    fun unplace(slot: Int): Boolean = change { IslandRules.unplace(it, slot) } != null
    fun travel(islandId: String): Boolean = change { IslandRules.travel(it, islandId) } != null
    fun wear(outfitId: String): Boolean = change { IslandRules.wear(it, outfitId) } != null

    /** Pays a won mission once per earned ticket; null when nothing was paid. Practice and failed runs never pay. */
    fun settle(ticketId: String, collected: Int, won: Boolean, practice: Boolean): Settlement? = transaction { db ->
        val reward = RewardService.reward(won, practice, collected) ?: return@transaction null
        val ticketEarned = db.rawQuery("SELECT status FROM tickets WHERE id=?", arrayOf(ticketId)).use { it.moveToFirst() && it.getString(0) == "earned" }
        if (!ticketEarned) return@transaction null
        val old = load(db)
        val rescued = old.current !in old.rescued
        val values = ContentValues().apply {
            put("ticket_id", ticketId); put("collected", collected.coerceAtMost(RewardService.MAX_COLLECTED_STARS)); put("reward", reward); put("rescue", if (rescued) 1 else 0)
        }
        if (db.insertWithOnConflict("island_receipts", null, values, SQLiteDatabase.CONFLICT_IGNORE) == -1L) return@transaction null
        store(db, IslandRules.settle(old, reward))
        check(db.update("tickets", ContentValues().apply { put("status", "settled") }, "id=? AND status='earned'", arrayOf(ticketId)) == 1)
        Settlement(reward, rescued)
    }

    /** The highest score of any run on this save; 0 before the first. */
    fun bestScore(): Int = helper.readableDatabase.rawQuery("SELECT best FROM island_wallet WHERE id=1", null).use { check(it.moveToFirst()); it.getInt(0) }

    fun recordScore(score: Int) {
        helper.writableDatabase.execSQL("UPDATE island_wallet SET best=MAX(best, ?) WHERE id=1", arrayOf(score))
    }

    private fun load(db: SQLiteDatabase): IslandSave {
        val owned = LinkedHashSet<String>()
        db.rawQuery("SELECT item_id FROM island_owned", null).use { while (it.moveToNext()) owned.add(it.getString(0)) }
        val open = LinkedHashSet<String>()
        val rescued = LinkedHashSet<String>()
        db.rawQuery("SELECT island_id, rescued FROM island_progress", null).use {
            while (it.moveToNext()) { open.add(it.getString(0)); if (it.getInt(1) != 0) rescued.add(it.getString(0)) }
        }
        val placements = LinkedHashMap<String, MutableMap<Int, String>>()
        db.rawQuery("SELECT island_id, slot, item_id FROM island_placements", null).use {
            while (it.moveToNext()) {
                val spots = placements.getOrPut(it.getString(0)) { LinkedHashMap() }
                spots[it.getInt(1)] = it.getString(2)
            }
        }
        return db.rawQuery("SELECT stars, current, outfit FROM island_wallet WHERE id=1", null).use {
            check(it.moveToFirst())
            IslandSave(it.getInt(0), owned, placements, open, rescued, it.getString(1), it.getString(2))
        }
    }

    /** Makes the tables say exactly what [save] says. It is a few dozen rows at most, so all of them are rewritten. */
    private fun store(db: SQLiteDatabase, save: IslandSave) {
        db.execSQL("UPDATE island_wallet SET stars=?, current=?, outfit=? WHERE id=1", arrayOf<Any>(save.stars, save.current, save.outfit))
        db.delete("island_placements", null, null)
        db.delete("island_owned", null, null)
        db.delete("island_progress", null, null)
        save.owned.forEach { item -> db.insertOrThrow("island_owned", null, ContentValues().apply { put("item_id", item) }) }
        save.open.forEach { island ->
            db.insertOrThrow("island_progress", null, ContentValues().apply { put("island_id", island); put("rescued", if (island in save.rescued) 1 else 0) })
        }
        for ((island, spots) in save.placements) for ((slot, item) in spots) {
            db.insertOrThrow("island_placements", null, ContentValues().apply { put("island_id", island); put("slot", slot); put("item_id", item) })
        }
    }
}
