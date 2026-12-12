package com.example.fintrack_flutter

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.content.Context
import android.content.Intent
import android.content.SharedPreferences
import android.os.Bundle
import android.view.View
import android.widget.RemoteViews
import es.antonborri.home_widget.HomeWidgetPlugin
import es.antonborri.home_widget.HomeWidgetProvider
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone

class FinStackWidgetProvider : HomeWidgetProvider() {
    override fun onUpdate(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray,
        widgetData: SharedPreferences,
    ) {
        val period = SimpleDateFormat("yyyy-MM", Locale.ROOT).apply {
            timeZone = TimeZone.getTimeZone("Asia/Kolkata")
        }.format(Date())
        val snapshot = widgetData.getString("finstack_snapshot", null)?.let { raw ->
            runCatching { JSONObject(raw) }.getOrNull()
        }?.takeIf { item ->
            item.optString("period") == period &&
                listOf("month", "net", "income", "spent").all { item.optString(it).isNotBlank() }
        }
        val pending = PendingIntent.getActivity(
            context, 0, Intent(context, MainActivity::class.java),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        for (id in appWidgetIds) {
            val width = appWidgetManager.getAppWidgetOptions(id)
                .getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH)
            val showDetails = snapshot != null && width >= 240
            val views = RemoteViews(context.packageName, R.layout.finstack_widget).apply {
                setViewVisibility(R.id.widget_content, if (snapshot == null) View.GONE else View.VISIBLE)
                setViewVisibility(R.id.widget_empty, if (snapshot == null) View.VISIBLE else View.GONE)
                setViewVisibility(R.id.widget_details, if (showDetails) View.VISIBLE else View.GONE)
                setViewVisibility(R.id.widget_separator, if (showDetails) View.VISIBLE else View.GONE)
                if (snapshot != null) {
                    setTextViewText(R.id.widget_month, snapshot.getString("month"))
                    setTextViewText(R.id.widget_net, snapshot.getString("net"))
                    if (showDetails) {
                        setTextViewText(R.id.widget_income, snapshot.getString("income"))
                        setTextViewText(R.id.widget_spent, snapshot.getString("spent"))
                    }
                }
                setOnClickPendingIntent(R.id.widget_root, pending)
            }
            appWidgetManager.updateAppWidget(id, views)
        }
    }

    override fun onAppWidgetOptionsChanged(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetId: Int,
        newOptions: Bundle,
    ) {
        onUpdate(context, appWidgetManager, intArrayOf(appWidgetId), HomeWidgetPlugin.getData(context))
    }
}
