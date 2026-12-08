package io.github.ensayolab.littlesteps;

import android.content.Intent;
import android.provider.Settings;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Small plugin written in this repository (docs/native-notifications.md, Part 5),
 * so no third-party calendar code is needed. No permissions and no network.
 *
 * N3: openNotificationSettings. N4 adds addEvent (the phone's own calendar app,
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
}
