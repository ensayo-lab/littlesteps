/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import ui from './content/ui.json' with { type: 'json' };

// Must match the GitHub repository name (GitHub Pages serves the app at /<repo>/).
// The app is called Andomi, but the repository keeps its earlier name
// `littlesteps` until after the friend test: renaming it moves the web address
// the friends' installed app uses. Change this together with the repo rename.
const REPO_BASE = '/littlesteps/';

// Rule 2 in CLAUDE.md: block all network access in the production build.
// Not applied in dev mode, because it would break Vite's hot reload.
const CSP =
  "default-src 'self'; connect-src 'none'; img-src 'self' data: blob:; " +
  "style-src 'self'; script-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'";

function productionCsp(): Plugin {
  return {
    name: 'production-csp',
    apply: 'build',
    transformIndexHtml() {
      return [
        {
          tag: 'meta',
          attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP },
          injectTo: 'head-prepend',
        },
      ];
    },
  };
}

// Page title from content/ui.json (rule 4), in dev and build.
function appTitle(): Plugin {
  return {
    name: 'app-title',
    transformIndexHtml: (html) => html.replace('%APP_NAME%', ui.app_name),
  };
}

// Native app build (Capacitor, docs/native-notifications.md): `--mode native`
// (debug, with the test menu) or `--mode native-release` (for testers).
// Relative base, its own output folder and no service worker; same CSP.
const isNativeMode = (mode: string) => mode.startsWith('native');

export default defineConfig(({ command, isPreview, mode }) => ({
  base: isNativeMode(mode) ? './' : command === 'build' || isPreview ? REPO_BASE : '/',
  build: isNativeMode(mode) ? { outDir: 'dist-native' } : {},
  // Compile-time flags (src/globals.d.ts). In the web build both are false,
  // so all native code is left out of the bundle.
  define: {
    __NATIVE__: JSON.stringify(isNativeMode(mode)),
    __TEST_MENU__: JSON.stringify(mode === 'native'),
  },
  // Preact JSX without extra plugins (keeps dependencies minimal).
  oxc: { jsx: { runtime: 'automatic', importSource: 'preact' } },
  resolve: {
    alias: {
      react: 'preact/compat',
      'react-dom': 'preact/compat',
    },
  },
  plugins: [
    appTitle(),
    productionCsp(),
    !isNativeMode(mode) && VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'script',
      includeAssets: ['icons/apple-touch-icon.png', 'icons/favicon.svg'],
      manifest: {
        name: ui.app_name,
        short_name: ui.app_short_name,
        description: ui.app_description,
        lang: 'en',
        start_url: '.',
        scope: '.',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#F6F7F4',
        theme_color: '#F6F7F4',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest,woff2}'],
        navigateFallback: 'index.html',
      },
    }),
  ],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
}));
