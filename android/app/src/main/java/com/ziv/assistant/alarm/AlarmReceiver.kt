package com.ziv.assistant.alarm

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import com.ziv.assistant.R

class AlarmReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context, intent: Intent) {
        when (intent.action) {
            ACTION_STOP_ALARM -> {
                AlarmPlayer.stop()
                val alarmId = intent.getIntExtra(EXTRA_ALARM_ID, NOTIFICATION_ID)
                NotificationManagerCompat.from(context).cancel(alarmId)
            }
            ACTION_TRIGGER_ALARM -> {
                val alarmId = intent.getIntExtra(EXTRA_ALARM_ID, NOTIFICATION_ID)
                val label = intent.getStringExtra(EXTRA_LABEL)?.ifBlank { "Alarm" } ?: "Alarm"
                val songUri = intent.getStringExtra(EXTRA_SONG_URI)

                AlarmPlayer.play(context, songUri)
                showAlarmNotification(context, alarmId, label)
            }
        }
    }

    private fun showAlarmNotification(context: Context, alarmId: Int, label: String) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "ZIV Mini Alarms",
                NotificationManager.IMPORTANCE_HIGH
            )
            val manager = context.getSystemService(NotificationManager::class.java)
            manager?.createNotificationChannel(channel)
        }

        val stopIntent = Intent(context, AlarmReceiver::class.java).apply {
            action = ACTION_STOP_ALARM
            putExtra(EXTRA_ALARM_ID, alarmId)
        }
        val stopPendingIntent = PendingIntent.getBroadcast(
            context,
            alarmId + 10_000,
            stopIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val notification = NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_ziv_logo)
            .setContentTitle("ZIV Mini Alarm")
            .setContentText(label)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setOngoing(true)
            .addAction(0, "Stop", stopPendingIntent)
            .build()

        runCatching {
            NotificationManagerCompat.from(context).notify(alarmId, notification)
        }
    }

    companion object {
        const val ACTION_TRIGGER_ALARM = "com.ziv.assistant.ACTION_TRIGGER_ALARM"
        const val ACTION_STOP_ALARM = "com.ziv.assistant.ACTION_STOP_ALARM"
        const val EXTRA_ALARM_ID = "extra_alarm_id"
        const val EXTRA_LABEL = "extra_label"
        const val EXTRA_SONG_URI = "extra_song_uri"
        private const val CHANNEL_ID = "ziv_alarms"
        private const val NOTIFICATION_ID = 2001
    }
}
