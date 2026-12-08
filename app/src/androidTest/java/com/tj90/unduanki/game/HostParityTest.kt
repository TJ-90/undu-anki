package com.tj90.unduanki.game

import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import com.tj90.unduanki.data.GameDatabase
import com.tj90.unduanki.data.ProgressRepository
import com.tj90.unduanki.island.IslandRepository
import org.json.JSONArray
import org.json.JSONObject
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import java.util.UUID
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicReference

/**
 * The page is built against `hostrules.js` in a browser; inside the app it talks to Kotlin. This plays one
 * scripted game through both, the reference rules in a WebView and the app's own save in a real database,
 * and requires the same answer to every move and the same island state after it.
 */
@RunWith(AndroidJUnit4::class)
class HostParityTest {
    private val instrumentation = InstrumentationRegistry.getInstrumentation()
    private val context = instrumentation.targetContext
    private val name = "parity-${UUID.randomUUID()}.db"
    private val db = GameDatabase(context, databaseName = name)
    private val island = IslandRepository(db)
    private val progress = ProgressRepository(db)
    private var web: WebView? = null

    @After fun cleanup() {
        instrumentation.runOnMainSync { web?.destroy() }
        db.close()
        context.deleteDatabase(name)
    }

    private val startingStars = 300

    /** Allowed and refused moves on both islands; "settle" is a finished mission: won or not, stars picked up. */
    private val game: List<List<Any>> = listOf(
        listOf("buy", "flowers"), listOf("buy", "flowers"), listOf("buy", "cabin"), listOf("buy", "nothing"),
        listOf("place", "flowers", 1), listOf("place", "flowers", 1), listOf("place", "flowers", 3), listOf("place", "lantern", 2),
        listOf("place", "flowers", 7), listOf("unplace", 1), listOf("wear", "ninja"), listOf("buy", "ninja"), listOf("wear", "ninja"),
        listOf("travel", "snow"), listOf("buy", "lantern"), listOf("buy", "beach_ball"), listOf("buy", "palm_tree"), listOf("buy", "hammock"),
        listOf("buy", "treehouse"), listOf("place", "lantern", 1), listOf("place", "beach_ball", 2), listOf("place", "palm_tree", 4),
        listOf("place", "hammock", 5), listOf("settle", false, 9), listOf("settle", true, 13), listOf("place", "treehouse", 6),
        listOf("unplace", 6), listOf("travel", "snow"), listOf("buy", "sled"), listOf("place", "sled", 3), listOf("buy", "flowers"),
        listOf("place", "flowers", 1), listOf("buy", "champion"), listOf("settle", true, 25), listOf("settle", true, 0), listOf("unplace", 3),
        listOf("unplace", 3), listOf("travel", "nowhere"), listOf("travel", "jungle"), listOf("wear", "classic"), listOf("wear", "sled")
    )

    @Test fun theAppAnswersEveryMoveAsTheReferenceRulesDo() {
        db.writableDatabase.execSQL("UPDATE island_wallet SET stars=$startingStars")
        val reference = JSONArray(referenceGame())
        assertEquals(game.size, reference.length())
        game.forEachIndexed { i, step ->
            assertEquals("After move ${i + 1}, $step", plain(reference.get(i)), plain(play(step)))
        }
        // The game above must have reached the parts worth comparing.
        val end = island.snapshot()
        assertEquals(setOf("jungle", "snow"), end.open)
        assertEquals(setOf("jungle", "snow"), end.rescued)
        assertEquals(93, end.stars)
    }

    /** One move through the app's save: what the move answered, then the state the page would be given. */
    private fun play(step: List<Any>): JSONArray {
        val answer: List<Any> = when (step[0]) {
            "buy" -> listOf(island.buy(step[1] as String))
            "place" -> listOf(island.place(step[1] as String, step[2] as Int))
            "unplace" -> listOf(island.unplace(step[1] as Int))
            "travel" -> listOf(island.travel(step[1] as String))
            "wear" -> listOf(island.wear(step[1] as String))
            "settle" -> island.settle(ticket(), step[2] as Int, step[1] as Boolean, false).let { listOf(it != null, it?.reward ?: 0, it?.rescued ?: false) }
            else -> error("Unknown move $step")
        }
        return JSONArray().put(JSONArray(answer)).put(islandView(island.snapshot()))
    }

    /** The mission ticket waiting to be played, earning one first if there is none. */
    private fun ticket(): String {
        fun earned() = db.readableDatabase.rawQuery("SELECT id FROM tickets WHERE status='earned'", null).use { if (it.moveToFirst()) it.getString(0) else null }
        earned()?.let { return it }
        val batch = progress.startBatch("synthetic", 3, 42, "easy")
        for (card in 1L..3L) {
            val attempt = UUID.randomUUID().toString()
            progress.recordPending(attempt, batch, card, 0, card, 0, 0, "good", 50)
            progress.confirm(attempt)
        }
        return checkNotNull(earned())
    }

    /** The same game through the page's reference rules, run by the device's own WebView. */
    private fun referenceGame(): String {
        val rules = context.assets.open("game/hostrules.js").bufferedReader().use { it.readText() }
        val moves = JSONArray(game.map { JSONArray(it) })
        val script = """
            (function () {
              var save = HostRules.fresh(); save.stars = $startingStars;
              return $moves.map(function (step) {
                var answer, paid;
                if (step[0] === 'settle') { paid = HostRules.settle(save, step[1], step[2], true); answer = [paid.settled, paid.reward, paid.rescued]; }
                else answer = [HostRules[step[0]].apply(null, [save].concat(step.slice(1)))];
                return [answer, JSON.parse(JSON.stringify(HostRules.view(save)))];
              });
            })()
        """.trimIndent()
        val answer = AtomicReference<String>()
        val done = CountDownLatch(1)
        instrumentation.runOnMainSync {
            val view = WebView(context).also { web = it }
            view.settings.javaScriptEnabled = true
            view.webViewClient = object : WebViewClient() {
                private var started = false
                override fun onPageFinished(page: WebView, url: String?) {
                    if (started) return
                    started = true
                    page.evaluateJavascript(rules) { page.evaluateJavascript(script) { result -> answer.set(result); done.countDown() } }
                }
            }
            view.loadDataWithBaseURL("https://reference.invalid/", "<html><body></body></html>", "text/html", "utf-8", null)
        }
        assertTrue("The reference rules never answered", done.await(60, TimeUnit.SECONDS))
        return answer.get()
    }

    /** JSON as plain values, so two answers compare by content; a list of names compares without regard to order. */
    private fun plain(value: Any?): Any? = when (value) {
        is JSONObject -> value.keys().asSequence().associateWith { plain(value.get(it)) }
        is JSONArray -> (0 until value.length()).map { plain(value.get(it)) }.let { items ->
            if (items.all { it is String }) items.map { it as String }.sorted() else items
        }
        else -> value
    }
}
