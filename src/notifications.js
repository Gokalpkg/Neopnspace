// ==============================================================================
// NEON SPACE: GALAXY SURVIVOR - RICH CYBERPUNK EVENT & RETENTION NOTIFICATIONS
// Zero-emoji AAA notifications with custom monochrome starfighter status icon,
// themed largeIcon thumbnails, expandable BigPictureStyle artwork banners,
// per-event neon accent colors, subText badges, and localized CTA actions.
// ==============================================================================

import { getCurrentLanguage } from './i18n.js';

let LocalNotifications = null;

// Dynamically import Capacitor LocalNotifications if available
try {
  import('@capacitor/local-notifications').then(mod => {
    LocalNotifications = mod.LocalNotifications;
  }).catch(() => {
    // In desktop browser mode, local notifications gracefully no-op
  });
} catch (e) {}

export const NOTIFICATION_CHANNELS = {
  DAILY_EVENTS: 'neon_cosmic_events_v2',
  LEGACY_DAILY_EVENTS: 'neon_daily_events'
};

export const NOTIFICATION_IDS = {
  DAILY_EVENT: 1001,
  RETENTION_4H: 2004,
  RETENTION_24H: 2024,
  RETENTION_48H: 2048
};

export const DEFAULT_SMALL_ICON = 'ic_stat_neon_space';
export const DEFAULT_ICON_COLOR = '#00F0FF';

// 7 Daily rotating event hooks (Zero-emoji, pure cyberpunk formatting + rich visual themes)
export const EVENT_HOOKS = [
  // Day 0 (Sunday)
  {
    eventType: 'daily_league_reset',
    smallIcon: DEFAULT_SMALL_ICON,
    largeIcon: 'notif_icon_hero',
    bigPicture: 'notif_banner_evolutions',
    iconColor: '#FFB800',
    actionTypeId: 'ACTION_SORTIE',
    actionId: 'launch_sortie',
    tr: {
      title: '[LİDERLİK] Kozmik Lig Sıralaması Sıfırlanıyor!',
      body: 'Haftalık sıralamalar bu gece yenileniyor. Zirvedeki yerini korumak için hemen son uçuşunu yap!',
      largeBody: 'Haftalık Kozmik Lig sıralamaları bu gece sıfırlanıyor. Son bir sortiyle puanını katla, rütbeni koru ve sezon ödüllerini kap!',
      summaryText: 'LİG FİNALİ',
      actionLabel: 'SON UÇUŞA ÇIK'
    },
    en: {
      title: '[LEAGUE] Cosmic League Season Reset Imminent!',
      body: 'Weekly rankings reset tonight. Launch your final sortie to secure the apex rank!',
      largeBody: 'Weekly Cosmic League standings reset tonight. Fly one final sortie to lock in your rank and claim your season rewards!',
      summaryText: 'LEAGUE FINALE',
      actionLabel: 'LAUNCH SORTIE'
    }
  },
  // Day 1 (Monday)
  {
    eventType: 'daily_meteor_shower',
    smallIcon: DEFAULT_SMALL_ICON,
    largeIcon: 'notif_icon_crystals',
    bigPicture: 'notif_banner_horde',
    iconColor: '#00F0FF',
    actionTypeId: 'ACTION_SORTIE',
    actionId: 'launch_sortie',
    tr: {
      title: '[RADAR] Meteor Yağmuru Tespit Edildi!',
      body: 'Sektör 2\'ye dev asteroit fırtınası yaklaşıyor! Hemen fırla, meteorları parçala ve bol kristal topla!',
      largeBody: 'Uzun menzilli radarlar Sektör 2\'de dev asteroit fırtınası saptadı. Hemen kalkış yap, göktaşlarını parçala ve bonus kristalleri topla!',
      summaryText: 'RADAR ALARMI',
      actionLabel: 'SAVAŞA GİR'
    },
    en: {
      title: '[RADAR] Meteor Shower Detected!',
      body: 'Massive asteroid storm approaching Sector 2! Launch now, smash meteors and harvest bonus crystals!',
      largeBody: 'Long-range sensors detected a dense asteroid storm approaching Sector 2. Launch now, shatter meteors, and harvest bonus crystals!',
      summaryText: 'RADAR ALERT',
      actionLabel: 'LAUNCH NOW'
    }
  },
  // Day 2 (Tuesday)
  {
    eventType: 'daily_supply_crate',
    smallIcon: DEFAULT_SMALL_ICON,
    largeIcon: 'notif_icon_chest',
    bigPicture: 'notif_banner_hangar',
    iconColor: '#FF9F1C',
    actionTypeId: 'ACTION_HANGAR',
    actionId: 'open_hangar',
    tr: {
      title: '[HANGAR] Günlük İkmal Sandığın Hazır!',
      body: 'Teknisyenler yeni plazma parçalarını hazırladı. Sandığını aç ve gemini güçlendir!',
      largeBody: 'Hangar teknisyenleri yeni plazma modüllerini ve ikmal sandığını teslim etti. Hemen hangara dön, sandığını aç ve gemini yükselt!',
      summaryText: 'GÜNLÜK İKMAL',
      actionLabel: 'HANGARI AÇ'
    },
    en: {
      title: '[HANGAR] Daily Supply Crate Ready!',
      body: 'Technicians delivered new plasma components. Open your crate and upgrade your starship!',
      largeBody: 'Hangar technicians delivered fresh plasma modules and your daily supply crate. Return to base, open your crate, and power up!',
      summaryText: 'DAILY SUPPLY',
      actionLabel: 'OPEN HANGAR'
    }
  },
  // Day 3 (Wednesday)
  {
    eventType: 'daily_crystal_belt',
    smallIcon: DEFAULT_SMALL_ICON,
    largeIcon: 'notif_icon_crystals',
    bigPicture: 'notif_banner_horde',
    iconColor: '#38BDF8',
    actionTypeId: 'ACTION_SORTIE',
    actionId: 'launch_sortie',
    tr: {
      title: '[KEŞİF] Kristal Asteroit Kuşağı Açıldı!',
      body: 'Parıldayan nadir göktaşları radara yakalandı. Sınırlı süreyle zengin kristal madenciliği seni bekliyor!',
      largeBody: 'Nadir mavi kristal damarlarıyla dolu asteroit kuşağı rotana girdi. Sınırlı süreyle yüksek verimli kristal hasadı için hemen uçuşa geç!',
      summaryText: 'KRİSTAL FIRTINASI',
      actionLabel: 'KRİSTAL TOPLA'
    },
    en: {
      title: '[RADAR] Crystal Asteroid Belt Unlocked!',
      body: 'Glittering rare meteors detected on long-range sensors. Rich crystal mining awaits you!',
      largeBody: 'A dense belt of rare crystal-rich meteors has entered your sector. Deploy now for high-yield crystal harvesting before it drifts away!',
      summaryText: 'CRYSTAL STORM',
      actionLabel: 'HARVEST NOW'
    }
  },
  // Day 4 (Thursday)
  {
    eventType: 'daily_overdrive',
    smallIcon: DEFAULT_SMALL_ICON,
    largeIcon: 'notif_icon_hangar',
    bigPicture: 'notif_banner_evolutions',
    iconColor: '#A855F7',
    actionTypeId: 'ACTION_SORTIE',
    actionId: 'launch_sortie',
    tr: {
      title: '[GÜÇ] Overdrive Reaktörleri Tam Kapasite!',
      body: 'Uzay filon maksimum enerjiye ulaştı. Şimdi savaşa gir ve uzaylı sürüsünü darmadağın et!',
      largeBody: 'Tüm silah evrimleri ve Overdrive reaktörleri %100 kapasiteye ulaştı. Filoyu sahaya sür, uzaylı sürüsünü lazer yağmuruyla yok et!',
      summaryText: 'OVERDRIVE HAZIR',
      actionLabel: 'FİLOYU KALDIR'
    },
    en: {
      title: '[POWER] Overdrive Reactors Fully Charged!',
      body: 'Your starship is at peak power. Jump into combat now and blast through the alien swarm!',
      largeBody: 'All weapon evolutions and Overdrive cores are at 100% capacity. Deploy your fleet and tear through the alien swarm!',
      summaryText: 'OVERDRIVE READY',
      actionLabel: 'DEPLOY FLEET'
    }
  },
  // Day 5 (Friday)
  {
    eventType: 'daily_flagship_boss',
    smallIcon: DEFAULT_SMALL_ICON,
    largeIcon: 'notif_icon_boss',
    bigPicture: 'notif_banner_boss',
    iconColor: '#FF2A5F',
    actionTypeId: 'ACTION_SORTIE',
    actionId: 'launch_sortie',
    tr: {
      title: '[ALARM] Bilinmeyen Amiral Gemisi Sinyali!',
      body: 'Derin uzayda devasa bir boss hareketliliği var. Avcı gemini hazırla, av başladı!',
      largeBody: 'Kırmızı alarm! Derin uzayda devasa bir Dreadnought Amiral Gemisi tespit edildi. Avcı gemini kuşan, bossu indir ve ganimeti kap!',
      summaryText: 'BOSS ALARMI',
      actionLabel: 'AVA BAŞLA'
    },
    en: {
      title: '[ALERT] Unknown Flagship Signal Detected!',
      body: 'Massive boss activity detected in deep space. Prepare your fighter, the hunt has begun!',
      largeBody: 'Red alert! A colossal Dreadnought Flagship has been tracked in deep space. Arm your fighter, take down the boss, and claim the bounty!',
      summaryText: 'BOSS ALERT',
      actionLabel: 'START HUNT'
    }
  },
  // Day 6 (Saturday)
  {
    eventType: 'daily_weekend_storm',
    smallIcon: DEFAULT_SMALL_ICON,
    largeIcon: 'notif_icon_hero',
    bigPicture: 'notif_banner_horde',
    iconColor: '#00F0FF',
    actionTypeId: 'ACTION_SORTIE',
    actionId: 'launch_sortie',
    tr: {
      title: '[ETKİNLİK] Hafta Sonu Meteor Fırtınası Başladı!',
      body: 'Uzay boşluğunda yüksek yoğunluklu göktaşları akıyor! Parçala ve yeni rekor skorunu kır!',
      largeBody: 'Hafta sonuna özel yüksek yoğunluklu meteor fırtınası aktif! Dalgaları aş, zincirleme patlamalarla kombo yap ve yeni kişisel rekorunu kır!',
      summaryText: 'HAFTA SONU ÖZEL',
      actionLabel: 'ETKİNLİĞE KATIL'
    },
    en: {
      title: '[EVENT] Weekend Meteor Storm Commenced!',
      body: 'High-density asteroids streaming across deep space! Shatter them and set a new personal record!',
      largeBody: 'The Weekend Special high-density meteor storm is live! Chain explosions through the swarm and smash your personal high score!',
      summaryText: 'WEEKEND SPECIAL',
      actionLabel: 'JOIN EVENT'
    }
  }
];

function getRichNotificationPlugin() {
  try {
    if (typeof window !== 'undefined' && window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.RichNotification) {
      return window.Capacitor.Plugins.RichNotification;
    }
    if (typeof globalThis !== 'undefined' && globalThis.Capacitor && globalThis.Capacitor.Plugins && globalThis.Capacitor.Plugins.RichNotification) {
      return globalThis.Capacitor.Plugins.RichNotification;
    }
  } catch (e) {}
  return null;
}

export class NotificationManager {
  constructor() {
    this.isInitialized = false;
    this.hasPermission = false;
    this.actionTypesRegistered = false;
    this._dailyInFlight = false;
    this._retentionInFlight = false;
    this._lastRetentionScheduledAt = 0;
    this._actionHandler = null;
    this._actionListenersAttached = false;
    this._queuedAction = null;
  }

  setActionHandler(handler) {
    this._actionHandler = typeof handler === 'function' ? handler : null;
    if (this._actionHandler && this._queuedAction) {
      const action = this._queuedAction;
      this._queuedAction = null;
      try {
        this._actionHandler(action);
      } catch (e) {}
    }
    this._attachActionListeners();
  }

  _dispatchAction(action) {
    if (!action || !action.actionId) return;
    if (this._actionHandler) {
      try {
        this._actionHandler(action);
      } catch (e) {}
    } else {
      this._queuedAction = action;
    }
  }

  async _attachActionListeners() {
    if (this._actionListenersAttached) return;
    const richPlugin = getRichNotificationPlugin();
    if (richPlugin) {
      this._actionListenersAttached = true;
      try {
        if (typeof richPlugin.addListener === 'function') {
          richPlugin.addListener('richNotificationAction', (payload) => {
            this._dispatchAction(payload);
          });
        }
        if (typeof richPlugin.consumePendingAction === 'function') {
          const res = await richPlugin.consumePendingAction();
          if (res && res.action) {
            this._dispatchAction(res.action);
          }
        }
      } catch (e) {}
      return;
    }
    if (LocalNotifications && typeof LocalNotifications.addListener === 'function') {
      this._actionListenersAttached = true;
      try {
        LocalNotifications.addListener('localNotificationActionPerformed', (event) => {
          this._dispatchAction({
            id: event?.notification?.id,
            actionId: event?.actionId || 'tap',
            eventType: event?.notification?.extra?.type || ''
          });
        });
      } catch (e) {}
    }
  }

  getDailyHook(dayOfWeek, langCode = 'en-GB') {
    const idx = Number.isInteger(dayOfWeek) && dayOfWeek >= 0 && dayOfWeek < EVENT_HOOKS.length ? dayOfWeek : 1;
    const hook = EVENT_HOOKS[idx] || EVENT_HOOKS[1];
    const isTr = String(langCode || 'en').toLowerCase().startsWith('tr');
    const localized = isTr ? hook.tr : hook.en;
    return {
      eventType: hook.eventType,
      smallIcon: hook.smallIcon,
      largeIcon: hook.largeIcon,
      bigPicture: hook.bigPicture,
      iconColor: hook.iconColor,
      actionTypeId: hook.actionTypeId,
      actionId: hook.actionId,
      ...localized
    };
  }

  buildDailyNotificationPayload(dayOfWeek, targetDate, langCode = 'en-GB') {
    const content = this.getDailyHook(dayOfWeek, langCode);
    const target = targetDate instanceof Date ? targetDate : new Date(targetDate);
    return {
      id: NOTIFICATION_IDS.DAILY_EVENT,
      title: content.title,
      body: content.body,
      largeBody: content.largeBody,
      summaryText: content.summaryText,
      smallIcon: content.smallIcon,
      largeIcon: content.largeIcon,
      bigPicture: content.bigPicture,
      iconColor: content.iconColor,
      channelId: NOTIFICATION_CHANNELS.DAILY_EVENTS,
      channelName: 'Cosmic Events & Alerts',
      channelDescription: 'Daily meteor storms, supply crates, boss alerts, and reactor charges',
      actionTypeId: content.actionTypeId,
      actionId: content.actionId,
      actionLabel: content.actionLabel,
      eventType: content.eventType,
      triggerAtMs: target.getTime(),
      schedule: { at: target, allowWhileIdle: true },
      extra: {
        type: content.eventType,
        dayOfWeek,
        scheduledAt: target.toISOString()
      }
    };
  }

  buildRetentionNotificationPayloads(nowMs = Date.now(), langCode = 'en-GB') {
    const target4h = new Date(nowMs + 4 * 60 * 60 * 1000);
    const target24h = new Date(nowMs + 24 * 60 * 60 * 1000);

    const content4h = this.getRetentionHookContent(4, langCode);
    const content24h = this.getRetentionHookContent(24, langCode);

    return [
      {
        id: NOTIFICATION_IDS.RETENTION_4H,
        title: content4h.title,
        body: content4h.body,
        largeBody: content4h.largeBody,
        summaryText: content4h.summaryText,
        smallIcon: content4h.smallIcon,
        largeIcon: content4h.largeIcon,
        bigPicture: content4h.bigPicture,
        iconColor: content4h.iconColor,
        channelId: NOTIFICATION_CHANNELS.DAILY_EVENTS,
        channelName: 'Cosmic Events & Alerts',
        channelDescription: 'Daily meteor storms, supply crates, boss alerts, and reactor charges',
        actionTypeId: content4h.actionTypeId,
        actionId: content4h.actionId,
        actionLabel: content4h.actionLabel,
        eventType: 'reactor_overcharge_4h',
        triggerAtMs: target4h.getTime(),
        schedule: { at: target4h, allowWhileIdle: true },
        extra: {
          type: 'reactor_overcharge_4h',
          scheduledAt: target4h.toISOString()
        }
      },
      {
        id: NOTIFICATION_IDS.RETENTION_24H,
        title: content24h.title,
        body: content24h.body,
        largeBody: content24h.largeBody,
        summaryText: content24h.summaryText,
        smallIcon: content24h.smallIcon,
        largeIcon: content24h.largeIcon,
        bigPicture: content24h.bigPicture,
        iconColor: content24h.iconColor,
        channelId: NOTIFICATION_CHANNELS.DAILY_EVENTS,
        channelName: 'Cosmic Events & Alerts',
        channelDescription: 'Daily meteor storms, supply crates, boss alerts, and reactor charges',
        actionTypeId: content24h.actionTypeId,
        actionId: content24h.actionId,
        actionLabel: content24h.actionLabel,
        eventType: 'cosmic_chest_24h',
        triggerAtMs: target24h.getTime(),
        schedule: { at: target24h, allowWhileIdle: true },
        extra: {
          type: 'cosmic_chest_24h',
          scheduledAt: target24h.toISOString()
        }
      }
    ];
  }

  buildComebackNotificationPayload(nowMs = Date.now(), langCode = 'en-GB') {
    const target48h = new Date(nowMs + 48 * 60 * 60 * 1000);
    const content48h = this.getRetentionHookContent(48, langCode);
    return {
      id: NOTIFICATION_IDS.RETENTION_48H,
      title: content48h.title,
      body: content48h.body,
      largeBody: content48h.largeBody,
      summaryText: content48h.summaryText,
      smallIcon: content48h.smallIcon,
      largeIcon: content48h.largeIcon,
      bigPicture: content48h.bigPicture,
      iconColor: content48h.iconColor,
      channelId: NOTIFICATION_CHANNELS.DAILY_EVENTS,
      channelName: 'Cosmic Events & Alerts',
      channelDescription: 'Daily meteor storms, supply crates, boss alerts, and reactor charges',
      actionTypeId: content48h.actionTypeId,
      actionId: content48h.actionId,
      actionLabel: content48h.actionLabel,
      eventType: 'comeback_supply_48h',
      triggerAtMs: target48h.getTime(),
      schedule: { at: target48h, allowWhileIdle: true },
      extra: {
        type: 'comeback_supply_48h',
        scheduledAt: target48h.toISOString()
      }
    };
  }

  async _ensureActionTypes(langCode = 'en-GB') {
    if (!LocalNotifications || this.actionTypesRegistered) return;
    if (typeof LocalNotifications.registerActionTypes !== 'function') return;
    const isTr = String(langCode || 'en').toLowerCase().startsWith('tr');
    try {
      await LocalNotifications.registerActionTypes({
        types: [
          {
            id: 'ACTION_SORTIE',
            actions: [{ id: 'launch_sortie', title: isTr ? 'SAVAŞA GİR' : 'LAUNCH SORTIE' }]
          },
          {
            id: 'ACTION_HANGAR',
            actions: [{ id: 'open_hangar', title: isTr ? 'HANGARI AÇ' : 'OPEN HANGAR' }]
          },
          {
            id: 'ACTION_REWARD',
            actions: [{ id: 'claim_reward', title: isTr ? 'ÖDÜLÜ AL' : 'CLAIM REWARD' }]
          }
        ]
      });
      this.actionTypesRegistered = true;
    } catch (e) {
      // Non-fatal on platforms without action types support
    }
  }

  async _cancelLegacyCapacitorIds(ids) {
    if (!LocalNotifications || !ids || ids.length === 0) return;
    try {
      const pending = await LocalNotifications.getPending();
      if (pending && pending.notifications && pending.notifications.length > 0) {
        const idSet = new Set(ids);
        const toCancel = pending.notifications
          .filter(n => idSet.has(n.id))
          .map(n => ({ id: n.id }));
        if (toCancel.length > 0) {
          await LocalNotifications.cancel({ notifications: toCancel });
        }
      }
    } catch (e) {}
  }

  async init() {
    if (this.isInitialized) return;
    this.isInitialized = true;

    if (!LocalNotifications) {
      try {
        const mod = await import('@capacitor/local-notifications');
        LocalNotifications = mod.LocalNotifications;
      } catch (e) {
        return;
      }
    }

    try {
      const richPlugin = getRichNotificationPlugin();

      // Create clean v2 high-importance channel with system default notification sound
      if (richPlugin && typeof richPlugin.createChannel === 'function') {
        await richPlugin.createChannel({
          id: NOTIFICATION_CHANNELS.DAILY_EVENTS,
          name: 'Cosmic Events & Alerts',
          description: 'Daily meteor storms, supply crates, boss alerts, and reactor charges'
        });
      }

      if (LocalNotifications && typeof LocalNotifications.createChannel === 'function') {
        await LocalNotifications.createChannel({
          id: NOTIFICATION_CHANNELS.DAILY_EVENTS,
          name: 'Cosmic Events & Alerts',
          description: 'Daily meteor storms, supply crates, boss alerts, and reactor charges',
          importance: 4, // High importance
          visibility: 1, // Public
          lights: true,
          lightColor: DEFAULT_ICON_COLOR,
          vibration: true
        });
      }

      const lang = (typeof getCurrentLanguage === 'function' ? getCurrentLanguage() : null) || 'en-GB';
      await this._ensureActionTypes(lang);
      await this._attachActionListeners();

      const check = await LocalNotifications.checkPermissions();
      this.hasPermission = check.display === 'granted';

      if (this.hasPermission) {
        this.scheduleNextDailyNotification();
      }
    } catch (e) {
      console.warn('[Notifications] Initialization notice:', e?.message || e);
    }
  }

  async requestPermissionAfterFlight(flightCount = 1) {
    if (this.hasPermission || !LocalNotifications) return;

    // Do not ask on flight 0 to protect initial onboarding flow
    if (flightCount < 1) return;

    try {
      const result = await LocalNotifications.requestPermissions();
      this.hasPermission = result.display === 'granted';
      if (this.hasPermission) {
        await this.scheduleNextDailyNotification();
        await this.scheduleRetentionNotifications(true);
      }
    } catch (e) {
      console.warn('[Notifications] Permission request error:', e);
    }
  }

  async scheduleNextDailyNotification() {
    if (!LocalNotifications || !this.hasPermission) return;
    if (this._dailyInFlight) return;
    this._dailyInFlight = true;

    try {
      // 1. Calculate the next 20:00 (8:00 PM) prime time slot
      const now = new Date();
      const target = new Date();
      target.setHours(20, 0, 0, 0); // 8:00 PM prime retention hour

      // If already past 20:00 today, schedule for 20:00 tomorrow
      if (now.getTime() >= target.getTime() - 60000) {
        target.setDate(target.getDate() + 1);
      }

      const dayOfWeek = target.getDay();
      const lang = (typeof getCurrentLanguage === 'function' ? getCurrentLanguage() : null) || 'en-GB';
      const payload = this.buildDailyNotificationPayload(dayOfWeek, target, lang);

      // 2. Cancel ONLY existing daily notification (ID 1001) so +4h (2004) and +24h (2024) remain intact
      await this._cancelLegacyCapacitorIds([NOTIFICATION_IDS.DAILY_EVENT]);

      const richPlugin = getRichNotificationPlugin();
      if (richPlugin && typeof richPlugin.schedule === 'function') {
        if (typeof richPlugin.cancel === 'function') {
          await richPlugin.cancel({ notifications: [{ id: NOTIFICATION_IDS.DAILY_EVENT }] });
        }
        await richPlugin.schedule({ notifications: [payload] });
      } else {
        await this._ensureActionTypes(lang);
        await LocalNotifications.schedule({
          notifications: [
            {
              id: payload.id,
              title: payload.title,
              body: payload.body,
              largeBody: payload.largeBody,
              summaryText: payload.summaryText,
              schedule: payload.schedule,
              channelId: payload.channelId,
              smallIcon: payload.smallIcon,
              largeIcon: payload.largeIcon,
              iconColor: payload.iconColor,
              actionTypeId: payload.actionTypeId,
              extra: payload.extra
            }
          ]
        });
      }

      console.log(`[Notifications] Daily rich event scheduled for: ${target.toLocaleString()} (${payload.title})`);
    } catch (e) {
      console.warn('[Notifications] Scheduling error:', e);
    } finally {
      this._dailyInFlight = false;
    }
  }

  // +4 Saat (Kuantum Reaktörü) ve +24 Saat (Kozmik Sandık) İç Retention Kancaları
  async scheduleRetentionNotifications(force = false) {
    if (!LocalNotifications) return;

    const nowMs = Date.now();
    // Guard against burst background events (visibilitychange + blur + pagehide + appStateChange firing together)
    if (this._retentionInFlight) return;
    if (!force && nowMs - this._lastRetentionScheduledAt < 5000) return;

    this._retentionInFlight = true;
    try {
      if (!this.hasPermission) {
        try {
          const check = await LocalNotifications.checkPermissions();
          this.hasPermission = check.display === 'granted';
        } catch (e) {}
      }
      if (!this.hasPermission) return;

      const lang = (typeof getCurrentLanguage === 'function' ? getCurrentLanguage() : null) || 'en-GB';
      const payloads = this.buildRetentionNotificationPayloads(nowMs, lang);
      const comeback48h = this.buildComebackNotificationPayload(nowMs, lang);
      const allPayloads = [...payloads, comeback48h];

      // 1. Önceki bekleyen retention bildirimlerini temizle (ID 2004, 2024 ve 2048)
      await this._cancelLegacyCapacitorIds([
        NOTIFICATION_IDS.RETENTION_4H,
        NOTIFICATION_IDS.RETENTION_24H,
        NOTIFICATION_IDS.RETENTION_48H
      ]);

      const richPlugin = getRichNotificationPlugin();
      if (richPlugin && typeof richPlugin.schedule === 'function') {
        if (typeof richPlugin.cancel === 'function') {
          await richPlugin.cancel({
            notifications: [
              { id: NOTIFICATION_IDS.RETENTION_4H },
              { id: NOTIFICATION_IDS.RETENTION_24H },
              { id: NOTIFICATION_IDS.RETENTION_48H }
            ]
          });
        }
        await richPlugin.schedule({ notifications: allPayloads });
      } else {
        await this._ensureActionTypes(lang);
        await LocalNotifications.schedule({
          notifications: allPayloads.map(p => ({
            id: p.id,
            title: p.title,
            body: p.body,
            largeBody: p.largeBody,
            summaryText: p.summaryText,
            schedule: p.schedule,
            channelId: p.channelId,
            smallIcon: p.smallIcon,
            largeIcon: p.largeIcon,
            iconColor: p.iconColor,
            actionTypeId: p.actionTypeId,
            extra: p.extra
          }))
        });
      }

      this._lastRetentionScheduledAt = Date.now();
      console.log(
        `[Notifications] Rich retention hooks armed (+4h at ${new Date(payloads[0].triggerAtMs).toLocaleTimeString()}, +24h at ${new Date(payloads[1].triggerAtMs).toLocaleTimeString()}, +48h at ${new Date(comeback48h.triggerAtMs).toLocaleTimeString()})`
      );
    } catch (e) {
      console.warn('[Notifications] Retention scheduling notice:', e?.message || e);
    } finally {
      this._retentionInFlight = false;
    }
  }

  getRetentionHookContent(hours, langCode = 'en-GB') {
    const code = (langCode || 'en').toLowerCase();
    if (hours === 4) {
      const visuals = {
        smallIcon: DEFAULT_SMALL_ICON,
        largeIcon: 'notif_icon_crystals',
        bigPicture: 'notif_banner_chest',
        iconColor: '#38BDF8',
        actionTypeId: 'ACTION_REWARD',
        actionId: 'claim_reward'
      };
      if (code.startsWith('tr')) {
        return {
          ...visuals,
          title: '[REAKTÖR] Kuantum Reaktörün Aşırı Yüklendi!',
          body: 'Kuantum reaktörün aşırı yüklendi! Kristallerini toplamayı unutma!',
          largeBody: 'Kuantum reaktörün tam kapasiteye ulaştı ve bonus kristaller birikti! Taşmadan önce hangara dön ve kristallerini hemen topla!',
          summaryText: 'REAKTÖR DOLDU',
          actionLabel: 'KRİSTALLERİ AL'
        };
      }
      if (code.startsWith('fr')) {
        return {
          ...visuals,
          title: '[RÉACTEUR] Réacteur quantique surchargé !',
          body: 'Réacteur quantique surchargé ! N\'oubliez pas de réclamer vos cristaux !',
          largeBody: 'Votre réacteur quantique est plein ! Revenez à la base pour récupérer vos cristaux accumulés avant la surcharge !',
          summaryText: 'RÉACTEUR PLEIN',
          actionLabel: 'RÉCLAMER'
        };
      }
      if (code.startsWith('de')) {
        return {
          ...visuals,
          title: '[REAKTOR] Quantenreaktor überladen!',
          body: 'Quantenreaktor überladen! Hole dir jetzt deine Kristalle ab!',
          largeBody: 'Dein Quantenreaktor hat volle Kapazität erreicht! Kehre zur Basis zurück und sichere dir jetzt deine Bonus-Kristalle!',
          summaryText: 'REAKTOR VOLL',
          actionLabel: 'ABHOLEN'
        };
      }
      if (code.startsWith('zh')) {
        return {
          ...visuals,
          title: '[反应堆] 量子反应堆充能过载！',
          body: '量子反应堆充能过载！记得去领取你的水晶！',
          largeBody: '量子反应堆已达到最大容量，额外水晶已就绪！立即返回基地领取你的补给水晶！',
          summaryText: '反应堆已满',
          actionLabel: '领取水晶'
        };
      }
      if (code.startsWith('ja')) {
        return {
          ...visuals,
          title: '[リアクター] 量子リアクター過充電！',
          body: '量子リアクターが過充電状態です！クリスタルを忘れず回収してください！',
          largeBody: '量子リアクターが最大出力に到達しました！基地に戻ってボーナスクリスタルを今すぐ回収しましょう！',
          summaryText: 'リアクター満タン',
          actionLabel: '回収する'
        };
      }
      if (code.startsWith('es')) {
        return {
          ...visuals,
          title: '[REACTOR] ¡Reactor cuántico sobrecargado!',
          body: '¡Reactor cuántico sobrecargado! ¡No olvides reclamar tus cristales!',
          largeBody: '¡Tu reactor cuántico alcanzó capacidad máxima! ¡Vuelve a la base ahora y reclama tus cristales acumulados!',
          summaryText: 'REACTOR LLENO',
          actionLabel: 'RECLAMAR'
        };
      }
      if (code.startsWith('pt')) {
        return {
          ...visuals,
          title: '[REATOR] Reator quântico sobrecarregado!',
          body: 'Reator quântico sobrecarregado! Não esqueça de resgatar seus cristais!',
          largeBody: 'Seu reator quântico atingiu capacidade máxima! Volte à base agora e resgate seus cristais acumulados!',
          summaryText: 'REATOR CHEIO',
          actionLabel: 'RESGATAR'
        };
      }
      return {
        ...visuals,
        title: '[REACTOR] Quantum Reactor Overcharged!',
        body: 'Quantum reactor overcharged! Claim your crystals now!',
        largeBody: 'Your Quantum Reactor has reached peak charge with bonus crystals ready to harvest. Return to base and claim them now!',
        summaryText: 'REACTOR FULL',
        actionLabel: 'CLAIM CRYSTALS'
      };
    }

    if (hours === 48) {
      const visuals48h = {
        smallIcon: DEFAULT_SMALL_ICON,
        largeIcon: 'notif_icon_hangar',
        bigPicture: 'notif_banner_hangar',
        iconColor: '#00F0FF',
        actionTypeId: 'ACTION_SORTIE',
        actionId: 'launch_sortie'
      };
      if (code.startsWith('tr')) {
        return {
          ...visuals48h,
          title: '[FİLO] Pilot, Sektör Seni Bekliyor!',
          body: 'Çevrimdışı kristallerin birikti ve yeni dalga hazır. Hemen savaşa dön!',
          largeBody: 'Uzay istasyonun 48 saattir kristal üretiyor! Biriken ödüllerini topla, gemini güçlendir ve uzaylı sürüsünü durdur!',
          summaryText: 'GERİ DÖNÜŞ İKMALİ',
          actionLabel: 'SAVAŞA DÖN'
        };
      }
      if (code.startsWith('fr')) {
        return {
          ...visuals48h,
          title: '[FLOTTE] Commandant, le secteur a besoin de vous !',
          body: 'Vos cristaux hors ligne sont prêts et une nouvelle vague approche !',
          largeBody: 'Votre station spatiale accumule des cristaux depuis 48 heures ! Revenez améliorer votre vaisseau et repousser l\'essaim !',
          summaryText: 'RAVITAILLEMENT',
          actionLabel: 'RETOURNER AU COMBAT'
        };
      }
      if (code.startsWith('de')) {
        return {
          ...visuals48h,
          title: '[FLOTTE] Kommandant, der Sektor braucht dich!',
          body: 'Deine Offline-Kristalle sind bereit und eine neue Welle naht!',
          largeBody: 'Deine Raumstation sammelt seit 48 Stunden Kristalle! Kehre jetzt zurück, rüste dein Schiff auf und stoppe den Schwarm!',
          summaryText: 'RÜCKKEHR-BONUS',
          actionLabel: 'ZURÜCK INS GEFECHT'
        };
      }
      if (code.startsWith('zh')) {
        return {
          ...visuals48h,
          title: '[舰队] 指挥官，星区需要你的支援！',
          body: '离线水晶已积满，新一波外星舰队正在逼近！',
          largeBody: '你的太空基地已持续产出48小时水晶！立即返回领取离线补给，强化战机并击溃虫群！',
          summaryText: '回归补给',
          actionLabel: '重返战场'
        };
      }
      if (code.startsWith('ja')) {
        return {
          ...visuals48h,
          title: '[艦隊] 司令官、セクターがあなたを必要としています！',
          body: 'オフラインクリスタルが貯まり、新たな敵ウェーブが接近中です！',
          largeBody: '宇宙基地が48時間クリスタルを生成しました！今すぐ帰還して補給を受け取り、機体を強化しましょう！',
          summaryText: '復帰補給',
          actionLabel: '出撃する'
        };
      }
      if (code.startsWith('es')) {
        return {
          ...visuals48h,
          title: '[FLOTA] ¡Comandante, el sector te necesita!',
          body: '¡Tus cristales sin conexión están listos y se acerca una nueva oleada!',
          largeBody: '¡Tu estación espacial lleva 48 horas generando cristales! ¡Vuelve ahora, mejora tu nave y detén al enjambre!',
          summaryText: 'SUMINISTRO LISTO',
          actionLabel: 'VOLVER AL COMBATE'
        };
      }
      if (code.startsWith('pt')) {
        return {
          ...visuals48h,
          title: '[FROTA] Comandante, o setor precisa de você!',
          body: 'Seus cristais offline estão prontos e uma nova onda se aproxima!',
          largeBody: 'Sua estação espacial acumula cristais há 48 horas! Volte agora, melhore sua nave e detenha o enxame!',
          summaryText: 'SUPRIMENTO PRONTO',
          actionLabel: 'VOLTAR À BATALHA'
        };
      }
      return {
        ...visuals48h,
        title: '[FLEET] Commander, Your Sector Needs You!',
        body: 'Offline crystals have piled up and a new alien wave is inbound!',
        largeBody: 'Your starbase has been harvesting crystals for 48 hours! Return now to claim your stash, upgrade your ship, and crush the swarm!',
        summaryText: 'COMEBACK SUPPLY',
        actionLabel: 'LAUNCH SORTIE'
      };
    }

    // 24 Hours (Day 2 Free Striker Drone Hook)
    const visuals24h = {
      smallIcon: DEFAULT_SMALL_ICON,
      largeIcon: 'notif_icon_chest',
      bigPicture: 'notif_banner_chest',
      iconColor: '#FF9F1C',
      actionTypeId: 'ACTION_REWARD',
      actionId: 'claim_reward'
    };
    if (code.startsWith('tr')) {
      return {
        ...visuals24h,
        title: '[DRONE] 2. Gün Ücretsiz Striker Drone Seni Bekliyor!',
        body: '2. Gün Ücretsiz Striker Drone seni bekliyor!',
        largeBody: '2. Gün ödülün açıldı! Ücretsiz Striker Drone ve Kozmik Sandık ödüllerini almak için hemen komuta merkezine dön!',
        summaryText: 'ÜCRETSİZ DRONE',
        actionLabel: 'DRONU AL'
      };
    }
    if (code.startsWith('fr')) {
      return {
        ...visuals24h,
        title: '[DRONE] Drone Frappeur gratuit (Jour 2) vous attend !',
        body: 'Votre Drone Frappeur gratuit du Jour 2 vous attend, Commandant !',
        largeBody: 'Votre récompense du Jour 2 est déverrouillée ! Récupérez votre Drone Frappeur gratuit et votre Coffre cosmique dès maintenant !',
        summaryText: 'DRONE GRATUIT',
        actionLabel: 'RÉCLAMER'
      };
    }
    if (code.startsWith('de')) {
      return {
        ...visuals24h,
        title: '[DROHNE] Tag-2 Gratis Striker-Drohne wartet!',
        body: 'Deine kostenlose Striker-Drohne für Tag 2 wartet auf dich, Kommandant!',
        largeBody: 'Deine Tag-2-Belohnung ist bereit! Öffne das Spiel jetzt, um deine kostenlose Striker-Drohne und Kosmos-Truhe abzuholen!',
        summaryText: 'GRATIS DROHNE',
        actionLabel: 'ABHOLEN'
      };
    }
    if (code.startsWith('zh')) {
      return {
        ...visuals24h,
        title: '[无人机] 第2天免费强袭无人机等你领取！',
        body: '第2天免费强袭无人机已就绪，指挥官快来装备！',
        largeBody: '第2天登录奖励已解锁！立即返回基地领取你的免费强袭无人机与宇宙宝箱！',
        summaryText: '免费无人机',
        actionLabel: '领取无人机'
      };
    }
    if (code.startsWith('ja')) {
      return {
        ...visuals24h,
        title: '[ドローン] 2日目無料ストライカードローン待機中！',
        body: '2日目の無料ストライカードローンが待っています、司令官！',
        largeBody: '2日目のログイン報酬が解放されました！今すぐ受け取って無料ストライカードローンを装備しましょう！',
        summaryText: '無料ドローン',
        actionLabel: '受け取る'
      };
    }
    if (code.startsWith('es')) {
      return {
        ...visuals24h,
        title: '[DRON] ¡Dron Striker gratis (Día 2) te espera!',
        body: '¡Tu Dron Striker gratis del Día 2 te espera, Comandante!',
        largeBody: '¡Tu recompensa del Día 2 está desbloqueada! ¡Abre el juego ahora para reclamar tu Dron Striker gratis y tu Cofre cósmico!',
        summaryText: 'DRON GRATIS',
        actionLabel: 'RECLAMAR'
      };
    }
    if (code.startsWith('pt')) {
      return {
        ...visuals24h,
        title: '[DRONE] Drone Striker grátis (Dia 2) espera por você!',
        body: 'Seu Drone Striker grátis do Dia 2 espera por você, Comandante!',
        largeBody: 'Sua recompensa do Dia 2 foi desbloqueada! Abra o jogo agora para resgatar seu Drone Striker grátis e seu Baú Cósmico!',
        summaryText: 'DRONE GRÁTIS',
        actionLabel: 'RESGATAR'
      };
    }
    return {
      ...visuals24h,
      title: '[DRONE] Day 2 Free Striker Drone Awaits!',
      body: 'Your Day 2 Free Striker Drone is waiting for you, Commander!',
      largeBody: 'Your Day 2 Supply is unlocked! Open the game now to claim your Free Striker Drone and Daily Cosmic Chest, Commander!',
      summaryText: 'FREE DRONE',
      actionLabel: 'CLAIM DRONE'
    };
  }
}

export const notifications = new NotificationManager();
