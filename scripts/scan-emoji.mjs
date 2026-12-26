import fs from 'fs';
import path from 'path';

const emojiRegex = /\p{Extended_Pictographic}|\p{Emoji_Presentation}/gu;
const ignoreDirs = new Set(['node_modules', '.git', 'dist', 'build', '.gradle', '.agents', 'tests', 'android', 'ios']);
const ignoreExts = new Set(['.png', '.jpg', '.jpeg', '.zip', '.aab', '.jar', '.apk', '.apks', '.keystore', '.bin', '.woff', '.woff2', '.patch']);

let totalHits = 0;
const scannedFiles = [];

function scanDir(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!ignoreDirs.has(entry.name)) {
        scanDir(fullPath);
      }
    } else {
      const ext = path.extname(entry.name).toLowerCase();
      if (!ignoreExts.has(ext)) {
        // Skip test files that explicitly assert emoji absence using badEmojis array
        if (fullPath.includes('test_hud_gameover_polish.mjs')) continue;
        try {
          const content = fs.readFileSync(fullPath, 'utf8');
          const lines = content.split('\n');
          let fileHits = 0;
          lines.forEach((line, index) => {
            // Ignore copyright symbol which regex might catch in certain node versions
            const cleaned = line.replace(/©/g, '');
            emojiRegex.lastIndex = 0;
            const matches = cleaned.match(emojiRegex);
            if (matches && matches.length > 0) {
              fileHits += matches.length;
              console.error(`[EMOJI DETECTED] ${fullPath}:${index + 1} [${matches.join(', ')}] -> ${line.trim().slice(0, 100)}`);
            }
          });
          if (fileHits > 0) {
            totalHits += fileHits;
          }
          scannedFiles.push(fullPath);
        } catch (e) {
          // ignore read error
        }
      }
    }
  }
}

scanDir('.');
console.log(`Scan completed across ${scannedFiles.length} files.`);
if (totalHits > 0) {
  console.error(`FAILED: Found ${totalHits} emoji violations!`);
  process.exit(1);
} else {
  console.log(`SUCCESS: 0 emojis found! Strict zero-emoji compliance verified.`);
  process.exit(0);
}
