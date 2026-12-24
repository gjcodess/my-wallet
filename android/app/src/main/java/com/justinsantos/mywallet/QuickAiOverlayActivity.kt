package com.justinsantos.mywallet

import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.ColorFilter
import android.graphics.DashPathEffect
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PixelFormat
import android.graphics.RectF
import android.graphics.Typeface
import android.graphics.drawable.Drawable
import android.graphics.drawable.GradientDrawable
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.Uri
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.text.InputType
import android.text.TextUtils
import android.util.TypedValue
import android.view.Gravity
import android.view.KeyEvent
import android.view.View
import android.view.ViewGroup
import android.view.animation.AccelerateInterpolator
import android.view.animation.PathInterpolator
import android.view.inputmethod.EditorInfo
import android.view.inputmethod.InputMethodManager
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.ScrollView
import android.widget.TextView
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsAnimationCompat
import androidx.core.view.WindowInsetsCompat
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.text.NumberFormat
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale
import java.util.TimeZone
import java.util.concurrent.Executors
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.roundToInt

/**
 * Translucent floating AI Quick Log card launched from home screen widgets (`pitaka://quick-ai`).
 * Floats directly above the keyboard over the user's wallpaper without opening MainActivity.
 */
class QuickAiOverlayActivity : AppCompatActivity() {

  private data class WalletRow(
    val id: Long,
    val localId: String,
    val name: String,
    val type: String,
    val balance: Double,
    val logoKey: String,
    val tone: String,
    val isHidden: Boolean
  )

  private data class DraftTx(
    val type: String, // "expense" | "income" | "transfer"
    val title: String,
    val amount: Double,
    val category: String,
    val icon: String,
    var walletId: Long?,
    var destWalletId: Long?,
    val occurredAtIso: String,
    var included: Boolean = true
  )

  private data class LeatherTheme(
    val id: String,
    val top: String,
    val mid: String,
    val bot: String,
    val edge: String,
    val thread: String
  )

  private val executor = Executors.newSingleThreadExecutor()
  private val mainHandler = Handler(Looper.getMainLooper())

  private var baseWallets: List<WalletRow> = emptyList()
  private var wallets: List<WalletRow> = emptyList()
  private var baseMonthKey: String = ""
  private var baseDayKey: String = ""
  private var baseMonthEarned: Double = 0.0
  private var baseMonthSpent: Double = 0.0
  private var baseTodaySpent: Double = 0.0
  private var expenseCategories: List<Pair<String, String>> = EXPENSE_CATEGORIES
  private var incomeCategories: List<Pair<String, String>> = INCOME_CATEGORIES
  private var drafts: MutableList<DraftTx> = mutableListOf()
  private var theme: LeatherTheme = LEATHER_THEMES["black"]!!
  private var supabaseUrl: String = DEFAULT_SUPABASE_URL
  private var supabaseKey: String = DEFAULT_SUPABASE_KEY
  private var hideBalances: Boolean = false
  private var monthlyBudget: Double? = null
  private var hasAppLockPin: Boolean = false

  private lateinit var backdropView: View
  private lateinit var cardContainer: FrameLayout
  private var isDismissing = false
  private var currentBottomInset = 0
  private var cardEntranceOffset = 0f
  private var isImeAnimating = false
  private lateinit var contentColumn: LinearLayout
  private lateinit var stepInput: LinearLayout
  private lateinit var stepPreview: LinearLayout
  private lateinit var stepSaved: LinearLayout
  private lateinit var promptInput: EditText
  private lateinit var errorText: TextView
  private lateinit var parseBtn: FrameLayout
  private lateinit var parseIcon: ImageView
  private lateinit var parseLabel: TextView
  private lateinit var parseSpinner: ProgressBar
  private lateinit var previewList: LinearLayout
  private lateinit var saveBtn: FrameLayout
  private lateinit var saveIcon: ImageView
  private lateinit var saveLabel: TextView
  private lateinit var savedSubtitle: TextView

  private var isParsing = false
  private var isSaving = false

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    WindowCompat.setDecorFitsSystemWindows(window, false)

    loadLocalConfigAndWallets()
    buildUi()

    onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
      override fun handleOnBackPressed() {
        dismissOverlay()
      }
    })

    // Smooth GPU-composited backdrop fade + gentle card reveal (zero conflict with dialog anims)
    val smoothOut = PathInterpolator(0.22f, 1f, 0.36f, 1f)
    backdropView.alpha = 0f
    backdropView.animate()
      .alpha(1f)
      .setDuration(220)
      .setInterpolator(smoothOut)
      .start()

    cardEntranceOffset = dp(20).toFloat()
    cardContainer.alpha = 0f
    cardContainer.scaleX = 0.965f
    cardContainer.scaleY = 0.965f
    cardContainer.translationY = -currentBottomInset.toFloat() + cardEntranceOffset

    cardContainer.animate()
      .alpha(1f)
      .scaleX(1f)
      .scaleY(1f)
      .setDuration(220)
      .setInterpolator(smoothOut)
      .setUpdateListener { anim ->
        val progress = anim.animatedFraction
        cardEntranceOffset = dp(20).toFloat() * (1f - progress)
        if (!isDismissing) {
          cardContainer.translationY = -currentBottomInset.toFloat() + cardEntranceOffset
        }
      }
      .start()

    if (hasAppLockPin) {
      showLockedState()
    }
  }

  override fun onWindowFocusChanged(hasFocus: Boolean) {
    super.onWindowFocusChanged(hasFocus)
    if (hasFocus && !hasAppLockPin && !isDismissing && stepInput.visibility == View.VISIBLE) {
      promptInput.post {
        if (!isDismissing && stepInput.visibility == View.VISIBLE) {
          showKeyboard(promptInput)
        }
      }
    }
  }

  override fun onDestroy() {
    executor.shutdownNow()
    mainHandler.removeCallbacksAndMessages(null)
    super.onDestroy()
  }

  private fun loadLocalConfigAndWallets() {
    val widgetPrefs = getSharedPreferences(WIDGET_PREFS_NAME, Context.MODE_PRIVATE)
    val quickPrefs = getSharedPreferences(QUICK_AI_PREFS_NAME, Context.MODE_PRIVATE)

    // Read base snapshot written by JS (zero SQLite access = zero WAL lock conflict with expo-sqlite)
    val snapRaw = quickPrefs.getString(KEY_SNAPSHOT, null)
    val loadedBase = mutableListOf<WalletRow>()
    if (!snapRaw.isNullOrBlank()) {
      runCatching {
        val snap = JSONObject(snapRaw)
        snap.optString("leatherId", "").takeIf { LEATHER_THEMES.containsKey(it) }?.let {
          theme = LEATHER_THEMES[it]!!
        }
        hideBalances = snap.optBoolean("hideBalances", false)
        hasAppLockPin = snap.optBoolean("hasAppLockPin", false)
        monthlyBudget = if (snap.isNull("monthlyBudget")) null else snap.optDouble("monthlyBudget").takeIf { it > 0 }
        baseMonthKey = snap.optString("monthKey", "")
        baseDayKey = snap.optString("dayKey", "")
        baseMonthEarned = snap.optDouble("monthEarned", 0.0)
        baseMonthSpent = snap.optDouble("monthSpent", 0.0)
        baseTodaySpent = snap.optDouble("todaySpent", 0.0)
        snap.optString("supabaseUrl", "").takeIf { it.isNotBlank() }?.let { supabaseUrl = it }
        snap.optString("supabaseKey", "").takeIf { it.isNotBlank() }?.let { supabaseKey = it }
        snap.optJSONArray("expenseCategories")?.let { ecArr ->
          val parsed = mutableListOf<Pair<String, String>>()
          for (i in 0 until ecArr.length()) {
            val pair = ecArr.optJSONArray(i) ?: continue
            val lbl = pair.optString(0, "").trim()
            val ic = pair.optString(1, "tag").trim().ifBlank { "tag" }
            if (lbl.isNotEmpty()) parsed.add(lbl to ic)
          }
          if (parsed.isNotEmpty()) expenseCategories = parsed
        }
        snap.optJSONArray("incomeCategories")?.let { icArr ->
          val parsed = mutableListOf<Pair<String, String>>()
          for (i in 0 until icArr.length()) {
            val pair = icArr.optJSONArray(i) ?: continue
            val lbl = pair.optString(0, "").trim()
            val ic = pair.optString(1, "cash").trim().ifBlank { "cash" }
            if (lbl.isNotEmpty()) parsed.add(lbl to ic)
          }
          if (parsed.isNotEmpty()) incomeCategories = parsed
        }

        val arr = snap.optJSONArray("wallets") ?: JSONArray()
        for (i in 0 until arr.length()) {
          val o = arr.optJSONObject(i) ?: continue
          if (o.optBoolean("isHidden", false)) continue
          loadedBase.add(
            WalletRow(
              id = o.optLong("id"),
              localId = o.optString("localId", ""),
              name = o.optString("name", "Wallet"),
              type = o.optString("type", "Bank"),
              balance = o.optDouble("balance", 0.0),
              logoKey = o.optString("logoKey", ""),
              tone = o.optString("tone", "blue"),
              isHidden = false
            )
          )
        }
      }
    }

    // Fallback to widget prefs theme id if snapshot hasn't been written yet
    widgetPrefs.getString("__expo_widgets_QuickLogWidget_props", null)?.let { jsonStr ->
      runCatching {
        val obj = JSONObject(jsonStr)
        val res = obj.optString("cardBgRes", "")
        if (res.startsWith("widget_leather_")) {
          val id = res.removePrefix("widget_leather_")
          LEATHER_THEMES[id]?.let { theme = it }
        }
      }
    }

    baseWallets = loadedBase
    val pending = readPendingQueue(quickPrefs)
    wallets = applyPendingToWallets(baseWallets, pending)
  }

  private fun readPendingQueue(quickPrefs: android.content.SharedPreferences): JSONArray {
    val raw = quickPrefs.getString(KEY_PENDING_TXS, "[]") ?: "[]"
    return runCatching { JSONArray(raw) }.getOrElse { JSONArray() }
  }

  private fun applyPendingToWallets(base: List<WalletRow>, pending: JSONArray): List<WalletRow> {
    if (pending.length() == 0) return base
    val deltaMap = mutableMapOf<Long, Double>()
    for (i in 0 until pending.length()) {
      val item = pending.optJSONObject(i) ?: continue
      val type = item.optString("type", "expense")
      val amt = abs(item.optDouble("amount", 0.0))
      if (amt <= 0.0) continue
      val srcId = item.optLong("walletId", -1L)
      if (srcId >= 0L) {
        val signed = if (type == "income") amt else -amt
        deltaMap[srcId] = (deltaMap[srcId] ?: 0.0) + signed
      }
      if (type == "transfer" && !item.isNull("destWalletId")) {
        val dstId = item.optLong("destWalletId", -1L)
        if (dstId >= 0L && dstId != srcId) {
          deltaMap[dstId] = (deltaMap[dstId] ?: 0.0) + amt
        }
      }
    }
    return base.map { w ->
      val d = deltaMap[w.id]
      if (d != null && d != 0.0) w.copy(balance = ((w.balance + d) * 100.0).roundToInt() / 100.0) else w
    }
  }

  private fun buildUi() {
    val root = FrameLayout(this).apply {
      layoutParams = ViewGroup.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT,
        ViewGroup.LayoutParams.MATCH_PARENT
      )
      setBackgroundColor(Color.TRANSPARENT)
    }

    backdropView = View(this).apply {
      layoutParams = FrameLayout.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT,
        ViewGroup.LayoutParams.MATCH_PARENT
      )
      setBackgroundColor(Color.parseColor("#73000000"))
      setOnClickListener { dismissOverlay() }
    }
    root.addView(backdropView)

    // Inner floating card anchored cleanly above IME via pure GPU translationY (no relayout jank)
    cardContainer = FrameLayout(this).apply {
      layoutParams = FrameLayout.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT,
        ViewGroup.LayoutParams.WRAP_CONTENT,
        Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL
      ).apply {
        leftMargin = dp(14)
        rightMargin = dp(14)
        bottomMargin = dp(14)
      }
      isClickable = true
      isFocusable = true
      clipToOutline = true
      background = GradientDrawable().apply {
        shape = GradientDrawable.RECTANGLE
        cornerRadius = dp(24).toFloat()
        setColor(Color.parseColor(theme.mid))
      }
      elevation = dp(18).toFloat()
    }

    // Leather texture background image matching active Pitaka theme
    val bgResId = drawableId("widget_leather_${theme.id}").takeIf { it != 0 }
      ?: drawableId("widget_leather_black")
    if (bgResId != 0) {
      val bgImg = ImageView(this).apply {
        layoutParams = FrameLayout.LayoutParams(
          ViewGroup.LayoutParams.MATCH_PARENT,
          ViewGroup.LayoutParams.MATCH_PARENT
        )
        scaleType = ImageView.ScaleType.FIT_XY
        setImageResource(bgResId)
      }
      cardContainer.addView(bgImg)
    }

    contentColumn = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      layoutParams = FrameLayout.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT,
        ViewGroup.LayoutParams.WRAP_CONTENT
      )
      setPadding(dp(20), dp(18), dp(20), dp(18))
    }

    // Header row: stitched pitaka logo + AI badge + close button
    val header = LinearLayout(this).apply {
      orientation = LinearLayout.HORIZONTAL
      gravity = Gravity.CENTER_VERTICAL
      layoutParams = LinearLayout.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT,
        ViewGroup.LayoutParams.WRAP_CONTENT
      )
    }

    val titleResId = drawableId("widget_pitaka_title")
    if (titleResId != 0) {
      header.addView(ImageView(this).apply {
        layoutParams = LinearLayout.LayoutParams(dp(58), dp(19))
        scaleType = ImageView.ScaleType.FIT_START
        setImageResource(titleResId)
      })
    }

    header.addView(TextView(this).apply {
      text = "AI QUICK LOG"
      setTextColor(Color.parseColor(theme.thread))
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 9.5f)
      typeface = Typeface.create("sans-serif-medium", Typeface.BOLD)
      letterSpacing = 0.08f
      layoutParams = LinearLayout.LayoutParams(
        0,
        ViewGroup.LayoutParams.WRAP_CONTENT,
        1f
      ).apply {
        leftMargin = dp(8)
      }
    })

    val closeBtn = FrameLayout(this).apply {
      layoutParams = LinearLayout.LayoutParams(dp(28), dp(28))
      background = GradientDrawable().apply {
        shape = GradientDrawable.OVAL
        setColor(Color.parseColor("#26FFFFFF"))
      }
      setOnClickListener { dismissOverlay() }
    }
    closeBtn.addView(ImageView(this).apply {
      layoutParams = FrameLayout.LayoutParams(dp(12), dp(12), Gravity.CENTER)
      setImageDrawable(makeCloseIcon(Color.parseColor("#F0F1EB")))
    })
    header.addView(closeBtn)
    contentColumn.addView(header)

    // Step 1: Prompt input
    stepInput = buildInputStep()
    contentColumn.addView(stepInput)

    // Step 2: 1-tap Confirm/Save Preview
    stepPreview = buildPreviewStep().apply { visibility = View.GONE }
    contentColumn.addView(stepPreview)

    // Step 3: Brief saved confirmation
    stepSaved = buildSavedStep().apply { visibility = View.GONE }
    contentColumn.addView(stepSaved)

    cardContainer.addView(contentColumn)
    root.addView(cardContainer)
    setContentView(root)

    // Track static nav-bar / IME inset changes smoothly without mutating layout margins
    ViewCompat.setOnApplyWindowInsetsListener(root) { _, insets ->
      val imeBottom = insets.getInsets(WindowInsetsCompat.Type.ime()).bottom
      val navBottom = insets.getInsets(WindowInsetsCompat.Type.navigationBars()).bottom
      currentBottomInset = max(imeBottom, navBottom)
      if (!isImeAnimating && !isDismissing) {
        cardContainer.translationY = -currentBottomInset.toFloat() + cardEntranceOffset
      }
      insets
    }

    // Lock card position frame-by-frame to keyboard motion using GPU translationY
    ViewCompat.setWindowInsetsAnimationCallback(
      root,
      object : WindowInsetsAnimationCompat.Callback(DISPATCH_MODE_STOP) {
        override fun onPrepare(animation: WindowInsetsAnimationCompat) {
          isImeAnimating = true
        }

        override fun onProgress(
          insets: WindowInsetsCompat,
          runningAnimations: MutableList<WindowInsetsAnimationCompat>
        ): WindowInsetsCompat {
          val imeBottom = insets.getInsets(WindowInsetsCompat.Type.ime()).bottom
          val navBottom = insets.getInsets(WindowInsetsCompat.Type.navigationBars()).bottom
          currentBottomInset = max(imeBottom, navBottom)
          if (!isDismissing) {
            cardContainer.translationY = -currentBottomInset.toFloat() + cardEntranceOffset
          }
          return insets
        }

        override fun onEnd(animation: WindowInsetsAnimationCompat) {
          isImeAnimating = false
          if (!isDismissing) {
            cardContainer.translationY = -currentBottomInset.toFloat() + cardEntranceOffset
          }
        }
      }
    )
  }

  private fun buildInputStep(): LinearLayout {
    val wrap = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      layoutParams = LinearLayout.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT,
        ViewGroup.LayoutParams.WRAP_CONTENT
      ).apply { topMargin = dp(12) }
    }

    promptInput = EditText(this).apply {
      hint = "e.g. \"mcdonalds 199 gcash\""
      setHintTextColor(Color.parseColor("#9AA9B6"))
      setTextColor(Color.parseColor("#F6F7F2"))
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 15f)
      inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_CAP_SENTENCES
      imeOptions = EditorInfo.IME_ACTION_SEND
      maxLines = 3
      setPadding(dp(14), dp(12), dp(14), dp(12))
      background = GradientDrawable().apply {
        shape = GradientDrawable.RECTANGLE
        cornerRadius = dp(14).toFloat()
        setColor(Color.parseColor("#38000000"))
        setStroke(dp(1), Color.parseColor("#38FFFFFF"))
      }
      layoutParams = LinearLayout.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT,
        ViewGroup.LayoutParams.WRAP_CONTENT
      )
      setOnEditorActionListener { _, actionId, event ->
        val isSend = actionId == EditorInfo.IME_ACTION_SEND ||
          (event?.keyCode == KeyEvent.KEYCODE_ENTER && event.action == KeyEvent.ACTION_DOWN)
        if (isSend) {
          handleParse()
          true
        } else {
          false
        }
      }
    }
    wrap.addView(promptInput)

    errorText = TextView(this).apply {
      visibility = View.GONE
      setTextColor(Color.parseColor("#FDA4AF"))
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 11.5f)
      layoutParams = LinearLayout.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT,
        ViewGroup.LayoutParams.WRAP_CONTENT
      ).apply { topMargin = dp(8) }
    }
    wrap.addView(errorText)

    val footer = LinearLayout(this).apply {
      orientation = LinearLayout.HORIZONTAL
      gravity = Gravity.CENTER_VERTICAL
      layoutParams = LinearLayout.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT,
        ViewGroup.LayoutParams.WRAP_CONTENT
      ).apply { topMargin = dp(12) }
    }

    footer.addView(TextView(this).apply {
      text = "English or Taglish"
      setTextColor(Color.parseColor(theme.thread))
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 11f)
      layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
    })

    // Stitched ivory Parse button (exact vector match with Edit / Save)
    parseBtn = FrameLayout(this).apply {
      layoutParams = LinearLayout.LayoutParams(dp(124), dp(42))
      background = makeStitchedPill(
        topColor = Color.parseColor("#FAF8F2"),
        botColor = Color.parseColor("#E8E3D8"),
        edgeColor = Color.parseColor("#142638"),
        edgeAlpha = 75,
        stitchColor = Color.parseColor("#243B50"),
        stitchAlpha = 118,
        radiusDp = 13f
      )
      setOnClickListener { handleParse() }
    }

    val parseInner = LinearLayout(this).apply {
      orientation = LinearLayout.HORIZONTAL
      gravity = Gravity.CENTER
      layoutParams = FrameLayout.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT,
        ViewGroup.LayoutParams.MATCH_PARENT
      )
    }
    parseSpinner = ProgressBar(this).apply {
      visibility = View.GONE
      indeterminateTintList = android.content.res.ColorStateList.valueOf(Color.parseColor("#121414"))
      layoutParams = LinearLayout.LayoutParams(dp(15), dp(15)).apply { rightMargin = dp(6) }
    }
    parseIcon = ImageView(this).apply {
      layoutParams = LinearLayout.LayoutParams(dp(14), dp(14)).apply { rightMargin = dp(6) }
      setImageDrawable(makeSparkleIcon(Color.parseColor("#121A2D")))
    }
    parseLabel = TextView(this).apply {
      text = "Parse"
      setTextColor(Color.parseColor("#121A2D"))
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 13.5f)
      typeface = Typeface.create("sans-serif-medium", Typeface.BOLD)
    }
    parseInner.addView(parseSpinner)
    parseInner.addView(parseIcon)
    parseInner.addView(parseLabel)
    parseBtn.addView(parseInner)
    footer.addView(parseBtn)

    wrap.addView(footer)
    return wrap
  }

  private fun buildPreviewStep(): LinearLayout {
    val wrap = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      layoutParams = LinearLayout.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT,
        ViewGroup.LayoutParams.WRAP_CONTENT
      ).apply { topMargin = dp(12) }
    }

    val scroll = ScrollView(this).apply {
      layoutParams = LinearLayout.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT,
        ViewGroup.LayoutParams.WRAP_CONTENT
      )
    }
    previewList = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      layoutParams = ViewGroup.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT,
        ViewGroup.LayoutParams.WRAP_CONTENT
      )
    }
    scroll.addView(previewList)
    wrap.addView(scroll)

    val footer = LinearLayout(this).apply {
      orientation = LinearLayout.HORIZONTAL
      gravity = Gravity.CENTER_VERTICAL
      layoutParams = LinearLayout.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT,
        ViewGroup.LayoutParams.WRAP_CONTENT
      ).apply { topMargin = dp(12) }
    }

    val editBtn = FrameLayout(this).apply {
      layoutParams = LinearLayout.LayoutParams(dp(110), dp(42)).apply { rightMargin = dp(10) }
      background = makeStitchedPill(
        topColor = Color.parseColor(theme.bot),
        botColor = Color.parseColor(theme.edge),
        edgeColor = Color.parseColor(theme.thread),
        edgeAlpha = 145,
        stitchColor = Color.parseColor(theme.thread),
        stitchAlpha = 165,
        radiusDp = 13f
      )
      setOnClickListener {
        stepPreview.visibility = View.GONE
        stepInput.visibility = View.VISIBLE
        promptInput.requestFocus()
        showKeyboard(promptInput)
      }
    }
    val editInner = LinearLayout(this).apply {
      orientation = LinearLayout.HORIZONTAL
      gravity = Gravity.CENTER
      layoutParams = FrameLayout.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT,
        ViewGroup.LayoutParams.MATCH_PARENT
      )
    }
    editInner.addView(ImageView(this).apply {
      layoutParams = LinearLayout.LayoutParams(dp(15), dp(15)).apply { rightMargin = dp(6) }
      setImageDrawable(makeArrowLeftIcon(Color.parseColor("#F6F7F2")))
    })
    editInner.addView(TextView(this).apply {
      text = "Edit"
      setTextColor(Color.parseColor("#F6F7F2"))
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 13f)
      typeface = Typeface.create("sans-serif-medium", Typeface.BOLD)
    })
    editBtn.addView(editInner)
    footer.addView(editBtn)

    saveBtn = FrameLayout(this).apply {
      layoutParams = LinearLayout.LayoutParams(0, dp(42), 1f)
      background = makeStitchedPill(
        topColor = Color.parseColor("#FAF8F2"),
        botColor = Color.parseColor("#E8E3D8"),
        edgeColor = Color.parseColor("#142638"),
        edgeAlpha = 75,
        stitchColor = Color.parseColor("#243B50"),
        stitchAlpha = 118,
        radiusDp = 13f
      )
      setOnClickListener { handleSave() }
    }
    val saveInner = LinearLayout(this).apply {
      orientation = LinearLayout.HORIZONTAL
      gravity = Gravity.CENTER
      layoutParams = FrameLayout.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT,
        ViewGroup.LayoutParams.MATCH_PARENT
      )
    }
    saveIcon = ImageView(this).apply {
      layoutParams = LinearLayout.LayoutParams(dp(15), dp(15)).apply { rightMargin = dp(6) }
      setImageDrawable(makeCheckIcon(Color.parseColor("#121A2D")))
    }
    saveLabel = TextView(this).apply {
      text = "Save"
      setTextColor(Color.parseColor("#121A2D"))
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 13.5f)
      typeface = Typeface.create("sans-serif-medium", Typeface.BOLD)
    }
    saveInner.addView(saveIcon)
    saveInner.addView(saveLabel)
    saveBtn.addView(saveInner)
    footer.addView(saveBtn)

    wrap.addView(footer)
    return wrap
  }

  private fun buildSavedStep(): LinearLayout {
    return LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      gravity = Gravity.CENTER
      setPadding(0, dp(18), 0, dp(12))
      layoutParams = LinearLayout.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT,
        ViewGroup.LayoutParams.WRAP_CONTENT
      )
      addView(TextView(this@QuickAiOverlayActivity).apply {
        text = "✓  Saved to Pitaka"
        setTextColor(Color.parseColor("#6EE7B7"))
        setTextSize(TypedValue.COMPLEX_UNIT_SP, 16f)
        typeface = Typeface.create("sans-serif-medium", Typeface.BOLD)
      })
      savedSubtitle = TextView(this@QuickAiOverlayActivity).apply {
        text = "Widgets updated"
        setTextColor(Color.parseColor(theme.thread))
        setTextSize(TypedValue.COMPLEX_UNIT_SP, 12f)
        setPadding(0, dp(4), 0, 0)
      }
      addView(savedSubtitle)
    }
  }

  private fun showLockedState() {
    errorText.text = "App Lock is enabled. Open Pitaka to unlock first."
    errorText.visibility = View.VISIBLE
    promptInput.isEnabled = false
    parseLabel.text = "Open App"
    parseBtn.setOnClickListener {
      startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("pitaka://ai")).apply {
        setPackage(packageName)
        flags = Intent.FLAG_ACTIVITY_NEW_TASK
      })
      finish()
    }
  }

  private fun handleParse() {
    if (isParsing) return
    val text = promptInput.text?.toString()?.trim().orEmpty()
    if (text.isEmpty()) {
      showError("Type a transaction first (e.g. \"coffee 150 cash\").")
      return
    }
    if (!isOnline()) {
      showError("No internet connection. Connect to Wi-Fi or data and try again.")
      return
    }

    errorText.visibility = View.GONE
    isParsing = true
    parseIcon.visibility = View.GONE
    parseSpinner.visibility = View.VISIBLE
    parseLabel.text = "Parsing..."
    parseBtn.alpha = 0.85f

    val walletNames = wallets.map { it.name }
    executor.execute {
      val result = callEdgeFunction(text, walletNames)
      mainHandler.post {
        isParsing = false
        parseSpinner.visibility = View.GONE
        parseIcon.visibility = View.VISIBLE
        parseLabel.text = "Parse"
        parseBtn.alpha = 1f

        if (result.error != null) {
          showError(result.error)
          return@post
        }
        if (result.drafts.isEmpty()) {
          showError("No transactions found. Include an amount (e.g. \"coffee 150 cash\").")
          return@post
        }

        drafts = result.drafts.toMutableList()
        renderPreviewRows()
        hideKeyboard()
        stepInput.visibility = View.GONE
        stepPreview.visibility = View.VISIBLE
      }
    }
  }

  private data class ParseResult(val drafts: List<DraftTx> = emptyList(), val error: String? = null)

  private fun callEdgeFunction(text: String, walletNames: List<String>): ParseResult {
    var conn: HttpURLConnection? = null
    return try {
      val payload = JSONObject().apply {
        put("text", text)
        put("wallets", JSONArray(walletNames))
        put("expenseCategories", JSONArray(expenseCategories.map { it.first }))
        put("incomeCategories", JSONArray(incomeCategories.map { it.first }))
        put("localNowIso", toLocalIsoWithOffset(Date()))
      }
      val url = URL("${supabaseUrl.trimEnd('/')}/functions/v1/parse-transactions")
      conn = (url.openConnection() as HttpURLConnection).apply {
        requestMethod = "POST"
        connectTimeout = 8000
        readTimeout = 15000
        doOutput = true
        setRequestProperty("Content-Type", "application/json")
        setRequestProperty("apikey", supabaseKey)
        setRequestProperty("Authorization", "Bearer $supabaseKey")
      }
      conn.outputStream.use { it.write(payload.toString().toByteArray(Charsets.UTF_8)) }

      val code = conn.responseCode
      val stream = if (code in 200..299) conn.inputStream else conn.errorStream
      val body = stream?.bufferedReader()?.use { it.readText() }.orEmpty()
      if (code !in 200..299) {
        val msg = runCatching { JSONObject(body).optString("error") }.getOrNull()
        return ParseResult(
          error = if (!msg.isNullOrBlank()) msg else "Could not reach AI parser (HTTP $code)."
        )
      }

      val root = JSONObject(body)
      root.optString("error").takeIf { it.isNotBlank() }?.let {
        return ParseResult(error = it)
      }
      val arr = root.optJSONArray("transactions") ?: JSONArray()
      val parsed = mutableListOf<DraftTx>()
      for (i in 0 until arr.length()) {
        val item = arr.optJSONObject(i) ?: continue
        val type = when (item.optString("type")) {
          "income" -> "income"
          "transfer" -> "transfer"
          else -> "expense"
        }
        val walletName = item.optString("wallet")
        val srcId = matchWalletId(walletName) ?: if (wallets.size == 1) wallets[0].id else wallets.firstOrNull()?.id
        var destId = if (type == "transfer") matchWalletId(item.optString("destWallet")) else null
        if (type == "transfer" && destId == srcId) {
          destId = wallets.firstOrNull { it.id != srcId }?.id
        }

        val validCats = when (type) {
          "transfer" -> listOf("Transfer")
          "income" -> incomeCategories.map { it.first }
          else -> expenseCategories.map { it.first }
        }
        val rawCat = item.optString("category")
        val category = validCats.firstOrNull { it.equals(rawCat, ignoreCase = true) }
          ?: validCats.firstOrNull()
          ?: if (type == "income") "Support" else "Repairs"
        val icon = resolveIcon(type, category)
        val amount = ((item.optDouble("amount", 0.0)) * 100.0).roundToInt() / 100.0
        if (amount <= 0.0) continue

        val occurred = item.optString("occurredAt").takeIf { it.isNotBlank() }
          ?: toUtcIso(Date())

        parsed.add(
          DraftTx(
            type = type,
            title = item.optString("title").trim().ifBlank { category },
            amount = amount,
            category = category,
            icon = icon,
            walletId = srcId,
            destWalletId = destId,
            occurredAtIso = occurred,
            included = true
          )
        )
      }
      ParseResult(drafts = parsed)
    } catch (_: Throwable) {
      ParseResult(error = "Network error contacting AI parser. Check your connection.")
    } finally {
      conn?.disconnect()
    }
  }

  private fun renderPreviewRows() {
    previewList.removeAllViews()
    var activeCount = 0
    drafts.forEachIndexed { idx, d ->
      if (d.included) activeCount++
      val row = LinearLayout(this).apply {
        orientation = LinearLayout.HORIZONTAL
        gravity = Gravity.CENTER_VERTICAL
        setPadding(dp(12), dp(10), dp(12), dp(10))
        alpha = if (d.included) 1f else 0.48f
        background = GradientDrawable().apply {
          cornerRadius = dp(14).toFloat()
          setColor(Color.parseColor("#30000000"))
          setStroke(dp(1), Color.parseColor("#2AFFFFFF"))
        }
        layoutParams = LinearLayout.LayoutParams(
          ViewGroup.LayoutParams.MATCH_PARENT,
          ViewGroup.LayoutParams.WRAP_CONTENT
        ).apply {
          if (idx > 0) topMargin = dp(8)
        }
        setOnClickListener {
          d.included = !d.included
          renderPreviewRows()
        }
      }

      // Checkbox with crisp vector checkmark
      val check = FrameLayout(this).apply {
        layoutParams = LinearLayout.LayoutParams(dp(20), dp(20)).apply { rightMargin = dp(10) }
        background = GradientDrawable().apply {
          cornerRadius = dp(6).toFloat()
          setColor(Color.parseColor(if (d.included) "#F6F4EE" else "#20FFFFFF"))
          setStroke(dp(1), Color.parseColor(if (d.included) "#F6F4EE" else "#60FFFFFF"))
        }
      }
      if (d.included) {
        check.addView(ImageView(this).apply {
          layoutParams = FrameLayout.LayoutParams(dp(12), dp(12), Gravity.CENTER)
          setImageDrawable(makeCheckIcon(Color.parseColor("#121A2D")))
        })
      }
      row.addView(check)

      val textCol = LinearLayout(this).apply {
        orientation = LinearLayout.VERTICAL
        layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
      }
      textCol.addView(TextView(this).apply {
        text = d.title
        setTextColor(Color.parseColor("#F6F7F2"))
        setTextSize(TypedValue.COMPLEX_UNIT_SP, 13.5f)
        typeface = Typeface.create("sans-serif-medium", Typeface.BOLD)
        maxLines = 1
        ellipsize = TextUtils.TruncateAt.END
      })
      val srcName = wallets.firstOrNull { it.id == d.walletId }?.name ?: "No wallet"
      val dstName = if (d.type == "transfer") {
        wallets.firstOrNull { it.id == d.destWalletId }?.name ?: "?"
      } else null
      val metaStr = if (d.type == "transfer") {
        "Transfer · $srcName → $dstName"
      } else {
        "${d.category} · $srcName"
      }
      textCol.addView(TextView(this).apply {
        text = metaStr
        setTextColor(Color.parseColor(theme.thread))
        setTextSize(TypedValue.COMPLEX_UNIT_SP, 11f)
        maxLines = 1
        ellipsize = TextUtils.TruncateAt.END
      })
      row.addView(textCol)

      val prefix = when (d.type) {
        "income" -> "+"
        else -> "-"
      }
      val amountCol = if (d.type == "income") "#6EE7B7" else "#F6F7F2"
      row.addView(TextView(this).apply {
        text = "$prefix${formatMoney(d.amount)}"
        setTextColor(Color.parseColor(amountCol))
        setTextSize(TypedValue.COMPLEX_UNIT_SP, 13.5f)
        typeface = Typeface.create("sans-serif-medium", Typeface.BOLD)
        setPadding(dp(10), 0, 0, 0)
      })

      previewList.addView(row)
    }

    saveLabel.text = when {
      activeCount <= 0 -> "Select entry"
      activeCount == 1 -> "Save"
      else -> "Save $activeCount"
    }
    saveIcon.visibility = if (activeCount > 0) View.VISIBLE else View.GONE
    saveBtn.isEnabled = activeCount > 0
    saveBtn.alpha = if (activeCount > 0) 1f else 0.55f
  }

  private fun handleSave() {
    if (isSaving) return
    val toSave = drafts.filter { it.included && it.walletId != null }
    if (toSave.isEmpty()) return

    isSaving = true
    saveBtn.alpha = 0.7f
    saveLabel.text = "Saving..."

    executor.execute {
      val savedCount = saveDraftsToQueueAndRefreshWidgets(toSave)
      mainHandler.post {
        isSaving = false
        if (savedCount <= 0) {
          saveBtn.alpha = 1f
          saveLabel.text = "Save"
          showError("Could not save transaction. Please open Pitaka and try again.")
          stepPreview.visibility = View.GONE
          stepInput.visibility = View.VISIBLE
          return@post
        }

        savedSubtitle.text = if (savedCount == 1) {
          "1 transaction added · Widgets updated"
        } else {
          "$savedCount transactions added · Widgets updated"
        }
        stepPreview.visibility = View.GONE
        stepSaved.visibility = View.VISIBLE
        mainHandler.postDelayed({ dismissOverlay() }, 650)
      }
    }
  }

  private fun saveDraftsToQueueAndRefreshWidgets(items: List<DraftTx>): Int {
    val quickPrefs = getSharedPreferences(QUICK_AI_PREFS_NAME, Context.MODE_PRIVATE)
    var saved = 0
    val queue: JSONArray
    try {
      queue = readPendingQueue(quickPrefs)
      val nowIso = toUtcIso(Date())
      val stamp = System.currentTimeMillis()
      val walletMap = baseWallets.associateBy { it.id }

      items.forEachIndexed { idx, d ->
        val src = walletMap[d.walletId] ?: return@forEachIndexed
        val dst = if (d.type == "transfer") walletMap[d.destWalletId] else null
        if (d.type == "transfer" && (dst == null || dst.id == src.id)) return@forEachIndexed

        val obj = JSONObject().apply {
          put("localId", "tx-ai-$stamp-$idx")
          put("type", d.type)
          put("title", d.title)
          put("amount", abs(d.amount))
          put("category", if (d.type == "transfer") "Transfer" else d.category)
          put("icon", if (d.type == "transfer") "swap" else d.icon)
          put("walletId", src.id)
          put("walletLocalId", src.localId)
          if (dst != null) {
            put("destWalletId", dst.id)
            put("destWalletLocalId", dst.localId)
          } else {
            put("destWalletId", JSONObject.NULL)
            put("destWalletLocalId", "")
          }
          put("occurredAt", d.occurredAtIso)
          put("createdAt", nowIso)
        }
        queue.put(obj)
        saved++
      }

      if (saved <= 0) return 0
      val committed = quickPrefs.edit().putString(KEY_PENDING_TXS, queue.toString()).commit()
      if (!committed) return 0

      // Immediately refresh all home screen widgets from base snapshot + full pending queue
      wallets = applyPendingToWallets(baseWallets, queue)
      refreshAllWidgetSnapshots(wallets, queue)
    } catch (_: Throwable) {
      return 0
    }
    return saved
  }

  private fun refreshAllWidgetSnapshots(updatedWallets: List<WalletRow>, pendingQueue: JSONArray) {
    val now = Calendar.getInstance()
    val curYear = now.get(Calendar.YEAR)
    val curMonth = now.get(Calendar.MONTH)
    val curDay = now.get(Calendar.DAY_OF_MONTH)
    val curMonthKey = SimpleDateFormat("yyyy-MM", Locale.US).format(now.time)
    val curDayKey = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(now.time)
    val monthLabel = SimpleDateFormat("MMMM", Locale.US).format(now.time)
    val shortMonthLabel = SimpleDateFormat("MMM", Locale.US).format(now.time)

    var earned = if (baseMonthKey == curMonthKey) baseMonthEarned else 0.0
    var spent = if (baseMonthKey == curMonthKey) baseMonthSpent else 0.0
    var todaySpent = if (baseDayKey == curDayKey) baseTodaySpent else 0.0

    for (i in 0 until pendingQueue.length()) {
      val item = pendingQueue.optJSONObject(i) ?: continue
      val type = item.optString("type", "expense")
      if (type == "transfer") continue
      val amt = abs(item.optDouble("amount", 0.0))
      if (amt <= 0.0) continue
      val dt = parseIsoToDate(item.optString("occurredAt", "")) ?: now.time
      val cal = Calendar.getInstance().apply { time = dt }
      if (cal.get(Calendar.YEAR) == curYear && cal.get(Calendar.MONTH) == curMonth) {
        if (type == "income") {
          earned += amt
        } else {
          spent += amt
          if (cal.get(Calendar.DAY_OF_MONTH) == curDay) todaySpent += amt
        }
      }
    }

    val total = updatedWallets.sumOf { it.balance }
    val monthNet = earned - spent
    val savedRate = if (earned > 0) max(0, ((monthNet / earned) * 100.0).roundToInt()) else null
    val hasBudget = monthlyBudget != null && monthlyBudget!! > 0
    val budgetRatio = if (hasBudget) (spent / monthlyBudget!!).coerceIn(0.0, 1.0) else 0.0
    val remaining = if (hasBudget) monthlyBudget!! - spent else 0.0
    val isOver = hasBudget && remaining < 0
    val budgetBarColor = when {
      !hasBudget -> "#6ee7b7"
      isOver -> "#fda4af"
      spent / monthlyBudget!! >= 0.8 -> "#fcd34d"
      else -> "#6ee7b7"
    }

    val prefs = getSharedPreferences(WIDGET_PREFS_NAME, Context.MODE_PRIVATE)
    val ed = prefs.edit()

    fun updateJson(key: String, patch: (JSONObject) -> Unit) {
      val cur = prefs.getString(key, null) ?: return
      runCatching {
        val obj = JSONObject(cur)
        patch(obj)
        ed.putString(key, obj.toString())
      }
    }

    // Store real unmasked values; each widget masks itself from its own `isHidden` / `appLocked` flags.
    val countText = if (updatedWallets.size == 1) "1 card in your wallet" else "${updatedWallets.size} cards in your wallet"
    val countShort = if (updatedWallets.size == 1) "1 card" else "${updatedWallets.size} cards"
    val spentTodayText = if (todaySpent > 0) "-${formatMoney(todaySpent)}" else "₱0.00"
    val monthNetText = "${if (monthNet > 0) "+" else if (monthNet < 0) "-" else ""}${formatMoney(abs(monthNet))}"
    val monthNetColor = if (monthNet == 0.0) "#f6f7f2" else if (monthNet > 0) "#6ee7b7" else "#fda4af"
    val savedText = if (savedRate != null) "$savedRate%" else "—"
    val budgetTitle = if (hasBudget) { if (isOver) "Over budget" else "${((spent / monthlyBudget!!) * 100.0).roundToInt()}% used" } else "Monthly budget"
    val budgetDetail = when {
      hasBudget && isOver -> "Over by ${formatMoney(abs(remaining))}"
      hasBudget -> "${formatMoney(remaining)} left"
      else -> "Tap to set"
    }
    val budgetShortDetail = when {
      hasBudget && isOver -> "Over"
      hasBudget -> "${((spent / monthlyBudget!!) * 100.0).roundToInt()}%"
      else -> "Set"
    }

    updateJson("__expo_widgets_QuickLogWidget_props") {
      it.put("balanceText", formatMoney(total))
      it.put("walletCountText", countText)
    }
    updateJson("__expo_widgets_QuickLogCompactWidget_props") {
      it.put("balanceText", formatMoney(total))
      it.put("walletCountShort", countShort)
    }
    updateJson("__expo_widgets_MonthlyPulseWidget_props") {
      it.put("monthLabel", monthLabel)
      it.put("spentTodayText", spentTodayText)
      it.put("monthNetText", monthNetText)
      it.put("monthNetColor", monthNetColor)
      it.put("savedText", savedText)
      it.put("savedColor", if (savedRate == null) theme.thread else "#f6f7f2")
      it.put("budgetTitle", budgetTitle)
      it.put("budgetDetail", budgetDetail)
      it.put("budgetRatio", budgetRatio)
      it.put("budgetBarColor", budgetBarColor)
    }
    updateJson("__expo_widgets_MonthlyPulseCompactWidget_props") {
      it.put("shortMonthLabel", shortMonthLabel)
      it.put("spentTodayText", spentTodayText)
      it.put("monthNetText", monthNetText)
      it.put("monthNetColor", monthNetColor)
      it.put("budgetShortTitle", if (hasBudget && isOver) "Over" else "Budget")
      it.put("budgetShortDetail", budgetShortDetail)
      it.put("budgetRatio", budgetRatio)
      it.put("budgetBarColor", budgetBarColor)
    }
    updateJson("__expo_widgets_WalletsStackWidget_props") { obj ->
      obj.put("totalBalanceText", formatMoney(total))
      obj.put("cardsCountText", countShort)
      val front = if (updatedWallets.size > 3) updatedWallets.takeLast(3) else updatedWallets
      listOf("c0", "c1", "c2").forEachIndexed { idx, slotKey ->
        val w = front.getOrNull(idx)
        val slot = JSONObject()
        if (w == null) {
          slot.put("present", false)
          slot.put("name", "")
          slot.put("balanceText", "")
          slot.put("cardBgRes", "")
          slot.put("logoRes", "")
          slot.put("fallbackColor", "#243b50")
        } else {
          val key = resolveWalletCardKey(w)
          slot.put("present", true)
          slot.put("name", w.name)
          slot.put("balanceText", formatMoney(w.balance))
          slot.put("cardBgRes", if (key != null) "widget_card_$key" else "")
          slot.put("logoRes", if (key != null) "widget_logo_$key" else "")
          slot.put("fallbackColor", TONE_HEX[w.tone] ?: "#243b50")
        }
        obj.put(slotKey, slot)
      }
    }
    ed.commit()

    // Broadcast APPWIDGET_UPDATE to all 5 providers so Glance redraws immediately
    val mgr = AppWidgetManager.getInstance(this)
    val providers = listOf(
      QuickLogWidgetProvider::class.java,
      MonthlyPulseWidgetProvider::class.java,
      QuickLogCompactWidgetProvider::class.java,
      MonthlyPulseCompactWidgetProvider::class.java,
      WalletsStackWidgetProvider::class.java
    )
    providers.forEach { cls ->
      val cn = ComponentName(this, cls)
      val ids = mgr.getAppWidgetIds(cn)
      if (ids.isNotEmpty()) {
        sendBroadcast(Intent(AppWidgetManager.ACTION_APPWIDGET_UPDATE).apply {
          component = cn
          putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids)
        })
      }
    }
  }

  private fun showError(msg: String) {
    errorText.text = msg
    errorText.visibility = View.VISIBLE
  }

  private fun dismissOverlay() {
    if (isDismissing) return
    isDismissing = true
    backdropView.animate().cancel()
    cardContainer.animate().setUpdateListener(null).cancel()
    hideKeyboard()

    val easeIn = AccelerateInterpolator(1.4f)
    backdropView.animate()
      .alpha(0f)
      .setDuration(165)
      .setInterpolator(easeIn)
      .start()

    cardContainer.animate()
      .alpha(0f)
      .scaleX(0.97f)
      .scaleY(0.97f)
      .translationY(cardContainer.translationY + dp(18).toFloat())
      .setDuration(165)
      .setInterpolator(easeIn)
      .withEndAction {
        finish()
        overridePendingTransition(0, 0)
      }
      .start()
  }

  private fun showKeyboard(view: View) {
    view.requestFocus()
    WindowCompat.getInsetsController(window, view).show(WindowInsetsCompat.Type.ime())
  }

  private fun hideKeyboard() {
    WindowCompat.getInsetsController(window, cardContainer).hide(WindowInsetsCompat.Type.ime())
  }

  private fun isOnline(): Boolean {
    val cm = getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager ?: return true
    val net = cm.activeNetwork ?: return false
    val caps = cm.getNetworkCapabilities(net) ?: return false
    return caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
  }

  private fun matchWalletId(raw: String?): Long? {
    val target = (raw ?: "").trim().lowercase(Locale.US)
    if (target.isEmpty()) return null
    wallets.firstOrNull { it.name.trim().lowercase(Locale.US) == target }?.let { return it.id }
    return wallets.firstOrNull {
      val wn = it.name.trim().lowercase(Locale.US)
      wn.contains(target) || target.contains(wn)
    }?.id
  }

  private fun resolveIcon(type: String, category: String): String {
    if (type == "transfer") return "swap"
    val list = if (type == "income") INCOME_CATEGORIES else EXPENSE_CATEGORIES
    return list.firstOrNull { it.first.equals(category, ignoreCase = true) }?.second
      ?: if (type == "income") "arrow-down" else "bag"
  }

  private fun resolveWalletCardKey(w: WalletRow): String? {
    val raw = w.logoKey.split("|")[0].trim().lowercase(Locale.US)
    if (raw.isNotEmpty() && PRESET_KEYS.contains(raw)) return raw
    val norm = w.name.lowercase(Locale.US).replace(Regex("[^a-z]"), "")
    return listOf("gcash", "maya", "gotyme", "bpi", "bdo", "unionbank", "metrobank", "cash")
      .firstOrNull { norm.contains(it) }
  }

  private fun formatMoney(value: Double): String {
    val nf = NumberFormat.getNumberInstance(Locale.US).apply {
      minimumFractionDigits = 2
      maximumFractionDigits = 2
    }
    return "₱${nf.format(value)}"
  }

  private fun formatActivityDateLabel(date: Date): String {
    val now = Calendar.getInstance()
    val target = Calendar.getInstance().apply { time = date }
    val timeStr = SimpleDateFormat("h:mm a", Locale.US).format(date)

    fun sameDay(a: Calendar, b: Calendar) =
      a.get(Calendar.YEAR) == b.get(Calendar.YEAR) &&
        a.get(Calendar.DAY_OF_YEAR) == b.get(Calendar.DAY_OF_YEAR)

    if (sameDay(target, now)) return "Today · $timeStr"
    val yest = (now.clone() as Calendar).apply { add(Calendar.DAY_OF_YEAR, -1) }
    if (sameDay(target, yest)) return "Yesterday · $timeStr"
    val tmrw = (now.clone() as Calendar).apply { add(Calendar.DAY_OF_YEAR, 1) }
    if (sameDay(target, tmrw)) return "Tomorrow · $timeStr"

    val pattern = if (target.get(Calendar.YEAR) == now.get(Calendar.YEAR)) "MMM d" else "MMM d, yyyy"
    val datePart = SimpleDateFormat(pattern, Locale.US).format(date)
    return "$datePart · $timeStr"
  }

  private fun parseIsoToDate(iso: String): Date? {
    val patterns = listOf(
      "yyyy-MM-dd'T'HH:mm:ss.SSSXXX",
      "yyyy-MM-dd'T'HH:mm:ssXXX",
      "yyyy-MM-dd'T'HH:mm:ss.SSS'Z'",
      "yyyy-MM-dd'T'HH:mm:ss'Z'",
      "yyyy-MM-dd'T'HH:mm:ss"
    )
    for (p in patterns) {
      runCatching {
        val sdf = SimpleDateFormat(p, Locale.US)
        if (p.endsWith("'Z'")) sdf.timeZone = TimeZone.getTimeZone("UTC")
        return sdf.parse(iso)
      }
    }
    return null
  }

  private fun toUtcIso(date: Date): String {
    val sdf = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US)
    sdf.timeZone = TimeZone.getTimeZone("UTC")
    return sdf.format(date)
  }

  private fun toLocalIsoWithOffset(date: Date): String {
    val sdf = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ssXXX", Locale.US)
    return sdf.format(date)
  }

  private fun drawableId(name: String): Int =
    resources.getIdentifier(name, "drawable", packageName)

  private fun makeStitchedPill(
    topColor: Int,
    botColor: Int,
    edgeColor: Int,
    edgeAlpha: Int,
    stitchColor: Int,
    stitchAlpha: Int,
    radiusDp: Float
  ): Drawable {
    val r = dpF(radiusDp)
    val inset = dpF(3.5f)
    val edgePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      style = Paint.Style.STROKE
      strokeWidth = dpF(1f)
      color = Color.argb(edgeAlpha, Color.red(edgeColor), Color.green(edgeColor), Color.blue(edgeColor))
    }
    val stitchPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      style = Paint.Style.STROKE
      strokeWidth = dpF(1.1f)
      color = Color.argb(stitchAlpha, Color.red(stitchColor), Color.green(stitchColor), Color.blue(stitchColor))
      pathEffect = DashPathEffect(floatArrayOf(dpF(4f), dpF(3f)), 0f)
    }
    val fillGrad = GradientDrawable(
      GradientDrawable.Orientation.TOP_BOTTOM,
      intArrayOf(topColor, botColor)
    ).apply { cornerRadius = r }
    return object : Drawable() {
      override fun draw(canvas: Canvas) {
        fillGrad.bounds = bounds
        fillGrad.draw(canvas)
        val b = RectF(
          bounds.left + edgePaint.strokeWidth / 2f,
          bounds.top + edgePaint.strokeWidth / 2f,
          bounds.right - edgePaint.strokeWidth / 2f,
          bounds.bottom - edgePaint.strokeWidth / 2f
        )
        canvas.drawRoundRect(b, r, r, edgePaint)
        val s = RectF(bounds.left + inset, bounds.top + inset, bounds.right - inset, bounds.bottom - inset)
        canvas.drawRoundRect(s, max(0f, r - inset), max(0f, r - inset), stitchPaint)
      }
      override fun setAlpha(alpha: Int) {}
      override fun setColorFilter(colorFilter: ColorFilter?) {}
      @Deprecated("Deprecated in Java")
      override fun getOpacity(): Int = PixelFormat.TRANSLUCENT
    }
  }

  private fun makeArrowLeftIcon(color: Int): Drawable {
    val p = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      style = Paint.Style.STROKE
      strokeWidth = dpF(1.9f)
      strokeCap = Paint.Cap.ROUND
      strokeJoin = Paint.Join.ROUND
      this.color = color
    }
    return object : Drawable() {
      override fun draw(canvas: Canvas) {
        val w = bounds.width().toFloat()
        val h = bounds.height().toFloat()
        val path = Path().apply {
          moveTo(w * 0.78f, h * 0.50f)
          lineTo(w * 0.22f, h * 0.50f)
          moveTo(w * 0.46f, h * 0.26f)
          lineTo(w * 0.22f, h * 0.50f)
          lineTo(w * 0.46f, h * 0.74f)
        }
        canvas.drawPath(path, p)
      }
      override fun setAlpha(alpha: Int) { p.alpha = alpha }
      override fun setColorFilter(colorFilter: ColorFilter?) { p.colorFilter = colorFilter }
      @Deprecated("Deprecated in Java")
      override fun getOpacity(): Int = PixelFormat.TRANSLUCENT
    }
  }

  private fun makeCheckIcon(color: Int): Drawable {
    val p = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      style = Paint.Style.STROKE
      strokeWidth = dpF(2.1f)
      strokeCap = Paint.Cap.ROUND
      strokeJoin = Paint.Join.ROUND
      this.color = color
    }
    return object : Drawable() {
      override fun draw(canvas: Canvas) {
        val w = bounds.width().toFloat()
        val h = bounds.height().toFloat()
        val path = Path().apply {
          moveTo(w * 0.18f, h * 0.52f)
          lineTo(w * 0.41f, h * 0.75f)
          lineTo(w * 0.82f, h * 0.27f)
        }
        canvas.drawPath(path, p)
      }
      override fun setAlpha(alpha: Int) { p.alpha = alpha }
      override fun setColorFilter(colorFilter: ColorFilter?) { p.colorFilter = colorFilter }
      @Deprecated("Deprecated in Java")
      override fun getOpacity(): Int = PixelFormat.TRANSLUCENT
    }
  }

  private fun makeSparkleIcon(color: Int): Drawable {
    val p = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      style = Paint.Style.FILL
      this.color = color
    }
    return object : Drawable() {
      override fun draw(canvas: Canvas) {
        val w = bounds.width().toFloat()
        val h = bounds.height().toFloat()
        val cx = w / 2f
        val cy = h / 2f
        val r = minOf(w, h) * 0.46f
        val inner = r * 0.34f
        val path = Path().apply {
          moveTo(cx, cy - r)
          lineTo(cx + inner, cy - inner)
          lineTo(cx + r, cy)
          lineTo(cx + inner, cy + inner)
          lineTo(cx, cy + r)
          lineTo(cx - inner, cy + inner)
          lineTo(cx - r, cy)
          lineTo(cx - inner, cy - inner)
          close()
        }
        canvas.drawPath(path, p)
      }
      override fun setAlpha(alpha: Int) { p.alpha = alpha }
      override fun setColorFilter(colorFilter: ColorFilter?) { p.colorFilter = colorFilter }
      @Deprecated("Deprecated in Java")
      override fun getOpacity(): Int = PixelFormat.TRANSLUCENT
    }
  }

  private fun makeCloseIcon(color: Int): Drawable {
    val p = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      style = Paint.Style.STROKE
      strokeWidth = dpF(1.9f)
      strokeCap = Paint.Cap.ROUND
      this.color = color
    }
    return object : Drawable() {
      override fun draw(canvas: Canvas) {
        val w = bounds.width().toFloat()
        val h = bounds.height().toFloat()
        canvas.drawLine(w * 0.22f, h * 0.22f, w * 0.78f, h * 0.78f, p)
        canvas.drawLine(w * 0.78f, h * 0.22f, w * 0.22f, h * 0.78f, p)
      }
      override fun setAlpha(alpha: Int) { p.alpha = alpha }
      override fun setColorFilter(colorFilter: ColorFilter?) { p.colorFilter = colorFilter }
      @Deprecated("Deprecated in Java")
      override fun getOpacity(): Int = PixelFormat.TRANSLUCENT
    }
  }

  private fun dpF(value: Float): Float =
    TypedValue.applyDimension(
      TypedValue.COMPLEX_UNIT_DIP,
      value,
      resources.displayMetrics
    )

  private fun dp(value: Int): Int =
    TypedValue.applyDimension(
      TypedValue.COMPLEX_UNIT_DIP,
      value.toFloat(),
      resources.displayMetrics
    ).roundToInt()

  companion object {
    private const val WIDGET_PREFS_NAME = "expo.modules.widgets"
    private const val QUICK_AI_PREFS_NAME = QuickAiBridgeModule.PREFS_NAME
    private const val KEY_SNAPSHOT = QuickAiBridgeModule.KEY_SNAPSHOT
    private const val KEY_PENDING_TXS = QuickAiBridgeModule.KEY_PENDING_TXS
    private const val DEFAULT_SUPABASE_URL = "https://tpgwjpeqgoqveusjkmpw.supabase.co"
    private const val DEFAULT_SUPABASE_KEY = "sb_publishable_SMCpwgaWmMiAO7Zy9fS_Dg_KZnyCeLD"

    private val LEATHER_THEMES = mapOf(
      "navy" to LeatherTheme("navy", "#486077", "#243b50", "#142638", "#132536", "#a2b0bd"),
      "brown" to LeatherTheme("brown", "#ab7c55", "#835638", "#45291b", "#45291b", "#e0c3a6"),
      "black" to LeatherTheme("black", "#55595c", "#292b2c", "#121414", "#121414", "#b7b9b6"),
      "green" to LeatherTheme("green", "#5d725c", "#354b3d", "#1d2d23", "#1d2d23", "#bdc9b6"),
      "red" to LeatherTheme("red", "#a64f4f", "#702729", "#3c1518", "#3c1518", "#e1babc"),
      "tan" to LeatherTheme("tan", "#c9a273", "#a67443", "#694227", "#694227", "#f0d7b6")
    )

    private val PRESET_KEYS = setOf(
      "bdo", "bpi", "cash", "chinabank", "cimb", "coinsph", "eastwest", "gcash",
      "gotyme", "grabpay", "landbank", "maribank", "maya", "metrobank", "ownbank",
      "paypal", "pnb", "psbank", "rcbc", "securitybank", "shopeepay", "tonik",
      "unionbank", "unobank", "wise"
    )

    private val TONE_HEX = mapOf(
      "blue" to "#2d5a9e",
      "lime" to "#74804a",
      "yellow" to "#e2c37c",
      "mint" to "#446a56",
      "lilac" to "#676c8e",
      "navy" to "#3b5269",
      "coral" to "#9e6346",
      "ocean" to "#246e78",
      "plum" to "#644478",
      "sunset" to "#c2925b",
      "graphite" to "#4a4e53",
      "rose" to "#8f3b43"
    )

    private val EXPENSE_CATEGORIES = listOf(
      "Food" to "utensils",
      "Coffee" to "cup",
      "Groceries" to "cart",
      "Transport" to "car",
      "Fuel" to "fuel",
      "Bills" to "bolt",
      "Internet" to "wifi",
      "Load" to "phone",
      "Rent" to "home",
      "Shopping" to "bag",
      "Health" to "heart",
      "Personal" to "scissors",
      "Debt" to "card",
      "Loan" to "bank",
      "Fees" to "receipt",
      "Leisure" to "film",
      "Subs" to "sync",
      "Travel" to "plane",
      "Education" to "cap",
      "Family" to "users",
      "Gifts" to "gift",
      "Pets" to "paw",
      "Savings" to "wallet",
      "Repairs" to "wrench"
    )

    private val INCOME_CATEGORIES = listOf(
      "Salary" to "briefcase",
      "Freelance" to "laptop",
      "Business" to "cash",
      "Sideline" to "bag",
      "Bonus" to "star",
      "Commission" to "trend",
      "Allowance" to "wallet",
      "Interest" to "trend",
      "Dividend" to "percent",
      "Cashback" to "tag",
      "Refund" to "arrow-down",
      "Change" to "coin",
      "Repayment" to "swap",
      "Reimburse" to "check",
      "Loan" to "bank",
      "Rental" to "home",
      "Sales" to "cart",
      "Tip" to "star",
      "Gift" to "gift",
      "Prize" to "award",
      "Support" to "users"
    )
  }
}
