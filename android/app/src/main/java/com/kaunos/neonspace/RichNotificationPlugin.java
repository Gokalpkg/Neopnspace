package com.kaunos.neonspace;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.util.Log;
import androidx.core.app.NotificationManagerCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.lang.ref.WeakReference;
import java.util.Map;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Capacitor plugin for scheduling rich Android notifications with BigPictureStyle banners,
 * custom monochrome starfighter smallIcon, themed largeIcon, neon accent color, CTA actions,
 * reboot persistence, and deep-link action delivery.
 */
@CapacitorPlugin(name = "RichNotification")
public class RichNotificationPlugin extends Plugin {

    private static final String TAG = "NeonRichNotifPlugin";
    private static volatile WeakReference<RichNotificationPlugin> activeInstance = new WeakReference<>(null);
    private static volatile JSObject pendingLaunchAction = null;

    @Override
    public void load() {
        super.load();
        activeInstance = new WeakReference<>(this);
    }

    @Override
    protected void handleOnDestroy() {
        RichNotificationPlugin current = activeInstance.get();
        if (current == this) {
            activeInstance = new WeakReference<>(null);
        }
        super.handleOnDestroy();
    }

    /**
     * Called from MainActivity.onCreate and MainActivity.onNewIntent.
     * Dismisses the tapped notification (critical for CTA action buttons where setAutoCancel does not fire)
     * and dispatches the action metadata to JS.
     */
    public static void handleNotificationIntent(Context context, Intent intent) {
        if (context == null || intent == null) return;
        if (!intent.hasExtra(RichNotificationReceiver.EXTRA_ID)) return;

        int notifId = intent.getIntExtra(RichNotificationReceiver.EXTRA_ID, -1);
        String actionId = intent.getStringExtra(RichNotificationReceiver.EXTRA_ACTION_ID);
        String eventType = intent.getStringExtra(RichNotificationReceiver.EXTRA_EVENT_TYPE);

        if (notifId >= 0) {
            try {
                NotificationManagerCompat.from(context).cancel(notifId);
            } catch (Exception ignored) {}
        }

        // Prevent re-processing the same launch intent on activity recreation
        intent.removeExtra(RichNotificationReceiver.EXTRA_ID);
        intent.removeExtra(RichNotificationReceiver.EXTRA_ACTION_ID);
        intent.removeExtra(RichNotificationReceiver.EXTRA_EVENT_TYPE);

        if (actionId == null || actionId.isEmpty()) return;

        JSObject payload = new JSObject();
        payload.put("id", notifId);
        payload.put("actionId", actionId);
        payload.put("eventType", eventType != null ? eventType : "");
        payload.put("timestamp", System.currentTimeMillis());

        pendingLaunchAction = payload;

        RichNotificationPlugin plugin = activeInstance.get();
        if (plugin != null) {
            plugin.notifyListeners("richNotificationAction", payload, true);
        }
    }

    @PluginMethod
    public void consumePendingAction(PluginCall call) {
        JSObject action = pendingLaunchAction;
        pendingLaunchAction = null;
        JSObject ret = new JSObject();
        ret.put("action", action);
        call.resolve(ret);
    }

    @PluginMethod
    public void createChannel(PluginCall call) {
        Context context = getContext();
        if (context == null) {
            call.reject("Context unavailable");
            return;
        }
        String id = call.getString("id", RichNotificationReceiver.DEFAULT_CHANNEL_ID);
        String name = call.getString("name", "Cosmic Events & Alerts");
        String description = call.getString(
            "description",
            "Daily meteor storms, supply crates, boss alerts, and reactor charges"
        );
        RichNotificationReceiver.ensureChannel(context, id, name, description);
        call.resolve();
    }

    @PluginMethod
    public void schedule(PluginCall call) {
        Context context = getContext();
        if (context == null) {
            call.reject("Context unavailable");
            return;
        }
        JSArray notifications = call.getArray("notifications");
        if (notifications == null) {
            call.reject("Missing notifications array");
            return;
        }

        AlarmManager alarmManager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarmManager == null) {
            call.reject("AlarmManager unavailable");
            return;
        }

        SharedPreferences prefs = context.getSharedPreferences(RichNotificationReceiver.PREFS_NAME, Context.MODE_PRIVATE);
        SharedPreferences.Editor editor = prefs.edit();
        JSArray scheduledIds = new JSArray();

        for (int i = 0; i < notifications.length(); i++) {
            try {
                JSONObject item = notifications.getJSONObject(i);
                int id = item.getInt("id");
                String title = item.optString("title", "");
                String body = item.optString("body", "");
                String largeBody = item.optString("largeBody", "");
                String summaryText = item.optString("summaryText", "");
                String smallIcon = item.optString("smallIcon", "ic_stat_neon_space");
                String largeIcon = item.optString("largeIcon", "notif_icon_hero");
                String bigPicture = item.optString("bigPicture", "");
                String iconColor = item.optString("iconColor", RichNotificationReceiver.DEFAULT_ICON_COLOR);
                String channelId = item.optString("channelId", RichNotificationReceiver.DEFAULT_CHANNEL_ID);
                String channelName = item.optString("channelName", "Cosmic Events & Alerts");
                String channelDesc = item.optString(
                    "channelDescription",
                    "Daily meteor storms, supply crates, boss alerts, and reactor charges"
                );
                String actionId = item.optString("actionId", "open_event");
                String actionLabel = item.optString("actionLabel", "");
                String eventType = item.optString("eventType", "daily_event");
                long triggerAtMs = item.optLong("triggerAtMs", 0L);

                if (title.isEmpty() || body.isEmpty()) continue;

                RichNotificationReceiver.ensureChannel(context, channelId, channelName, channelDesc);

                long now = System.currentTimeMillis();
                if (triggerAtMs <= now + 500L) {
                    RichNotificationReceiver.postNotification(
                        context,
                        id,
                        title,
                        body,
                        largeBody,
                        summaryText,
                        smallIcon,
                        largeIcon,
                        bigPicture,
                        iconColor,
                        channelId,
                        actionId,
                        actionLabel,
                        eventType
                    );
                    scheduledIds.put(id);
                    continue;
                }

                // Persist full payload so BOOT_COMPLETED / MY_PACKAGE_REPLACED can restore alarms faithfully
                JSONObject stored = new JSONObject();
                stored.put("id", id);
                stored.put("title", title);
                stored.put("body", body);
                stored.put("largeBody", largeBody);
                stored.put("summaryText", summaryText);
                stored.put("smallIcon", smallIcon);
                stored.put("largeIcon", largeIcon);
                stored.put("bigPicture", bigPicture);
                stored.put("iconColor", iconColor);
                stored.put("channelId", channelId);
                stored.put("channelName", channelName);
                stored.put("channelDescription", channelDesc);
                stored.put("actionId", actionId);
                stored.put("actionLabel", actionLabel);
                stored.put("eventType", eventType);
                stored.put("triggerAtMs", triggerAtMs);

                Intent intent = RichNotificationReceiver.buildAlarmIntent(context, stored);

                int flags = PendingIntent.FLAG_UPDATE_CURRENT;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    flags |= PendingIntent.FLAG_IMMUTABLE;
                }
                PendingIntent pi = PendingIntent.getBroadcast(context, id, intent, flags);

                RichNotificationReceiver.scheduleAlarmSafely(alarmManager, triggerAtMs, pi);
                editor.putString("pending_" + id, stored.toString());

                scheduledIds.put(id);
            } catch (JSONException e) {
                Log.w(TAG, "Skipping malformed notification entry at index " + i, e);
            }
        }

        editor.apply();

        JSObject ret = new JSObject();
        ret.put("scheduled", scheduledIds);
        call.resolve(ret);
    }

    @PluginMethod
    public void cancel(PluginCall call) {
        Context context = getContext();
        if (context == null) {
            call.reject("Context unavailable");
            return;
        }
        JSArray notifications = call.getArray("notifications");
        if (notifications == null) {
            call.resolve();
            return;
        }

        AlarmManager alarmManager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        NotificationManagerCompat nmCompat = NotificationManagerCompat.from(context);
        SharedPreferences prefs = context.getSharedPreferences(RichNotificationReceiver.PREFS_NAME, Context.MODE_PRIVATE);
        SharedPreferences.Editor editor = prefs.edit();

        int flags = PendingIntent.FLAG_NO_CREATE;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            flags |= PendingIntent.FLAG_IMMUTABLE;
        }

        for (int i = 0; i < notifications.length(); i++) {
            try {
                JSONObject item = notifications.getJSONObject(i);
                int id = item.getInt("id");
                nmCompat.cancel(id);
                if (alarmManager != null) {
                    Intent intent = new Intent(context, RichNotificationReceiver.class);
                    PendingIntent pi = PendingIntent.getBroadcast(context, id, intent, flags);
                    if (pi != null) {
                        alarmManager.cancel(pi);
                        pi.cancel();
                    }
                }
                editor.remove("pending_" + id);
            } catch (JSONException ignored) {}
        }

        editor.apply();
        call.resolve();
    }

    @PluginMethod
    public void getPending(PluginCall call) {
        Context context = getContext();
        if (context == null) {
            call.reject("Context unavailable");
            return;
        }
        SharedPreferences prefs = context.getSharedPreferences(RichNotificationReceiver.PREFS_NAME, Context.MODE_PRIVATE);
        Map<String, ?> all = prefs.getAll();
        JSArray list = new JSArray();
        long now = System.currentTimeMillis();
        SharedPreferences.Editor editor = prefs.edit();
        boolean pruned = false;

        for (Map.Entry<String, ?> entry : all.entrySet()) {
            if (!entry.getKey().startsWith("pending_")) continue;
            Object val = entry.getValue();
            if (!(val instanceof String)) continue;
            try {
                JSONObject meta = new JSONObject((String) val);
                long triggerAtMs = meta.optLong("triggerAtMs", 0L);
                if (triggerAtMs > 0L && triggerAtMs < now - 60000L) {
                    editor.remove(entry.getKey());
                    pruned = true;
                    continue;
                }
                list.put(meta);
            } catch (JSONException ignored) {}
        }
        if (pruned) {
            editor.apply();
        }

        JSObject ret = new JSObject();
        ret.put("notifications", list);
        call.resolve(ret);
    }
}
