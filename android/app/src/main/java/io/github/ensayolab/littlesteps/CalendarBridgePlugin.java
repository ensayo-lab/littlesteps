package io.github.ensayolab.littlesteps;

import android.content.Intent;
import android.provider.Settings;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Small plugin written in this repository (docs/native-notifications.md, Part 5),
 * so no third-party calendar code is needed. No permissions and no network.
 *
 * N3: openNotificationSettings, and the 10-minute delivery window for reminders
 * (ReminderWindow). N4 adds addEvent (the phone's own calendar app,
 * filled in, via Intent.ACTION_INSERT).
 */
@CapacitorPlugin(name = "CalendarBridge")
public class CalendarBridgePlugin extends Plugin {

    /** Opens this app's notification settings, so a parent can turn reminders back on. */
    @PluginMethod
    public void openNotificationSettings(PluginCall call) {
        Intent intent = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
        intent.putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName());
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(intent);
        call.resolve();
    }

    /** Narrow each reminder's delivery window to 10 minutes: items = [{ id, at (ms) }]. */
    @PluginMethod
    public void tightenWindows(PluginCall call) {
        JSArray items = call.getArray("items");
        try {
            for (int i = 0; items != null && i < items.length(); i++) {
                JSObject item = JSObject.fromJSONObject(items.getJSONObject(i));
                ReminderWindow.apply(getContext(), item.getInteger("id"), item.getLong("at"));
            }
            call.resolve();
        } catch (Exception e) {
            call.reject("tightenWindows failed", e);
        }
    }

    /** Cancel the window alarms for these ids: ids = [number]. */
    @PluginMethod
    public void cancelWindows(PluginCall call) {
        JSArray ids = call.getArray("ids");
        try {
            for (int i = 0; ids != null && i < ids.length(); i++) {
                ReminderWindow.cancel(getContext(), ids.getInt(i));
            }
            call.resolve();
        } catch (Exception e) {
            call.reject("cancelWindows failed", e);
        }
    }
}
