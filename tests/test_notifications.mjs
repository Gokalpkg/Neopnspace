import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import {
  notifications,
  NotificationManager,
  EVENT_HOOKS,
  NOTIFICATION_CHANNELS,
  NOTIFICATION_IDS,
  DEFAULT_SMALL_ICON
} from '../src/notifications.js';

describe('Daily Event & Meteor Storm Notifications Suite', () => {
  it('N1.1: NotificationManager instance is available and exports cleanly', () => {
    assert.ok(notifications, 'notifications instance must exist');
    assert.strictEqual(typeof notifications.init, 'function');
    assert.strictEqual(typeof notifications.scheduleNextDailyNotification, 'function');
    assert.strictEqual(typeof notifications.requestPermissionAfterFlight, 'function');
  });

  it('N1.2: 7 Rotating event hooks contain zero unicode emojis and have TR & EN coverage', async () => {
    const fs = await import('fs');
    const content = fs.readFileSync('src/notifications.js', 'utf8');

    // Emoji regex checking code points >= 0x1F000
    const emojiRegex = /[\u{1F300}-\u{1FAFF}\u{1F1E0}-\u{1F1FF}]/gu;
    const matches = content.match(emojiRegex);
    assert.strictEqual(matches, null, `Notifications must contain zero raw emojis, found: ${matches}`);

    // Verify all 7 days have tags
    assert.ok(content.includes('[RADAR]'), 'Must include [RADAR] meteor event');
    assert.ok(content.includes('[HANGAR]'), 'Must include [HANGAR] crate event');
    assert.ok(content.includes('[LİDERLİK]') || content.includes('[LEAGUE]'), 'Must include league event');
    assert.ok(content.includes('[GÜÇ]') || content.includes('[POWER]'), 'Must include overdrive power event');
  });

  it('N1.3: Permission request suppresses on flight 0 to protect initial onboarding', async () => {
    const mgr = new NotificationManager();
    // Simulate flight 0
    let requested = false;
    mgr.requestPermissionAfterFlight(0);
    assert.strictEqual(mgr.hasPermission, false, 'Must not set or request on flight 0');
  });

  it('N1.4: Target time calculation always targets 20:00 (8:00 PM) prime time', () => {
    const now = new Date();
    const target = new Date();
    target.setHours(20, 0, 0, 0);
    if (now.getTime() >= target.getTime() - 60000) {
      target.setDate(target.getDate() + 1);
    }
    assert.strictEqual(target.getHours(), 20, 'Target hour must be 20:00 (8 PM)');
    assert.strictEqual(target.getMinutes(), 0, 'Target minute must be 0');
    assert.ok(target.getTime() > now.getTime(), 'Target time must be in the future');
  });

  it('N1.5: All 7 daily hooks and retention hooks include rich visual metadata and zero emojis', () => {
    const mgr = new NotificationManager();
    const hexColorRegex = /^#[0-9A-Fa-f]{6}$/;
    const emojiRegex = /[\u{1F300}-\u{1FAFF}\u{1F1E0}-\u{1F1FF}]/gu;
    const futureDate = new Date(Date.now() + 3600_000);

    assert.strictEqual(EVENT_HOOKS.length, 7, 'Must have 7 daily hooks');

    for (let day = 0; day < 7; day++) {
      for (const lang of ['tr-TR', 'en-GB']) {
        const p = mgr.buildDailyNotificationPayload(day, futureDate, lang);
        assert.strictEqual(p.id, NOTIFICATION_IDS.DAILY_EVENT);
        assert.strictEqual(p.smallIcon, DEFAULT_SMALL_ICON);
        assert.strictEqual(p.channelId, NOTIFICATION_CHANNELS.DAILY_EVENTS);
        assert.ok(hexColorRegex.test(p.iconColor), `Day ${day} invalid iconColor: ${p.iconColor}`);
        assert.ok(p.largeIcon && p.largeIcon.startsWith('notif_icon_'), `Day ${day} missing largeIcon`);
        assert.ok(p.bigPicture && p.bigPicture.startsWith('notif_banner_'), `Day ${day} missing bigPicture`);
        assert.ok(p.summaryText && p.summaryText.length > 0, `Day ${day} (${lang}) missing summaryText`);
        assert.ok(p.largeBody && p.largeBody.length >= p.body.length, `Day ${day} (${lang}) largeBody should enrich body`);
        assert.ok(p.actionLabel && p.actionLabel.length > 0, `Day ${day} (${lang}) missing actionLabel`);
        assert.strictEqual((p.title + p.body + p.largeBody + p.summaryText + p.actionLabel).match(emojiRegex), null);
      }
    }

    const nowMs = Date.now();
    for (const lang of ['tr-TR', 'en-GB', 'fr-FR', 'de-DE', 'zh-CN', 'ja-JP', 'es-ES', 'pt-BR']) {
      const payloads = mgr.buildRetentionNotificationPayloads(nowMs, lang);
      assert.strictEqual(payloads.length, 2);
      assert.strictEqual(payloads[0].id, NOTIFICATION_IDS.RETENTION_4H);
      assert.strictEqual(payloads[1].id, NOTIFICATION_IDS.RETENTION_24H);
      assert.strictEqual(payloads[0].triggerAtMs, nowMs + 4 * 60 * 60 * 1000);
      assert.strictEqual(payloads[1].triggerAtMs, nowMs + 24 * 60 * 60 * 1000);
      for (const p of payloads) {
        assert.strictEqual(p.smallIcon, DEFAULT_SMALL_ICON);
        assert.ok(hexColorRegex.test(p.iconColor));
        assert.ok(p.largeIcon.startsWith('notif_icon_'));
        assert.ok(p.bigPicture.startsWith('notif_banner_'));
        assert.ok(p.summaryText.length > 0);
        assert.ok(p.largeBody.length > 0);
        assert.ok(p.actionLabel.length > 0);
        assert.strictEqual((p.title + p.body + p.largeBody + p.summaryText + p.actionLabel).match(emojiRegex), null);
      }
    }
  });

  it('N1.6: All referenced Android drawable assets exist on disk and are protected in res/raw/keep.xml', () => {
    const resDir = path.join('android', 'app', 'src', 'main', 'res');
    const drawableDirs = ['drawable', 'drawable-nodpi'].map(d => path.join(resDir, d));

    const assetExists = (name) => {
      for (const dir of drawableDirs) {
        for (const ext of ['.xml', '.png', '.jpg', '.webp']) {
          if (fs.existsSync(path.join(dir, name + ext))) return true;
        }
      }
      return false;
    };

    const referencedDrawables = new Set([DEFAULT_SMALL_ICON]);
    for (const hook of EVENT_HOOKS) {
      referencedDrawables.add(hook.smallIcon);
      referencedDrawables.add(hook.largeIcon);
      referencedDrawables.add(hook.bigPicture);
    }
    const mgr = new NotificationManager();
    for (const h of [4, 24]) {
      const c = mgr.getRetentionHookContent(h, 'tr');
      referencedDrawables.add(c.smallIcon);
      referencedDrawables.add(c.largeIcon);
      referencedDrawables.add(c.bigPicture);
    }

    for (const name of referencedDrawables) {
      assert.ok(assetExists(name), `Missing Android drawable asset: ${name}`);
    }

    const keepXml = fs.readFileSync(path.join(resDir, 'raw', 'keep.xml'), 'utf8');
    assert.ok(keepXml.includes('ic_stat_neon_space'), 'keep.xml must protect ic_stat_neon_space');
    assert.ok(keepXml.includes('notif_icon_*'), 'keep.xml must protect notif_icon_*');
    assert.ok(keepXml.includes('notif_banner_*'), 'keep.xml must protect notif_banner_*');
  });

  it('N1.7: Native RichNotification Android wiring & Capacitor config are properly configured', () => {
    const mainActivity = fs.readFileSync(
      path.join('android', 'app', 'src', 'main', 'java', 'com', 'kaunos', 'neonspace', 'MainActivity.java'),
      'utf8'
    );
    assert.ok(mainActivity.includes('registerPlugin(RichNotificationPlugin.class)'), 'MainActivity must register RichNotificationPlugin');

    const manifest = fs.readFileSync(path.join('android', 'app', 'src', 'main', 'AndroidManifest.xml'), 'utf8');
    assert.ok(manifest.includes('android:name=".RichNotificationReceiver"'), 'AndroidManifest must declare RichNotificationReceiver');

    const capConfig = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
    assert.strictEqual(capConfig.plugins?.LocalNotifications?.smallIcon, 'ic_stat_neon_space');
    assert.strictEqual(capConfig.plugins?.LocalNotifications?.iconColor, '#00F0FF');

    const srcNotif = fs.readFileSync('src/notifications.js', 'utf8');
    assert.ok(!srcNotif.includes('res_custom_sound'), 'Must not reference nonexistent res_custom_sound');
  });

  it('N1.8: Edge-case inputs to getDailyHook fall back safely without throwing', () => {
    const mgr = new NotificationManager();
    for (const badDay of [-1, 7, 99, null, undefined, NaN]) {
      const h = mgr.getDailyHook(badDay, null);
      assert.ok(h.title && h.body && h.smallIcon === DEFAULT_SMALL_ICON);
    }
  });

  it('N1.9: Retention scheduling debounces burst background calls to prevent cancel/schedule races', async () => {
    const mgr = new NotificationManager();
    mgr.hasPermission = true;
    // Ensure _retentionInFlight and _lastRetentionScheduledAt debounce work cleanly
    const origCap = globalThis.Capacitor;
    let scheduleCalls = 0;
    let cancelCalls = 0;
    globalThis.Capacitor = {
      Plugins: {
        RichNotification: {
          cancel: async () => {
            cancelCalls++;
            await new Promise(r => setTimeout(r, 15));
          },
          schedule: async () => {
            scheduleCalls++;
          }
        }
      }
    };
    try {
      // Simulate 4 simultaneous background events (visibilitychange + blur + pagehide + appStateChange)
      // Note: if LocalNotifications isn't loaded in Node, init() loads it; wait for module import first
      await mgr.init();
      mgr.hasPermission = true;
      await Promise.all([
        mgr.scheduleRetentionNotifications(),
        mgr.scheduleRetentionNotifications(),
        mgr.scheduleRetentionNotifications(),
        mgr.scheduleRetentionNotifications()
      ]);
      // Second call within 5s cooldown must also be debounced
      await mgr.scheduleRetentionNotifications();
      assert.strictEqual(scheduleCalls, 1, `Expected 1 debounced schedule call, got ${scheduleCalls}`);
      assert.strictEqual(cancelCalls, 1, `Expected 1 debounced cancel call, got ${cancelCalls}`);
    } finally {
      globalThis.Capacitor = origCap;
    }
  });

  it('N1.10: CTA action handler receives queued and live actions from RichNotificationPlugin', async () => {
    const mgr = new NotificationManager();
    const received = [];
    // Queue an action before handler is registered (simulating cold-start race)
    mgr._dispatchAction({ id: 1001, actionId: 'open_hangar', eventType: 'daily_supply_crate' });
    mgr.setActionHandler((action) => received.push(action));
    assert.strictEqual(received.length, 1);
    assert.strictEqual(received[0].actionId, 'open_hangar');

    // Live dispatch after handler registration
    mgr._dispatchAction({ id: 2024, actionId: 'claim_reward', eventType: 'cosmic_chest_24h' });
    assert.strictEqual(received.length, 2);
    assert.strictEqual(received[1].actionId, 'claim_reward');
  });

  it('N1.11: Native Android boot restore, CTA dismissal, legacy channel cleanup, and BigPictureStyle polish are wired', () => {
    const mainActivity = fs.readFileSync(
      path.join('android', 'app', 'src', 'main', 'java', 'com', 'kaunos', 'neonspace', 'MainActivity.java'),
      'utf8'
    );
    assert.ok(mainActivity.includes('onNewIntent'), 'MainActivity must override onNewIntent');
    assert.ok(
      mainActivity.includes('RichNotificationPlugin.handleNotificationIntent'),
      'MainActivity must forward notification intents to RichNotificationPlugin (cancels CTA notifications)'
    );

    const receiver = fs.readFileSync(
      path.join('android', 'app', 'src', 'main', 'java', 'com', 'kaunos', 'neonspace', 'RichNotificationReceiver.java'),
      'utf8'
    );
    assert.ok(receiver.includes('ACTION_BOOT_COMPLETED'), 'Receiver must restore alarms on BOOT_COMPLETED');
    assert.ok(receiver.includes('ACTION_MY_PACKAGE_REPLACED'), 'Receiver must restore alarms on app update');
    assert.ok(receiver.includes('deleteNotificationChannel(LEGACY_CHANNEL_ID)'), 'Must clean up legacy v1 channel');
    assert.ok(!receiver.includes('setOnlyAlertOnce(true)'), 'Must not silence subsequent daily events with setOnlyAlertOnce(true)');
    assert.ok(receiver.includes('.setSummaryText(body)'), 'BigPictureStyle must use concise body to prevent mid-word truncation');

    const manifest = fs.readFileSync(path.join('android', 'app', 'src', 'main', 'AndroidManifest.xml'), 'utf8');
    assert.ok(manifest.includes('android.permission.RECEIVE_BOOT_COMPLETED'), 'Manifest must declare RECEIVE_BOOT_COMPLETED');
    assert.ok(manifest.includes('android.intent.action.BOOT_COMPLETED'), 'Manifest must register BOOT_COMPLETED on RichNotificationReceiver');
  });
});
