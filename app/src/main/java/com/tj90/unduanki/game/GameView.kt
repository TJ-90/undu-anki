package com.tj90.unduanki.game

import android.annotation.SuppressLint
import android.content.Context
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.view.HapticFeedbackConstants
import android.webkit.JavascriptInterface
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import com.tj90.unduanki.island.IslandRepository
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayInputStream
import java.io.IOException

enum class RunnerMode(val id: String) { TUTORIAL("tutorial"), PRACTICE("practice"), MISSION("mission") }
enum class RunnerDifficulty(val id: String) { EASY("easy"), NORMAL("normal") }

/** What the page needs to start one scene: "runner", "island", or "backdrop" (the island without controls). */
data class GameConfig(
    val scene: String,
    val mode: String = RunnerMode.PRACTICE.id,
    val seed: String = "0",
    val difficulty: String = RunnerDifficulty.EASY.id,
    val buttons: Boolean = true,
    val sound: Boolean = true,
    val haptics: Boolean = true,
    val reducedMotion: Boolean = false,
    val demo: Boolean = false,
    val title: String = ""
)

data class RunOutcome(val settled: Boolean, val reward: Int, val rescued: Boolean)

/**
 * What the page is told about the islands, shaped as `view` in the page's `hostrules.js`: the first five
 * fields describe the island she is on, the rest what she wears and where she can sail.
 */
internal fun islandView(save: IslandSave): JSONObject {
    val here = ItemCatalog.island(save.current) ?: ItemCatalog.islands.first()
    fun priced(items: List<Item>) = JSONArray().apply {
        items.forEach { put(JSONObject().put("id", it.id).put("label", it.label).put("price", it.price)) }
    }
    val placements = JSONObject()
    save.spots(here.id).forEach { (slot, item) -> placements.put(slot.toString(), item) }
    val islands = JSONArray()
    ItemCatalog.islands.forEach {
        islands.put(JSONObject().put("id", it.id).put("label", it.label).put("unlocked", it.id in save.open)
            .put("rescued", it.id in save.rescued).put("placed", save.spots(it.id).size).put("spots", ItemCatalog.SPOTS))
    }
    return JSONObject().put("stars", save.stars).put("rescued", here.id in save.rescued).put("owned", JSONArray(save.owned.toList()))
        .put("placements", placements).put("catalog", priced(here.decorations)).put("current", here.id).put("outfit", save.outfit)
        .put("outfits", priced(ItemCatalog.outfits)).put("islands", islands)
}

/** The page reports what happened; rewards and navigation are decided by the owner. */
interface GameListener {
    /** Called off the main thread, once per run. */
    fun runFinished(won: Boolean, stars: Int): RunOutcome = RunOutcome(false, 0, false)
    fun retry() {}
    fun home() {}
    fun visitIsland() {}
}

/**
 * Hosts the bundled game page. It can load nothing but the app's own `assets/game` files: every request is
 * answered from assets or refused, navigation is blocked, and the app holds no internet permission. Card
 * content never enters this view.
 */
@SuppressLint("SetJavaScriptEnabled", "ViewConstructor")
class GameView(
    context: Context,
    private val config: GameConfig,
    private val island: IslandRepository,
    private val listener: GameListener
) : FrameLayout(context) {
    /** Null until the page has started; then whether it could draw. */
    @Volatile var ready: Boolean? = null
        private set
    /** Why the page could not draw, when it could not. */
    @Volatile var problem: String = ""
        private set
    private val main = Handler(Looper.getMainLooper())
    private val web = WebView(context)
    private var outcome: RunOutcome? = null
    private var destroyed = false
    /** True once the page's renderer process has died; the view is then spent and must be replaced. */
    var lost = false
        private set

    init {
        web.settings.apply {
            javaScriptEnabled = true
            mediaPlaybackRequiresUserGesture = false
            allowFileAccess = false
            allowContentAccess = false
        }
        web.setBackgroundColor(BACKGROUND)
        web.overScrollMode = OVER_SCROLL_NEVER
        web.isVerticalScrollBarEnabled = false
        web.isHorizontalScrollBarEnabled = false
        web.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse = serve(request.url)
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean = true
            // Without this, a renderer that dies (for example out of memory) takes the whole app down with it.
            override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
                main.post { if (!destroyed) { lost = true; destroy(); listener.home() } }
                return true
            }
        }
        web.addJavascriptInterface(Bridge(), "Host")
        addView(web, LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT))
        web.loadUrl("https://$HOST/index.html")
    }

    /** Call from Activity.onPause: a run in progress shows its pause card and resumes with a countdown. */
    fun pause() { if (!destroyed) { pauseRun(); web.onPause() } }
    fun resume() { if (!destroyed) web.onResume() }
    fun destroy() {
        if (destroyed) return
        destroyed = true
        main.removeCallbacksAndMessages(null)
        removeAllViews(); web.removeJavascriptInterface("Host"); web.destroy()
    }

    override fun onWindowFocusChanged(hasWindowFocus: Boolean) {
        super.onWindowFocusChanged(hasWindowFocus)
        if (!hasWindowFocus && !destroyed) pauseRun()
    }

    private fun pauseRun() = web.evaluateJavascript("window.Game && window.Game.pause()", null)

    private fun serve(uri: Uri): WebResourceResponse {
        val path = uri.path.orEmpty()
        if (uri.scheme != "https" || uri.host != HOST || ".." in path) return missing()
        val type = TYPES[path.substringAfterLast('.', "")] ?: return missing()
        return try {
            WebResourceResponse(type, if (type.startsWith("text/")) "utf-8" else null, context.assets.open("game$path"))
        } catch (_: IOException) { missing() }
    }

    private fun missing() = WebResourceResponse("text/plain", "utf-8", 404, "Not found", emptyMap(), ByteArrayInputStream(ByteArray(0)))

    /** Methods run on a WebView thread. Anything that touches views is posted to the main thread. */
    private inner class Bridge {
        @JavascriptInterface fun config(): String = JSONObject()
            .put("scene", config.scene).put("mode", config.mode).put("seed", config.seed).put("difficulty", config.difficulty)
            .put("buttons", config.buttons).put("sound", config.sound).put("reducedMotion", config.reducedMotion)
            .put("demo", config.demo).put("title", config.title).toString()

        @JavascriptInterface fun ready(canDraw: Boolean, detail: String) { problem = detail; ready = canDraw }

        @JavascriptInterface fun runFinished(won: Boolean, stars: Int): String {
            // Only the first report of a run is passed on; a repeat gets the same answer.
            val result = synchronized(this) { outcome ?: listener.runFinished(won, stars).also { outcome = it } }
            return JSONObject().put("settled", result.settled).put("reward", result.reward).put("rescued", result.rescued).toString()
        }

        @JavascriptInterface fun retry() { main.post { if (!destroyed) listener.retry() } }
        @JavascriptInterface fun home() { main.post { if (!destroyed) listener.home() } }
        @JavascriptInterface fun island() { main.post { if (!destroyed) listener.visitIsland() } }

        @JavascriptInterface fun haptic(kind: String) {
            if (!config.haptics) return
            main.post { if (!destroyed) performHapticFeedback(if (kind == "bump") HapticFeedbackConstants.LONG_PRESS else HapticFeedbackConstants.VIRTUAL_KEY) }
        }

        @JavascriptInterface fun islandState(): String = islandView(island.snapshot()).toString()
        @JavascriptInterface fun buy(item: String): Boolean = island.buy(item)
        @JavascriptInterface fun place(item: String, slot: Int): Boolean = island.place(item, slot)
        @JavascriptInterface fun unplace(slot: Int): Boolean = island.unplace(slot)
        @JavascriptInterface fun wear(outfit: String): Boolean = island.wear(outfit)

        /** Once she has sailed, the owner opens the island scene again on the other island; this page ends there. */
        @JavascriptInterface fun travel(to: String): Boolean {
            val left = island.travel(to)
            if (left) main.post { if (!destroyed) listener.visitIsland() }
            return left
        }

        @JavascriptInterface fun bestScore(): Int = island.bestScore()
        @JavascriptInterface fun recordScore(score: Int) { island.recordScore(score) }
    }

    private companion object {
        /** Reserved name that can never resolve; requests to it are answered from assets. */
        const val HOST = "game.mischief-island.invalid"
        const val BACKGROUND = 0xFF1A1F52.toInt()
        val TYPES = mapOf("html" to "text/html", "js" to "text/javascript", "css" to "text/css", "ttf" to "font/ttf")
    }
}
