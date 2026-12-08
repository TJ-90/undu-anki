package com.tj90.unduanki.ui

import android.app.Instrumentation
import android.os.ParcelFileDescriptor
import android.os.SystemClock

/** Saves what is on screen to /data/local/tmp/mi-shots, which the Actions run pulls off the emulator. */
internal fun capture(instrumentation: Instrumentation, name: String) {
    fun shell(command: String) {
        ParcelFileDescriptor.AutoCloseInputStream(instrumentation.uiAutomation.executeShellCommand(command)).use { it.readBytes() }
    }
    SystemClock.sleep(400)   // let the frame that was just laid out reach the screen
    shell("mkdir -p /data/local/tmp/mi-shots")
    shell("screencap -p /data/local/tmp/mi-shots/$name.png")
}
