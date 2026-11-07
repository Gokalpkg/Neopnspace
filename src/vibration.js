// === MOBİL HAPTIC / TITREŞIM GERI BILDIRIMI ===
// Capacitor Haptics veya Web Vibration API fallback

let Haptics = null;

// Dinamik olarak Capacitor Haptics'i yüklemeyi dener
try {
  import('@capacitor/haptics').then(module => {
    Haptics = module.Haptics;
  }).catch(() => {
    // Web tarayıcı ortamı fallback
  });
} catch (e) {}

function readVibrateLevel() {
  const saved = localStorage.getItem('neon_vibrate_level');
  if (saved !== null && saved !== '') {
    const val = parseInt(saved, 10);
    return isNaN(val) ? 8 : Math.max(0, Math.min(8, val));
  }
  return localStorage.getItem('neon_vibration_enabled') === 'false' ? 0 : 8;
}

const startVibrateLevel = readVibrateLevel();

function _getHaptics() {
  if (Haptics) return Haptics;
  if (typeof window !== 'undefined' && window.Capacitor?.Plugins?.Haptics) {
    return window.Capacitor.Plugins.Haptics;
  }
  return null;
}

export const vibrate = {
  level: startVibrateLevel,
  enabled: startVibrateLevel > 0,
  _prevLevel: startVibrateLevel > 0 ? startVibrateLevel : 8,

  setLevel(level) {
    this.level = Math.max(0, Math.min(8, level | 0));
    this.enabled = this.level > 0;
    if (this.level > 0) this._prevLevel = this.level;
    localStorage.setItem('neon_vibrate_level', String(this.level));
    localStorage.setItem('neon_vibration_enabled', String(this.enabled));
    return this.level;
  },

  stepLevel(dir) {
    let next = this.level + dir;
    if (next < 0) next = 8;
    if (next > 8) next = 0;
    return this.setLevel(next);
  },

  toggle() {
    if (this.level > 0) {
      this._prevLevel = this.level;
      return this.setLevel(0);
    } else {
      const restore = (this._prevLevel && this._prevLevel > 0) ? this._prevLevel : 8;
      return this.setLevel(restore);
    }
  },

  _ms(base) {
    return Math.max(4, Math.round(base * (this.level / 8)));
  },

  _lastLightTime: 0,
  _lastMediumTime: 0,
  _lastHitTime: 0,

  // Mermi düşman/meteor vuruş onayı (Çok hafif, tatmin edici ve boğmayan mikro titreşim)
  hit() {
    if (!this.enabled || this.level <= 0) return;
    const now = Date.now();
    if (now - this._lastHitTime < 85) return;
    this._lastHitTime = now;
    try {
      const h = _getHaptics();
      if (h && h.impact) {
        h.impact({ style: 'LIGHT' });
      } else if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate(this._ms(8));
      }
    } catch (e) {}
  },

  // Hafif dokunma / buton / arayüz titreşimi (Rafine, asla aşırı sarsmayan dokunuş)
  light() {
    if (!this.enabled || this.level <= 0) return;
    const now = Date.now();
    if (now - this._lastLightTime < 70) return;
    this._lastLightTime = now;
    try {
      const h = _getHaptics();
      if (h && h.impact) {
        h.impact({ style: this.level <= 4 ? 'LIGHT' : 'MEDIUM' });
      } else if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate(this._ms(8));
      }
    } catch (e) {}
  },

  // Düşman vurulma / orta patlama titreşimi
  medium() {
    if (!this.enabled || this.level <= 0) return;
    const now = Date.now();
    if (now - this._lastMediumTime < 90) return;
    this._lastMediumTime = now;
    try {
      const h = _getHaptics();
      if (h && h.impact) {
        h.impact({ style: this.level <= 3 ? 'LIGHT' : (this.level <= 6 ? 'MEDIUM' : 'HEAVY') });
      } else if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate(this._ms(22));
      }
    } catch (e) {}
  },

  // Ağır darbe / oyuncu hasarı / boss ölümü (Keskin tok haptik, kaba motor vızıltısı yok)
  heavy() {
    if (!this.enabled || this.level <= 0) return;
    try {
      const h = _getHaptics();
      if (h && h.impact) {
        h.impact({ style: 'HEAVY' });
      } else if (h && h.vibrate) {
        h.vibrate({ duration: this._ms(35) });
      } else if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate([this._ms(25), 14, this._ms(28)]);
      }
    } catch (e) {}
  },

  // Seviye atlama kutlama titreşimi
  success() {
    if (!this.enabled || this.level <= 0) return;
    try {
      const h = _getHaptics();
      if (h && h.notification) {
        h.notification({ type: 'SUCCESS' });
      } else if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate([this._ms(18), 30, this._ms(18)]);
      }
    } catch (e) {}
  }
};
