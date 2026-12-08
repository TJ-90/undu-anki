package com.tj90.unduanki.ui

import android.content.Intent
import android.os.Build
import android.os.ParcelFileDescriptor
import android.os.SystemClock
import android.view.View
import android.view.ViewGroup
import android.widget.Button
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import com.tj90.unduanki.MainActivity
import com.tj90.unduanki.game.GameView
import org.junit.After
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Assume.assumeTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith

/**
 * The 3D pages must start inside the real app and tell it whether they could draw. On a phone or tablet all
 * three scenes must draw. The CI emulator has a software GPU and its WebView reports "WebGL is not available";
 * there the test checks that each page loaded and reported exactly that, then marks itself skipped, so a green
 * run never claims in-app drawing it did not see. Screenshots go to /data/local/tmp/mi-shots. Demo data only.
 */
@RunWith(AndroidJUnit4::class)
class GameRenderTest {
    private val instrumentation = InstrumentationRegistry.getInstrumentation()
    private val context = instrumentation.targetContext
    private val prefs by lazy { context.getSharedPreferences("demo-settings", 0) }
    private var ownsDemoState = false
    private var activity: MainActivity? = null

    @Before fun freshDemoOnly() {
        assumeTrue("Requires a fresh demo installation", !context.getDatabasePath("demo-progress.db").exists() && prefs.all.isEmpty())
        ownsDemoState = true
    }

    @After fun cleanup() {
        if (!ownsDemoState) return
        activity?.let { current -> instrumentation.runOnMainSync { current.finish() } }
        instrumentation.waitForIdleSync()
        context.deleteDatabase("demo-progress.db")
        prefs.edit().clear().commit()
    }

    @Test fun homeRunnerAndIslandStartAndDrawInsideTheApp() {
        prefs.edit().putBoolean("tutorial-completed", true).putBoolean("sound", false).commit()
        val intent = Intent(context, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        activity = instrumentation.startActivitySync(intent) as MainActivity

        expectScene("1-home", settleMs = 1500)
        click("Practice runner")
        expectScene("2-runner", settleMs = 6500)   // countdown, then a few seconds of running
        instrumentation.runOnMainSync { @Suppress("DEPRECATION") activity!!.onBackPressed() }
        click("Visit demo island")
        expectScene("3-island", settleMs = 1500)
        assumeTrue("This emulator's WebView has no WebGL, so drawing inside the app was not observed here", everySceneDrew)
    }

    private val onEmulator = Build.HARDWARE == "ranchu" || Build.HARDWARE == "goldfish" || Build.MODEL.contains("SDK built for")
    private var everySceneDrew = true

    /** Waits for the page on screen to report and saves a screenshot. Not drawing is tolerated only on an emulator without WebGL. */
    private fun expectScene(name: String, settleMs: Long) {
        val deadline = SystemClock.uptimeMillis() + 40_000
        var ready: Boolean? = null
        var problem = ""
        while (ready == null && SystemClock.uptimeMillis() < deadline) {
            instrumentation.runOnMainSync {
                val game = views(activity!!.window.decorView).filterIsInstance<GameView>().firstOrNull()
                ready = game?.ready
                problem = game?.problem.orEmpty()
            }
            if (ready == null) SystemClock.sleep(250)
        }
        SystemClock.sleep(settleMs)
        capture(name)
        assertNotNull("Scene $name: the page never reported to the app", ready)
        if (ready == false) {
            assertTrue("Scene $name could not draw. Page said: $problem", onEmulator && problem.startsWith("WebGL is not available"))
            everySceneDrew = false
        }
    }

    private fun capture(name: String) {
        shell("mkdir -p /data/local/tmp/mi-shots")
        shell("screencap -p /data/local/tmp/mi-shots/$name.png")
    }

    private fun shell(command: String) {
        ParcelFileDescriptor.AutoCloseInputStream(instrumentation.uiAutomation.executeShellCommand(command)).use { it.readBytes() }
    }

    private fun click(label: String) {
        val deadline = SystemClock.uptimeMillis() + 10_000
        var clicked = false
        while (!clicked && SystemClock.uptimeMillis() < deadline) {
            instrumentation.runOnMainSync {
                val target = views(activity!!.window.decorView).filterIsInstance<Button>().firstOrNull { it.text.toString() == label }
                if (target != null) clicked = target.performClick()
            }
            if (!clicked) SystemClock.sleep(200)
        }
        assertTrue("Button did not accept click: $label", clicked)
        assertNotNull(activity)
    }

    private fun views(view: View): Sequence<View> = sequence {
        yield(view)
        if (view is ViewGroup) for (i in 0 until view.childCount) yieldAll(views(view.getChildAt(i)))
    }
}
