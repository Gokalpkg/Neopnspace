import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';

function readAppVersionInfo() {
  let version = '1.8.47';
  let versionCode = 107;
  try {
    const pkg = JSON.parse(fs.readFileSync(path.resolve(__dirname, 'package.json'), 'utf8'));
    if (pkg && pkg.version) version = String(pkg.version);
    if (pkg && Number.isFinite(Number(pkg.versionCode))) versionCode = Number(pkg.versionCode);
  } catch (e) {}
  try {
    const gradle = fs.readFileSync(path.resolve(__dirname, 'android/app/build.gradle'), 'utf8');
    const match = gradle.match(/\bversionCode\s+(\d+)/);
    if (match && match[1]) versionCode = parseInt(match[1], 10);
  } catch (e) {}
  return { version, versionCode };
}

const { version: APP_VERSION, versionCode: APP_VERSION_CODE } = readAppVersionInfo();

function excludeNonAppAssets() {
  const excludedFiles = [
    'playable.html',
    'neon_space_playable_google_ads.zip'
  ];
  return {
    name: 'exclude-non-app-assets',
    closeBundle() {
      const distDir = path.resolve(__dirname, 'dist');
      for (const file of excludedFiles) {
        const target = path.join(distDir, file);
        try {
          if (fs.existsSync(target)) {
            fs.rmSync(target, { force: true });
          }
        } catch (e) {}
      }
    }
  };
}

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(APP_VERSION),
    __APP_VERSION_CODE__: JSON.stringify(APP_VERSION_CODE)
  },
  plugins: [excludeNonAppAssets()],
  server: {
    host: true,
    port: 3000
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/firebase') || id.includes('node_modules/@firebase')) {
            return 'vendor-firebase';
          }
          if (id.includes('node_modules/@capacitor') || id.includes('node_modules/@capgo')) {
            return 'vendor-capacitor';
          }
          if (id.includes('/src/i18n.js') || id.includes('/src/catalog-i18n.js') || id.includes('\\src\\i18n.js') || id.includes('\\src\\catalog-i18n.js')) {
            return 'i18n-data';
          }
          if (id.includes('/src/monetization.js') || id.includes('/src/account-auth.js') || id.includes('\\src\\monetization.js') || id.includes('\\src\\account-auth.js')) {
            return 'game-services';
          }
          if (id.includes('/src/campaign-director.js') || id.includes('/src/enemies.js') || id.includes('\\src\\campaign-director.js') || id.includes('\\src\\enemies.js')) {
            return 'game-combat';
          }
        }
      }
    }
  }
});
