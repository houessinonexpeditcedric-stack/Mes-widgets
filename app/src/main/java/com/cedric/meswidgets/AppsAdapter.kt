package com.cedric.meswidgets

import android.content.ComponentName
import android.content.pm.ResolveInfo
import android.graphics.drawable.Drawable
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.ImageView
import android.widget.TextView
import androidx.recyclerview.widget.RecyclerView

class AppEntry(val label: String, val component: ComponentName, val info: ResolveInfo) {
    var icon: Drawable? = null
}

/** Grille des applis du tiroir. */
class AppsAdapter(
    private val loadIcon: (AppEntry) -> Drawable?,
    private val onClick: (AppEntry) -> Unit,
    private val onLongClick: (AppEntry) -> Unit
) : RecyclerView.Adapter<AppsAdapter.Holder>() {

    private var all: List<AppEntry> = emptyList()
    private var shown: List<AppEntry> = emptyList()
    private var query = ""

    class Holder(v: View) : RecyclerView.ViewHolder(v) {
        val icon: ImageView = v.findViewById(R.id.icon)
        val label: TextView = v.findViewById(R.id.label)
    }

    fun setApps(apps: List<AppEntry>) {
        all = apps
        filter(query)
    }

    fun filter(q: String) {
        query = q.trim().lowercase()
        shown = if (query.isEmpty()) all else all.filter { it.label.lowercase().contains(query) }
        @Suppress("NotifyDataSetChanged")
        notifyDataSetChanged()
    }

    fun first(): AppEntry? = shown.firstOrNull()

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): Holder =
        Holder(LayoutInflater.from(parent.context).inflate(R.layout.item_app, parent, false))

    override fun onBindViewHolder(holder: Holder, position: Int) {
        val app = shown[position]
        holder.label.text = app.label
        holder.icon.setImageDrawable(app.icon ?: loadIcon(app).also { app.icon = it })
        holder.itemView.setOnClickListener { onClick(app) }
        holder.itemView.setOnLongClickListener { onLongClick(app); true }
    }

    override fun getItemCount(): Int = shown.size
}
