package com.cedric.meswidgets

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

/** Un emplacement = un widget seul, ou une pile de plusieurs widgets. */
class Slot(
    val id: Long,
    val widgetIds: MutableList<Int>,
    var heightDp: Int
)

object WidgetStore {
    private const val PREFS = "mes_widgets"
    private const val KEY = "slots"

    fun load(context: Context): MutableList<Slot> {
        val raw = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, null)
            ?: return mutableListOf()
        return try {
            val arr = JSONArray(raw)
            MutableList(arr.length()) { i ->
                val o = arr.getJSONObject(i)
                val ids = o.getJSONArray("ids")
                Slot(
                    o.getLong("id"),
                    MutableList(ids.length()) { j -> ids.getInt(j) },
                    o.optInt("h", 180)
                )
            }.filter { it.widgetIds.isNotEmpty() }.toMutableList()
        } catch (e: Exception) {
            mutableListOf()
        }
    }

    fun save(context: Context, slots: List<Slot>) {
        val arr = JSONArray()
        slots.forEach { s ->
            arr.put(JSONObject().apply {
                put("id", s.id)
                put("h", s.heightDp)
                put("ids", JSONArray(s.widgetIds))
            })
        }
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .edit().putString(KEY, arr.toString()).apply()
    }
}
