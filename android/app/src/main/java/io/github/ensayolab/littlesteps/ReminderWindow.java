package io.github.ensayolab.littlesteps;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import com.capacitorjs.plugins.localnotifications.TimedNotificationPublisher;
import java.util.Map;

/**
 * Narrows a scheduled reminder's delivery window to 10 minutes
 * (docs/native-notifications.md, Part 3; Tim, 8 Dec 2026).
 *
 * The notifications plugin sets an inexact alarm, which Android may deliver up
 * to an hour late. Without the exact-alarm permission, Android still allows a
 * window of 10 minutes (setWindow). Windowed alarms wait while the phone is in
 * deep sleep (Doze), so a backup alarm that is allowed while idle starts at the
 * end of the window. Whichever fires first hands over to the plugin's own
 * publisher, which shows the notification; the other then does nothing, so a
 * reminder is never shown twice. No permission and no network.
 */
public final class ReminderWindow {

    static final long WINDOW_MS = 10 * 60 * 1000L;
    static final String ACTION_WINDOW = "io.github.ensayolab.littlesteps.REMINDER_WINDOW";
    static final String ACTION_BACKUP = "io.github.ensayolab.littlesteps.REMINDER_BACKUP";
    static final String EXTRA_ID = "id";
    static final String EXTRA_AT = "at";
    static final String EXTRA_TARGET = "target";
    private static final String PREFS = "littlesteps_reminder_window";
    private static final long KEEP_MS = 40L * 24 * 60 * 60 * 1000;

    private ReminderWindow() {}

    /** The plugin's alarm handle for a notification, if the plugin has one scheduled. */
    private static PendingIntent pluginIntent(Context c, int id) {
        int flags = PendingIntent.FLAG_NO_CREATE;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) flags |= PendingIntent.FLAG_MUTABLE;
        return PendingIntent.getBroadcast(c, id, new Intent(c, TimedNotificationPublisher.class), flags);
    }

    private static PendingIntent ours(Context c, int id, String action, PendingIntent target, long at, boolean create) {
        Intent i = new Intent(c, ReminderWindowReceiver.class).setAction(action);
        if (target != null) {
            i.putExtra(EXTRA_ID, id).putExtra(EXTRA_AT, at).putExtra(EXTRA_TARGET, target);
        }
        int flags = PendingIntent.FLAG_IMMUTABLE | (create ? PendingIntent.FLAG_UPDATE_CURRENT : PendingIntent.FLAG_NO_CREATE);
        return PendingIntent.getBroadcast(c, id, i, flags);
    }

    /** Replace the plugin's alarm for `id` by a 10-minute window from `at`, plus the backup. */
    static void apply(Context c, int id, long at) {
        if (at <= System.currentTimeMillis()) return;
        PendingIntent target = pluginIntent(c, id);
        if (target == null) return;
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        am.cancel(target);
        am.setWindow(AlarmManager.RTC_WAKEUP, at, WINDOW_MS, ours(c, id, ACTION_WINDOW, target, at, true));
        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at + WINDOW_MS, ours(c, id, ACTION_BACKUP, target, at, true));
        prune(c);
    }

    /** Cancel our two alarms for `id` (the plugin cancels its own). */
    static void cancel(Context c, int id) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        for (String action : new String[] {ACTION_WINDOW, ACTION_BACKUP}) {
            PendingIntent pi = ours(c, id, action, null, 0, false);
            if (pi != null) {
                am.cancel(pi);
                pi.cancel();
            }
        }
    }

    /** True the first time it's called for this reminder (id and time), false after that. */
    static synchronized boolean claim(Context c, int id, long at) {
        SharedPreferences p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        String key = id + ":" + at;
        if (p.contains(key)) return false;
        p.edit().putLong(key, System.currentTimeMillis()).apply();
        return true;
    }

    /** Forget fired reminders older than 40 days. */
    private static void prune(Context c) {
        SharedPreferences p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        long cutoff = System.currentTimeMillis() - KEEP_MS;
        SharedPreferences.Editor e = p.edit();
        for (Map.Entry<String, ?> entry : p.getAll().entrySet()) {
            if (entry.getValue() instanceof Long && (Long) entry.getValue() < cutoff) e.remove(entry.getKey());
        }
        e.apply();
    }

    /** Receives both alarms; only the first one for a reminder shows it. */
    public static class ReminderWindowReceiver extends BroadcastReceiver {
        @Override
        public void onReceive(Context c, Intent intent) {
            int id = intent.getIntExtra(EXTRA_ID, Integer.MIN_VALUE);
            long at = intent.getLongExtra(EXTRA_AT, 0);
            PendingIntent target;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                target = intent.getParcelableExtra(EXTRA_TARGET, PendingIntent.class);
            } else {
                target = intent.getParcelableExtra(EXTRA_TARGET);
            }
            if (id == Integer.MIN_VALUE || target == null || !claim(c, id, at)) return;
            // The other alarm is no longer needed.
            String other = ACTION_WINDOW.equals(intent.getAction()) ? ACTION_BACKUP : ACTION_WINDOW;
            PendingIntent otherPi = ours(c, id, other, null, 0, false);
            if (otherPi != null) {
                ((AlarmManager) c.getSystemService(Context.ALARM_SERVICE)).cancel(otherPi);
            }
            try {
                target.send();
            } catch (PendingIntent.CanceledException e) {
                // Cancelled in the meantime (day ticked, plan changed): show nothing.
            }
        }
    }
}
