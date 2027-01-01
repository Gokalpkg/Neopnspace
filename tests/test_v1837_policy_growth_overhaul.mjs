import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import {
  NotificationManager,
  NOTIFICATION_IDS
} from '../src/notifications.js';
import { TRANSLATIONS } from '../src/i18n.js';

describe('v1.8.37 Policy, D1 Retention, Notifications, Analytics & Playable Ad Suite', () => {
  it('P1: Google Play Policy — review gating & crystal reward completely removed', () => {
    const gameSrc = fs.readFileSync('src/game.js', 'utf8');
    const htmlSrc = fs.readFileSync('index.html', 'utf8');

    assert.ok(!gameSrc.includes('selectedRating >= 4'), 'Must not gate reviews by star rating');
    assert.ok(!gameSrc.includes('selectedRating'), 'Must not contain custom star rating filter state');
    assert.ok(!gameSrc.includes('toast_rating_thanks'), 'Must not show incentivized review crystal toast');
    assert.ok(!htmlSrc.includes('id="rating-prompt-modal"'), 'Must not ship custom star-gating rating modal in index.html');
    assert.ok(gameSrc.includes('InAppReview'), 'Must invoke native Capacitor InAppReview plugin directly');
  });

  it('P2: checkRatingPrompt triggers once on 1st boss victory or 3rd flight with zero crystal reward', () => {
    const gameSrc = fs.readFileSync('src/game.js', 'utf8');
    const match = gameSrc.match(/checkRatingPrompt\(options = \{\}\) \{[\s\S]*?\n  \}/);
    assert.ok(match, 'checkRatingPrompt method must exist in src/game.js');

    const storage = new Map();
    const origLS = globalThis.localStorage;
    const origWin = globalThis.window;
    let reviewCalls = 0;

    globalThis.localStorage = {
      getItem: (k) => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => storage.set(k, String(v)),
      removeItem: (k) => storage.delete(k)
    };
    globalThis.window = {
      Capacitor: {
        Plugins: {
          InAppReview: {
            requestReview: () => {
              reviewCalls++;
              return Promise.resolve();
            }
          }
        }
      }
    };

    try {
      const fn = new Function('options', match[0].replace(/^checkRatingPrompt\(options = \{\}\) \{/, '').replace(/\}$/, ''));
      const ctx = { totalCrystals: 250, bossesDefeated: 0, pilotStats: { totalFlights: 1, bossesDefeated: 0 } };

      // Flight 1 & 2 without boss defeat -> must NOT trigger
      assert.strictEqual(fn.call(ctx, { bossDefeated: false, gamesPlayed: 1 }), false);
      assert.strictEqual(fn.call(ctx, { bossDefeated: false, gamesPlayed: 2 }), false);
      assert.strictEqual(reviewCalls, 0);

      // Flight 3 -> MUST trigger once, without changing crystals
      assert.strictEqual(fn.call(ctx, { bossDefeated: false, gamesPlayed: 3 }), true);
      assert.strictEqual(reviewCalls, 1);
      assert.strictEqual(ctx.totalCrystals, 250, 'Must never award crystals for reviewing');

      // Calling again -> must NOT trigger twice
      assert.strictEqual(fn.call(ctx, { bossDefeated: true, gamesPlayed: 4 }), false);
      assert.strictEqual(reviewCalls, 1);

      // Fresh user: 1st boss victory on flight 1 -> MUST trigger immediately
      storage.clear();
      ctx._ratingPromptInFlight = false;
      reviewCalls = 0;
      assert.strictEqual(fn.call(ctx, { bossDefeated: true, gamesPlayed: 1 }), true);
      assert.strictEqual(reviewCalls, 1);
      assert.strictEqual(ctx.totalCrystals, 250);
    } finally {
      globalThis.localStorage = origLS;
      globalThis.window = origWin;
    }
  });

  it('D1: Day-2 Free Striker Drone hook & Flight-1 auto-open modal are wired', () => {
    const gameSrc = fs.readFileSync('src/game.js', 'utf8');
    const htmlSrc = fs.readFileSync('index.html', 'utf8');
    const i18nSrc = fs.readFileSync('src/i18n.js', 'utf8');

    assert.ok(gameSrc.includes('maybeAutoOpenDailyRewardAfterFirstFlight()'), 'Must define flight-1 auto-open helper');
    assert.ok(gameSrc.includes('neon_daily_auto_opened_flight1'), 'Must persist one-time flight-1 auto-open flag');
    assert.ok(htmlSrc.includes('id="daily-day2-drone-banner"'), 'index.html must include Day-2 Striker Drone banner');
    assert.ok(i18nSrc.includes('YARIN (2. GÜN): ÜCRETSİZ STRIKER DRONE'), 'TR i18n must include Day-2 Striker Drone headline');
    assert.ok(i18nSrc.includes('TOMORROW (DAY 2): FREE STRIKER DRONE'), 'EN i18n must include Day-2 Striker Drone headline');

    // All 9 locales must define both Day-2 banner keys without emojis
    const emojiRegex = /[\u{1F300}-\u{1FAFF}\u{1F1E0}-\u{1F1FF}]/gu;
    for (const [locale, dict] of Object.entries(TRANSLATIONS)) {
      assert.ok(dict.daily_tomorrow_striker_title, `${locale} missing daily_tomorrow_striker_title`);
      assert.ok(dict.daily_tomorrow_striker_sub, `${locale} missing daily_tomorrow_striker_sub`);
      assert.strictEqual((dict.daily_tomorrow_striker_title + dict.daily_tomorrow_striker_sub).match(emojiRegex), null, `${locale} Day-2 banner contains emoji`);
    }
  });

  it('D2: maybeAutoOpenDailyRewardAfterFirstFlight behaviorally handles Flight 0, welcome defer, Flight 1, Hangar->Flight 2 fallback, and veteran skip', () => {
    const gameSrc = fs.readFileSync('src/game.js', 'utf8');
    const match = gameSrc.match(/maybeAutoOpenDailyRewardAfterFirstFlight\(\) \{[\s\S]*?\n  \}/);
    assert.ok(match, 'maybeAutoOpenDailyRewardAfterFirstFlight must exist');

    const storage = new Map();
    const origLS = globalThis.localStorage;
    const origDoc = globalThis.document;
    let welcomeHidden = true;
    let openCalls = 0;

    globalThis.localStorage = {
      getItem: (k) => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => storage.set(k, String(v)),
      removeItem: (k) => storage.delete(k)
    };
    globalThis.document = {
      getElementById: (id) => id === 'welcome-pilot-modal'
        ? { classList: { contains: (c) => c === 'hidden' && welcomeHidden } }
        : null
    };

    try {
      const fn = new Function(match[0].replace(/^maybeAutoOpenDailyRewardAfterFirstFlight\(\) \{/, '').replace(/\}$/, ''));
      const makeCtx = (flights, streakInfo) => ({
        state: 'MENU',
        pilotStats: { totalFlights: flights },
        getDailyStreakInfo: () => streakInfo,
        openDailyRewardModal: () => { openCalls++; }
      });

      // Flight 0 (cold boot) -> must NOT open
      assert.strictEqual(fn.call(makeCtx(0, { streak: 1, canClaim: true })), false);
      assert.strictEqual(openCalls, 0);

      // Flight 1 with welcome-pilot-modal visible -> must DEFER without setting flag
      welcomeHidden = false;
      assert.strictEqual(fn.call(makeCtx(1, { streak: 1, canClaim: true })), false);
      assert.strictEqual(storage.get('neon_daily_auto_opened_flight1'), undefined);

      // Player launched Flight 2 directly from Hangar -> returns to menu on Flight 2 with Day 1 still unclaimed -> MUST open once
      welcomeHidden = true;
      assert.strictEqual(fn.call(makeCtx(2, { streak: 1, canClaim: true })), true);
      assert.strictEqual(openCalls, 1);
      assert.strictEqual(storage.get('neon_daily_auto_opened_flight1'), '1');

      // Subsequent return to menu -> idempotent, must NOT reopen
      assert.strictEqual(fn.call(makeCtx(2, { streak: 1, canClaim: true })), false);
      assert.strictEqual(openCalls, 1);

      // Veteran on Day 2+ -> must NOT auto-open
      storage.clear();
      openCalls = 0;
      assert.strictEqual(fn.call(makeCtx(10, { streak: 2, canClaim: true })), false);
      assert.strictEqual(openCalls, 0);
    } finally {
      globalThis.localStorage = origLS;
      globalThis.document = origDoc;
    }
  });

  it('D3: Stage 1 victory schedules retention notifications & btnGameOverMenu guards menu interstitial against daily/welcome modals', () => {
    const gameSrc = fs.readFileSync('src/game.js', 'utf8');
    const victoryBlock = gameSrc.slice(
      gameSrc.indexOf('triggerLevelVictory() {'),
      gameSrc.indexOf('triggerLevelVictory() {') + 4500
    );
    assert.ok(!victoryBlock.includes('if (completedLevel >= 2)'), 'Stage 1 victory must not skip retention notification scheduling');
    assert.ok(victoryBlock.includes('notifications.scheduleRetentionNotifications()'), 'triggerLevelVictory must schedule retention notifications');

    const menuBlock = gameSrc.slice(
      gameSrc.indexOf('if (btnGameOverMenu) {'),
      gameSrc.indexOf('if (btnGameOverMenu) {') + 900
    );
    assert.ok(menuBlock.includes('if (!openedDaily && !welcomeModalOpen)'), 'btnGameOverMenu must guard maybeOfferMenuInterstitial when daily or welcome modal is open');
  });

  it('N1: 24h notification advertises Day-2 Free Striker Drone, FR/DE/ES/PT UTF-8 accents fixed, +48h tier added', () => {
    const mgr = new NotificationManager();
    const emojiRegex = /[\u{1F300}-\u{1FAFF}\u{1F1E0}-\u{1F1FF}]/gu;

    const tr24 = mgr.getRetentionHookContent(24, 'tr-TR');
    assert.ok(tr24.body.includes('2. Gün Ücretsiz Striker Drone seni bekliyor!'), `Unexpected TR 24h body: ${tr24.body}`);

    const en24 = mgr.getRetentionHookContent(24, 'en-GB');
    assert.ok(en24.body.toLowerCase().includes('striker drone'), `Unexpected EN 24h body: ${en24.body}`);

    // Verify UTF-8 accents fixed for FR, DE, ES, PT
    const fr4 = mgr.getRetentionHookContent(4, 'fr-FR');
    const fr24 = mgr.getRetentionHookContent(24, 'fr-FR');
    assert.ok(fr4.title.includes('RÉACTEUR') && fr4.body.includes('surchargé'), 'FR 4h must use proper UTF-8 accents');
    assert.ok(fr24.largeBody.includes('déverrouillée'), 'FR 24h must use proper UTF-8 accents');

    const de4 = mgr.getRetentionHookContent(4, 'de-DE');
    const de24 = mgr.getRetentionHookContent(24, 'de-DE');
    assert.ok(de4.body.includes('überladen') && !de4.body.includes('ueberladen'), 'DE 4h must use ü, not ue');
    assert.ok(de24.largeBody.includes('Öffne') && !de24.largeBody.includes('Oeffne'), 'DE 24h must use Ö, not Oe');

    const es4 = mgr.getRetentionHookContent(4, 'es-ES');
    const es24 = mgr.getRetentionHookContent(24, 'es-ES');
    assert.ok(es4.body.includes('cuántico') && !es4.body.includes('cuantico'), 'ES 4h must use á');
    assert.ok(es24.title.includes('Día 2') && es24.largeBody.includes('cósmico'), 'ES 24h must use proper accents');

    const pt4 = mgr.getRetentionHookContent(4, 'pt-BR');
    const pt24 = mgr.getRetentionHookContent(24, 'pt-BR');
    assert.ok(pt4.body.includes('quântico') && pt4.body.includes('Não'), 'PT 4h must use proper Portuguese accents');
    assert.ok(pt24.title.includes('grátis') && pt24.largeBody.includes('Baú Cósmico'), 'PT 24h must use proper Portuguese');

    // Verify +48h comeback payload across locales including ZH & JA
    const nowMs = Date.now();
    const comeback = mgr.buildComebackNotificationPayload(nowMs, 'tr-TR');
    assert.strictEqual(comeback.id, NOTIFICATION_IDS.RETENTION_48H);
    assert.strictEqual(comeback.triggerAtMs, nowMs + 48 * 60 * 60 * 1000);
    assert.strictEqual((comeback.title + comeback.body + comeback.largeBody).match(emojiRegex), null);

    const zh48 = mgr.getRetentionHookContent(48, 'zh-CN');
    const ja48 = mgr.getRetentionHookContent(48, 'ja-JP');
    assert.ok(zh48.title.includes('舰队'), 'ZH 48h must be localized in Chinese');
    assert.ok(ja48.title.includes('艦隊'), 'JA 48h must be localized in Japanese');
  });

  it('A1: Analytics uses neon_no_ads and More Games links all 3 Kaunos Games sibling apps', () => {
    const analyticsSrc = fs.readFileSync('src/analytics.js', 'utf8');
    const htmlSrc = fs.readFileSync('index.html', 'utf8');

    assert.ok(analyticsSrc.includes("item_id: 'neon_no_ads'"), 'analytics.js must log item_id neon_no_ads');
    assert.ok(!analyticsSrc.includes('neon_remove_ads'), 'analytics.js must not contain stale neon_remove_ads');

    assert.ok(htmlSrc.includes('com.worldcrush.game'), 'More Games must link Block Freeze');
    assert.ok(htmlSrc.includes('com.kaunos.kirmatas'), 'More Games must link Kirmataş / Brick & Block Breaker');
    assert.ok(htmlSrc.includes('com.kaunos.PlanetMatch'), 'More Games must link Planet Match');
  });

  it('PA1: Playable Ad includes Google Ads exitapi.js, removes external Google Fonts @import, and zip is packaged', () => {
    const playableHtml = fs.readFileSync('playable_ad/index.html', 'utf8');
    assert.ok(
      playableHtml.includes('https://tpc.googlesyndication.com/pagead/gadgets/html5/api/exitapi.js'),
      'playable_ad/index.html must include Google Ads exitapi.js'
    );
    assert.ok(
      !playableHtml.includes('fonts.googleapis.com'),
      'playable_ad/index.html must not import external Google Fonts'
    );
    assert.ok(playableHtml.includes('window.ExitApi.exit()'), 'playable_ad/index.html must invoke window.ExitApi.exit()');

    const zipStat = fs.statSync('playable_ad/neon_space_playable_google_ads.zip');
    assert.ok(zipStat.size > 1000 && zipStat.size < 5 * 1024 * 1024, `Playable zip size out of bounds: ${zipStat.size}`);
  });

  it('V1: All version references are synced across package.json, gradle, analytics, update-checker, index.html & vite.config', () => {
    const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
    const gradle = fs.readFileSync('android/app/build.gradle', 'utf8');
    const analytics = fs.readFileSync('src/analytics.js', 'utf8');
    const updater = fs.readFileSync('src/update-checker.js', 'utf8');
    const html = fs.readFileSync('index.html', 'utf8');
    const viteCfg = fs.readFileSync('vite.config.js', 'utf8');

    const ver = pkg.version;
    const vcMatch = gradle.match(/versionCode\s+(\d+)/);
    assert.ok(vcMatch, 'build.gradle must declare versionCode');
    const vc = Number(vcMatch[1]);
    assert.ok(vc >= 107, `Expected versionCode >= 107, got ${vc}`);
    assert.ok(gradle.includes(`versionName "${ver}"`));
    assert.ok(analytics.includes(`'${ver}'`) && analytics.includes(`: ${vc}`));
    assert.ok(updater.includes(`'${ver}'`) && updater.includes(`: ${vc}`));
    assert.ok(html.includes(`v${ver}`));
    assert.ok(viteCfg.includes(`'${ver}'`) && viteCfg.includes(`versionCode = ${vc}`));
  });
});
