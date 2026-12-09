package com.tj90.unduanki.game

import android.os.SystemClock
import android.webkit.WebView
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import com.tj90.unduanki.data.GameDatabase
import com.tj90.unduanki.island.IslandRepository
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import java.util.UUID
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicInteger
import java.util.concurrent.atomic.AtomicReference

/**
 * Sailing is asked for by the page and carried out by the app: the save moves to the other island and the
 * owner is told to open the island screen again there. This sends that request from the page inside a real
 * [GameView]. It needs no 3D drawing, so it also runs on an emulator without WebGL.
 */
@RunWith(AndroidJUnit4::class)
class SailingBridgeTest {
    private val instrumentation = InstrumentationRegistry.getInstrumentation()
    private val context = instrumentation.targetContext
    private val name = "sailing-${UUID.randomUUID()}.db"
    private val db = GameDatabase(context, databaseName = name)
    private val island = IslandRepository(db)
    private var view: GameView? = null

    @After fun cleanup() {
        instrumentation.runOnMainSync { view?.destroy() }
        db.close()
        context.deleteDatabase(name)
    }

    @Test fun sailingFromThePageMovesHerAndReopensTheIslandScreenOnce() {
        // A full first island, which is what opens the second.
        db.writableDatabase.execSQL("UPDATE island_wallet SET stars=300")
        ItemCatalog.islands.first().decorations.forEachIndexed { i, item ->
            assertTrue(island.buy(item.id))
            assertTrue(island.place(item.id, i + 1))
        }
        val reopened = AtomicInteger()
        instrumentation.runOnMainSync {
            view = GameView(context, GameConfig(scene = "island", sound = false, haptics = false), island, object : GameListener {
                override fun visitIsland() { reopened.incrementAndGet() }
            })
        }
        val game = checkNotNull(view)
        val deadline = SystemClock.uptimeMillis() + 40_000
        while (game.ready == null && SystemClock.uptimeMillis() < deadline) SystemClock.sleep(250)
        assertNotNull("The page never reported to the app", game.ready)

        // A sail the rules refuse, then one they allow, asked the way the page asks.
        assertEquals("[false,true]", ask(game, "[Host.travel('nowhere'), Host.travel('snow')]"))
        instrumentation.waitForIdleSync()
        assertEquals(1, reopened.get())
        assertEquals("snow", island.snapshot().current)
    }

    /** Runs [script] in the page the view hosts and returns its answer as JSON. */
    private fun ask(game: GameView, script: String): String? {
        val answer = AtomicReference<String>()
        val done = CountDownLatch(1)
        instrumentation.runOnMainSync {
            (game.getChildAt(0) as WebView).evaluateJavascript(script) { answer.set(it); done.countDown() }
        }
        assertTrue("The page never answered", done.await(30, TimeUnit.SECONDS))
        return answer.get()
    }
}
