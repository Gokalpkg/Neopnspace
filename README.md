# Neon Space: Galaxy Survivor

Vertical 9:16 arcade space roguelite / bullet-heaven survival game built with HTML5 Canvas 2D, Vanilla ES Modules, Vite, and Capacitor (Android & iOS).

## Highlights
- **7 Playable Pixel-Art Starships**: Cyberpunk, Solar, Toxic, Vortex, Phantom, Chrono, and Nexus — each with bespoke pixel projectiles, muzzle-flash FX, and distinct procedural WebAudio firing profiles.
- **Tactical Combat Loop**: Front-line Heavy Mode vs Rear-line Rapid Mode, Bullet Graze -> Overdrive combo bar, 9 active weapons, 10 weapon evolutions, 20 cosmic relics, and 4+4 slot-capped weighted RNG with Luck scaling and Pity protection.
- **Game Modes**: 38-stage Campaign, 12-minute Storm Endless Wave Director (up to 160 active enemies via SpatialHashGrid & zero-GC object pools), Daily Mutators, and Cloud/Local Cosmic League Leaderboard.
- **Cross-Platform**: Android (`com.kaunos.neonspace`), iOS (`ios/`), and Web (`dist/`).

## Local Development
```bash
npm install
npm run dev
```

## Production Build & Tests
```bash
npm run build
node tests/runner.js
node scripts/scan-emoji.mjs
```

## Privacy Policy
Live privacy policy: https://gokalpkg.github.io/Neopnspace/privacy-policy.html
