package com.justinsantos.mywallet

import android.content.Context
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

/**
 * Lock-free SharedPreferences bridge between React Native and QuickAiOverlayActivity.
 * Keeps Quick AI completely off `my_wallet_v2.db` so Android's system libsqlite never
 * conflicts with expo-sqlite's bundled SQLite WAL locks inside the same process.
 */
class QuickAiBridgeModule(reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = "QuickAiBridge"

  private fun prefs() =
    reactApplicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

  @ReactMethod
  fun saveSnapshot(snapshotJson: String) {
    prefs().edit().putString(KEY_SNAPSHOT, snapshotJson).apply()
  }

  @ReactMethod
  fun consumePendingTransactions(promise: Promise) {
    try {
      val sp = prefs()
      val raw = sp.getString(KEY_PENDING_TXS, "[]") ?: "[]"
      if (raw != "[]" && raw.isNotBlank()) {
        sp.edit().putString(KEY_PENDING_TXS, "[]").commit()
      }
      promise.resolve(raw)
    } catch (e: Throwable) {
      promise.resolve("[]")
    }
  }

  /**
   * Returns a JSON map of `{ [widgetName]: boolean }` reflecting each widget's
   * independent eye-toggle `isHidden` preference saved inside expo-widgets storage.
   */
  @ReactMethod(isBlockingSynchronousMethod = true)
  fun getWidgetVisibilityState(): String {
    return try {
      val sp = reactApplicationContext.getSharedPreferences(
        "expo.modules.widgets",
        Context.MODE_PRIVATE
      )
      val names = listOf(
        "QuickLogWidget",
        "MonthlyPulseWidget",
        "QuickLogCompactWidget",
        "MonthlyPulseCompactWidget",
        "WalletsStackWidget"
      )
      val result = org.json.JSONObject()
      for (name in names) {
        val raw = sp.getString("__expo_widgets_${name}_props", null) ?: continue
        runCatching {
          val obj = org.json.JSONObject(raw)
          if (obj.has("isHidden")) {
            result.put(name, obj.optBoolean("isHidden", false))
          }
        }
      }
      result.toString()
    } catch (_: Throwable) {
      "{}"
    }
  }

  companion object {
    const val PREFS_NAME = "pitaka_quick_ai_prefs"
    const val KEY_SNAPSHOT = "snapshot_json"
    const val KEY_PENDING_TXS = "pending_txs"
  }
}
