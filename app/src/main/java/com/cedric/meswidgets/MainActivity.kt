package com.cedric.meswidgets

import android.annotation.SuppressLint
import android.appwidget.AppWidgetHost
import android.appwidget.AppWidgetHostView
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProviderInfo
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.provider.Settings
import android.text.Editable
import android.text.TextWatcher
import android.view.GestureDetector
import android.view.MotionEvent
import android.view.inputmethod.EditorInfo
import android.view.inputmethod.InputMethodManager
import android.widget.EditText
import androidx.activity.addCallback
import androidx.core.widget.NestedScrollView
import androidx.recyclerview.widget.GridLayoutManager
import androidx.recyclerview.widget.RecyclerView
import kotlin.math.abs
import android.graphics.Outline
import android.os.Build
import android.os.Bundle
import android.util.SizeF
import android.view.ContextThemeWrapper
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.view.ViewOutlineProvider
import android.view.WindowManager
import android.widget.ArrayAdapter
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.viewpager2.widget.ViewPager2
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.util.Locale
import java.util.function.Consumer
import kotlin.math.max
import kotlin.math.roundToInt

class MainActivity : AppCompatActivity() {

    companion object {
        private const val HOST_ID = 4207
        private const val REQ_BIND = 1
        private const val REQ_CONFIGURE = 2
        private const val CARD_RADIUS_DP = 30f
        private const val SIDE_MARGIN_DP = 16
    }

    private lateinit var host: AppWidgetHost
    private lateinit var awm: AppWidgetManager
    private lateinit var root: View
    private lateinit var container: LinearLayout
    private lateinit var tvDay: TextView
    private lateinit var tvDate: TextView
    private lateinit var btnEdit: TextView

    private var slots = mutableListOf<Slot>()
    private var editMode = false
    private var pendingId = -1
    private var pendingTargetSlot = -1L
    private val stackPositions = mutableMapOf<Long, Int>()
    private var blurListener: Consumer<Boolean>? = null

    private lateinit var content: View
    private lateinit var scroll: NestedScrollView
    private lateinit var drawer: View
    private lateinit var search: EditText
    private lateinit var appsList: RecyclerView
    private lateinit var appsAdapter: AppsAdapter
    private lateinit var gestures: GestureDetector

    private val density get() = resources.displayMetrics.density
    private val widgetContext by lazy {
        ContextThemeWrapper(applicationContext, android.R.style.Theme_DeviceDefault)
    }
    private fun dp(v: Int) = (v * density).roundToInt()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        WindowCompat.setDecorFitsSystemWindows(window, false)
        setContentView(R.layout.activity_main)

        root = findViewById(R.id.root)
        content = findViewById(R.id.content)
        scroll = findViewById(R.id.scroll)
        drawer = findViewById(R.id.drawer)
        search = findViewById(R.id.search)
        appsList = findViewById(R.id.apps)
        container = findViewById(R.id.container)
        tvDay = findViewById(R.id.tvDay)
        tvDate = findViewById(R.id.tvDate)
        btnEdit = findViewById(R.id.btnEdit)
        val btnSettings = findViewById<View>(R.id.btnSettings)

        ViewCompat.setOnApplyWindowInsetsListener(root) { v, insets ->
            val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars())
            content.setPadding(0, bars.top, 0, 0)
            drawer.setPadding(0, bars.top, 0, 0)
            appsList.setPadding(dp(8), 0, dp(8), bars.bottom + dp(16))
            container.setPadding(dp(SIDE_MARGIN_DP), dp(6), dp(SIDE_MARGIN_DP), bars.bottom + dp(24))
            insets
        }

        // Boutons en verre
        btnEdit.background = GlassDrawable(dp(30).toFloat(), density)
        btnSettings.background = GlassDrawable(dp(30).toFloat(), density)
        btnEdit.pressBounce()
        btnSettings.pressBounce()
        btnEdit.setOnClickListener {
            editMode = !editMode
            btnEdit.text = getString(if (editMode) R.string.done else R.string.edit)
            render()
        }
        btnSettings.setOnClickListener { showSettings() }

        host = AppWidgetHost(applicationContext, HOST_ID)
        awm = AppWidgetManager.getInstance(this)
        slots = WidgetStore.load(this)

        savedInstanceState?.let {
            pendingId = it.getInt("pendingId", -1)
            pendingTargetSlot = it.getLong("pendingTarget", -1L)
            editMode = it.getBoolean("editMode", false)
            btnEdit.text = getString(if (editMode) R.string.done else R.string.edit)
        }

        setupBlur()
        setupDrawer()
        render()
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        outState.putInt("pendingId", pendingId)
        outState.putLong("pendingTarget", pendingTargetSlot)
        outState.putBoolean("editMode", editMode)
    }

    override fun onStart() {
        super.onStart()
        try { host.startListening() } catch (_: Exception) { }
    }

    override fun onStop() {
        super.onStop()
        try { host.stopListening() } catch (_: Exception) { }
    }

    override fun onResume() {
        super.onResume()
        updateDate()
    }

    override fun onDestroy() {
        super.onDestroy()
        if (Build.VERSION.SDK_INT >= 31) {
            blurListener?.let { getSystemService(WindowManager::class.java).removeCrossWindowBlurEnabledListener(it) }
        }
    }

    // ---------- Lanceur : tiroir d'applis ----------

    private fun setupDrawer() {
        search.background = GlassDrawable(dp(30).toFloat(), density)
        appsAdapter = AppsAdapter(
            loadIcon = { app -> try { app.info.loadIcon(packageManager) } catch (_: Exception) { null } },
            onClick = { app -> launchApp(app) },
            onLongClick = { app ->
                try {
                    startActivity(
                        Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS)
                            .setData(Uri.parse("package:" + app.component.packageName))
                    )
                } catch (_: Exception) { }
            }
        )
        appsList.layoutManager = GridLayoutManager(this, 4)
        appsList.adapter = appsAdapter
        search.addTextChangedListener(object : TextWatcher {
            override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) {}
            override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) {}
            override fun afterTextChanged(s: Editable?) { appsAdapter.filter(s?.toString() ?: "") }
        })
        search.setOnEditorActionListener { _, actionId, _ ->
            if (actionId == EditorInfo.IME_ACTION_GO) { appsAdapter.first()?.let { launchApp(it) }; true } else false
        }

        gestures = GestureDetector(this, object : GestureDetector.SimpleOnGestureListener() {
            override fun onFling(e1: MotionEvent?, e2: MotionEvent, vx: Float, vy: Float): Boolean {
                if (abs(vy) < abs(vx) * 1.5f || abs(vy) < 1200) return false
                if (drawer.visibility != View.VISIBLE && vy < 0 && !scroll.canScrollVertically(1) && !editMode) {
                    openDrawer(); return true
                }
                if (drawer.visibility == View.VISIBLE && vy > 0 && !appsList.canScrollVertically(-1)) {
                    closeDrawer(); return true
                }
                return false
            }
        })

        onBackPressedDispatcher.addCallback(this) {
            when {
                drawer.visibility == View.VISIBLE -> closeDrawer()
                editMode -> { editMode = false; btnEdit.text = getString(R.string.edit); render() }
                else -> scroll.smoothScrollTo(0, 0) // écran d'accueil : on ne quitte pas
            }
        }
        loadApps()
    }

    override fun dispatchTouchEvent(ev: MotionEvent): Boolean {
        if (::gestures.isInitialized) gestures.onTouchEvent(ev)
        return super.dispatchTouchEvent(ev)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        // Bouton d'accueil pressé alors qu'on est déjà dessus
        if (drawer.visibility == View.VISIBLE) closeDrawer() else scroll.smoothScrollTo(0, 0)
    }

    private fun loadApps() {
        Thread {
            val pm = packageManager
            val intent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
            val list = try { pm.queryIntentActivities(intent, PackageManager.MATCH_ALL) } catch (_: Exception) { emptyList() }
            val apps = list
                .filter { it.activityInfo.packageName != packageName }
                .map {
                    AppEntry(
                        it.loadLabel(pm).toString(),
                        android.content.ComponentName(it.activityInfo.packageName, it.activityInfo.name),
                        it
                    )
                }
                .sortedBy { it.label.lowercase() }
            runOnUiThread { appsAdapter.setApps(apps) }
        }.start()
    }

    private fun openDrawer() {
        loadApps()
        drawer.visibility = View.VISIBLE
        drawer.alpha = 0f
        drawer.translationY = root.height * 0.25f
        drawer.animate().alpha(1f).translationY(0f).setDuration(260)
            .setInterpolator(android.view.animation.DecelerateInterpolator(2f)).start()
    }

    private fun closeDrawer() {
        hideKeyboard()
        drawer.animate().alpha(0f).translationY(root.height * 0.25f).setDuration(200)
            .withEndAction {
                drawer.visibility = View.GONE
                search.setText("")
                appsList.scrollToPosition(0)
            }.start()
    }

    private fun hideKeyboard() {
        search.clearFocus()
        getSystemService(InputMethodManager::class.java)?.hideSoftInputFromWindow(search.windowToken, 0)
    }

    private fun launchApp(app: AppEntry) {
        try {
            startActivity(
                Intent(Intent.ACTION_MAIN)
                    .addCategory(Intent.CATEGORY_LAUNCHER)
                    .setComponent(app.component)
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED)
            )
        } catch (_: Exception) { }
        closeDrawer()
    }

    // ---------- Apparence ----------

    /** Fond flou (verre dépoli) derrière l'appli quand le téléphone le permet. */
    private fun setupBlur() {
        if (Build.VERSION.SDK_INT >= 31) {
            val wm = getSystemService(WindowManager::class.java)
            val apply = Consumer<Boolean> { enabled ->
                window.setBackgroundBlurRadius(if (enabled) dp(40) else 0)
                root.setBackgroundColor(if (enabled) 0x59000000 else 0xE6101418.toInt())
            }
            apply.accept(wm.isCrossWindowBlurEnabled)
            wm.addCrossWindowBlurEnabledListener(mainExecutor, apply)
            blurListener = apply
        } else {
            root.setBackgroundColor(0xE6101418.toInt())
        }
    }

    private fun updateDate() {
        val now = LocalDate.now()
        val loc = Locale.FRENCH
        tvDay.text = now.format(DateTimeFormatter.ofPattern("EEEE", loc)).uppercase(loc)
        tvDate.text = now.format(DateTimeFormatter.ofPattern("d MMMM", loc))
    }

    // ---------- Affichage des widgets ----------

    private fun render() {
        container.removeAllViews()
        if (slots.isEmpty()) {
            val hint = TextView(this).apply {
                text = getString(R.string.empty_hint)
                setTextColor(0xCCFFFFFF.toInt())
                textSize = 15f
                gravity = Gravity.CENTER
                setPadding(dp(24), dp(60), dp(24), dp(30))
            }
            container.addView(hint)
        }
        slots.forEachIndexed { index, slot -> container.addView(buildSlotView(slot, index)) }

        val add = layoutInflater.inflate(R.layout.view_add_button, container, false)
        add.background = GlassDrawable(dp(30).toFloat(), density)
        add.pressBounce()
        add.setOnClickListener { openPicker(-1L) }
        container.addView(add)

        val apps = layoutInflater.inflate(R.layout.view_add_button, container, false) as TextView
        apps.text = getString(R.string.all_apps) + "   ⌃"
        apps.background = GlassDrawable(dp(30).toFloat(), density)
        apps.pressBounce()
        (apps.layoutParams as ViewGroup.MarginLayoutParams).topMargin = dp(12)
        apps.setOnClickListener { openDrawer() }
        container.addView(apps)
    }

    private fun buildSlotView(slot: Slot, index: Int): View {
        val v = layoutInflater.inflate(R.layout.item_slot, container, false)
        val toolbar = v.findViewById<LinearLayout>(R.id.toolbar)
        val card = v.findViewById<FrameLayout>(R.id.card)
        val pager = v.findViewById<ViewPager2>(R.id.pager)
        val dots = v.findViewById<LinearLayout>(R.id.dots)

        // Carte en verre aux coins arrondis
        val radius = dp(CARD_RADIUS_DP.toInt()).toFloat()
        card.layoutParams.height = dp(slot.heightDp)
        card.background = GlassDrawable(radius, density, GlassDrawable.FILL, 0x24FFFFFF)
        card.foreground = GlassDrawable(radius, density, GlassDrawable.EDGE)
        card.outlineProvider = object : ViewOutlineProvider() {
            override fun getOutline(view: View, outline: Outline) {
                outline.setRoundRect(0, 0, view.width, view.height, radius)
            }
        }
        card.clipToOutline = true

        // Pile : défilement vertical comme sur HyperOS
        val ids = slot.widgetIds.toList()
        pager.orientation = ViewPager2.ORIENTATION_VERTICAL
        pager.adapter = StackAdapter(ids) { id -> createWidgetView(id, slot.heightDp) }
        if (ids.size > 1) pager.offscreenPageLimit = ids.size - 1
        val start = (stackPositions[slot.id] ?: 0).coerceIn(0, ids.size - 1)
        pager.setCurrentItem(start, false)

        if (ids.size > 1) {
            dots.visibility = View.VISIBLE
            val dotViews = ids.map {
                View(this).apply {
                    layoutParams = LinearLayout.LayoutParams(dp(5), dp(5)).apply { setMargins(0, dp(3), 0, dp(3)) }
                    setBackgroundResource(R.drawable.dot)
                }
            }
            dotViews.forEach { dots.addView(it) }
            fun highlight(pos: Int) = dotViews.forEachIndexed { i, d -> d.alpha = if (i == pos) 1f else 0.35f }
            highlight(start)
            pager.registerOnPageChangeCallback(object : ViewPager2.OnPageChangeCallback() {
                override fun onPageSelected(position: Int) {
                    stackPositions[slot.id] = position
                    highlight(position)
                }
            })
        } else {
            dots.visibility = View.GONE
        }

        // Barre d'édition
        toolbar.visibility = if (editMode) View.VISIBLE else View.GONE
        toolbar.background = GlassDrawable(dp(30).toFloat(), density)
        fun action(id: Int, block: () -> Unit) = v.findViewById<View>(id).apply {
            pressBounce()
            setOnClickListener { block() }
        }
        action(R.id.btnUp) {
            if (index > 0) { slots.add(index - 1, slots.removeAt(index)); saveAndRender() }
        }
        action(R.id.btnDown) {
            if (index < slots.size - 1) { slots.add(index + 1, slots.removeAt(index)); saveAndRender() }
        }
        action(R.id.btnSmaller) { slot.heightDp = max(80, slot.heightDp - 20); saveAndRender() }
        action(R.id.btnBigger) { slot.heightDp = (slot.heightDp + 20).coerceAtMost(720); saveAndRender() }
        action(R.id.btnStack) { openPicker(slot.id) }
        action(R.id.btnDelete) { confirmDelete(slot) }

        return v
    }

    private fun createWidgetView(appWidgetId: Int, heightDp: Int): View {
        val info = awm.getAppWidgetInfo(appWidgetId)
            ?: return TextView(this).apply {
                text = getString(R.string.widget_unavailable)
                setTextColor(0xCCFFFFFF.toInt())
                gravity = Gravity.CENTER
            }
        // Contexte neutre (sans AppCompat) : sinon Android refuse d'afficher le widget
        val hv: AppWidgetHostView = host.createView(widgetContext, appWidgetId, info)
        hv.setPadding(0, 0, 0, 0)
        val widthDp = (resources.displayMetrics.widthPixels / density).roundToInt() - SIDE_MARGIN_DP * 2
        if (Build.VERSION.SDK_INT >= 31) {
            hv.updateAppWidgetSize(Bundle(), listOf(SizeF(widthDp.toFloat(), heightDp.toFloat())))
        } else {
            @Suppress("DEPRECATION")
            hv.updateAppWidgetSize(Bundle(), widthDp, heightDp, widthDp, heightDp)
        }
        return hv
    }

    private fun saveAndRender() {
        WidgetStore.save(this, slots)
        render()
    }

    private fun confirmDelete(slot: Slot) {
        val pos = (stackPositions[slot.id] ?: 0).coerceIn(0, slot.widgetIds.size - 1)
        AlertDialog.Builder(this)
            .setTitle(R.string.delete_title)
            .setMessage(if (slot.widgetIds.size > 1) R.string.delete_msg_stack else R.string.delete_msg)
            .setPositiveButton(R.string.delete) { _, _ ->
                val id = slot.widgetIds.removeAt(pos)
                try { host.deleteAppWidgetId(id) } catch (_: Exception) { }
                if (slot.widgetIds.isEmpty()) {
                    slots.remove(slot)
                    stackPositions.remove(slot.id)
                } else {
                    stackPositions[slot.id] = (pos - 1).coerceAtLeast(0)
                }
                saveAndRender()
            }
            .setNegativeButton(R.string.cancel, null)
            .show()
    }

    private fun showSettings() {
        val items = arrayOf(
            getString(R.string.set_home),
            getString(R.string.change_wallpaper),
            getString(R.string.delete_all)
        )
        AlertDialog.Builder(this)
            .setTitle(R.string.settings)
            .setItems(items) { _, which ->
                when (which) {
                    0 -> try {
                        startActivity(Intent(Settings.ACTION_HOME_SETTINGS))
                    } catch (_: Exception) {
                        try { startActivity(Intent(Settings.ACTION_SETTINGS)) } catch (_: Exception) { }
                    }
                    1 -> try {
                        startActivity(Intent.createChooser(Intent(Intent.ACTION_SET_WALLPAPER), getString(R.string.change_wallpaper)))
                    } catch (_: Exception) { }
                    2 -> AlertDialog.Builder(this)
                        .setMessage(R.string.delete_all_confirm)
                        .setPositiveButton(R.string.delete) { _, _ ->
                            slots.flatMap { it.widgetIds }.forEach {
                                try { host.deleteAppWidgetId(it) } catch (_: Exception) { }
                            }
                            slots.clear()
                            stackPositions.clear()
                            saveAndRender()
                        }
                        .setNegativeButton(R.string.cancel, null)
                        .show()
                }
            }
            .show()
    }

    // ---------- Ajout d'un widget ----------

    private fun appLabel(info: AppWidgetProviderInfo): String = try {
        val ai = packageManager.getApplicationInfo(info.provider.packageName, 0)
        packageManager.getApplicationLabel(ai).toString()
    } catch (_: Exception) {
        info.provider.packageName
    }

    private fun cells(info: AppWidgetProviderInfo): Pair<Int, Int> {
        if (Build.VERSION.SDK_INT >= 31 && info.targetCellWidth > 0 && info.targetCellHeight > 0) {
            return info.targetCellWidth to info.targetCellHeight
        }
        val w = ((info.minWidth / density + 30) / 70).toInt().coerceAtLeast(1)
        val h = ((info.minHeight / density + 30) / 70).toInt().coerceAtLeast(1)
        return w to h
    }

    private fun defaultHeightDp(info: AppWidgetProviderInfo): Int {
        val minH = (info.minHeight / density).roundToInt()
        val byCells = cells(info).second * 88 - 10
        return max(minH, byCells).coerceIn(100, 600)
    }

    private fun openPicker(targetSlot: Long) {
        val pm = packageManager
        val providers = awm.installedProviders.sortedWith(
            compareBy<AppWidgetProviderInfo>({ appLabel(it).lowercase() }, { it.loadLabel(pm).lowercase() })
        )
        if (providers.isEmpty()) return

        val adapter = object : ArrayAdapter<AppWidgetProviderInfo>(this, R.layout.item_picker, providers) {
            override fun getView(position: Int, convertView: View?, parent: ViewGroup): View {
                val row = convertView ?: layoutInflater.inflate(R.layout.item_picker, parent, false)
                val info = providers[position]
                val (w, h) = cells(info)
                row.findViewById<ImageView>(R.id.icon)
                    .setImageDrawable(info.loadIcon(this@MainActivity, resources.displayMetrics.densityDpi))
                row.findViewById<TextView>(R.id.title).text = info.loadLabel(pm)
                row.findViewById<TextView>(R.id.subtitle).text = "${appLabel(info)} · $w×$h"
                return row
            }
        }

        AlertDialog.Builder(this)
            .setTitle(if (targetSlot == -1L) R.string.add_widget else R.string.add_to_stack)
            .setAdapter(adapter) { _, which -> startBind(providers[which], targetSlot) }
            .setNegativeButton(R.string.cancel, null)
            .show()
    }

    @Suppress("DEPRECATION")
    private fun startBind(info: AppWidgetProviderInfo, targetSlot: Long) {
        pendingTargetSlot = targetSlot
        val id = host.allocateAppWidgetId()
        pendingId = id
        val allowed = try {
            awm.bindAppWidgetIdIfAllowed(id, info.profile, info.provider, null)
        } catch (_: Exception) { false }

        if (allowed) {
            configureOrAdd(id)
        } else {
            val intent = Intent(AppWidgetManager.ACTION_APPWIDGET_BIND)
                .putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id)
                .putExtra(AppWidgetManager.EXTRA_APPWIDGET_PROVIDER, info.provider)
                .putExtra(AppWidgetManager.EXTRA_APPWIDGET_PROVIDER_PROFILE, info.profile)
            try {
                startActivityForResult(intent, REQ_BIND)
            } catch (_: Exception) {
                cancelPending(id)
            }
        }
    }

    private fun configureOrAdd(id: Int) {
        val info = awm.getAppWidgetInfo(id) ?: run { cancelPending(id); return }
        val optional = Build.VERSION.SDK_INT >= 31 &&
            (info.widgetFeatures and AppWidgetProviderInfo.WIDGET_FEATURE_CONFIGURATION_OPTIONAL) != 0
        if (info.configure != null && !optional) {
            try {
                host.startAppWidgetConfigureActivityForResult(this, id, 0, REQ_CONFIGURE, null)
                return
            } catch (_: Exception) {
                // Écran de réglage inaccessible : on ajoute le widget tel quel
            }
        }
        addWidget(id)
    }

    @Deprecated("Deprecated in Java")
    @Suppress("DEPRECATION")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        val id = data?.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, pendingId) ?: pendingId
        if (id == -1) return
        when (requestCode) {
            REQ_BIND -> if (resultCode == RESULT_OK) configureOrAdd(id) else cancelPending(id)
            REQ_CONFIGURE -> if (resultCode == RESULT_OK) addWidget(id) else cancelPending(id)
        }
    }

    private fun addWidget(id: Int) {
        val info = awm.getAppWidgetInfo(id) ?: run { cancelPending(id); return }
        val h = defaultHeightDp(info)
        val target = slots.find { it.id == pendingTargetSlot }
        if (target != null) {
            target.widgetIds.add(id)
            target.heightDp = max(target.heightDp, h)
            stackPositions[target.id] = target.widgetIds.size - 1
        } else {
            slots.add(Slot(System.currentTimeMillis(), mutableListOf(id), h))
        }
        pendingId = -1
        pendingTargetSlot = -1L
        saveAndRender()
    }

    private fun cancelPending(id: Int) {
        try { host.deleteAppWidgetId(id) } catch (_: Exception) { }
        pendingId = -1
        pendingTargetSlot = -1L
    }
}
