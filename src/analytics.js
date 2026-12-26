// src/analytics.js - Firebase & Game Analytics Bridge for Neon Space Survivor
import { FirebaseAnalytics } from '@capacitor-firebase/analytics';
import { FirebaseCrashlytics } from '@capacitor-firebase/crashlytics';

const APP_VERSION = (typeof __APP_VERSION__ !== 'undefined' && __APP_VERSION__) ? String(__APP_VERSION__) : '1.8.36';
const APP_VERSION_CODE = (typeof __APP_VERSION_CODE__ !== 'undefined' && Number.isFinite(Number(__APP_VERSION_CODE__))) ? Number(__APP_VERSION_CODE__) : 96;

class AnalyticsManager {
  constructor() {
    this.isNative = false;
    this._errorCountSession = 0;
    this._errorTelemetryBound = false;
    this.init();
    this.initErrorTelemetry();
  }

  async init() {
    try {
      if (typeof window !== 'undefined' && window.Capacitor && window.Capacitor.isNativePlatform()) {
        this.isNative = true;
        const anonId = this.getOrCreateAnonymousId();
        await FirebaseAnalytics.setUserId({ userId: anonId });
        await FirebaseAnalytics.setUserProperty({ key: 'game_version', value: APP_VERSION });
        await FirebaseAnalytics.setUserProperty({ key: 'game_version_code', value: String(APP_VERSION_CODE) });
        try {
          await FirebaseCrashlytics.setUserId({ userId: anonId });
          await FirebaseCrashlytics.setCustomKey({ key: 'game_version', value: APP_VERSION, type: 'string' });
          await FirebaseCrashlytics.setCustomKey({ key: 'game_version_code', value: APP_VERSION_CODE, type: 'int' });
        } catch (crashErr) {
          console.warn('[Analytics] Crashlytics init warning:', crashErr);
        }
        console.log(`[Analytics] Firebase Analytics + Crashlytics native bridge initialized (v${APP_VERSION} / ${APP_VERSION_CODE}).`);
      } else {
        console.log('[Analytics] Web browser mode - analytics active in local logger.');
      }
    } catch (err) {
      console.warn('[Analytics] Init warning:', err);
    }
  }

  initErrorTelemetry() {
    if (this._errorTelemetryBound || typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
    this._errorTelemetryBound = true;

    const recordError = (kind, message, source = '', line = 0) => {
      // Rate-limit per session to avoid flooding analytics/Crashlytics
      if (this._errorCountSession >= 12) return;
      this._errorCountSession += 1;
      const safeMsg = String(message || 'unknown_error').slice(0, 100);
      const safeSource = String(source || '').split('/').pop().slice(0, 40);
      this.logEvent('app_error', {
        error_kind: String(kind || 'runtime').slice(0, 20),
        error_message: safeMsg,
        error_source: safeSource,
        error_line: Number(line) || 0,
        app_version: APP_VERSION
      });
      try {
        if (this.isNative && FirebaseCrashlytics && typeof FirebaseCrashlytics.recordException === 'function') {
          FirebaseCrashlytics.recordException({ message: `[${kind}] ${safeMsg} (${safeSource}:${line})` }).catch(() => {});
        }
      } catch (e) {}
    };

    window.addEventListener('error', (event) => {
      if (!event) return;
      recordError('onerror', event.message || (event.error && event.error.message), event.filename, event.lineno);
    });

    window.addEventListener('unhandledrejection', (event) => {
      if (!event) return;
      const reason = event.reason;
      const msg = (reason && (reason.message || String(reason))) || 'unhandled_rejection';
      recordError('promise', msg, '', 0);
    });
  }

  getOrCreateAnonymousId() {
    try {
      let id = localStorage.getItem('neon_player_uid') || localStorage.getItem('neon_analytics_uid');
      if (!id) {
        id = 'pilot_' + Math.random().toString(36).substring(2, 10) + '_' + Date.now().toString(36);
      }
      localStorage.setItem('neon_player_uid', id);
      localStorage.setItem('neon_analytics_uid', id);
      return id;
    } catch (e) {
      return 'pilot_anon';
    }
  }

  async setUserId(uid) {
    if (!uid) return;
    try {
      localStorage.setItem('neon_player_uid', uid);
      localStorage.setItem('neon_analytics_uid', uid);
      if (this.isNative) {
        await FirebaseAnalytics.setUserId({ userId: String(uid) });
        try {
          await FirebaseCrashlytics.setUserId({ userId: String(uid) });
        } catch (crashErr) {}
      }
    } catch (e) {}
  }

  async logEvent(name, params = {}) {
    try {
      // Sanitize params for Firebase (keys alphanumeric, max length 40, values strings/numbers)
      const cleanParams = {};
      for (const [key, val] of Object.entries(params)) {
        const cleanKey = key.replace(/[^a-zA-Z0-9_]/g, '_').slice(0, 40);
        if (typeof val === 'number' || typeof val === 'string' || typeof val === 'boolean') {
          cleanParams[cleanKey] = val;
        } else if (val !== null && val !== undefined) {
          cleanParams[cleanKey] = String(val).slice(0, 100);
        }
      }

      if (this.isNative) {
        await FirebaseAnalytics.logEvent({ name, params: cleanParams });
      } else {
        // console.debug(`[Analytics:${name}]`, cleanParams);
      }
    } catch (err) {
      // Analytics should never crash the game
      console.warn(`[Analytics] Error logging ${name}:`, err);
    }
  }

  // Common Game Event Helpers
  logGameStart(mode, shipId, pilotId, playerLevel) {
    this.logEvent('game_start', {
      game_mode: mode || 'classic',
      ship_id: shipId || 'cyberpunk',
      pilot_id: pilotId || 'rookie',
      player_level: Number(playerLevel) || 1
    });
  }

  logGameOver(mode, score, durationSec, wave, killer) {
    this.logEvent('game_over', {
      game_mode: mode || 'classic',
      score: Math.round(Number(score) || 0),
      duration_sec: Math.round(Number(durationSec) || 0),
      wave: Number(wave) || 1,
      killer_type: String(killer || 'hazard').slice(0, 30)
    });
  }

  logLevelVictory(level, score, durationSec, gems) {
    this.logEvent('level_victory', {
      level: Number(level) || 1,
      score: Math.round(Number(score) || 0),
      duration_sec: Math.round(Number(durationSec) || 0),
      gems_earned: Number(gems) || 0
    });
  }

  logBossEncounter(bossType, level) {
    this.logEvent('boss_encounter', {
      boss_type: String(bossType || 'unknown'),
      level: Number(level) || 1
    });
  }

  logBossDefeated(bossType, durationSec) {
    this.logEvent('boss_defeated', {
      boss_type: String(bossType || 'unknown'),
      duration_sec: Math.round(Number(durationSec) || 0)
    });
  }

  logWeaponEvolution(fusionId, name) {
    this.logEvent('weapon_evolution', {
      fusion_id: String(fusionId),
      fusion_name: String(name || fusionId)
    });
  }

  logReviveUsed(type) {
    this.logEvent('revive_used', {
      revive_type: String(type || 'ad')
    });
  }

  logWheelSpin(prizeType, amount) {
    this.logEvent('lucky_wheel_spin', {
      prize_type: String(prizeType || 'crystals'),
      amount: Number(amount) || 0
    });
  }

  logShipUnlock(shipId, cost) {
    this.logEvent('ship_unlocked', {
      ship_id: String(shipId),
      cost_crystals: Number(cost) || 0
    });
  }

  logFtueClaimed(crystals) {
    this.logEvent('ftue_briefing_claimed', {
      bonus_crystals: Number(crystals) || 500
    });
  }

  logNoAdsPurchased() {
    this.logEvent('no_ads_purchased', {
      item_id: 'neon_remove_ads',
      timestamp: Date.now()
    });
  }

  // Ad Mediation & Placement Telemetry
  logAdRequested(placement, adFormat, unitId) {
    this.logEvent('ad_requested', {
      placement: String(placement || 'rewarded').slice(0, 30),
      ad_format: String(adFormat || 'rewarded').slice(0, 30),
      unit_id: String(unitId || '').slice(-16)
    });
  }

  logAdLoaded(placement, adFormat, unitId) {
    this.logEvent('ad_loaded', {
      placement: String(placement || 'rewarded').slice(0, 30),
      ad_format: String(adFormat || 'rewarded').slice(0, 30),
      unit_id: String(unitId || '').slice(-16)
    });
  }

  logAdShown(placement, adFormat, unitId) {
    this.logEvent('ad_shown', {
      placement: String(placement || 'rewarded').slice(0, 30),
      ad_format: String(adFormat || 'rewarded').slice(0, 30),
      unit_id: String(unitId || '').slice(-16)
    });
  }

  logAdFailed(placement, adFormat, unitId, reason) {
    this.logEvent('ad_failed', {
      placement: String(placement || 'rewarded').slice(0, 30),
      ad_format: String(adFormat || 'rewarded').slice(0, 30),
      unit_id: String(unitId || '').slice(-16),
      reason: String(reason || 'unavailable').slice(0, 40)
    });
  }

  // Funnel Telemetry Helpers
  logTestFlightStart(shipId) {
    this.logEvent('test_flight_start', {
      ship_id: String(shipId || 'cyberpunk').slice(0, 30)
    });
  }

  logRunAbandoned(mode, score, durationSec, wave) {
    this.logEvent('run_abandoned', {
      game_mode: String(mode || 'classic').slice(0, 20),
      score: Math.round(Number(score) || 0),
      duration_sec: Math.round(Number(durationSec) || 0),
      wave: Number(wave) || 1
    });
  }

  logHangarOpen(tab) {
    this.logEvent('hangar_open', {
      tab: String(tab || 'skins').slice(0, 20)
    });
  }

  logTechUpgrade(techId, newLevel, cost, viaAd = false) {
    this.logEvent('tech_upgrade', {
      tech_id: String(techId || 'unknown').slice(0, 30),
      new_level: Number(newLevel) || 1,
      cost_crystals: Number(cost) || 0,
      via_ad: Boolean(viaAd)
    });
  }

  logDailyClaim(streakDay, amount, viaAd = false) {
    this.logEvent('daily_claim', {
      streak_day: Number(streakDay) || 1,
      amount: Number(amount) || 0,
      via_ad: Boolean(viaAd)
    });
  }

  logFirstLevelUp(mode, durationSec, level = 2) {
    this.logEvent('first_level_up', {
      game_mode: String(mode || 'classic').slice(0, 20),
      duration_sec: Math.round(Number(durationSec) || 0),
      level: Number(level) || 2
    });
  }
}

export const analytics = new AnalyticsManager();
if (typeof window !== 'undefined') {
  window.neonAnalytics = analytics;
}
export default analytics;
