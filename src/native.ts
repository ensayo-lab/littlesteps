// Native app only (Capacitor). Imported dynamically behind __NATIVE__, so none
// of this reaches the web build (docs/native-notifications.md, ground rule 2).
import { App as CapApp } from '@capacitor/app';

/**
 * Android back button: `goBack` returns false when there is nowhere to go back
 * to (This week, or the first screen); the app then steps into the background
 * the way Android apps normally do, keeping where the parent was.
 */
export function onBackButton(goBack: () => boolean): void {
  void CapApp.addListener('backButton', () => {
    if (!goBack()) void CapApp.minimizeApp();
  });
}
