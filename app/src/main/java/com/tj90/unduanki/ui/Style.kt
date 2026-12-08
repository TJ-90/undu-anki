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

/** The look shared by the native screens, matched to the game page: same font, colours and chunky buttons. */
object Style {
    const val INK = 0xFF23466B.toInt()
    const val INK_SOFT = 0xFF5B7896.toInt()
    const val SKY = 0xFF8AD4FF.toInt()
    const val SKY_PALE = 0xFFD4F5FF.toInt()
    const val PANEL = 0xFFF6FBFF.toInt()
    const val ANSWER = 0xFF2E8B3A.toInt()
    private const val EDGE = 0xFFC8D6E4.toInt()

    enum class Kind(val face: Int, val edge: Int, val text: Int) {
        PRIMARY(0xFFFF8A3D.toInt(), 0xFFD9601A.toInt(), Color.WHITE),
        PLAIN(Color.WHITE, 0xFFC8D6E4.toInt(), 0xFF23466B.toInt()),
        AGAIN(0xFFFF6B81.toInt(), 0xFFD9475E.toInt(), Color.WHITE),
        HARD(0xFFFFA24D.toInt(), 0xFFD97A1F.toInt(), Color.WHITE),
        GOOD(0xFF5BCF4A.toInt(), 0xFF3AA13A.toInt(), Color.WHITE),
        EASY(0xFF4DABF7.toInt(), 0xFF2B84CC.toInt(), Color.WHITE)
    }

    private val fonts = HashMap<Int, Typeface>()

    /** The game's rounded font at the given weight; the system bold face if it cannot be loaded. */
    fun font(context: Context, weight: Int): Typeface = fonts.getOrPut(weight) {
        try {
            Typeface.Builder(context.assets, "game/font/Fredoka.ttf").setFontVariationSettings("'wght' $weight").build()
                ?: Typeface.DEFAULT_BOLD
        } catch (_: RuntimeException) { Typeface.DEFAULT_BOLD }
    }

    fun dp(context: Context, value: Int): Int = (value * context.resources.displayMetrics.density).toInt()

    fun sky(): Drawable = GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, intArrayOf(SKY, SKY_PALE))

    private fun slab(context: Context, face: Int, edge: Int, radius: Int, top: Int, bottom: Int): Drawable {
        fun shape(color: Int) = GradientDrawable().apply { setColor(color); cornerRadius = dp(context, radius).toFloat() }
        return LayerDrawable(arrayOf(shape(edge), shape(face))).apply {
            setLayerInset(0, 0, dp(context, top), 0, 0)
            setLayerInset(1, 0, dp(context, top), 0, dp(context, bottom))
        }
    }

    /** A raised block that sinks when pressed. */
    private fun chunky(context: Context, kind: Kind): Drawable = StateListDrawable().apply {
        addState(intArrayOf(-android.R.attr.state_enabled), slab(context, 0xFFE9EEF3.toInt(), 0xFFD5DEE7.toInt(), 20, 0, 5))
        addState(intArrayOf(android.R.attr.state_pressed), slab(context, kind.face, kind.edge, 20, 3, 2))
        addState(intArrayOf(), slab(context, kind.face, kind.edge, 20, 0, 5))
    }

    fun button(context: Context, label: String, kind: Kind): Button = Button(context).apply {
        text = label
        isAllCaps = false
        typeface = font(context, 600)
        textSize = 20f
        setTextColor(kind.text)
        background = chunky(context, kind)
        stateListAnimator = null
        minHeight = dp(context, 58)
        minimumHeight = dp(context, 58)
        setPadding(dp(context, 18), dp(context, 8), dp(context, 18), dp(context, 13))
        layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT)
            .apply { topMargin = dp(context, 10) }
    }

    fun text(context: Context, value: CharSequence, size: Float, weight: Int, color: Int): TextView = TextView(context).apply {
        text = value
        textSize = size
        typeface = font(context, weight)
        setTextColor(color)
    }

    fun column(context: Context): LinearLayout = LinearLayout(context).apply {
        orientation = LinearLayout.VERTICAL
        val pad = dp(context, 18)
        setPadding(pad, pad, pad, pad)
    }

    /** White rounded panel for a question and its answer. */
    fun card(context: Context): LinearLayout = LinearLayout(context).apply {
        orientation = LinearLayout.VERTICAL
        background = slab(context, Color.WHITE, EDGE, 26, 0, 6)
        val pad = dp(context, 20)
        setPadding(pad, pad, pad, pad + dp(context, 6))
        layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT)
            .apply { topMargin = dp(context, 14) }
    }

    /** Menu sheet with rounded top corners, sitting under the island on the home screen. */
    fun sheet(context: Context): Drawable = GradientDrawable().apply {
        setColor(PANEL)
        val r = dp(context, 30).toFloat()
        cornerRadii = floatArrayOf(r, r, r, r, 0f, 0f, 0f, 0f)
    }
}
