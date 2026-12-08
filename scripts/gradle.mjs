// Runs the Android Gradle wrapper in android/ on Windows, macOS and Linux:
// node scripts/gradle.mjs assembleRelease
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const cwd = fileURLToPath(new URL('../android/', import.meta.url));
const windows = process.platform === 'win32';
// Full path: Windows shells don't always look in the current folder.
const gradlew = join(cwd, windows ? 'gradlew.bat' : 'gradlew');
// Use the Java that comes with Android Studio unless JAVA_HOME is set.
const env = { ...process.env };
const studioJava = windows
  ? 'C:/Program Files/Android/Android Studio/jbr'
  : '/Applications/Android Studio.app/Contents/jbr/Contents/Home';
if (!env.JAVA_HOME && existsSync(studioJava)) env.JAVA_HOME = studioJava;
const result = spawnSync(windows ? `"${gradlew}"` : gradlew, process.argv.slice(2), {
  cwd,
  env,
  stdio: 'inherit',
  shell: windows,
});
process.exit(result.status ?? 1);
