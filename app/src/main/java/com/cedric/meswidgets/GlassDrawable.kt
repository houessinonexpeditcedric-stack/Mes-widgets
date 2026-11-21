package com.cedric.meswidgets

import android.annotation.SuppressLint
import android.graphics.Canvas
import android.graphics.ColorFilter
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.PixelFormat
import android.graphics.Rect
import android.graphics.RectF
import android.graphics.Shader
import android.graphics.drawable.Drawable
import android.view.MotionEvent
import android.view.View
import android.view.animation.OvershootInterpolator
import kotlin.math.min

/**
 * Effet « Soft Light Glass » façon HyperOS 4 :
 * fond translucide + reflet doux en haut + liseré lumineux en dégradé.
 */
class GlassDrawable(
    private val radiusPx: Float,
    private val density: Float,
    private val mode: Int = BOTH,
    private val fillColor: Int = 0x2EFFFFFF
) : Drawable() {

    companion object {
        const val FILL = 1
        const val EDGE = 2
        const val BOTH = 3
    }

    private val fillPaint = Paint(Paint.ANTI_ALIAS_FLAG)
    private val sheenPaint = Paint(Paint.ANTI_ALIAS_FLAG)
    private val edgePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeWidth = 1.2f * density
    }
    private val rect = RectF()
    private val edgeRect = RectF()

    override fun onBoundsChange(bounds: Rect) {
        super.onBoundsChange(bounds)
        rect.set(bounds)
        val l = bounds.left.toFloat()
        val t = bounds.top.toFloat()
        val r = bounds.right.toFloat()
        val b = bounds.bottom.toFloat()
        // Liseré : lumière en haut à gauche, rappel en bas à droite
        edgePaint.shader = LinearGradient(
            l, t, r, b,
            intArrayOf(0x99FFFFFF.toInt(), 0x1AFFFFFF, 0x0DFFFFFF, 0x55FFFFFF),
            floatArrayOf(0f, 0.35f, 0.7f, 1f),
            Shader.TileMode.CLAMP
        )
        // Reflet doux sur le haut de la carte
        sheenPaint.shader = LinearGradient(
            0f, t, 0f, t + min(bounds.height().toFloat(), 140f * density),
            intArrayOf(0x26FFFFFF, 0x00FFFFFF),
            null,
            Shader.TileMode.CLAMP
        )
        val half = edgePaint.strokeWidth / 2f
        edgeRect.set(l + half, t + half, r - half, b - half)
    }

    override fun draw(canvas: Canvas) {
        val radius = min(radiusPx, min(rect.width(), rect.height()) / 2f)
        if (mode and FILL != 0) {
            fillPaint.color = fillColor
            canvas.drawRoundRect(rect, radius, radius, fillPaint)
            canvas.drawRoundRect(rect, radius, radius, sheenPaint)
        }
        if (mode and EDGE != 0) {
            val er = (radius - edgePaint.strokeWidth / 2f).coerceAtLeast(0f)
            canvas.drawRoundRect(edgeRect, er, er, edgePaint)
        }
    }

    override fun setAlpha(alpha: Int) {
        fillPaint.alpha = alpha
        edgePaint.alpha = alpha
        invalidateSelf()
    }

    override fun setColorFilter(colorFilter: ColorFilter?) {
        fillPaint.colorFilter = colorFilter
        invalidateSelf()
    }

    @Deprecated("Deprecated in Java")
    override fun getOpacity(): Int = PixelFormat.TRANSLUCENT
}

/** Petit effet « rebond » au toucher, comme dans HyperOS. */
@SuppressLint("ClickableViewAccessibility")
fun View.pressBounce() {
    setOnTouchListener { v, e ->
        when (e.actionMasked) {
            MotionEvent.ACTION_DOWN ->
                v.animate().scaleX(0.94f).scaleY(0.94f).setDuration(110).setInterpolator(null).start()
            MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL ->
                v.animate().scaleX(1f).scaleY(1f).setDuration(280)
                    .setInterpolator(OvershootInterpolator(3f)).start()
        }
        false
    }
}
