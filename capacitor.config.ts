import { readFileSync } from 'node:fs';
import type { CapacitorConfig } from '@capacitor/cli';

// Native app shell (docs/native-notifications.md, Part 1).
// The web code comes from `npm run build:native` (dist-native, no service worker).
const ui = JSON.parse(readFileSync('content/ui.json', 'utf-8')) as { app_name: string };

const config: CapacitorConfig = {
  // Tim to confirm before the first APK goes to testers: a changed id makes
  // Android treat it as a different app, so testers would lose their data.
  appId: 'io.github.ensayolab.littlesteps',
  appName: ui.app_name,
  webDir: 'dist-native',
  plugins: {
    // Android 15 draws apps edge to edge. With viewport-fit=cover (index.html)
    // the env(safe-area-inset-*) padding in styles.css keeps the top bar and
    // buttons clear of the status and gesture bars.
    SystemBars: { insetsHandling: 'native', initialViewportFitValueHint: 'cover', style: 'DEFAULT' },
    // Reminders (N3): status bar icon from android/app/src/main/res/drawable, tinted moss.
    LocalNotifications: { smallIcon: 'ic_stat_littlesteps', iconColor: '#2F5F4F' },
  },
};

export default config;
