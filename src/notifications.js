// ==============================================================================
// NEON GALAXY: SPACE SHOOTER - DAILY EVENT & RETENTION NOTIFICATIONS
// Zero-emoji cyberpunk notifications for daily meteor storms and supply crates.
// ==============================================================================

let LocalNotifications = null;

// Dynamically import Capacitor LocalNotifications if available
try {
  import('@capacitor/local-notifications').then(mod => {
    LocalNotifications = mod.LocalNotifications;
  }).catch(() => {
    // In desktop browser mode, local notifications gracefully no-op
  });
} catch (e) {}

const NOTIFICATION_CHANNELS = {
  DAILY_EVENTS: 'neon_daily_events'
};

// 7 Daily rotating event hooks (Zero-emoji, pure cyberpunk formatting)
const EVENT_HOOKS = [
  // Day 0 (Sunday)
  {
    tr: {
      title: '[LİDERLİK] Kozmik Lig Sıralaması Sıfırlanıyor!',
      body: 'Haftalık sıralamalar bu gece yenileniyor. Zirvedeki yerini korumak için hemen son uçuşunu yap!'
    },
    en: {
      title: '[LEAGUE] Cosmic League Season Reset Imminent!',
      body: 'Weekly rankings reset tonight. Launch your final sortie to secure the apex rank!'
    }
  },
  // Day 1 (Monday)
  {
    tr: {
      title: '[RADAR] Meteor Yağmuru Tespit Edildi!',
      body: 'Sektör 2\'ye dev asteroit fırtınası yaklaşıyor! Hemen fırla, meteorları parçala ve bol kristal topla!'
    },
    en: {
      title: '[RADAR] Meteor Shower Detected!',
      body: 'Massive asteroid storm approaching Sector 2! Launch now, smash meteors and harvest bonus crystals!'
    }
  },
  // Day 2 (Tuesday)
  {
    tr: {
      title: '[HANGAR] Günlük İkmal Sandığın Hazır!',
      body: 'Teknisyenler yeni plazma parçalarını hazırladı. Sandığını aç ve gemini güçlendir!'
    },
    en: {
      title: '[HANGAR] Daily Supply Crate Ready!',
      body: 'Technicians delivered new plasma components. Open your crate and upgrade your starship!'
    }
  },
  // Day 3 (Wednesday)
  {
    tr: {
      title: '[KEŞİF] Kristal Asteroit Kuşağı Açıldı!',
      body: 'Parıldayan nadir göktaşları radara yakalandı. Sınırlı süreyle zengin kristal madenciliği seni bekliyor!'
    },
    en: {
      title: '[RADAR] Crystal Asteroid Belt Unlocked!',
      body: 'Glittering rare meteors detected on long-range sensors. Rich crystal mining awaits you!'
    }
  },
  // Day 4 (Thursday)
  {
    tr: {
      title: '[GÜÇ] Overdrive Reaktörleri Tam Kapasite!',
      body: 'Uzay filon maksimum enerjiye ulaştı. Şimdi savaşa gir ve uzaylı sürüsünü darmadağın et!'
    },
    en: {
      title: '[POWER] Overdrive Reactors Fully Charged!',
      body: 'Your starship is at peak power. Jump into combat now and blast through the alien swarm!'
    }
  },
  // Day 5 (Friday)
  {
    tr: {
      title: '[ALARM] Bilinmeyen Amiral Gemisi Sinyali!',
      body: 'Derin uzayda devasa bir boss hareketliliği var. Avcı gemini hazırla, av başladı!'
    },
    en: {
      title: '[ALERT] Unknown Flagship Signal Detected!',
      body: 'Massive boss activity detected in deep space. Prepare your fighter, the hunt has begun!'
    }
  },
  // Day 6 (Saturday)
  {
    tr: {
      title: '[ETKİNLİK] Hafta Sonu Meteor Fırtınası Başladı!',
      body: 'Uzay boşluğunda yüksek yoğunluklu göktaşları akıyor! Parçala ve yeni rekor skorunu kır!'
    },
    en: {
      title: '[EVENT] Weekend Meteor Storm Commenced!',
      body: 'High-density asteroids streaming across deep space! Shatter them and set a new personal record!'
    }
  }
];

export class NotificationManager {
  constructor() {
    this.isInitialized = false;
    this.hasPermission = false;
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
      // Create notification channel for Android 8.0+
      await LocalNotifications.createChannel({
        id: NOTIFICATION_CHANNELS.DAILY_EVENTS,
        name: 'Daily Cosmic Events',
        description: 'Daily alerts for meteor storms, supply crates and cosmic battles',
        importance: 4, // High importance
        visibility: 1, // Public
        sound: 'res_custom_sound',
        vibration: true
      });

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
      }
    } catch (e) {
      console.warn('[Notifications] Permission request error:', e);
    }
  }

  async scheduleNextDailyNotification() {
    if (!LocalNotifications || !this.hasPermission) return;

    try {
      // 1. Cancel any existing pending daily notifications to guarantee strictly 1 notification per day
      const pending = await LocalNotifications.getPending();
      if (pending && pending.notifications && pending.notifications.length > 0) {
        const ids = pending.notifications.map(n => ({ id: n.id }));
        await LocalNotifications.cancel({ notifications: ids });
      }

      // 2. Calculate the next 20:00 (8:00 PM) prime time slot
      const now = new Date();
      const target = new Date();
      target.setHours(20, 0, 0, 0); // 8:00 PM prime retention hour

      // If already past 20:00 today, schedule for 20:00 tomorrow
      if (now.getTime() >= target.getTime() - 60000) {
        target.setDate(target.getDate() + 1);
      }

      const dayOfWeek = target.getDay();
      const hook = EVENT_HOOKS[dayOfWeek] || EVENT_HOOKS[1];

      // Determine language from localStorage or default
      const lang = localStorage.getItem('neon_language') || localStorage.getItem('neon_lang') || 'tr';
      const content = lang.startsWith('tr') ? hook.tr : hook.en;

      // 3. Schedule the single daily notification
      await LocalNotifications.schedule({
        notifications: [
          {
            id: 1001,
            title: content.title,
            body: content.body,
            schedule: { at: target, allowWhileIdle: true },
            channelId: NOTIFICATION_CHANNELS.DAILY_EVENTS,
            smallIcon: 'ic_launcher',
            sound: undefined,
            extra: {
              type: 'daily_event',
              dayOfWeek: dayOfWeek,
              scheduledAt: target.toISOString()
            }
          }
        ]
      });

      console.log(`[Notifications] Daily event scheduled for: ${target.toLocaleString()} (${content.title})`);
    } catch (e) {
      console.warn('[Notifications] Scheduling error:', e);
    }
  }

  // +4 Saat (Kuantum Reaktörü) ve +24 Saat (Kozmik Sandık) İç Retention Kancaları
  async scheduleRetentionNotifications() {
    if (!LocalNotifications) return;

    if (!this.hasPermission) {
      try {
        const check = await LocalNotifications.checkPermissions();
        this.hasPermission = check.display === 'granted';
      } catch (e) {}
    }
    if (!this.hasPermission) return;

    try {
      // 1. Önceki bekleyen retention bildirimlerini temizle (ID 2004 ve 2024)
      const pending = await LocalNotifications.getPending();
      if (pending && pending.notifications && pending.notifications.length > 0) {
        const retentionIds = pending.notifications
          .filter(n => n.id === 2004 || n.id === 2024)
          .map(n => ({ id: n.id }));
        if (retentionIds.length > 0) {
          await LocalNotifications.cancel({ notifications: retentionIds });
        }
      }

      const lang = localStorage.getItem('neon_language') || localStorage.getItem('neon_lang') || 'en-GB';
      const now = Date.now();
      const target4h = new Date(now + 4 * 60 * 60 * 1000);
      const target24h = new Date(now + 24 * 60 * 60 * 1000);

      const content4h = this.getRetentionHookContent(4, lang);
      const content24h = this.getRetentionHookContent(24, lang);

      await LocalNotifications.schedule({
        notifications: [
          {
            id: 2004,
            title: content4h.title,
            body: content4h.body,
            schedule: { at: target4h, allowWhileIdle: true },
            channelId: NOTIFICATION_CHANNELS.DAILY_EVENTS,
            smallIcon: 'ic_launcher',
            extra: {
              type: 'reactor_overcharge_4h',
              scheduledAt: target4h.toISOString()
            }
          },
          {
            id: 2024,
            title: content24h.title,
            body: content24h.body,
            schedule: { at: target24h, allowWhileIdle: true },
            channelId: NOTIFICATION_CHANNELS.DAILY_EVENTS,
            smallIcon: 'ic_launcher',
            extra: {
              type: 'cosmic_chest_24h',
              scheduledAt: target24h.toISOString()
            }
          }
        ]
      });

      console.log(`[Notifications] Retention hooks armed (+4h at ${target4h.toLocaleTimeString()}, +24h at ${target24h.toLocaleTimeString()})`);
    } catch (e) {
      console.warn('[Notifications] Retention scheduling notice:', e?.message || e);
    }
  }

  getRetentionHookContent(hours, langCode = 'tr') {
    const code = (langCode || 'en').toLowerCase();
    if (hours === 4) {
      if (code.startsWith('tr')) {
        return {
          title: '[REAKTÖR] Kuantum Reaktörün Aşırı Yüklendi!',
          body: 'Kuantum reaktörün aşırı yüklendi! Kristallerini toplamayı unutma!'
        };
      }
      if (code.startsWith('fr')) {
        return {
          title: '[REACTEUR] Reacteur quantique surcharge !',
          body: 'Reacteur quantique surcharge ! N\'oubliez pas de reclamer vos cristaux !'
        };
      }
      if (code.startsWith('de')) {
        return {
          title: '[REAKTOR] Quantenreaktor ueberladen!',
          body: 'Quantenreaktor ueberladen! Hole dir jetzt deine Kristalle ab!'
        };
      }
      if (code.startsWith('zh')) {
        return {
          title: '[反应堆] 量子反应堆充能过载！',
          body: '量子反应堆充能过载！记得去领取你的水晶！'
        };
      }
      if (code.startsWith('ja')) {
        return {
          title: '[リアクター] 量子リアクター過充電！',
          body: '量子リアクターが過充電状態です！クリスタルを忘れず回収してください！'
        };
      }
      if (code.startsWith('es') || code.startsWith('pt')) {
        return {
          title: '[REACTOR] Reactor cuantico sobrecargado!',
          body: 'Reactor cuantico sobrecargado! No olvides reclamar tus cristales!'
        };
      }
      return {
        title: '[REACTOR] Quantum Reactor Overcharged!',
        body: 'Quantum reactor overcharged! Claim your crystals now!'
      };
    }

    // 24 Hours
    if (code.startsWith('tr')) {
      return {
        title: '[İKMAL] Günün Kozmik Sandığı Seni Bekliyor!',
        body: 'Günün Kozmik Sandığı ve 3x Kristal seni bekliyor!'
      };
    }
    if (code.startsWith('fr')) {
      return {
        title: '[RAVITAILLEMENT] Coffre cosmique du jour disponible !',
        body: 'Coffre cosmique du jour et prime de 3x cristaux vous attendent, Commandant !'
      };
    }
    if (code.startsWith('de')) {
      return {
        title: '[NACHSCHUB] Taegliche Kosmos-Truhe wartet!',
        body: 'Taegliche Kosmos-Truhe und 3x Kristallbelohnung warten auf dich, Kommandant!'
      };
    }
    if (code.startsWith('zh')) {
      return {
        title: '[补给] 今日宇宙宝箱就绪！',
        body: '今日宇宙宝箱和3倍水晶奖励正在等待，指挥官！'
      };
    }
    if (code.startsWith('ja')) {
      return {
        title: '[補給] 本日の宇宙チェスト待機中！',
        body: '本日の宇宙チェストと3倍クリスタルボーナスが待っています、司令官！'
      };
    }
    if (code.startsWith('es') || code.startsWith('pt')) {
      return {
        title: '[SUMINISTRO] Cofre cosmico del dia disponible!',
        body: 'Cofre cosmico del dia y bonificacion de 3x cristales te esperan, Comandante!'
      };
    }
    return {
      title: '[SUPPLY] Daily Cosmic Chest Awaits!',
      body: 'Daily Cosmic Chest & 3x Crystal Bounty await you, Commander!'
    };
  }
}

export const notifications = new NotificationManager();
