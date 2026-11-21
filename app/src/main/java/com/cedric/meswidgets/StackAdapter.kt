package com.cedric.meswidgets

import android.view.View
import android.view.ViewGroup
import android.widget.FrameLayout
import androidx.recyclerview.widget.RecyclerView

/** Affiche les widgets d'une pile, un par page (défilement vertical). */
class StackAdapter(
    private val widgetIds: List<Int>,
    private val factory: (Int) -> View
) : RecyclerView.Adapter<StackAdapter.Holder>() {

    class Holder(val frame: FrameLayout) : RecyclerView.ViewHolder(frame)

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): Holder {
        val frame = FrameLayout(parent.context)
        frame.layoutParams = ViewGroup.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            ViewGroup.LayoutParams.MATCH_PARENT
        )
        return Holder(frame)
    }

    override fun onBindViewHolder(holder: Holder, position: Int) {
        holder.frame.removeAllViews()
        val v = factory(widgetIds[position])
        (v.parent as? ViewGroup)?.removeView(v)
        holder.frame.addView(
            v,
            FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )
        )
    }

    override fun getItemCount(): Int = widgetIds.size
}
