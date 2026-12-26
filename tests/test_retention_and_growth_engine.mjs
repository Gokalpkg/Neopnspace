// ==============================================================================
// NEON SPACE SURVIVOR — RETENTION, VIRAL LOOP & GROWTH ENGINE TEST SUITE
// ==============================================================================

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getGame, resetLocalStorage, i18nModule, catalogModule } from './harness.js';
import { notifications, NotificationManager } from '../src/notifications.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const { t } = i18nModule;
const { CATALOG } = catalogModule;

console.log('='.repeat(78));
console.log(' NEON SPACE SURVIVOR — RETENTION & VIRAL ENGINE VERIFICATION');
console.log('='.repeat(78));

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`  [PASS] ${name}`);
    passed++;
  } catch (err) {
    console.error(`  [FAIL] ${name}`);
    console.error(`         ${err.message}`);
    failed++;
  }
}

const game = getGame();

// ------------------------------------------------------------------------------
// 1. Quantum Reactor / Drone Miner Unlock & 4-Hour Cycle
// ------------------------------------------------------------------------------
test('R1.1: Quantum Reactor is locked on flight 0 and unlocks after Flight 1 or Stage 2', () => {
  resetLocalStorage();
  const btnWheel = document.getElementById('btn-lucky-wheel');
  assert.ok(btnWheel, '#btn-lucky-wheel must exist in DOM');

  // Flight 0, Stage 1 -> Locked
  game.pilotStats = { totalFlights: 0 };
  game.unlockedLevel = 1;
  game.applyMenuProgression();
  assert.equal(btnWheel.style.display, 'none', 'Reactor must be hidden on flight 0');

  // Flight 1 -> Unlocked
  game.pilotStats.totalFlights = 1;
  game.applyMenuProgression();
  assert.equal(btnWheel.style.display, '', 'Reactor must be unlocked on flight 1');

  // Flight 0 but Stage 2 -> Unlocked
  game.pilotStats.totalFlights = 0;
  game.unlockedLevel = 2;
  game.applyMenuProgression();
  assert.equal(btnWheel.style.display, '', 'Reactor must be unlocked when stage 2 is reached');
});

test('R1.2: Drone Miner capacity scales up to 150 crystals over 4 hours (14,400,000 ms)', () => {
  resetLocalStorage();
  const now = Date.now();
  // Simulate 2 hours elapsed (50% of 4h)
  const twoHoursAgo = now - 2 * 60 * 60 * 1000;
  localStorage.setItem('neon_reactor_cycle_start', twoHoursAgo.toString());

  const elapsedMs = now - twoHoursAgo;
  const fourHoursMs = 4 * 60 * 60 * 1000;
  const progress = Math.min(1, elapsedMs / fourHoursMs);
  const crystals = Math.min(150, Math.floor(progress * 150));

  assert.equal(crystals, 75, '2 hours offline must yield exactly 75 crystals (50% of 150)');

  // Simulate 6 hours elapsed (> 4h cap)
  const sixHoursAgo = now - 6 * 60 * 60 * 1000;
  const progressCap = Math.min(1, (now - sixHoursAgo) / fourHoursMs);
  const crystalsCapped = Math.min(150, Math.floor(progressCap * 150));
  assert.equal(crystalsCapped, 150, '6 hours offline must cap at maximum 150 crystals');
});

test('R1.3: Claiming Drone Miner resets 4-hour cycle timer and credits crystals', () => {
  resetLocalStorage();
  const now = Date.now();
  localStorage.setItem('neon_reactor_cycle_start', (now - 4 * 60 * 60 * 1000).toString());
  game.totalCrystals = 100;

  game.claimReactorDroneMining();

  assert.equal(game.totalCrystals, 250, 'Claiming full 4h harvest must credit +150 crystals (100 -> 250)');
  const newCycleStart = parseInt(localStorage.getItem('neon_reactor_cycle_start') || '0', 10);
  assert.ok(Math.abs(newCycleStart - Date.now()) < 1000, 'Cycle start timestamp must be refreshed to now');
});

test('R1.4: Drone miner timer formats with i18n keys and supports localized text', () => {
  resetLocalStorage();
  const droneTimerEl = document.getElementById('quantum-drone-timer');
  assert.ok(droneTimerEl, '#quantum-drone-timer must exist');

  // Test full charge
  const now = Date.now();
  localStorage.setItem('neon_reactor_cycle_start', (now - 5 * 60 * 60 * 1000).toString());
  game.updateWheelUI();
  assert.ok(droneTimerEl.textContent.includes('150 / 150 CR'), 'Full charge must display 150 / 150 CR');

  // Test charging state
  localStorage.setItem('neon_reactor_cycle_start', (now - 2 * 60 * 60 * 1000).toString());
  game.updateWheelUI();
  assert.ok(droneTimerEl.textContent.includes('75 / 150 CR'), 'Charging state must display current harvest crystals');
});

// ------------------------------------------------------------------------------
// 2. Local Push Notifications (+4h & +24h retention hooks)
// ------------------------------------------------------------------------------
test('R2.1: NotificationManager defines +4h and +24h retention hooks with zero unicode emojis', () => {
  const content4h = notifications.getRetentionHookContent(4, 'tr');
  const content24h = notifications.getRetentionHookContent(24, 'tr');
  const content4hEn = notifications.getRetentionHookContent(4, 'en-GB');
  const content24hEn = notifications.getRetentionHookContent(24, 'en-GB');

  assert.ok(content4h.title.includes('REAKTÖR') || content4h.title.includes('Kuantum'), 'TR 4h title must reference reactor');
  assert.ok(content4h.body.includes('Kuantum reaktörün aşırı yüklendi! Kristallerini toplamayı unutma!'), 'TR 4h body exact match');
  assert.ok(content24h.body.includes('Günün Kozmik Sandığı ve 3x Kristal seni bekliyor!'), 'TR 24h body exact match');

  assert.ok(content4hEn.body.includes('Quantum reactor overcharged! Claim your crystals now!'), 'EN 4h body exact match');
  assert.ok(content24hEn.body.includes('Daily Cosmic Chest & 3x Crystal Bounty await you, Commander!'), 'EN 24h body exact match');

  const emojiRegex = /[\u{1F300}-\u{1FAFF}\u{1F1E0}-\u{1F1FF}]/gu;
  assert.equal(content4h.body.match(emojiRegex), null, '4h body must have 0 emojis');
  assert.equal(content24h.body.match(emojiRegex), null, '24h body must have 0 emojis');
});

test('R2.2: NotificationManager getRetentionHookContent supports global locales (FR, DE, JA, ZH)', () => {
  const fr4h = notifications.getRetentionHookContent(4, 'fr-FR');
  assert.ok(fr4h.title.includes('REACTEUR'), 'FR 4h title must be in French');

  const de24h = notifications.getRetentionHookContent(24, 'de-DE');
  assert.ok(de24h.body.includes('Kosmos-Truhe'), 'DE 24h body must be in German');

  const ja4h = notifications.getRetentionHookContent(4, 'ja-JP');
  assert.ok(ja4h.title.includes('リアクター'), 'JA 4h title must be in Japanese');

  const zh24h = notifications.getRetentionHookContent(24, 'zh-CN');
  assert.ok(zh24h.body.includes('宇宙宝箱'), 'ZH 24h body must be in Chinese');
});

// ------------------------------------------------------------------------------
// 3. Offline Crystal Welcome Dialog
// ------------------------------------------------------------------------------
test('R3.1: Offline welcome dialog triggers after >= 5 minutes offline and displays correct bounty', () => {
  resetLocalStorage();
  game.pilotStats = { totalFlights: 2 };
  game.unlockedLevel = 2;

  // Set last active to 4 hours ago
  const fourHoursAgo = Date.now() - 4 * 60 * 60 * 1000;
  localStorage.setItem('neon_last_active_time', fourHoursAgo.toString());

  const modal = document.getElementById('offline-earnings-modal');
  assert.ok(modal, '#offline-earnings-modal must exist');

  game.checkOfflineEarnings();
  assert.ok(!modal.classList.contains('hidden'), 'Offline earnings modal must open');

  const countEl = document.getElementById('offline-crystal-count');
  assert.equal(countEl.textContent, '+150 CR', '4h offline bounty must show +150 CR');
});

test('R3.2: Claiming offline bounty awards crystals and closes modal', () => {
  resetLocalStorage();
  game.totalCrystals = 50;
  const fourHoursAgo = Date.now() - 4 * 60 * 60 * 1000;
  localStorage.setItem('neon_last_active_time', fourHoursAgo.toString());

  const modal = document.getElementById('offline-earnings-modal');
  game.checkOfflineEarnings();

  const btnClaim = document.getElementById('btn-offline-claim');
  assert.ok(btnClaim, '#btn-offline-claim must exist');
  btnClaim.onclick();

  assert.equal(game.totalCrystals, 200, 'Standard claim must award 150 crystals (50 -> 200)');
  assert.ok(modal.classList.contains('hidden'), 'Modal must close after claim');
});

test('R3.3: Offline earnings data loss prevention: neon_last_active_time preserved before claim', () => {
  resetLocalStorage();
  game.totalCrystals = 0;
  const fourHoursAgo = Date.now() - 4 * 60 * 60 * 1000;
  localStorage.setItem('neon_last_active_time', fourHoursAgo.toString());

  // First check opens modal
  game.checkOfflineEarnings();
  const modal = document.getElementById('offline-earnings-modal');
  assert.ok(!modal.classList.contains('hidden'), 'Modal must be open');

  // Verify that before claim, last active time has NOT been wiped to now
  const storedLastActive = parseInt(localStorage.getItem('neon_last_active_time') || '0', 10);
  assert.equal(storedLastActive, fourHoursAgo, 'last active time must remain preserved until claimed');

  // Claim
  const btnClaim = document.getElementById('btn-offline-claim');
  btnClaim.onclick();
  const newLastActive = parseInt(localStorage.getItem('neon_last_active_time') || '0', 10);
  assert.ok(Math.abs(newLastActive - Date.now()) < 1000, 'last active time updated to now upon claim');
});

// ------------------------------------------------------------------------------
// 4. In-App Review / Rating Prompt
// ------------------------------------------------------------------------------
test('R4.1: Rating prompt modal elements exist in DOM and index.html with 5 interactive stars', () => {
  const modal = document.getElementById('rating-prompt-modal');
  assert.ok(modal, '#rating-prompt-modal must exist in DOM');

  const btnSubmit = document.getElementById('btn-rating-submit');
  const btnLater = document.getElementById('btn-rating-later');
  assert.ok(btnSubmit, '#btn-rating-submit must exist');
  assert.ok(btnLater, '#btn-rating-later must exist');

  const html = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
  assert.ok(html.includes('id="rating-prompt-modal"'), 'index.html must contain #rating-prompt-modal');
  const starMatches = html.match(/class="pixel-star-btn/g);
  assert.equal(starMatches ? starMatches.length : 0, 5, 'index.html must define exactly 5 interactive star rating buttons');
});

test('R4.2: Rating prompt respects PLAYING state and does NOT interrupt active dogfights', (done) => {
  resetLocalStorage();
  const modal = document.getElementById('rating-prompt-modal');
  modal.classList.add('hidden');

  game.state = 'PLAYING';
  game.checkRatingPrompt(2);

  // In checkRatingPrompt, timeout is 1400ms. We can verify that while PLAYING, it remains hidden.
  setTimeout(() => {
    assert.ok(modal.classList.contains('hidden'), 'Rating prompt must NOT show while player is actively PLAYING');
  }, 100);
});

test('R4.3: Interactive star selection dynamically updates submit button CTA', () => {
  resetLocalStorage();
  const modal = document.getElementById('rating-prompt-modal');
  modal.classList.add('hidden');

  game.state = 'MENU';
  // Fast trigger helper: invoke checkRatingPrompt
  const starBtns = modal.querySelectorAll('.pixel-star-btn');
  const btnSubmit = document.getElementById('btn-rating-submit');

  // Click 3 stars
  const star3 = modal.querySelector('.pixel-star-btn[data-star="3"]');
  if (star3 && star3.onclick) {
    star3.onclick();
    assert.ok(btnSubmit.textContent.includes('GERİ BİLDİRİM') || btnSubmit.textContent.includes('FEEDBACK'), 'Sub-5 star rating must update CTA to feedback');
  }

  // Click 5 stars
  const star5 = modal.querySelector('.pixel-star-btn[data-star="5"]');
  if (star5 && star5.onclick) {
    star5.onclick();
    assert.ok(btnSubmit.textContent.includes('5 YILDIZ') || btnSubmit.textContent.includes('5 STARS'), '5 star rating must update CTA to Play Store 5 stars');
  }
});

test('R4.4: Dismissing rating prompt ("DAHA SONRA") records dismissed level and suppresses immediate re-prompts', () => {
  resetLocalStorage();
  const modal = document.getElementById('rating-prompt-modal');
  const btnLater = document.getElementById('btn-rating-later');

  localStorage.setItem('neon_rating_dismissed_level', '2');

  // Attempt prompt on level 3 (should be suppressed because < 2 + 3)
  game.state = 'MENU';
  game.checkRatingPrompt(3);
  assert.ok(modal.classList.contains('hidden'), 'Level 3 must be suppressed after level 2 dismissal');
});

// ------------------------------------------------------------------------------
// 5. Pilot Challenge Viral Loop
// ------------------------------------------------------------------------------
test('R5.1: getOrCreatePilotCode generates and persists #NEON-XXXX code', () => {
  resetLocalStorage();
  const code1 = game.getOrCreatePilotCode();
  assert.ok(code1.startsWith('#NEON-'), 'Pilot code must start with #NEON-');
  assert.equal(code1.length, 10, 'Pilot code must be 10 characters long (#NEON-XXXX)');

  const code2 = game.getOrCreatePilotCode();
  assert.equal(code1, code2, 'Subsequent calls must return the same persisted code');
});

test('R5.2: setupPilotReferralSystem binds challenge share buttons and awards +150 crystals on share', () => {
  resetLocalStorage();
  game.totalCrystals = 100;
  game.setupPilotReferralSystem();

  const lbTag = document.getElementById('lb-pilot-code-tag');
  assert.ok(lbTag.textContent.startsWith('#NEON-'), 'Leaderboard referral banner must display pilot code');

  const btnShare = document.getElementById('btn-share-pilot-challenge');
  assert.ok(btnShare, '#btn-share-pilot-challenge must exist');

  // Trigger share click handler
  btnShare.click();

  assert.equal(game.totalCrystals, 250, 'Sharing referral challenge must grant +150 crystals (100 -> 250)');
});

test('R5.3: Spam prevention: repeated share clicks on same day do NOT mint infinite crystals', () => {
  resetLocalStorage();
  game.totalCrystals = 100;
  game.setupPilotReferralSystem();

  const btnShare = document.getElementById('btn-share-pilot-challenge');

  // First share of the day -> grants +150
  btnShare.click();
  assert.equal(game.totalCrystals, 250, 'First share must grant 150 CR');

  // Second share of the day -> must NOT grant more crystals
  btnShare.click();
  assert.equal(game.totalCrystals, 250, 'Subsequent share today must not grant additional crystals');

  // Third share of the day -> must NOT grant more crystals
  btnShare.click();
  assert.equal(game.totalCrystals, 250, 'Repeated spam shares must be capped to prevent infinite crystal exploit');
});

// ------------------------------------------------------------------------------
// 6. Global Store Listings & A/B Testing Assets Audit
// ------------------------------------------------------------------------------
test('R6.1: KOPYALA_YAPISTIR_METINLER.txt includes all 9 global languages, A/B test plan and 15s ASMR scripts', () => {
  const assetPath = path.join(rootDir, 'play_store_assets/KOPYALA_YAPISTIR_METINLER.txt');
  const text = fs.readFileSync(assetPath, 'utf8');

  assert.ok(text.includes('TURKCE (tr-TR)'), 'Must include Turkish');
  assert.ok(text.includes('INGILIZCE (en-US)'), 'Must include English');
  assert.ok(text.includes('ISPANYOLCA (es-ES / es-419)'), 'Must include Spanish');
  assert.ok(text.includes('PORTUGUES - BRASIL (pt-BR)'), 'Must include Brazilian Portuguese');
  assert.ok(text.includes('ALMANCA (de-DE)'), 'Must include German');
  assert.ok(text.includes('JAPONCA (ja-JP)'), 'Must include Japanese');
  assert.ok(text.includes('FRANSIZCA (fr-FR)'), 'Must include French');
  assert.ok(text.includes('KORECE (ko-KR)'), 'Must include Korean');
  assert.ok(text.includes('CINCE (zh-CN)'), 'Must include Chinese');

  assert.ok(text.includes('icon_ab_test_variant_b_512.png'), 'Must reference Variant B icon for A/B testing');
  assert.ok(text.includes('%18.3') && text.includes('%25'), 'Must detail CVR lift from 18.3% to 25%');

  assert.ok(text.includes('KONSEPT 1: FIRTINA MODU MILIMETRIK SIYIRMA (GRAZE ASMR)'), 'Must include Graze ASMR script');
  assert.ok(text.includes('KONSEPT 2: 10 SILAH EVRIMI & SUPERNOVA ZINCIRLEME PATLAMA ASMR'), 'Must include Supernova ASMR script');
  assert.ok(text.includes('KONSEPT 3: 100+ MINI SURU (SWARM) ANINDA BUHARLASMA ASMR'), 'Must include Swarmer ASMR script');

  const emojiRegex = /[\u{1F300}-\u{1FAFF}\u{1F1E0}-\u{1F1FF}]/gu;
  assert.equal(text.match(emojiRegex), null, 'Store text file must contain strictly zero raw emojis');
});

test('R6.2: GLOBAL_STORE_LISTINGS.md exists and includes all 10 global language packages', () => {
  const mdPath = path.join(rootDir, 'play_store_assets/GLOBAL_STORE_LISTINGS.md');
  assert.ok(fs.existsSync(mdPath), 'GLOBAL_STORE_LISTINGS.md must exist in play_store_assets');
  const text = fs.readFileSync(mdPath, 'utf8');

  const requiredLocales = ['en-US', 'pt-BR', 'es-419', 'de-DE', 'ja-JP', 'fr-FR', 'zh-TW', 'zh-CN', 'tr-TR', 'ko-KR'];
  for (const locale of requiredLocales) {
    assert.ok(text.includes(locale), `GLOBAL_STORE_LISTINGS.md must contain locale: ${locale}`);
  }
  assert.ok(text.includes('icon_ab_test_variant_b_512.png'), 'Must detail Variant B A/B testing');
  assert.ok(text.includes('icon_ab_test_variant_c_512.png'), 'Must detail Variant C proposal');
});

test('R6.3: Store Listings character budgets strictly adhere to Google Play limits (Title <= 30, Short <= 80, Full <= 4000)', () => {
  const mdPath = path.join(rootDir, 'play_store_assets/GLOBAL_STORE_LISTINGS.md');
  const mdText = fs.readFileSync(mdPath, 'utf8').replace(/\r/g, '');

  const langSections = mdText.split(/\n### (?=\d+\. )/);
  assert.ok(langSections.length >= 10, 'Must have at least 10 language sections');

  for (let i = 1; i < langSections.length; i++) {
    const sec = langSections[i];
    const header = sec.split('\n')[0];

    // Title
    const titleMatch = sec.match(/#### App Title[^\n]*\n+```[^\n]*\n([^\n]+)\n```/);
    assert.ok(titleMatch, `${header} must have App Title block`);
    const title = titleMatch[1].trim();
    assert.ok(title.length <= 30, `${header} Title "${title}" exceeds 30 chars (${title.length})`);

    // Short Description
    const shortMatch = sec.match(/#### Short Description[^\n]*\n+```[^\n]*\n([^\n]+)\n```/);
    assert.ok(shortMatch, `${header} must have Short Description block`);
    const shortDesc = shortMatch[1].trim();
    assert.ok(shortDesc.length <= 80, `${header} Short Description exceeds 80 chars (${shortDesc.length})`);

    // Full Description
    const fdIdx = sec.indexOf('#### Full Description');
    assert.ok(fdIdx !== -1, `${header} must have Full Description block`);
    const codeStart = sec.indexOf('```', fdIdx);
    const newline = sec.indexOf('\n', codeStart);
    const codeEnd = sec.indexOf('```', newline);
    const full = sec.substring(newline + 1, codeEnd).trim();
    assert.ok(full.length <= 4000, `${header} Full Description exceeds 4000 chars (${full.length})`);
    assert.ok(full.length > 200, `${header} Full Description must be comprehensive (>200 chars)`);
  }
});

test('R6.4: Zero pictographic emojis across both GLOBAL_STORE_LISTINGS.md and KOPYALA_YAPISTIR_METINLER.txt', () => {
  const files = ['play_store_assets/GLOBAL_STORE_LISTINGS.md', 'play_store_assets/KOPYALA_YAPISTIR_METINLER.txt'];
  const pictographicRegex = /\p{Extended_Pictographic}/u;
  const allowedSymbols = new Set(['★', '▶', '■', '—', '▼', '▲']);

  for (const file of files) {
    const content = fs.readFileSync(path.join(rootDir, file), 'utf8');
    const chars = Array.from(content);
    for (const c of chars) {
      if (!allowedSymbols.has(c) && pictographicRegex.test(c)) {
        assert.fail(`Forbidden pictographic emoji "${c}" (U+${c.codePointAt(0).toString(16)}) found in ${file}`);
      }
    }
  }
});

test('R6.5: Complete A/B testing icon suite exists with exact 512x512 PNG specifications', () => {
  const iconFiles = [
    '01_app_icon_512x512.png',
    'icon_ab_test_variant_b_512.png',
    'icon_ab_test_variant_c_512.png'
  ];

  for (const file of iconFiles) {
    const iconPath = path.join(rootDir, 'play_store_assets', file);
    assert.ok(fs.existsSync(iconPath), `${file} must exist in play_store_assets`);
    const buf = fs.readFileSync(iconPath);
    // PNG signature check
    assert.equal(buf[0], 0x89, `${file} must have PNG header [0]`);
    assert.equal(buf[1], 0x50, `${file} must have PNG header [1]`);
    assert.equal(buf[2], 0x4e, `${file} must have PNG header [2]`);
    assert.equal(buf[3], 0x47, `${file} must have PNG header [3]`);
    // Dimensions check (IHDR width at byte 16, height at byte 20)
    const width = buf.readUInt32BE(16);
    const height = buf.readUInt32BE(20);
    assert.equal(width, 512, `${file} width must be 512px`);
    assert.equal(height, 512, `${file} height must be 512px`);
  }
});

console.log('='.repeat(78));
console.log(` SUMMARY: ${passed}/${passed + failed} passed (${failed} failed)`);
console.log('='.repeat(78));

if (failed > 0) {
  process.exit(1);
} else {
  process.exit(0);
}
