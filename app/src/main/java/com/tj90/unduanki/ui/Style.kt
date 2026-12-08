package com.tj90.unduanki.ui

import android.content.Context
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.Drawable
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.LayerDrawable
import android.graphics.drawable.StateListDrawable
import android.view.ViewGroup
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView

/** The look shared by the native screens, matched to the game page: night-blue panels, heavy lettering, dark-edged blocks. */
object Style {
    const val INK = 0xFF0D1030.toInt()
    const val NIGHT = 0xFF1A1F52.toInt()
    const val NIGHT_HI = 0xFF2A3180.toInt()
    const val SOFT = 0xFFC3CBFF.toInt()
    const val ANSWER = 0xFF8EE84A.toInt()

    /** A button's face runs from [top] to [face]; lettering is dark on the light faces and white on the others. */
    enum class Kind(val top: Int, val face: Int, val text: Int) {
        PRIMARY(0xFFFFE98A.toInt(), 0xFFFFC62B.toInt(), INK),
        PLAIN(0xFF7CB6FF.toInt(), 0xFF3D8BFF.toInt(), Color.WHITE),
        AGAIN(0xFFFF7A92.toInt(), 0xFFFF4D6D.toInt(), Color.WHITE),
        HARD(0xFFFFB45C.toInt(), 0xFFFF8A1F.toInt(), INK),
        GOOD(0xFFB9F57E.toInt(), 0xFF7FDB3C.toInt(), INK),
        EASY(0xFF7CB6FF.toInt(), 0xFF3D8BFF.toInt(), Color.WHITE)
    }

    private var lettering: Typeface? = null

    /** The game's heavy display face; the system bold face if it cannot be loaded. */
    private fun display(context: Context): Typeface = lettering ?: (
        try { Typeface.createFromAsset(context.assets, "game/font/LilitaOne.ttf") } catch (_: RuntimeException) { Typeface.DEFAULT_BOLD }
        ).also { lettering = it }

    fun dp(context: Context, value: Int): Int = (value * context.resources.displayMetrics.density).toInt()

    /** Behind every native screen. */
    fun backdrop(): Drawable = GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, intArrayOf(NIGHT_HI, NIGHT))

    /** A dark-edged block: the edge shows as an outline all round and as a thick lip along the bottom. */
    private fun slab(context: Context, top: Int, face: Int, radius: Int, lift: Int, lip: Int): Drawable {
        val line = dp(context, 3)
        val edge = GradientDrawable().apply { setColor(INK); cornerRadius = dp(context, radius).toFloat() }
        val front = GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, intArrayOf(top, face)).apply {
            cornerRadius = (dp(context, radius) - line).toFloat()
        }
        return LayerDrawable(arrayOf(edge, front)).apply {
            setLayerInset(0, 0, dp(context, lift), 0, 0)
            setLayerInset(1, line, dp(context, lift) + line, line, dp(context, lip) + line)
        }
    }

    /** A raised block that sinks when pressed. */
    private fun chunky(context: Context, kind: Kind): Drawable = StateListDrawable().apply {
        addState(intArrayOf(-android.R.attr.state_enabled), slab(context, 0xFF4A5296.toInt(), 0xFF3A4070.toInt(), 18, 0, 5))
        addState(intArrayOf(android.R.attr.state_pressed), slab(context, kind.top, kind.face, 18, 3, 2))
        addState(intArrayOf(), slab(context, kind.top, kind.face, 18, 0, 5))
    }

    fun button(context: Context, label: String, kind: Kind): Button = Button(context).apply {
        text = label
        isAllCaps = false
        typeface = display(context)
        textSize = 21f
        setTextColor(kind.text)
        if (kind.text == Color.WHITE) setShadowLayer(1f, 0f, dp(context, 2).toFloat(), INK)
        background = chunky(context, kind)
        stateListAnimator = null
        minHeight = dp(context, 60)
        minimumHeight = dp(context, 60)
        setPadding(dp(context, 18), dp(context, 8), dp(context, 18), dp(context, 13))
        layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT)
            .apply { topMargin = dp(context, 10) }
    }

    /** A screen heading in the game's lettering, with the dark drop the page gives its titles. */
    fun title(context: Context, value: CharSequence, size: Float): TextView = TextView(context).apply {
        text = value
        textSize = size
        typeface = display(context)
        setTextColor(Color.WHITE)
        setShadowLayer(1f, 0f, dp(context, 3).toFloat(), INK)
    }

    /** Reading text in the system face, which covers whatever script a card is written in. */
    fun text(context: Context, value: CharSequence, size: Float, color: Int = Color.WHITE, strong: Boolean = false): TextView = TextView(context).apply {
        text = value
        textSize = size
        typeface = if (strong) Typeface.DEFAULT_BOLD else Typeface.create("sans-serif-medium", Typeface.NORMAL)
        setTextColor(color)
        setLineSpacing(0f, 1.12f)
    }

    fun column(context: Context): LinearLayout = LinearLayout(context).apply {
        orientation = LinearLayout.VERTICAL
        val pad = dp(context, 18)
        setPadding(pad, pad, pad, pad)
    }

    /** Raised panel for a question and its answer. */
    fun card(context: Context): LinearLayout = LinearLayout(context).apply {
        orientation = LinearLayout.VERTICAL
        background = slab(context, 0xFF3A44A8.toInt(), NIGHT_HI, 24, 0, 6)
        val pad = dp(context, 22)
        setPadding(pad, pad, pad, pad + dp(context, 6))
        layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT)
            .apply { topMargin = dp(context, 14) }
    }

    /** Menu sheet with rounded top corners, sitting under the island on the home screen. */
    fun sheet(context: Context): Drawable = GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, intArrayOf(NIGHT_HI, NIGHT)).apply {
        val r = dp(context, 28).toFloat()
        cornerRadii = floatArrayOf(r, r, r, r, 0f, 0f, 0f, 0f)
        setStroke(dp(context, 3), INK)
    }
}
