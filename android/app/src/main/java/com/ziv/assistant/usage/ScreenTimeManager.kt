package com.ziv.assistant.usage

import android.app.AppOpsManager
import android.app.usage.UsageStatsManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Process
import android.provider.Settings
import org.json.JSONArray
import org.json.JSONObject
import java.util.Calendar

class ScreenTimeManager(private val context: Context) {

    fun hasUsageAccess(): Boolean {
        val appOps = context.getSystemService(Context.APP_OPS_SERVICE) as? AppOpsManager ?: return false
        val mode = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            appOps.unsafeCheckOpNoThrow(
                AppOpsManager.OPSTR_GET_USAGE_STATS,
                Process.myUid(),
                context.packageName
            )
        } else {
            @Suppress("DEPRECATION")
            appOps.checkOpNoThrow(
                AppOpsManager.OPSTR_GET_USAGE_STATS,
                Process.myUid(),
                context.packageName
            )
        }
        return mode == AppOpsManager.MODE_ALLOWED
    }

    fun openUsageAccessSettings(): Boolean {
        return runCatching {
            val intent = Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            context.startActivity(intent)
            true
        }.getOrDefault(false)
    }

    fun getTodayScreenTime(): JSONObject {
        if (!hasUsageAccess()) {
            return JSONObject()
                .put("permissionGranted", false)
                .put("totalMinutes", 0)
                .put("apps", JSONArray())
        }

        val usm = context.getSystemService(Context.USAGE_STATS_SERVICE) as? UsageStatsManager
            ?: return JSONObject()
                .put("permissionGranted", true)
                .put("totalMinutes", 0)
                .put("apps", JSONArray())

        val cal = Calendar.getInstance().apply {
            set(Calendar.HOUR_OF_DAY, 0)
            set(Calendar.MINUTE, 0)
            set(Calendar.SECOND, 0)
            set(Calendar.MILLISECOND, 0)
        }
        val startMs = cal.timeInMillis
        val endMs = System.currentTimeMillis()

        val stats = usm.queryUsageStats(UsageStatsManager.INTERVAL_DAILY, startMs, endMs)
            ?.filter { it.totalTimeInForeground >= 60_000L }
            ?.groupBy { it.packageName }
            ?.mapValues { entry -> entry.value.sumOf { it.totalTimeInForeground } }
            ?: emptyMap()

        val totalMs = stats.values.sum()
        val pm = context.packageManager

        val topApps = stats.entries
            .sortedByDescending { it.value }
            .take(4)
            .map { (pkg, ms) ->
                val label = runCatching {
                    val info = pm.getApplicationInfo(pkg, PackageManager.GET_META_DATA)
                    pm.getApplicationLabel(info).toString()
                }.getOrDefault(pkg.substringAfterLast('.'))

                JSONObject()
                    .put("name", label)
                    .put("minutes", (ms / 60_000L).toInt())
            }

        val appsArray = JSONArray()
        topApps.forEach { appsArray.put(it) }

        return JSONObject()
            .put("permissionGranted", true)
            .put("totalMinutes", (totalMs / 60_000L).toInt())
            .put("apps", appsArray)
    }
}
