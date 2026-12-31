package com.kaunos.neonspace;

import android.Manifest;
import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.os.Build;
import android.util.Log;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;
import java.util.Map;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Delivers rich cyberpunk notifications with BigPictureStyle artwork, themed largeIcon,
 * custom monochrome starfighter smallIcon, neon accent color, subText badge, and CTA button.
 * Also restores pending alarms after device reboot or app update.
 * Bitmaps are decoded at delivery time to avoid AlarmManager/Binder TransactionTooLargeException.
 */
public class RichNotificationReceiver extends BroadcastReceiver {

    private static final String TAG = "NeonRichNotif";

    public static final String PREFS_NAME = "neon_rich_notif_prefs";
    public static final String EXTRA_ID = "rich_notif_id";
    public static final String EXTRA_TITLE = "rich_notif_title";
    public static final String EXTRA_BODY = "rich_notif_body";
    public static final String EXTRA_LARGE_BODY = "rich_notif_large_body";
    public static final String EXTRA_SUMMARY_TEXT = "rich_notif_summary_text";
    public static final String EXTRA_SMALL_ICON = "rich_notif_small_icon";
    public static final String EXTRA_LARGE_ICON = "rich_notif_large_icon";
    public static final String EXTRA_BIG_PICTURE = "rich_notif_big_picture";
    public static final String EXTRA_ICON_COLOR = "rich_notif_icon_color";
    public static final String EXTRA_CHANNEL_ID = "rich_notif_channel_id";
    public static final String EXTRA_CHANNEL_NAME = "rich_notif_channel_name";
    public static final String EXTRA_CHANNEL_DESC = "rich_notif_channel_desc";
    public static final String EXTRA_ACTION_ID = "rich_notif_action_id";
    public static final String EXTRA_ACTION_LABEL = "rich_notif_action_label";
    public static final String EXTRA_EVENT_TYPE = "rich_notif_event_type";

    public static final String DEFAULT_CHANNEL_ID = "neon_cosmic_events_v2";
    public static final String LEGACY_CHANNEL_ID = "neon_daily_events";
    public static final String DEFAULT_ICON_COLOR = "#00F0FF";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (context == null || intent == null) return;

        String action = intent.getAction();
        if (
            Intent.ACTION_BOOT_COMPLETED.equals(action) ||
            Intent.ACTION_MY_PACKAGE_REPLACED.equals(action) ||
            "android.intent.action.QUICKBOOT_POWERON".equals(action)
        ) {
            restorePendingAlarms(context);
            return;
        }

        int id = intent.getIntExtra(EXTRA_ID, 1001);
        String title = intent.getStringExtra(EXTRA_TITLE);
        String body = intent.getStringExtra(EXTRA_BODY);
        String largeBody = intent.getStringExtra(EXTRA_LARGE_BODY);
        String summaryText = intent.getStringExtra(EXTRA_SUMMARY_TEXT);
        String smallIconName = intent.getStringExtra(EXTRA_SMALL_ICON);
        String largeIconName = intent.getStringExtra(EXTRA_LARGE_ICON);
        String bigPictureName = intent.getStringExtra(EXTRA_BIG_PICTURE);
        String iconColor = intent.getStringExtra(EXTRA_ICON_COLOR);
        String channelId = intent.getStringExtra(EXTRA_CHANNEL_ID);
        String channelName = intent.getStringExtra(EXTRA_CHANNEL_NAME);
        String channelDesc = intent.getStringExtra(EXTRA_CHANNEL_DESC);
        String actionId = intent.getStringExtra(EXTRA_ACTION_ID);
        String actionLabel = intent.getStringExtra(EXTRA_ACTION_LABEL);
        String eventType = intent.getStringExtra(EXTRA_EVENT_TYPE);

        if (title == null || body == null) return;
        if (channelId == null || channelId.isEmpty()) {
            channelId = DEFAULT_CHANNEL_ID;
        }

        // Remove from pending store now that it is being delivered
        try {
            SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            prefs.edit().remove("pending_" + id).apply();
        } catch (Exception ignored) {}

        ensureChannel(
            context,
            channelId,
            channelName != null && !channelName.isEmpty() ? channelName : "Cosmic Events & Alerts",
            channelDesc != null && !channelDesc.isEmpty()
                ? channelDesc
                : "Daily meteor storms, supply crates, boss alerts, and reactor charges"
        );

        postNotification(
            context,
            id,
            title,
            body,
            largeBody,
            summaryText,
            smallIconName,
            largeIconName,
            bigPictureName,
            iconColor,
            channelId,
            actionId,
            actionLabel,
            eventType
        );
    }

    public static void restorePendingAlarms(Context context) {
        if (context == null) return;
        AlarmManager alarmManager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarmManager == null) return;

        SharedPreferences prefs;
        try {
            prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        } catch (Exception e) {
            Log.w(TAG, "Unable to read prefs during boot restore", e);
            return;
        }

        Map<String, ?> all = prefs.getAll();
        if (all == null || all.isEmpty()) return;

        long now = System.currentTimeMillis();
        SharedPreferences.Editor editor = prefs.edit();
        boolean pruned = false;

        for (Map.Entry<String, ?> entry : all.entrySet()) {
            if (!entry.getKey().startsWith("pending_")) continue;
            Object val = entry.getValue();
            if (!(val instanceof String)) continue;
            try {
                JSONObject item = new JSONObject((String) val);
                int id = item.optInt("id", -1);
                String title = item.optString("title", "");
                String body = item.optString("body", "");
                long triggerAtMs = item.optLong("triggerAtMs", 0L);

                if (id < 0 || title.isEmpty() || body.isEmpty() || triggerAtMs <= now) {
                    editor.remove(entry.getKey());
                    pruned = true;
                    continue;
                }

                Intent alarmIntent = buildAlarmIntent(context, item);
                int flags = PendingIntent.FLAG_UPDATE_CURRENT;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    flags |= PendingIntent.FLAG_IMMUTABLE;
                }
                PendingIntent pi = PendingIntent.getBroadcast(context, id, alarmIntent, flags);
                scheduleAlarmSafely(alarmManager, triggerAtMs, pi);
            } catch (JSONException e) {
                editor.remove(entry.getKey());
                pruned = true;
            }
        }

        if (pruned) {
            editor.apply();
        }
    }

    public static Intent buildAlarmIntent(Context context, JSONObject item) {
        Intent intent = new Intent(context, RichNotificationReceiver.class);
        intent.putExtra(EXTRA_ID, item.optInt("id", 1001));
        intent.putExtra(EXTRA_TITLE, item.optString("title", ""));
        intent.putExtra(EXTRA_BODY, item.optString("body", ""));
        intent.putExtra(EXTRA_LARGE_BODY, item.optString("largeBody", ""));
        intent.putExtra(EXTRA_SUMMARY_TEXT, item.optString("summaryText", ""));
        intent.putExtra(EXTRA_SMALL_ICON, item.optString("smallIcon", "ic_stat_neon_space"));
        intent.putExtra(EXTRA_LARGE_ICON, item.optString("largeIcon", "notif_icon_hero"));
        intent.putExtra(EXTRA_BIG_PICTURE, item.optString("bigPicture", ""));
        intent.putExtra(EXTRA_ICON_COLOR, item.optString("iconColor", DEFAULT_ICON_COLOR));
        intent.putExtra(EXTRA_CHANNEL_ID, item.optString("channelId", DEFAULT_CHANNEL_ID));
        intent.putExtra(EXTRA_CHANNEL_NAME, item.optString("channelName", "Cosmic Events & Alerts"));
        intent.putExtra(
            EXTRA_CHANNEL_DESC,
            item.optString("channelDescription", "Daily meteor storms, supply crates, boss alerts, and reactor charges")
        );
        intent.putExtra(EXTRA_ACTION_ID, item.optString("actionId", "open_event"));
        intent.putExtra(EXTRA_ACTION_LABEL, item.optString("actionLabel", ""));
        intent.putExtra(EXTRA_EVENT_TYPE, item.optString("eventType", "daily_event"));
        return intent;
    }

    public static void scheduleAlarmSafely(AlarmManager alarmManager, long triggerAtMs, PendingIntent pi) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            if (alarmManager.canScheduleExactAlarms()) {
                alarmManager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pi);
            } else {
                alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pi);
            }
        } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            alarmManager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pi);
        } else {
            alarmManager.setExact(AlarmManager.RTC_WAKEUP, triggerAtMs, pi);
        }
    }

    public static void ensureChannel(Context context, String channelId, String name, String description) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager nm = context.getSystemService(NotificationManager.class);
            if (nm == null) return;

            // Remove deprecated v1 channel that referenced a nonexistent raw sound
            if (!LEGACY_CHANNEL_ID.equals(channelId)) {
                try {
                    if (nm.getNotificationChannel(LEGACY_CHANNEL_ID) != null) {
                        nm.deleteNotificationChannel(LEGACY_CHANNEL_ID);
                    }
                } catch (Exception ignored) {}
            }

            NotificationChannel existing = nm.getNotificationChannel(channelId);
            if (existing != null) return;

            NotificationChannel channel = new NotificationChannel(
                channelId,
                name,
                NotificationManager.IMPORTANCE_HIGH
            );
            channel.setDescription(description);
            channel.enableLights(true);
            channel.setLightColor(Color.parseColor(DEFAULT_ICON_COLOR));
            channel.enableVibration(true);
            channel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            nm.createNotificationChannel(channel);
        }
    }

    public static boolean postNotification(
        Context context,
        int id,
        String title,
        String body,
        String largeBody,
        String summaryText,
        String smallIconName,
        String largeIconName,
        String bigPictureName,
        String iconColorHex,
        String channelId,
        String actionId,
        String actionLabel,
        String eventType
    ) {
        NotificationManagerCompat nmCompat = NotificationManagerCompat.from(context);
        if (!nmCompat.areNotificationsEnabled()) {
            Log.w(TAG, "Notifications disabled by user; skipping id=" + id);
            return false;
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED) {
                Log.w(TAG, "POST_NOTIFICATIONS permission missing; skipping id=" + id);
                return false;
            }
        }

        String pkg = context.getPackageName();

        int smallIconRes = resolveDrawable(context, smallIconName, pkg);
        if (smallIconRes == 0) {
            smallIconRes = R.drawable.ic_stat_neon_space;
        }

        Bitmap largeIconBitmap = decodeDrawableBitmap(context, largeIconName, pkg);
        Bitmap bigPictureBitmap = decodeDrawableBitmap(context, bigPictureName, pkg);

        int accentColor = Color.parseColor(DEFAULT_ICON_COLOR);
        if (iconColorHex != null && !iconColorHex.isEmpty()) {
            try {
                accentColor = Color.parseColor(iconColorHex);
            } catch (IllegalArgumentException ignored) {}
        }

        int piFlags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            piFlags |= PendingIntent.FLAG_IMMUTABLE;
        }

        Intent launchIntent = new Intent(context, MainActivity.class);
        launchIntent.setAction(Intent.ACTION_MAIN);
        launchIntent.addCategory(Intent.CATEGORY_LAUNCHER);
        launchIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        launchIntent.putExtra(EXTRA_ID, id);
        launchIntent.putExtra(EXTRA_ACTION_ID, "tap");
        if (eventType != null) {
            launchIntent.putExtra(EXTRA_EVENT_TYPE, eventType);
        }

        PendingIntent contentPendingIntent = PendingIntent.getActivity(context, id, launchIntent, piFlags);

        NotificationCompat.Builder builder = new NotificationCompat.Builder(context, channelId)
            .setSmallIcon(smallIconRes)
            .setContentTitle(title)
            .setContentText(body)
            .setColor(accentColor)
            .setAutoCancel(true)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_EVENT)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setDefaults(Notification.DEFAULT_ALL)
            .setContentIntent(contentPendingIntent);

        if (summaryText != null && !summaryText.isEmpty()) {
            builder.setSubText(summaryText);
        }

        if (largeIconBitmap != null) {
            builder.setLargeIcon(largeIconBitmap);
        }

        String expandedText = (largeBody != null && !largeBody.isEmpty()) ? largeBody : body;

        if (bigPictureBitmap != null) {
            NotificationCompat.BigPictureStyle bigPicStyle = new NotificationCompat.BigPictureStyle()
                .bigPicture(bigPictureBitmap)
                .bigLargeIcon((Bitmap) null)
                .setBigContentTitle(title)
                .setSummaryText(body);
            builder.setStyle(bigPicStyle);
        } else {
            NotificationCompat.BigTextStyle bigTextStyle = new NotificationCompat.BigTextStyle()
                .bigText(expandedText)
                .setBigContentTitle(title);
            if (summaryText != null && !summaryText.isEmpty()) {
                bigTextStyle.setSummaryText(summaryText);
            }
            builder.setStyle(bigTextStyle);
        }

        if (actionLabel != null && !actionLabel.isEmpty()) {
            String resolvedActionId = (actionId != null && !actionId.isEmpty()) ? actionId : "open_event";
            Intent actionIntent = new Intent(context, MainActivity.class);
            actionIntent.setAction("com.kaunos.neonspace.RICH_NOTIF_ACTION_" + resolvedActionId);
            actionIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            actionIntent.putExtra(EXTRA_ID, id);
            actionIntent.putExtra(EXTRA_ACTION_ID, resolvedActionId);
            if (eventType != null) {
                actionIntent.putExtra(EXTRA_EVENT_TYPE, eventType);
            }
            PendingIntent actionPendingIntent = PendingIntent.getActivity(
                context,
                id * 31 + resolvedActionId.hashCode(),
                actionIntent,
                piFlags
            );
            builder.addAction(0, actionLabel, actionPendingIntent);
        }

        try {
            nmCompat.notify(id, builder.build());
            return true;
        } catch (SecurityException se) {
            Log.w(TAG, "SecurityException posting notification id=" + id, se);
            return false;
        }
    }

    private static int resolveDrawable(Context context, String name, String pkg) {
        if (name == null || name.isEmpty()) return 0;
        String clean = name.trim();
        int dot = clean.lastIndexOf('.');
        if (dot > 0) {
            clean = clean.substring(0, dot);
        }
        return context.getResources().getIdentifier(clean, "drawable", pkg);
    }

    private static Bitmap decodeDrawableBitmap(Context context, String name, String pkg) {
        int resId = resolveDrawable(context, name, pkg);
        if (resId == 0) return null;
        try {
            return BitmapFactory.decodeResource(context.getResources(), resId);
        } catch (Throwable t) {
            Log.w(TAG, "Failed to decode drawable bitmap: " + name, t);
            return null;
        }
    }
}
