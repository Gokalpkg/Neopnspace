// === PROCEDURAL SOUND SYNTHESIZER & SYNTHWAVE MUSIC ENGINE (WEB AUDIO API) ===
// Harici hiçbir ses dosyası indirmeden doğrudan tarayıcı/telefon çipi üzerinden 
// 0 gecikmeli ses efektleri ve dinamik Synthwave arka plan müziği üretir.

export const MAX_VOICES = 14;
export const AUDIO_PRIORITY = {
  BOSS_EVO: 0,        // P0: Boss / Evrim (en yuksek oncelik)
  PLAYER_HIT_CRIT: 1, // P1: Oyuncu Hasari / Kritik
  EXPLOSION_GEM: 2,   // P2: Patlama / XP Kristali
  SHOT: 3             // P3: Standart Atis (en dusuk oncelik, ilk calinan)
};

export class VoicePool {
  constructor(audioCtx, sfxGain, musicGain, maxVoices = MAX_VOICES) {
    this.ctx = audioCtx;
    this.sfxGain = sfxGain;
    this.musicGain = musicGain;
    this.maxVoices = Math.max(1, maxVoices | 0);
    this.active = [];
    this.stolenCount = 0;
  }

  acquire(priority, durationSec, createVoiceFn) {
    if (!this.ctx) return false;
    const now = this.ctx.currentTime || 0;
    for (let i = this.active.length - 1; i >= 0; i--) {
      if (this.active[i].endsAt <= now) {
        this.active.splice(i, 1);
      }
    }
    if (this.active.length >= this.maxVoices) {
      let victim = -1;
      for (let i = 0; i < this.active.length; i++) {
        const v = this.active[i];
        // Daha dusuk oncelikli (daha buyuk sayi) veya ayni oncelikte daha eski sesi cal
        if (v.priority > priority || (v.priority === priority && (victim === -1 || v.startedAt < this.active[victim].startedAt))) {
          if (victim === -1 || v.priority > this.active[victim].priority || (v.priority === this.active[victim].priority && v.startedAt < this.active[victim].startedAt)) {
            victim = i;
          }
        }
      }
      if (victim === -1) return false;
      try {
        if (typeof this.active[victim].steal === 'function') {
          this.active[victim].steal(now);
        }
      } catch (e) {}
      this.active.splice(victim, 1);
      this.stolenCount++;
    }
    const handle = (typeof createVoiceFn === 'function') ? createVoiceFn(now, this.sfxGain) : null;
    this.active.push({
      priority,
      startedAt: now,
      endsAt: now + Math.max(0.02, Number(durationSec) || 0.1),
      steal: (handle && typeof handle.steal === 'function') ? handle.steal : (() => {})
    });
    return true;
  }

  duckMusic(dbDrop = -4, holdSec = 0.18) {
    if (!this.ctx || !this.musicGain || !this.musicGain.gain) return false;
    const now = this.ctx.currentTime || 0;
    const current = this.musicGain.gain.value;
    const base = (typeof current === 'number' && current > 0.001) ? current : 0.48;
    const ducked = Math.max(0.001, base * Math.pow(10, dbDrop / 20));
    try {
      if (typeof this.musicGain.gain.cancelScheduledValues === 'function') {
        this.musicGain.gain.cancelScheduledValues(now);
      }
      this.musicGain.gain.setValueAtTime(base, now);
      this.musicGain.gain.linearRampToValueAtTime(ducked, now + 0.015);
      this.musicGain.gain.exponentialRampToValueAtTime(Math.max(0.001, base), now + Math.max(0.05, holdSec));
      return true;
    } catch (e) {
      return false;
    }
  }
}

class SoundEngine {
  constructor() {
    this.ctx = null;
    const savedLevel = localStorage.getItem('neon_audio_level');
    const savedMuted = localStorage.getItem('neon_audio_muted') === 'true';
    if (savedLevel !== null && savedLevel !== '') {
      this.audioLevel = Math.max(0, Math.min(8, parseInt(savedLevel, 10) || 0));
    } else {
      this.audioLevel = savedMuted ? 0 : 8;
    }
    this.isMuted = savedMuted || this.audioLevel === 0;
    this.bgmPlaying = false;
    this.isBgmActive = localStorage.getItem('neon_bgm_enabled') !== 'false';
    this._wasBgmPlayingBeforePause = false;
    this.bgmTimer = null;
    this.bgmStep = 0;
    this.isBossMode = false;
    this.isBossEnraged = false;
    this.masterGain = null;
    this.sfxGain = null;
    this.musicGain = null;
    this.musicLevel = parseInt(localStorage.getItem('neon_music_level') || '8', 10);
    this.sfxLevel = parseInt(localStorage.getItem('neon_sfx_level') || '8', 10);
    this.combatIntensity = 0;
    this.pauseFilter = null;
    this.voicePool = null;
  }

  duckMusic(dbDrop = -4, holdSec = 0.18) {
    if (this.voicePool) {
      return this.voicePool.duckMusic(dbDrop, holdSec);
    }
    if (!this.ctx || !this.musicGain || !this.musicGain.gain) return false;
    const tempPool = new VoicePool(this.ctx, this.sfxGain, this.musicGain, MAX_VOICES);
    return tempPool.duckMusic(dbDrop, holdSec);
  }

  _acquireVoice(priority, durationSec, stealFn = null) {
    if (!this.ctx) return false;
    if (!this.voicePool) {
      this.voicePool = new VoicePool(this.ctx, this.sfxGain, this.musicGain, MAX_VOICES);
    }
    return this.voicePool.acquire(priority, durationSec, () => ({
      steal: typeof stealFn === 'function' ? stealFn : (() => {})
    }));
  }

  setCombatIntensity(level) {
    this.combatIntensity = Math.min(1.0, Math.max(0, level));
  }

  setPauseFilter(enabled) {
    if (!this.ctx || !this.musicGain) return;
    try {
      if (enabled) {
        if (!this.pauseFilter) {
          this.pauseFilter = this.ctx.createBiquadFilter();
          this.pauseFilter.type = 'lowpass';
          this.pauseFilter.frequency.value = 400;
          this.pauseFilter.Q.value = 0.7;
        }
        this.musicGain.disconnect();
        this.musicGain.connect(this.pauseFilter);
        this.pauseFilter.connect(this.masterGain);
      } else {
        if (this.pauseFilter) {
          this.musicGain.disconnect();
          this.pauseFilter.disconnect();
          this.musicGain.connect(this.mainMusicFilter || this.masterGain);
        }
      }
    } catch (e) {}
  }

  pauseAudio(options = null) {
    if (this.bgmPlaying) {
      this._wasBgmPlayingBeforePause = true;
    }
    this.stopBGM();
    if (this._suspendTimer) {
      clearTimeout(this._suspendTimer);
      this._suspendTimer = null;
    }
    const deferMs = (options && typeof options.deferSuspendMs === 'number' && options.deferSuspendMs > 0)
      ? options.deferSuspendMs
      : 0;
    if (this.ctx && this.ctx.state === 'running') {
      const doSuspend = () => {
        this._suspendTimer = null;
        if (this.ctx && this.ctx.state === 'running') {
          try {
            const p = this.ctx.suspend();
            if (p && typeof p.catch === 'function') p.catch(() => {});
          } catch (e) {}
        }
      };
      if (deferMs > 0) {
        this._suspendTimer = setTimeout(doSuspend, deferMs);
      } else {
        doSuspend();
      }
    }
  }

  resumeAudio() {
    if (this._suspendTimer) {
      clearTimeout(this._suspendTimer);
      this._suspendTimer = null;
    }
    const shouldRestartBgm = !!(this._wasBgmPlayingBeforePause && this.isBgmActive);
    this._wasBgmPlayingBeforePause = false;
    if (this.ctx && this.ctx.state === 'suspended') {
      try {
        const p = this.ctx.resume();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            if (shouldRestartBgm && !this.bgmPlaying) {
              this.startBGM();
            }
          }).catch(() => {});
        } else if (shouldRestartBgm && !this.bgmPlaying) {
          this.startBGM();
        }
      } catch (e) {}
    } else if (shouldRestartBgm && !this.bgmPlaying) {
      this.startBGM();
    }
  }

  init() {
    try {
      if (!this.ctx) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        this.ctx = new AudioContext();

        // Ses Kanalları
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : (this.audioLevel / 8), this.ctx.currentTime);
        this.masterGain.connect(this.ctx.destination);

        this.sfxWarmthFilter = this.ctx.createBiquadFilter();
        this.sfxWarmthFilter.type = 'highshelf';
        this.sfxWarmthFilter.frequency.setValueAtTime(5600, this.ctx.currentTime);
        this.sfxWarmthFilter.gain.setValueAtTime(-3.5, this.ctx.currentTime);

        this.sfxCompressor = this.ctx.createDynamicsCompressor();
        this.sfxCompressor.threshold.setValueAtTime(-8, this.ctx.currentTime);
        this.sfxCompressor.knee.setValueAtTime(10, this.ctx.currentTime);
        this.sfxCompressor.ratio.setValueAtTime(6, this.ctx.currentTime);
        this.sfxCompressor.attack.setValueAtTime(0.003, this.ctx.currentTime);
        this.sfxCompressor.release.setValueAtTime(0.09, this.ctx.currentTime);

        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.setValueAtTime((this.sfxLevel / 8) * 0.72, this.ctx.currentTime);
        this.sfxGain.connect(this.sfxWarmthFilter);
        this.sfxWarmthFilter.connect(this.sfxCompressor);
        this.sfxCompressor.connect(this.masterGain);

        // Dinamik Synthwave Filtresi (Komboya ve duraklatmaya duyarlı)
        this.mainMusicFilter = this.ctx.createBiquadFilter();
        this.mainMusicFilter.type = 'lowpass';
        this.mainMusicFilter.frequency.setValueAtTime(2200, this.ctx.currentTime);
        this.mainMusicFilter.Q.value = 1.0;
        this.mainMusicFilter.connect(this.masterGain);

        this.musicGain = this.ctx.createGain();
        this.isBgmActive = localStorage.getItem('neon_bgm_enabled') !== 'false';
        this.musicGain.gain.setValueAtTime(this.isBgmActive ? (this.musicLevel / 8) * 0.48 : 0, this.ctx.currentTime);
        this.musicGain.connect(this.mainMusicFilter);

        this.voicePool = new VoicePool(this.ctx, this.sfxGain, this.musicGain, MAX_VOICES);

        // Performans: Paylaşımlı tek gürültü tamponu ve distorsiyonlu vuruş tamponu
        if (!this.sharedNoiseBuffer) {
          const sr = this.ctx.sampleRate || 44100;
          this.sharedNoiseBuffer = this.ctx.createBuffer(1, sr, sr);
          const d = this.sharedNoiseBuffer.getChannelData(0);
          for (let i = 0; i < sr; i++) {
            d[i] = Math.random() * 2 - 1;
          }
        }
        if (!this.sharedDistortedNoiseBuffer) {
          const sr = this.ctx.sampleRate || 44100;
          this.sharedDistortedNoiseBuffer = this.ctx.createBuffer(1, sr, sr);
          const dd = this.sharedDistortedNoiseBuffer.getChannelData(0);
          for (let i = 0; i < sr; i++) {
            const raw = Math.random() * 2 - 1;
            dd[i] = Math.max(-1, Math.min(1, 1.6 * raw - 0.6 * raw * raw * raw));
          }
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    } catch (e) {
      console.warn("AudioContext init error:", e);
    }
  }

  applyLevel() {
    this.audioLevel = Math.max(0, Math.min(8, this.audioLevel | 0));
    this.isMuted = (this.audioLevel === 0);
    localStorage.setItem('neon_audio_level', String(this.audioLevel));
    localStorage.setItem('neon_audio_muted', String(this.isMuted));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.audioLevel / 8, this.ctx.currentTime);
    }
    return this.audioLevel;
  }

  setLevel(level) {
    this.audioLevel = level;
    return this.applyLevel();
  }

  stepLevel(dir) {
    let next = this.audioLevel + dir;
    if (next < 0) next = 8;
    if (next > 8) next = 0;
    return this.setLevel(next);
  }

  toggleMute() {
    if (this.isMuted || this.audioLevel === 0) {
      const restored = (this._prevAudioLevel && this._prevAudioLevel > 0) ? this._prevAudioLevel : 8;
      this.setLevel(restored);
      return false;
    } else {
      this._prevAudioLevel = this.audioLevel;
      this.setLevel(0);
      return true;
    }
  }

  toggleBGM() {
    this.isBgmActive = !this.isBgmActive;
    localStorage.setItem('neon_bgm_enabled', this.isBgmActive.toString());
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setValueAtTime(this.isBgmActive ? (this.musicLevel / 8) * 0.48 : 0, this.ctx.currentTime);
    }
    return this.isBgmActive;
  }

  setMusicLevel(level) {
    this.musicLevel = Math.max(0, Math.min(8, level | 0));
    localStorage.setItem('neon_music_level', String(this.musicLevel));
    if (this.musicGain && this.ctx) {
      const vol = this.isBgmActive ? (this.musicLevel / 8) * 0.48 : 0;
      this.musicGain.gain.setValueAtTime(vol, this.ctx.currentTime);
    }
    return this.musicLevel;
  }

  setSfxLevel(level) {
    this.sfxLevel = Math.max(0, Math.min(8, level | 0));
    localStorage.setItem('neon_sfx_level', String(this.sfxLevel));
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setValueAtTime((this.sfxLevel / 8) * 0.72, this.ctx.currentTime);
    }
    return this.sfxLevel;
  }

  setComboFilter(combo, isFever = false) {
    if (!this.mainMusicFilter || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const progress = Math.min(1.0, (combo || 0) / 45);
      const freq = isFever ? 4800 : (1300 + progress * 2600);
      this.mainMusicFilter.frequency.setTargetAtTime(freq, now, 0.15);
    } catch (e) {}
  }

  // WebAudio Grafı Düğüm Temizliği (Hafıza Sızıntısı Önleyici)
  _autoDisconnect(source, ...nodes) {
    if (!source) return;
    let disconnected = false;
    let fallbackTimer = null;
    const cleanup = () => {
      if (disconnected) return;
      disconnected = true;
      if (fallbackTimer) {
        clearTimeout(fallbackTimer);
        fallbackTimer = null;
      }
      try {
        source.onended = null;
        source.disconnect();
        for (let i = 0; i < nodes.length; i++) {
          if (nodes[i]) nodes[i].disconnect();
        }
      } catch (e) {}
    };
    source.onended = cleanup;
    // Güvenlik zaman aşımı: onended sekteye uğrarsa düğümleri kesin temizle
    fallbackTimer = setTimeout(cleanup, 2200);
    if (fallbackTimer && typeof fallbackTimer.unref === 'function') {
      fallbackTimer.unref();
    }
  }

  // ==========================================
  // DİNAMİK PROCEDURAL SYNTHWAVE BGM
  // ==========================================
  startBGM() {
    if (!this.ctx) this.init();
    if (!this.ctx) return;
    if (this.bgmPlaying && this.bgmTimer) return;
    this.bgmPlaying = true;
    this.bgmStep = 0;
    this.nextBeatTime = this.ctx.currentTime + 0.03;
    if (this.bgmTimer) {
      clearTimeout(this.bgmTimer);
      this.bgmTimer = null;
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().then(() => {
        if (this.bgmPlaying && !this.bgmTimer) {
          this.nextBeatTime = this.ctx.currentTime + 0.03;
          this.scheduleNextBeat();
        }
      }).catch(() => {
        if (this.bgmPlaying && !this.bgmTimer) {
          this.nextBeatTime = this.ctx.currentTime + 0.03;
          this.scheduleNextBeat();
        }
      });
    } else {
      this.scheduleNextBeat();
    }
  }

  stopBGM() {
    this.bgmPlaying = false;
    this.nextBeatTime = undefined;
    if (this.bgmTimer) {
      clearTimeout(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  setBossMode(isBoss) {
    this.isBossMode = isBoss;
    if (!isBoss) this.isBossEnraged = false;
  }

  setBossEnraged(isEnraged) {
    this.isBossEnraged = isEnraged;
  }

  scheduleNextBeat() {
    if (!this.bgmPlaying || !this.ctx) return;

    // WebAudio hassas donanımsal saat lookahead planlayıcısı (drift ve jitter'ı engeller)
    const scheduleAheadTime = 0.12; // saniye bazında önceden planlama penceresi
    const lookaheadIntervalMs = 25; // zamanlayıcı tetiklenme sıklığı (ms)

    if (this.nextBeatTime === undefined || this.nextBeatTime < this.ctx.currentTime) {
      this.nextBeatTime = this.ctx.currentTime + 0.02;
    }

    while (this.nextBeatTime < this.ctx.currentTime + scheduleAheadTime) {
      const tempo = this.isBossEnraged ? 152 : (this.isBossMode ? 138 : 124);
      const actualBpm = tempo + (this.combatIntensity || 0) * 25;
      const stepDuration = 60 / actualBpm / 4;

      this.playSynthBeat(this.bgmStep, this.nextBeatTime);
      this.bgmStep = (this.bgmStep + 1) % 32;
      this.nextBeatTime += stepDuration;
    }

    this.bgmTimer = setTimeout(() => {
      this.scheduleNextBeat();
    }, lookaheadIntervalMs);
  }

  playSynthBeat(step, targetTime) {
    if (this.isMuted || !this.ctx || this.ctx.state === 'suspended') return;
    const now = (targetTime !== undefined && targetTime >= this.ctx.currentTime) ? targetTime : this.ctx.currentTime;

    // Bas Notaları (A minör / D minör yürüyüşü)
    // A1 = 55Hz, C2 = 65.4Hz, D2 = 73.4Hz, E2 = 82.4Hz, F2 = 87.3Hz
    const basslineNormal = [
      55, 0, 55, 55, 65.4, 0, 55, 0, 
      73.4, 0, 73.4, 0, 82.4, 0, 65.4, 82.4,
      55, 0, 55, 55, 65.4, 0, 55, 0, 
      87.3, 0, 87.3, 0, 82.4, 0, 73.4, 65.4
    ];

    const basslineBoss = [
      55, 55, 110, 55, 58.2, 58.2, 116.5, 58.2,
      55, 55, 110, 55, 51.9, 51.9, 103.8, 51.9,
      55, 55, 110, 55, 58.2, 58.2, 116.5, 58.2,
      65.4, 65.4, 130.8, 65.4, 61.7, 61.7, 123.5, 61.7
    ];

    const currentBass = this.isBossMode ? basslineBoss : basslineNormal;
    const freq = currentBass[step];

    // 1. Bas Vuruşu
    if (freq > 0) {
      try {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(this.isBossMode ? 450 : 320, now);
        filter.frequency.exponentialRampToValueAtTime(80, now + 0.12);

        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.musicGain);

        this._autoDisconnect(osc, filter, gain);
        osc.start(now);
        osc.stop(now + 0.14);
      } catch (e) {}
    }

    // 2. Siber Davul Ritimleri (Punchy Kick, 80s Snare ve Hi-Hat)
    // Dinamik Katmanlama: 0-60s sakin nabız, 60s+ tam ritim ve snare, 180s+ veya Boss'ta overdrive
    const isBoss = this.isBossMode;
    const intensity = isBoss ? 1.0 : (this.combatIntensity || 0);

    // Kick: 0. saniyeden itibaren enerjik 4'lük arcade ritmi; Boss öfkesinde çift vuruş
    let isKick = false;
    if (isBoss) {
      isKick = (step % 4 === 0) || (this.isBossEnraged && (step % 4 === 2));
    } else {
      isKick = (step % 4 === 0);
    }

    if (isKick) {
      this.playSynthKick(now);
      this.applySidechainPump(now);
    }

    // 80s Analog Snare: 0. saniyeden itibaren enerjik arka vuruş (4, 12, 20, 28)
    if (step % 8 === 4) {
      this.playSynthSnare(now);
    }

    // 16'lık Hi-Hat çıtırtısı (0. saniyeden canlı, yoğunlukla beraber güçlenir)
    if (step % 2 === 0) {
      const vol = intensity < 0.4 ? (step % 4 === 2 ? 0.032 : 0.018) : (step % 4 === 2 ? 0.050 : 0.028);
      this.playSynthHiHat(now, vol);
    }

    // 3. Synthwave Akor Padleri (8 adımda bir lush padler)
    if (step % 8 === 0) {
      const chordsNormal = [
        [220, 261.6, 329.6], // Am
        [174.6, 220, 261.6], // F
        [196, 246.9, 293.7], // G
        [164.8, 207.6, 246.9] // Em
      ];
      const chordsBoss = [
        [220, 261.6, 311.1], // Adim
        [233.1, 293.7, 349.2], // Bb
        [220, 246.9, 293.7], // Asus2
        [196, 233.1, 293.7]  // Gm
      ];
      const chordIdx = Math.floor(step / 8) % 4;
      const chords = this.isBossMode ? chordsBoss : chordsNormal;
      this.playSynthPad(now, chords[chordIdx]);
    }

    // 4. Synth Arpej Lead (Uzay Hissiyatı & Yüksek Adrenalin)
    if (step % 2 === 1 && (isBoss || intensity >= 0.2 || step % 4 === 1)) {
      const arpNotes = this.isBossMode 
        ? [440, 523.2, 587.3, 659.2, 784, 880, 784, 659.2]
        : [220, 261.6, 329.6, 440, 523.2, 659.2, 523.2, 392];
      const note = arpNotes[(step + (this.isBossMode ? 3 : 0)) % arpNotes.length];
      this.playSynthLead(now, note);
    }
  }

  playSynthKick(now) {
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.frequency.setValueAtTime(this.isBossMode ? 175 : 150, now);
      osc.frequency.exponentialRampToValueAtTime(36, now + 0.12);

      gain.gain.setValueAtTime(this.isBossMode ? 0.38 : 0.32, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

      osc.connect(gain);
      gain.connect(this.musicGain);

      this._autoDisconnect(osc, gain);
      osc.start(now);
      osc.stop(now + 0.14);
    } catch (e) {}
  }

  applySidechainPump(now) {
    if (!this.musicGain || !this.ctx || this.isMuted) return;
    try {
      const baseGain = this.isBgmActive ? 0.48 : 0;
      this.musicGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.setValueAtTime(baseGain * 0.4, now);
      this.musicGain.gain.exponentialRampToValueAtTime(baseGain, now + 0.13);
    } catch (e) {}
  }

  playSynthSnare(now) {
    try {
      if (!this.sharedNoiseBuffer) return;
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.sharedNoiseBuffer;
      const noiseFilter = this.ctx.createBiquadFilter();
      noiseFilter.type = 'highpass';
      noiseFilter.frequency.setValueAtTime(this.isBossMode ? 900 : 1200, now);

      const noiseGain = this.ctx.createGain();
      noiseGain.gain.setValueAtTime(this.isBossMode ? 0.22 : 0.18, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

      noise.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(this.musicGain);

      const osc = this.ctx.createOscillator();
      const oscGain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(185, now);
      osc.frequency.exponentialRampToValueAtTime(80, now + 0.08);

      oscGain.gain.setValueAtTime(0.20, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

      osc.connect(oscGain);
      oscGain.connect(this.musicGain);

      this._autoDisconnect(noise, noiseFilter, noiseGain);
      this._autoDisconnect(osc, oscGain);
      noise.start(now);
      noise.stop(now + 0.18);
      osc.start(now);
      osc.stop(now + 0.09);
    } catch (e) {}
  }

  playSynthPad(now, chordFreqs) {
    try {
      chordFreqs.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();
        osc.type = idx % 2 === 0 ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        osc.detune.setValueAtTime((idx - 1) * 8, now);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(900, now);
        filter.frequency.linearRampToValueAtTime(1600, now + 0.3);
        filter.frequency.exponentialRampToValueAtTime(500, now + 0.7);

        gain.gain.setValueAtTime(0.03, now);
        gain.gain.linearRampToValueAtTime(0.07, now + 0.2);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.musicGain);

        this._autoDisconnect(osc, filter, gain);
        osc.start(now);
        osc.stop(now + 0.7);
      });
    } catch (e) {}
  }

  playSynthHiHat(now, volume = 0.03) {
    try {
      if (!this.sharedNoiseBuffer) return;
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.sharedNoiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(7000, now);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);

      this._autoDisconnect(noise, filter, gain);
      noise.start(now);
      noise.stop(now + 0.03);
    } catch (e) {}
  }

  playSynthLead(now, freq) {
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2600, now);
      filter.frequency.exponentialRampToValueAtTime(750, now + 0.12);

      gain.gain.setValueAtTime(this.isBossMode ? 0.13 : 0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);

      this._autoDisconnect(osc, filter, gain);
      osc.start(now);
      osc.stop(now + 0.12);
    } catch (e) {}
  }

  // ==========================================
  // SES EFEKTLERİ (SFX)
  // ==========================================

  // Gemilere Ozel Tok, Sicak ve Kulak Yormayan Atis Sesleri (7 Ayri Akustik Profil)
  playShipShot(skinId = 'cyberpunk', isHeavy = false, shotIdx = 0) {
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      // Daha sakin, surekli duymasi sinir bozmayan ritim (hizli atista vizildama onlenir)
      const minGap = isHeavy ? 0.082 : 0.072;
      if (this.lastLaserTime && now - this.lastLaserTime < minGap) return;
      const dur = isHeavy ? 0.145 : 0.098;
      if (!this._acquireVoice(AUDIO_PRIORITY.SHOT, dur)) return;
      this.lastLaserTime = now;

      const ship = String(skinId || 'cyberpunk').toLowerCase();
      const pv = 1 + (Math.random() - 0.5) * 0.07; // Hafif, dogal perde akisi
      const stepPitch = isHeavy ? (1 + Math.min(4, Math.max(0, shotIdx || 0)) * 0.045) : 1.0;

      // 7 ayri tok, sicak ve alt-orta frekans agirlikli profil (tiz cizirti yok)
      const PROFILES = {
        cyberpunk: {
          wave: 'triangle', f0: 420, f1: 125, hWave: 'sine', hRatio: 1.5,
          filterType: 'lowpass', fc0: 1450, fc1: 380, q: 0.9,
          subF0: 118, subF1: 46, gain: 0.088, subGain: 0.115, noise: 0.016, nFc: 1400, dur: 0.088
        },
        solar: {
          wave: 'triangle', f0: 255, f1: 68, hWave: 'sine', hRatio: 0.5,
          filterType: 'lowpass', fc0: 980, fc1: 210, q: 1.1,
          subF0: 92, subF1: 34, gain: 0.105, subGain: 0.145, noise: 0.028, nFc: 680, dur: 0.125
        },
        toxic: {
          wave: 'sine', f0: 295, fMid: 460, f1: 145, hWave: 'triangle', hRatio: 1.25,
          filterType: 'lowpass', fc0: 1200, fc1: 320, q: 1.6,
          subF0: 115, subF1: 56, gain: 0.095, subGain: 0.095, noise: 0.018, nFc: 980, dur: 0.095
        },
        vortex: {
          wave: 'sine', f0: 225, f1: 86, hWave: 'sine', hRatio: 1.04,
          filterType: 'lowpass', fc0: 840, fc1: 250, q: 1.5,
          subF0: 80, subF1: 32, gain: 0.10, subGain: 0.135, noise: 0.014, nFc: 540, dur: 0.12
        },
        phantom: {
          wave: 'sine', f0: 540, f1: 195, hWave: 'triangle', hRatio: 1.5,
          filterType: 'lowpass', fc0: 1650, fc1: 480, q: 1.0,
          subF0: 132, subF1: 62, gain: 0.072, subGain: 0.085, noise: 0.02, nFc: 1850, dur: 0.075
        },
        chrono: {
          wave: 'sine', f0: 440, f1: 210, hWave: 'sine', hRatio: 1.498,
          filterType: 'lowpass', fc0: 1750, fc1: 520, q: 0.95,
          subF0: 124, subF1: 58, gain: 0.082, subGain: 0.095, noise: 0.01, nFc: 1600, dur: 0.10
        },
        nexus: {
          wave: 'triangle', f0: 365, fMid: 520, f1: 165, hWave: 'sine', hRatio: 1.26,
          filterType: 'lowpass', fc0: 1550, fc1: 420, q: 1.05,
          subF0: 112, subF1: 48, gain: 0.09, subGain: 0.115, noise: 0.018, nFc: 1250, dur: 0.098
        }
      };

      const p = PROFILES[ship] || PROFILES.cyberpunk;
      const tailDur = p.dur * (isHeavy ? 1.32 : 1.0);
      const pitchMult = pv * stepPitch * (isHeavy ? 0.84 : 1.0);

      // 1. Ana Govde Osilatoru + Sicak Lowpass Filtre
      const filter = this.ctx.createBiquadFilter();
      filter.type = p.filterType || 'lowpass';
      filter.frequency.setValueAtTime(Math.max(120, p.fc0 * (isHeavy ? 0.90 : 1.0)), now);
      filter.frequency.exponentialRampToValueAtTime(Math.max(100, p.fc1), now + tailDur);
      filter.Q.value = p.q || 1.0;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = p.wave;
      osc.frequency.setValueAtTime(p.f0 * pitchMult, now);
      if (p.fMid) {
        osc.frequency.exponentialRampToValueAtTime(p.fMid * pitchMult, now + tailDur * 0.28);
      }
      osc.frequency.exponentialRampToValueAtTime(Math.max(28, p.f1 * pitchMult), now + tailDur);

      const mainAmp = p.gain * (isHeavy ? 1.18 : 1.0);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(mainAmp, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.001, now + tailDur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);

      // 2. Yumusak Harmonik Katman (Tiz parilti yerine sicak dolgunluk)
      const hOsc = this.ctx.createOscillator();
      const hGain = this.ctx.createGain();
      hOsc.type = p.hWave || 'sine';
      hOsc.frequency.setValueAtTime(p.f0 * (p.hRatio || 1.5) * pitchMult, now);
      hOsc.frequency.exponentialRampToValueAtTime(Math.max(32, p.f1 * (p.hRatio || 1.5) * pitchMult), now + tailDur * 0.8);
      hGain.gain.setValueAtTime(0.001, now);
      hGain.gain.linearRampToValueAtTime(mainAmp * 0.28, now + 0.007);
      hGain.gain.exponentialRampToValueAtTime(0.001, now + tailDur * 0.8);
      hOsc.connect(hGain);
      hGain.connect(this.sfxGain);

      // 3. Tok Alt-Bas (Chest Thump) Govdesi
      const subOsc = this.ctx.createOscillator();
      const subGain = this.ctx.createGain();
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(p.subF0 * (isHeavy ? 0.82 : 1.0) * pv, now);
      subOsc.frequency.exponentialRampToValueAtTime(Math.max(24, p.subF1 * pv), now + tailDur);
      const subAmp = p.subGain * (isHeavy ? 1.30 : 1.0);
      subGain.gain.setValueAtTime(0.001, now);
      subGain.gain.linearRampToValueAtTime(subAmp, now + 0.005);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + tailDur);
      subOsc.connect(subGain);
      subGain.connect(this.sfxGain);

      this._autoDisconnect(osc, filter, gain);
      this._autoDisconnect(hOsc, hGain);
      this._autoDisconnect(subOsc, subGain);

      osc.start(now);
      osc.stop(now + tailDur + 0.01);
      hOsc.start(now);
      hOsc.stop(now + tailDur);
      subOsc.start(now);
      subOsc.stop(now + tailDur + 0.01);

      // 4. Hafif Tok Namlu Hava Dokusu
      if (this.sharedNoiseBuffer && p.noise > 0) {
        const nSrc = this.ctx.createBufferSource();
        nSrc.buffer = this.sharedNoiseBuffer;
        const nFilt = this.ctx.createBiquadFilter();
        nFilt.type = 'bandpass';
        nFilt.frequency.setValueAtTime(p.nFc * pv, now);
        nFilt.Q.value = 1.4;
        const nGain = this.ctx.createGain();
        const nDur = Math.min(0.032, tailDur * 0.4);
        nGain.gain.setValueAtTime(p.noise * (isHeavy ? 1.3 : 1.0), now);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + nDur);
        nSrc.connect(nFilt);
        nFilt.connect(nGain);
        nGain.connect(this.sfxGain);
        this._autoDisconnect(nSrc, nFilt, nGain);
        nSrc.start(now, Math.random() * 0.4, nDur + 0.005);
      }
    } catch (e) {}
  }

  // Standart Lazer Atışı (Geriye donuk uyumluluk: secili gemi profilini calar)
  playLaser(skinId = null) {
    const resolved = skinId
      || (typeof window !== 'undefined' && window.game && window.game.currentSkinId)
      || 'cyberpunk';
    this.playShipShot(resolved, false, 0);
  }

  // Ağır Plazma & Lazer Işını (Visceral Heavy Laser - 58Hz Sub-Bass & Distorsiyon)
  playHeavyLaser() {
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      if (this._lastHeavyLaserTime && now - this._lastHeavyLaserTime < 0.07) return;
      this._lastHeavyLaserTime = now;

      const dur = 0.22;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + dur);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(800, now);
      filter.frequency.exponentialRampToValueAtTime(140, now + dur);

      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      // 58Hz -> 25Hz Sub-Bass Exponential Ramp
      const sub = this.ctx.createOscillator();
      const subGain = this.ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(58, now);
      sub.frequency.exponentialRampToValueAtTime(25, now + dur);

      subGain.gain.setValueAtTime(0.36, now);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);

      sub.connect(subGain);
      subGain.connect(this.sfxGain);

      this._autoDisconnect(osc, filter, gain);
      this._autoDisconnect(sub, subGain);

      osc.start(now);
      osc.stop(now + dur);
      sub.start(now);
      sub.stop(now + dur);
    } catch (e) {}
  }

  // Güdümlü Mikro Füze & Roket Ateşleme (Punchy Distorted Noise Buffer & 55Hz Sub-Bass Ramp)
  playMissile() {
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      if (this._lastMissileTime && now - this._lastMissileTime < 0.08) return;
      this._lastMissileTime = now;

      const dur = 0.24;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(540, now + dur);

      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + dur);

      // Distorsiyonlu Patlayıcı Roket İtkisi (Punchy Distorted Noise Transient)
      if (this.sharedDistortedNoiseBuffer || this.sharedNoiseBuffer) {
        const noise = this.ctx.createBufferSource();
        noise.buffer = this.sharedDistortedNoiseBuffer || this.sharedNoiseBuffer;
        const nFilter = this.ctx.createBiquadFilter();
        nFilter.type = 'bandpass';
        nFilter.frequency.setValueAtTime(340, now);
        nFilter.frequency.exponentialRampToValueAtTime(80, now + dur);
        const nGain = this.ctx.createGain();
        nGain.gain.setValueAtTime(0.26, now);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
        noise.connect(nFilter);
        nFilter.connect(nGain);
        nGain.connect(this.sfxGain);
        this._autoDisconnect(noise, nFilter, nGain);
        noise.start(now);
        noise.stop(now + dur);
      }

      // 55Hz -> 22Hz Roket Sub-Bass İtki Basıncı
      const sub = this.ctx.createOscillator();
      const subGain = this.ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(55, now);
      sub.frequency.exponentialRampToValueAtTime(22, now + dur);
      subGain.gain.setValueAtTime(0.32, now);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      sub.connect(subGain);
      subGain.connect(this.sfxGain);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      this._autoDisconnect(osc, gain);
      this._autoDisconnect(sub, subGain);
      osc.start(now);
      osc.stop(now + dur);
      sub.start(now);
      sub.stop(now + dur);
    } catch (e) {}
  }

  // Patlama Sesi (Mobil Akustik Kalibrasyonlu - 280Hz-600Hz Harmonik Punch & 20Hz Sub-Bass Ramp)
  playExplosion(isLarge = false) {
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      if (this.lastExplosionTime && now - this.lastExplosionTime < 0.04 && !isLarge) return;
      const duration = isLarge ? 0.52 : 0.28;
      if (!this._acquireVoice(isLarge ? AUDIO_PRIORITY.PLAYER_HIT_CRIT : AUDIO_PRIORITY.EXPLOSION_GEM, duration)) return;
      this.lastExplosionTime = now;
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.sharedDistortedNoiseBuffer || this.sharedNoiseBuffer;

      // Yumuşak lowpass filtreleme: Tiz metalik çıtırtıyı keser ve tok sönümlenme sağlar
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(isLarge ? 440 : 580, now);
      filter.frequency.exponentialRampToValueAtTime(24, now + duration);
      filter.Q.value = 0.9;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(isLarge ? 0.40 : 0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);

      // Mobil hoparlör akustik kalibrasyonu: 280Hz–600Hz harmonik doygunluk (telefon hoparlöründe hissedilen gövde)
      const phonePunchOsc = this.ctx.createOscillator();
      const phonePunchGain = this.ctx.createGain();
      const phonePunchFilter = this.ctx.createBiquadFilter();
      phonePunchFilter.type = 'bandpass';
      phonePunchFilter.frequency.setValueAtTime(isLarge ? 360 : 440, now);
      phonePunchFilter.Q.value = 1.0;

      phonePunchOsc.type = 'triangle';
      phonePunchOsc.frequency.setValueAtTime(isLarge ? 560 : 460, now);
      phonePunchOsc.frequency.exponentialRampToValueAtTime(isLarge ? 200 : 260, now + duration * 0.75);

      phonePunchGain.gain.setValueAtTime(isLarge ? 0.28 : 0.18, now);
      phonePunchGain.gain.exponentialRampToValueAtTime(0.001, now + duration * 0.75);

      phonePunchOsc.connect(phonePunchFilter);
      phonePunchFilter.connect(phonePunchGain);
      phonePunchGain.connect(this.sfxGain);

      // 40Hz-60Hz Sinematik Sub-Bass Titremesi (60Hz / 48Hz -> 20Hz Sub Darbe Rampası)
      const subOsc = this.ctx.createOscillator();
      const subGain = this.ctx.createGain();
      subOsc.type = 'sine';
      const startSubHz = isLarge ? 60 : 48;
      subOsc.frequency.setValueAtTime(startSubHz, now);
      subOsc.frequency.exponentialRampToValueAtTime(20, now + duration);

      subGain.gain.setValueAtTime(isLarge ? 0.42 : 0.24, now);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      subOsc.connect(subGain);
      subGain.connect(this.sfxGain);

      this._autoDisconnect(noise, filter, gain);
      this._autoDisconnect(phonePunchOsc, phonePunchFilter, phonePunchGain);
      this._autoDisconnect(subOsc, subGain);

      noise.start(now);
      noise.stop(now + duration);
      phonePunchOsc.start(now);
      phonePunchOsc.stop(now + duration * 0.75);
      subOsc.start(now);
      subOsc.stop(now + duration);
    } catch (e) {}
  }

  // Boss Faz 2 Acil Durum Alarmı (Emergency Klaxon Siren)
  playEmergencySiren() {
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const dur = 1.6;
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc1.type = 'sawtooth';
      osc2.type = 'sine';

      // 480Hz -> 820Hz -> 480Hz çift tur acil durum modülasyonu
      osc1.frequency.setValueAtTime(480, now);
      osc1.frequency.linearRampToValueAtTime(840, now + 0.4);
      osc1.frequency.linearRampToValueAtTime(480, now + 0.8);
      osc1.frequency.linearRampToValueAtTime(840, now + 1.2);
      osc1.frequency.linearRampToValueAtTime(480, now + 1.6);

      osc2.frequency.setValueAtTime(485, now);
      osc2.frequency.linearRampToValueAtTime(845, now + 0.4);
      osc2.frequency.linearRampToValueAtTime(485, now + 0.8);
      osc2.frequency.linearRampToValueAtTime(845, now + 1.2);
      osc2.frequency.linearRampToValueAtTime(485, now + 1.6);

      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + dur);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1600, now);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);

      this._autoDisconnect(osc1, osc2, filter, gain);
      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + dur);
      osc2.stop(now + dur);
    } catch (e) {}
  }

  // Kozmik Eser Kazanma Sesi (Celestial Relic Resonant Chime)
  playRelicAcquire() {
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const freqs = [523.25, 659.25, 783.99, 1046.50, 1318.51, 1567.98];
      freqs.forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.06);

        gain.gain.setValueAtTime(0, now);
        gain.gain.setValueAtTime(0.22, now + i * 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.7);

        osc.connect(gain);
        gain.connect(this.sfxGain);
        this._autoDisconnect(osc, gain);
        osc.start(now + i * 0.06);
        osc.stop(now + i * 0.06 + 0.7);
      });
    } catch (e) {}
  }

  // Kritik Vuruş & Büyük Darbe (Tatmin Edici Çift Harmonik Altın Zil Çınlaması)
  playCrit() {
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      if (this._lastCritTime && now - this._lastCritTime < 0.08) return;
      this._lastCritTime = now;

      const dur = 0.24;
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc1.type = 'sine';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(1760, now);
      osc1.frequency.exponentialRampToValueAtTime(880, now + dur);
      osc2.frequency.setValueAtTime(2640, now);
      osc2.frequency.exponentialRampToValueAtTime(1320, now + dur);

      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(this.sfxGain);

      this._autoDisconnect(osc1, gain);
      this._autoDisconnect(osc2);

      osc1.start(now);
      osc1.stop(now + dur);
      osc2.start(now);
      osc2.stop(now + dur);
    } catch (e) {}
  }

  // Kristal / XP Toplama Çınlaması (Çift Harmonikli Kristal Çan Tınısı - 45ms Korumalı & 2600Hz Filtreli)
  playGemPickup() {
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      // 45ms tetikleme sınırlayıcı (Yığın toplamalarda ses patlamasını engeller)
      if (this.lastGemPlayTime && now - this.lastGemPlayTime < 0.045) {
        return;
      }
      if (!this._acquireVoice(AUDIO_PRIORITY.EXPLOSION_GEM, 0.16)) return;
      this.lastGemPlayTime = now;

      if (this.lastGemTime && now - this.lastGemTime < 0.75) {
        this.gemPitchStep = Math.min(7, (this.gemPitchStep || 0) + 1);
      } else {
        this.gemPitchStep = 0;
      }
      this.lastGemTime = now;

      // Pentatonik Nota Basamakları (Oktav tırmanışı: do-re-mi-sol-la-do2-re2-mi2)
      const pitchScale = [1.0, 1.122, 1.26, 1.498, 1.682, 2.0, 2.245, 2.52];
      const mult = pitchScale[this.gemPitchStep];
      const dur = 0.15;

      // 1. Temel Berrak Kristal Çan Tonu (Fundamental Bell) - Max 1800 Hz
      const osc1 = this.ctx.createOscillator();
      const gain1 = this.ctx.createGain();
      const filter1 = this.ctx.createBiquadFilter();
      filter1.type = 'lowpass';
      filter1.frequency.setValueAtTime(2600, now);

      osc1.type = 'sine';
      const baseFreq = Math.min(1800, 950 * mult);
      osc1.frequency.setValueAtTime(baseFreq, now);
      osc1.frequency.exponentialRampToValueAtTime(baseFreq * 1.08, now + dur);

      gain1.gain.setValueAtTime(0.18, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + dur);

      osc1.connect(filter1);
      filter1.connect(gain1);
      gain1.connect(this.sfxGain);
      this._autoDisconnect(osc1, gain1, filter1);
      osc1.start(now);
      osc1.stop(now + dur);

      // 2. Işıltılı Yüksek Harmonik Pırıltı - 2600 Hz ile sınırlandırılmış ve analog lowpass süzmeli
      const osc2 = this.ctx.createOscillator();
      const gain2 = this.ctx.createGain();
      const filter2 = this.ctx.createBiquadFilter();
      filter2.type = 'lowpass';
      filter2.frequency.setValueAtTime(2600, now);

      osc2.type = 'triangle';
      const harmFreq = Math.min(2600, baseFreq * 1.6);
      osc2.frequency.setValueAtTime(harmFreq, now);
      osc2.frequency.exponentialRampToValueAtTime(Math.min(2600, harmFreq * 1.05), now + dur * 0.6);

      gain2.gain.setValueAtTime(0.09, now);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.6);

      osc2.connect(filter2);
      filter2.connect(gain2);
      gain2.connect(this.sfxGain);
      this._autoDisconnect(osc2, gain2, filter2);
      osc2.start(now);
      osc2.stop(now + dur * 0.6);
    } catch (e) {}
  }

  playWarp() {
    this.playWarpDrive();
  }

  // Hiperuzay Warp Motoru Sesi (Sub-Bass İvmelenme & Sonik Boşalma)
  playWarpDrive() {
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const duration = 1.3;

      // 1. Düşük frekanslı ivmelenen sub-bass osilatör
      const subOsc = this.ctx.createOscillator();
      const subGain = this.ctx.createGain();
      subOsc.type = 'sawtooth';
      subOsc.frequency.setValueAtTime(65, now);
      subOsc.frequency.exponentialRampToValueAtTime(540, now + duration * 0.7);
      subOsc.frequency.exponentialRampToValueAtTime(80, now + duration);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(140, now);
      filter.frequency.exponentialRampToValueAtTime(2200, now + duration * 0.7);
      filter.frequency.exponentialRampToValueAtTime(300, now + duration);

      subGain.gain.setValueAtTime(0.01, now);
      subGain.gain.linearRampToValueAtTime(0.35, now + 0.35);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      subOsc.connect(filter);
      filter.connect(subGain);
      subGain.connect(this.sfxGain);

      this._autoDisconnect(subOsc, filter, subGain);
      subOsc.start(now);
      subOsc.stop(now + duration);

      // 2. Işık hızı rüzgarı (Filtered Noise)
      if (this.sharedNoiseBuffer) {
        const noise = this.ctx.createBufferSource();
        noise.buffer = this.sharedNoiseBuffer;

        const nFilter = this.ctx.createBiquadFilter();
        nFilter.type = 'bandpass';
        nFilter.frequency.setValueAtTime(300, now);
        nFilter.frequency.exponentialRampToValueAtTime(3500, now + duration * 0.75);
        nFilter.Q.setValueAtTime(3, now);

        const nGain = this.ctx.createGain();
        nGain.gain.setValueAtTime(0.01, now);
        nGain.gain.linearRampToValueAtTime(0.25, now + 0.4);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

        noise.connect(nFilter);
        nFilter.connect(nGain);
        nGain.connect(this.sfxGain);

        this._autoDisconnect(noise, nFilter, nGain);
        noise.start(now);
        noise.stop(now + duration);
      }
    } catch (e) {}
  }

  // Kalkan Darbe Sesi (Camsı Plazma Enerji Emilimi - Çift Katmanlı Harmonik)
  playShieldHit() {
    if (this.isMuted || !this.ctx) return;
    try {
      if (!this._acquireVoice(AUDIO_PRIORITY.PLAYER_HIT_CRIT, 0.16)) return;
      const now = this.ctx.currentTime;
      const oscA = this.ctx.createOscillator();
      const oscB = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      oscA.type = 'triangle';
      oscB.type = 'sine';
      oscA.frequency.setValueAtTime(520, now);
      oscA.frequency.exponentialRampToValueAtTime(880, now + 0.045);
      oscA.frequency.exponentialRampToValueAtTime(420, now + 0.14);
      oscB.frequency.setValueAtTime(780, now);
      oscB.frequency.exponentialRampToValueAtTime(1180, now + 0.055);
      oscB.frequency.exponentialRampToValueAtTime(620, now + 0.14);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1400, now);
      filter.Q.value = 1.4;

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.145);

      oscA.connect(filter);
      oscB.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);

      this._autoDisconnect(oscA, filter, gain);
      this._autoDisconnect(oscB, filter);
      oscA.start(now);
      oscB.start(now);
      oscA.stop(now + 0.15);
      oscB.stop(now + 0.15);
    } catch (e) {}
  }

  // EMP Şok Dalgası Sesi (Derin Sub Bas + Rezonanslı Elektromanyetik Dalga)
  playEMP() {
    if (this.isMuted || !this.ctx) return;
    try {
      if (!this._acquireVoice(AUDIO_PRIORITY.EXPLOSION_GEM, 0.42)) return;
      const now = this.ctx.currentTime;
      const sub = this.ctx.createOscillator();
      const subGain = this.ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(190, now);
      sub.frequency.exponentialRampToValueAtTime(34, now + 0.36);
      subGain.gain.setValueAtTime(0.001, now);
      subGain.gain.linearRampToValueAtTime(0.28, now + 0.01);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      sub.connect(subGain);
      subGain.connect(this.sfxGain);
      this._autoDisconnect(sub, subGain);
      sub.start(now);
      sub.stop(now + 0.39);

      if (this.sharedNoiseBuffer) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.sharedNoiseBuffer;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1600, now);
        bp.frequency.exponentialRampToValueAtTime(180, now + 0.34);
        bp.Q.value = 2.2;
        const nGain = this.ctx.createGain();
        nGain.gain.setValueAtTime(0.001, now);
        nGain.gain.linearRampToValueAtTime(0.14, now + 0.012);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        src.connect(bp);
        bp.connect(nGain);
        nGain.connect(this.sfxGain);
        this._autoDisconnect(src, bp, nGain);
        src.start(now);
        src.stop(now + 0.36);
      }
    } catch (e) {}
  }

  // Seviye Atlama Fanfarı (Zengin Sıcak Synth-Bell Arpej + Harmonik Şimmer)
  playLevelUp() {
    if (this.isMuted || !this.ctx) return;
    try {
      if (!this._acquireVoice(AUDIO_PRIORITY.BOSS_EVO, 0.55)) return;
      this.duckMusic(-3.5, 0.35);
      const notes = [523.25, 659.25, 783.99, 987.77, 1046.50]; // C5, E5, G5, B5, C6
      const now = this.ctx.currentTime;

      notes.forEach((freq, idx) => {
        const startTime = now + idx * 0.055;
        const dur = idx === notes.length - 1 ? 0.38 : 0.22;
        const osc = this.ctx.createOscillator();
        const shimmer = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();

        osc.type = 'triangle';
        shimmer.type = 'sine';
        osc.frequency.setValueAtTime(freq, startTime);
        shimmer.frequency.setValueAtTime(freq * 2.003, startTime);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(3200, startTime);
        filter.frequency.exponentialRampToValueAtTime(1100, startTime + dur);

        gain.gain.setValueAtTime(0.001, startTime);
        gain.gain.linearRampToValueAtTime(idx === notes.length - 1 ? 0.16 : 0.12, startTime + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + dur);

        osc.connect(filter);
        shimmer.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGain);

        this._autoDisconnect(osc, filter, gain);
        this._autoDisconnect(shimmer, filter);
        osc.start(startTime);
        shimmer.start(startTime);
        osc.stop(startTime + dur + 0.01);
        shimmer.stop(startTime + dur + 0.01);
      });
    } catch (e) {}
  }

  // 1. Dokunma / Basma Anı: Snappy Tactile Pop (Mekanik haptik mikro-tık)
  playTactilePop() {
    if (this.isMuted || !this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';

      const now = this.ctx.currentTime;
      osc.frequency.setValueAtTime(580, now);
      osc.frequency.exponentialRampToValueAtTime(180, now + 0.032);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      this._autoDisconnect(osc, gain);
      osc.start(now);
      osc.stop(now + 0.038);
    } catch (e) {}
  }

  // 2. Bırakma / Tetiklenme Anı: Warm Rewarding Chime (Sıcak ödüllendirici kristal çan)
  playRewardingChime(pitchMultiplier = 1.0) {
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const freqs = [880 * pitchMultiplier, 1318.5 * pitchMultiplier];
      
      freqs.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';

        const startTime = now + idx * 0.035;
        osc.frequency.setValueAtTime(freq * 0.94, startTime);
        osc.frequency.exponentialRampToValueAtTime(freq, startTime + 0.035);

        gain.gain.setValueAtTime(0.001, startTime);
        gain.gain.linearRampToValueAtTime(0.09, startTime + 0.006);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.21);

        osc.connect(gain);
        gain.connect(this.sfxGain);

        this._autoDisconnect(osc, gain);
        osc.start(startTime);
        osc.stop(startTime + 0.22);
      });
    } catch (e) {}
  }

  // Kart Seçim / Tıklama Sesi (İpeksi Mekanik Siber Tık — Sıfır Sert Bip)
  playCardSelect() {
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.exponentialRampToValueAtTime(990, now + 0.028);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2400, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);

      this._autoDisconnect(osc, filter, gain);
      osc.start(now);
      osc.stop(now + 0.07);
    } catch (e) {}
  }

  // Hızlı UI Tıklama Sesi
  playClick() {
    this.playCardSelect();
  }

  // Geri Dönüş / Modal Kapatma / Çıkış Sesi (Temiz İnen Çift Tonlu Mekanik Kilit)
  playUiBack() {
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const freqs = [560, 380];
      freqs.forEach((f, idx) => {
        const st = now + idx * 0.038;
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, st);
        osc.frequency.exponentialRampToValueAtTime(f * 0.85, st + 0.055);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1600, st);
        gain.gain.setValueAtTime(0.001, st);
        gain.gain.linearRampToValueAtTime(0.09, st + 0.004);
        gain.gain.exponentialRampToValueAtTime(0.001, st + 0.065);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGain);
        this._autoDisconnect(osc, filter, gain);
        osc.start(st);
        osc.stop(st + 0.07);
      });
    } catch (e) {}
  }

  playExit() {
    this.playUiBack();
  }

  playError() {
    this.playDenied();
  }

  playButton() {
    this.playCardSelect();
  }

  playModalOpen() {
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(680, now + 0.085);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1900, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.08, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      this._autoDisconnect(osc, filter, gain);
      osc.start(now);
      osc.stop(now + 0.10);
    } catch (e) {}
  }

  playUpgrade() {
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, idx) => {
        const st = now + idx * 0.045;
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, st);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(2600, st);
        gain.gain.setValueAtTime(0.001, st);
        gain.gain.linearRampToValueAtTime(0.095, st + 0.006);
        gain.gain.exponentialRampToValueAtTime(0.001, st + 0.14);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGain);
        this._autoDisconnect(osc, filter, gain);
        osc.start(st);
        osc.stop(st + 0.15);
      });
    } catch (e) {}
  }

  playJackpotWin() {
    if (this.isMuted || !this.ctx) return;
    if (typeof this.playJackpot === 'function') {
      this.playJackpot();
    } else {
      this.playUpgrade();
    }
  }

  // Duraklatma / Devam Etme Sesi (Zaman Dondurma / Açma Kayması)
  playPause(isPaused = true) {
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      if (isPaused) {
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(240, now + 0.11);
      } else {
        osc.frequency.setValueAtTime(280, now);
        osc.frequency.exponentialRampToValueAtTime(620, now + 0.10);
      }
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1800, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      this._autoDisconnect(osc, filter, gain);
      osc.start(now);
      osc.stop(now + 0.13);
    } catch (e) {}
  }

  // Oyun Bitti / Gemi İmha Sesi (Sinematik Reaktör Güç Kesimi)
  playGameOver() {
    if (this.isMuted || !this.ctx) return;
    try {
      if (!this._acquireVoice(AUDIO_PRIORITY.BOSS_EVO, 0.9)) return;
      this.duckMusic(-8, 0.85);
      const now = this.ctx.currentTime;
      const chord = [440, 392, 329.63, 220]; // Descending minor-7 power-down
      chord.forEach((f, idx) => {
        const st = now + idx * 0.11;
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, st);
        osc.frequency.exponentialRampToValueAtTime(f * 0.72, st + 0.34);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1100, st);
        filter.frequency.exponentialRampToValueAtTime(160, st + 0.34);
        gain.gain.setValueAtTime(0.001, st);
        gain.gain.linearRampToValueAtTime(0.09, st + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, st + 0.36);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGain);
        this._autoDisconnect(osc, filter, gain);
        osc.start(st);
        osc.stop(st + 0.38);
      });
    } catch (e) {}
  }

  // Düşman Ateş Sesi (Hafif, Kulak Yormayan, Mesafeli Karşı Atış Bildirimi)
  playEnemyShot(kind = 'light') {
    if (this.isMuted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const minGap = kind === 'boss' ? 0.09 : 0.12;
    if (this._lastEnemyShot && now - this._lastEnemyShot < minGap) return;
    this._lastEnemyShot = now;
    try {
      if (!this._acquireVoice(AUDIO_PRIORITY.SHOT, 0.09)) return;
      const jitter = 0.94 + Math.random() * 0.12;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      if (kind === 'sniper') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(920 * jitter, now);
        osc.frequency.exponentialRampToValueAtTime(220 * jitter, now + 0.095);
        filter.frequency.setValueAtTime(1600, now);
      } else if (kind === 'boss' || kind === 'heavy') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(340 * jitter, now);
        osc.frequency.exponentialRampToValueAtTime(110 * jitter, now + 0.085);
        filter.frequency.setValueAtTime(950, now);
      } else {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(480 * jitter, now);
        osc.frequency.exponentialRampToValueAtTime(190 * jitter, now + 0.055);
        filter.frequency.setValueAtTime(1100, now);
      }
      filter.type = 'lowpass';

      const dur = kind === 'light' ? 0.058 : 0.095;
      const vol = kind === 'boss' ? 0.055 : (kind === 'sniper' ? 0.065 : 0.038);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      this._autoDisconnect(osc, filter, gain);
      osc.start(now);
      osc.stop(now + dur + 0.005);
    } catch (e) {}
  }

  // Manyetik Aşırı Yük Tetikleme Sesi (Ortadan Kenarlara Genişleyen Vakum Nabzı)
  playMagneticOverdrive() {
    if (this.isMuted || !this.ctx) return;
    try {
      if (!this._acquireVoice(AUDIO_PRIORITY.EXPLOSION_GEM, 0.36)) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const harm = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      harm.type = 'triangle';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(660, now + 0.16);
      osc.frequency.exponentialRampToValueAtTime(440, now + 0.32);
      harm.frequency.setValueAtTime(330, now);
      harm.frequency.exponentialRampToValueAtTime(990, now + 0.18);
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(900, now);
      filter.Q.value = 1.2;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.14, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      osc.connect(filter);
      harm.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      this._autoDisconnect(osc, filter, gain);
      this._autoDisconnect(harm, filter);
      osc.start(now);
      harm.start(now);
      osc.stop(now + 0.35);
      harm.stop(now + 0.35);
    } catch (e) {}
  }

  // Eklenti / Ekipman Takma Sesi (İki Aşamalı Mekanik Kilit + Kristal Onay)
  playEquip() {
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      [440, 659.25].forEach((freq, idx) => {
        const st = now + idx * 0.045;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, st);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.12, st + 0.06);
        gain.gain.setValueAtTime(0.001, st);
        gain.gain.linearRampToValueAtTime(0.12, st + 0.005);
        gain.gain.exponentialRampToValueAtTime(0.001, st + 0.09);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        this._autoDisconnect(osc, gain);
        osc.start(st);
        osc.stop(st + 0.095);
      });
    } catch (e) {}
  }

  // Yetersiz Bakiye / Reddetme Sesi (Yumuşak Tok Çift Vuruş — Sert Sawtooth Yok)
  playDenied() {
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      [185, 145].forEach((freq, idx) => {
        const st = now + idx * 0.065;
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, st);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.78, st + 0.055);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(520, st);
        gain.gain.setValueAtTime(0.001, st);
        gain.gain.linearRampToValueAtTime(0.13, st + 0.004);
        gain.gain.exponentialRampToValueAtTime(0.001, st + 0.065);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGain);
        this._autoDisconnect(osc, filter, gain);
        osc.start(st);
        osc.stop(st + 0.07);
      });
    } catch (e) {}
  }

  // Oyuncunun Gövde Hasarı Alma Sesi (Tok Sub Darbe + Filtreli Metalik Çarpma + Müzik Duck)
  playPlayerHit() {
    if (this.isMuted || !this.ctx) return;
    try {
      if (!this._acquireVoice(AUDIO_PRIORITY.PLAYER_HIT_CRIT, 0.24)) return;
      this.duckMusic(-5, 0.22);
      const now = this.ctx.currentTime;

      // 1. Derin Sub-Bas Darbe (Fiziksel çarpma hissi)
      const sub = this.ctx.createOscillator();
      const subGain = this.ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(135, now);
      sub.frequency.exponentialRampToValueAtTime(38, now + 0.19);
      subGain.gain.setValueAtTime(0.001, now);
      subGain.gain.linearRampToValueAtTime(0.28, now + 0.005);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
      sub.connect(subGain);
      subGain.connect(this.sfxGain);
      this._autoDisconnect(sub, subGain);
      sub.start(now);
      sub.stop(now + 0.22);

      // 2. Filtreli Gövde Çarpışma Gürültüsü (Sert kare dalga yerine gerçekçi metalik darbe)
      if (this.sharedNoiseBuffer) {
        const noise = this.ctx.createBufferSource();
        noise.buffer = this.sharedNoiseBuffer;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(520, now);
        bp.frequency.exponentialRampToValueAtTime(160, now + 0.14);
        bp.Q.value = 1.6;
        const nGain = this.ctx.createGain();
        nGain.gain.setValueAtTime(0.001, now);
        nGain.gain.linearRampToValueAtTime(0.18, now + 0.004);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        noise.connect(bp);
        bp.connect(nGain);
        nGain.connect(this.sfxGain);
        this._autoDisconnect(noise, bp, nGain);
        noise.start(now);
        noise.stop(now + 0.17);
      }
    } catch (e) {}
  }

  // Boss Alarm Sesi (Sinematik Çift Detune Uzay Savaş Borusu — Sert Cızırtılı Sawtooth Yok)
  playBossAlarm() {
    if (this.isMuted || !this.ctx) return;
    try {
      if (!this._acquireVoice(AUDIO_PRIORITY.BOSS_EVO, 0.65)) return;
      this.duckMusic(-4.5, 0.55);
      const now = this.ctx.currentTime;
      const oscA = this.ctx.createOscillator();
      const oscB = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      oscA.type = 'sawtooth';
      oscB.type = 'sawtooth';
      oscA.frequency.setValueAtTime(110, now);
      oscA.frequency.linearRampToValueAtTime(146.83, now + 0.28);
      oscA.frequency.linearRampToValueAtTime(110, now + 0.58);
      oscB.frequency.setValueAtTime(110.9, now);
      oscB.frequency.linearRampToValueAtTime(147.8, now + 0.28);
      oscB.frequency.linearRampToValueAtTime(110.6, now + 0.58);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(220, now);
      filter.frequency.exponentialRampToValueAtTime(860, now + 0.26);
      filter.frequency.exponentialRampToValueAtTime(200, now + 0.58);
      filter.Q.value = 2.4;

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.05);
      gain.gain.setValueAtTime(0.15, now + 0.36);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.62);

      oscA.connect(filter);
      oscB.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);

      this._autoDisconnect(oscA, filter, gain);
      this._autoDisconnect(oscB, filter);
      oscA.start(now);
      oscB.start(now);
      oscA.stop(now + 0.63);
      oscB.stop(now + 0.63);
    } catch (e) {}
  }

  // Düşmana Mermi Çarpma Tok Sesi (Smooth Hitmarker - Tokluk & Sıfır Kulak Yorgunluğu)
  playHitmarker() {
    if (this.isMuted || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.lastHitmarker && now - this.lastHitmarker < 0.042) return;
    this.lastHitmarker = now;
    try {
      const variance = 1 + (Math.random() - 0.5) * 0.14;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(480 * variance, now);
      osc.frequency.exponentialRampToValueAtTime(145 * variance, now + 0.026);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.085, now + 0.002);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.028);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(920, now);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);

      this._autoDisconnect(osc, gain, filter);
      osc.start(now);
      osc.stop(now + 0.03);
    } catch (e) {}
  }

  // Güçlendirme Toplama Sesi (Sıcak Harmonik Pentatonik Çan)
  playPowerup() {
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
      notes.forEach((freq, idx) => {
        const st = now + idx * 0.038;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, st);

        gain.gain.setValueAtTime(0.001, st);
        gain.gain.linearRampToValueAtTime(0.11, st + 0.005);
        gain.gain.exponentialRampToValueAtTime(0.001, st + 0.14);

        osc.connect(gain);
        gain.connect(this.sfxGain);
        this._autoDisconnect(osc, gain);
        osc.start(st);
        osc.stop(st + 0.15);
      });
    } catch (e) {}
  }

  // Nükleer Bomba Patlama Sesi (Derin Sub-bass & Şok Dalgası)
  playNuke() {
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      if (this._lastNukeTime && now - this._lastNukeTime < 0.12) return;
      this._lastNukeTime = now;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(120, now);
      osc.frequency.exponentialRampToValueAtTime(25, now + 0.6);

      gain.gain.setValueAtTime(0.35, now);
      gain.gain.linearRampToValueAtTime(0.001, now + 0.6);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      this._autoDisconnect(osc, gain);
      osc.start(now);
      osc.stop(now + 0.6);
    } catch (e) {}
  }

  // Acil Yörünge İkmal Kapsülü İniş Sesi (Atmosferik Giriş Uğultusu & Sonik Bomba)
  playOrbitalDrop() {
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      osc.type = 'sawtooth';
      filter.type = 'lowpass';
      osc.frequency.setValueAtTime(650, now);
      osc.frequency.exponentialRampToValueAtTime(45, now + 0.7);
      filter.frequency.setValueAtTime(1400, now);
      filter.frequency.linearRampToValueAtTime(250, now + 0.7);

      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);

      this._autoDisconnect(osc, gain, filter);
      osc.start(now);
      osc.stop(now + 0.7);
    } catch (e) {}
  }

  // 4X Hiper Hasar / Quad-Damage Toplama Fanfarı
  playQuadDamage() {
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const chords = [523.25, 659.25, 783.99, 1046.50, 1318.51];
      chords.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.035);

        gain.gain.setValueAtTime(0.2, now + idx * 0.035);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.035 + 0.18);

        osc.connect(gain);
        gain.connect(this.sfxGain);

        this._autoDisconnect(osc, gain);
        osc.start(now + idx * 0.035);
        osc.stop(now + idx * 0.035 + 0.18);
      });
    } catch (e) {}
  }

  // Nano-Onarım Kiti Toplama Sesi (Kristal Şifa Tınısı)
  playNanoRepair() {
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const freqs = [698.46, 880.00, 1046.50, 1396.91];
      freqs.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.05);

        gain.gain.setValueAtTime(0.18, now + idx * 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.05 + 0.22);

        osc.connect(gain);
        gain.connect(this.sfxGain);

        this._autoDisconnect(osc, gain);
        osc.start(now + idx * 0.05);
        osc.stop(now + idx * 0.05 + 0.22);
      });
    } catch (e) {}
  }

  // Zaman Kilidi / Chrono Stasis Ses Efekti (Zaman Dondurma Çınlaması)
  playChronoStasis() {
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1600, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.55);

      gain.gain.setValueAtTime(0.3, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      this._autoDisconnect(osc, gain);
      osc.start(now);
      osc.stop(now + 0.55);
    } catch (e) {}
  }

  // Sahra İkmal Podu Kırılma Sesi (Metalik Sandık Patlaması)
  playSupplyPodCrack() {
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(60, now + 0.25);

      gain.gain.setValueAtTime(0.32, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      this._autoDisconnect(osc, gain);
      osc.start(now);
      osc.stop(now + 0.25);
    } catch (e) {}
  }

  // Süper Silah Evrimleşme Fanfarı (Epik Siberpunk Kuantum Zafer Arpeji)
  playEvolution() {
    if (this.isMuted || !this.ctx) return;
    try {
      this._acquireVoice(AUDIO_PRIORITY.BOSS_EVO, 0.72);
      this.duckMusic(-4, 0.18);
      const now = this.ctx.currentTime;
      // 1. Derin Sub-Bass Yükselişi (Dopamin hissi ve zemin titreşimi)
      const subOsc = this.ctx.createOscillator();
      const subGain = this.ctx.createGain();
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(55, now);
      subOsc.frequency.exponentialRampToValueAtTime(110, now + 0.45);
      subGain.gain.setValueAtTime(0.24, now);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);

      subOsc.connect(subGain);
      subGain.connect(this.sfxGain);
      this._autoDisconnect(subOsc, subGain);
      subOsc.start(now);
      subOsc.stop(now + 0.55);

      // 2. Sıcak ve Parlak Synth Arpeji (C4 -> G5 -> C6)
      const notes = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50];
      notes.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();
        osc.type = 'triangle'; // Sert sawtooth yerine zengin triangle dalga
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(2200, now + idx * 0.055);

        osc.frequency.setValueAtTime(freq, now + idx * 0.055);
        gain.gain.setValueAtTime(0.14, now + idx * 0.055);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.35);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGain);

        this._autoDisconnect(osc, gain, filter);
        osc.start(now + idx * 0.055);
        osc.stop(now + idx * 0.055 + 0.35);
      });
    } catch (e) {}
  }

  // Taktiksel Atılma / Dash Sesi (Futuristic Cyber Whoosh)
  playDash() {
    this.lastPlayedSound = 'dash';
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.08);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.22);

      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      this._autoDisconnect(osc, gain);
      osc.start(now);
      osc.stop(now + 0.22);
    } catch (e) {}
  }

  // Kuantum Atılması / Chrono Dash Warp Sesi (Dual-layer hyper-warp sweep + ion EMP chime)
  playChronoDash() {
    this.lastPlayedSound = 'chrono_dash';
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      // Katman 1: Yüksek hızlı warp sweep (Sine: 240Hz -> 1250Hz -> 90Hz)
      const oscWarp = this.ctx.createOscillator();
      const gainWarp = this.ctx.createGain();
      oscWarp.type = 'sine';
      oscWarp.frequency.setValueAtTime(240, now);
      oscWarp.frequency.exponentialRampToValueAtTime(1250, now + 0.08);
      oscWarp.frequency.exponentialRampToValueAtTime(90, now + 0.28);

      gainWarp.gain.setValueAtTime(0.26, now);
      gainWarp.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

      oscWarp.connect(gainWarp);
      gainWarp.connect(this.sfxGain);
      this._autoDisconnect(oscWarp, gainWarp);
      oscWarp.start(now);
      oscWarp.stop(now + 0.28);

      // Katman 2: İyon / EMP Deşarj Çınlaması (Triangle: 1480Hz -> 360Hz)
      const oscIon = this.ctx.createOscillator();
      const gainIon = this.ctx.createGain();
      oscIon.type = 'triangle';
      oscIon.frequency.setValueAtTime(1480, now + 0.03);
      oscIon.frequency.exponentialRampToValueAtTime(360, now + 0.22);

      gainIon.gain.setValueAtTime(0.16, now + 0.03);
      gainIon.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

      oscIon.connect(gainIon);
      gainIon.connect(this.sfxGain);
      this._autoDisconnect(oscIon, gainIon);
      oscIon.start(now + 0.03);
      oscIon.stop(now + 0.23);
    } catch (e) {}
  }

  // Plazma Silecek Kılıç Savurma Sesi (Wiper Plasma Slash)
  playWiperSlash() {
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(580, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.16);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(800, now);
      filter.frequency.exponentialRampToValueAtTime(260, now + 0.16);
      filter.Q.setValueAtTime(3.0, now);

      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);

      this._autoDisconnect(osc, filter, gain);
      osc.start(now);
      osc.stop(now + 0.16);
    } catch (e) {}
  }

  // Mermi Saptırma / Kılıçla Mermi Yok Etme (Deflect / Parry)
  playDeflect() {
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(2400, now);
      osc.frequency.exponentialRampToValueAtTime(1600, now + 0.10);

      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.10);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      this._autoDisconnect(osc, gain);
      osc.start(now);
      osc.stop(now + 0.10);
    } catch (e) {}
  }

  // Kombo Serisi Sesi (Pitch-Rising Streak Synth)
  playComboStreak(combo = 1) {
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      if (this._lastComboStreakTime && (now - this._lastComboStreakTime) < 0.035) return;
      this._lastComboStreakTime = now;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      const baseFreq = 440;
      const pitchMultiplier = Math.pow(1.045, Math.min(24, combo));
      const targetFreq = baseFreq * pitchMultiplier;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(targetFreq, now);
      osc.frequency.exponentialRampToValueAtTime(targetFreq * 1.15, now + 0.12);

      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      this._autoDisconnect(osc, gain);
      osc.start(now);
      osc.stop(now + 0.12);
    } catch (e) {}
  }

  // Yakın Teğet (Graze / Near-Miss) Elektrik Cızırtısı
  playGraze() {
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1200, now);
      osc.frequency.exponentialRampToValueAtTime(2400, now + 0.04);
      osc.frequency.exponentialRampToValueAtTime(800, now + 0.08);

      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      this._autoDisconnect(osc, gain);
      osc.start(now);
      osc.stop(now + 0.08);
    } catch (e) {}
  }

  // Reaktör Çekirdeği Patlama Sesi (Deep Resonance Detonation)
  playCoreDetonate() {
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(90, now);
      osc.frequency.exponentialRampToValueAtTime(28, now + 0.7);

      gain.gain.setValueAtTime(0.45, now);
      gain.gain.linearRampToValueAtTime(0.001, now + 0.7);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      this._autoDisconnect(osc, gain);
      osc.start(now);
      osc.stop(now + 0.7);
    } catch (e) {}
  }

  // Şanslı Sandık Jackpot Fanfarı
  playJackpot() {
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.50, 1318.51]; // C5 -> E6
      notes.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.07);

        gain.gain.setValueAtTime(0.25, now + idx * 0.07);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.3);

        osc.connect(gain);
        gain.connect(this.sfxGain);

        this._autoDisconnect(osc, gain);
        osc.start(now + idx * 0.07);
        osc.stop(now + idx * 0.07 + 0.3);
      });
    } catch (e) {}
  }

  // Kritik Vuruş ("DINK!" Metalik Tını)
  playCritHit() {
    if (this.isMuted || !this.ctx) return;
    try {
      if (!this._acquireVoice(AUDIO_PRIORITY.PLAYER_HIT_CRIT, 0.13)) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1480, now);
      osc.frequency.exponentialRampToValueAtTime(820, now + 0.12);

      gain.gain.setValueAtTime(0.35, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      this._autoDisconnect(osc, gain);
      osc.start(now);
      osc.stop(now + 0.12);
    } catch (e) {}
  }

  // Ultimate Hazır Bildirimi (Armonik Çan)
  playUltimateReady() {
    this.lastPlayedSound = 'ultimate_ready';
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      [659.25, 880, 1174.66].forEach((f, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, now + i * 0.06);

        gain.gain.setValueAtTime(0.3, now + i * 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.25);

        osc.connect(gain);
        gain.connect(this.sfxGain);

        this._autoDisconnect(osc, gain);
        osc.start(now + i * 0.06);
        osc.stop(now + i * 0.06 + 0.25);
      });
    } catch (e) {}
  }

  // Ultimate Patlaması (Sonik Gök Gürültüsü + Sub Bass)
  playUltimateCast() {
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(120, now);
      osc.frequency.exponentialRampToValueAtTime(24, now + 0.8);

      gain.gain.setValueAtTime(0.65, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      this._autoDisconnect(osc, gain);
      osc.start(now);
      osc.stop(now + 0.8);
    } catch (e) {}
  }

  // Kriyojenik Dondurma Sesi (Buz Çatırtısı)
  playFreeze() {
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(1800, now);
      osc.frequency.linearRampToValueAtTime(3200, now + 0.15);

      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      this._autoDisconnect(osc, gain);
      osc.start(now);
      osc.stop(now + 0.15);
    } catch (e) {}
  }

  // Kaçakçı Alışveriş Sesi (Nakit Çan)
  playMerchantBuy() {
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      [880, 1318.51].forEach((f, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + i * 0.08);

        gain.gain.setValueAtTime(0.28, now + i * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.22);

        osc.connect(gain);
        gain.connect(this.sfxGain);

        this._autoDisconnect(osc, gain);
        osc.start(now + i * 0.08);
        osc.stop(now + i * 0.08 + 0.22);
      });
    } catch (e) {}
  }

  // Taktiksel Muharebe Hattı Geçiş Sesi
  playZoneShift(isFront) {
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = isFront ? 'sawtooth' : 'triangle';
      const startFreq = isFront ? 320 : 880;
      const endFreq = isFront ? 820 : 440;
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.14);

      gain.gain.setValueAtTime(isFront ? 0.3 : 0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      this._autoDisconnect(osc, gain);
      osc.start(now);
      osc.stop(now + 0.14);
    } catch (e) {}
  }

  // Tesla Zincirleme Yıldırım & İyon Fırtınası Sesi (Yüksek Voltaj Plazma Arkı)
  playTesla() {
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      if (this.lastTeslaTime && now - this.lastTeslaTime < 0.055) return;
      this.lastTeslaTime = now;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(2600, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.12);

      filter.type = 'highpass';
      filter.frequency.setValueAtTime(750, now);

      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);

      this._autoDisconnect(osc, filter, gain);
      osc.start(now);
      osc.stop(now + 0.13);
    } catch (e) {}
  }

  // Nükleer Bomba / Overload Reactor Şok Patlaması (Sub-Bass Implosion)
  playBomb() {
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const duration = 0.55;

      // 1. Düşük frekanslı sismik sub-bass darbesi
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(32, now + duration);

      gain.gain.setValueAtTime(0.4, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      this._autoDisconnect(osc, gain);
      osc.start(now);
      osc.stop(now + duration);

      // 2. Gürültü patlama şoku
      if (this.sharedNoiseBuffer) {
        const noise = this.ctx.createBufferSource();
        noise.buffer = this.sharedNoiseBuffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(420, now);
        filter.frequency.exponentialRampToValueAtTime(40, now + duration);

        const nGain = this.ctx.createGain();
        nGain.gain.setValueAtTime(0.32, now);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

        noise.connect(filter);
        filter.connect(nGain);
        nGain.connect(this.sfxGain);

        this._autoDisconnect(noise, filter, nGain);
        noise.start(now);
        noise.stop(now + duration);
      }
    } catch (e) {}
  }

  // Transformers / Pokemon Evrim Tarzı Jet Mekanik Dönüşüm Sesi
  playJetMorph(zone = 'mid') {
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      // 1. Robotik Servo Frekans Tırmanışı
      const servo = this.ctx.createOscillator();
      const servoGain = this.ctx.createGain();
      servo.type = 'triangle';

      if (zone === 'front') {
        servo.frequency.setValueAtTime(280, now);
        servo.frequency.exponentialRampToValueAtTime(1150, now + 0.12);
        servo.frequency.exponentialRampToValueAtTime(480, now + 0.22);
      } else if (zone === 'rear') {
        servo.frequency.setValueAtTime(880, now);
        servo.frequency.exponentialRampToValueAtTime(320, now + 0.18);
      } else {
        servo.frequency.setValueAtTime(420, now);
        servo.frequency.exponentialRampToValueAtTime(780, now + 0.10);
        servo.frequency.exponentialRampToValueAtTime(520, now + 0.20);
      }

      servoGain.gain.setValueAtTime(0.26, now);
      servoGain.gain.exponentialRampToValueAtTime(0.001, now + 0.23);

      servo.connect(servoGain);
      servoGain.connect(this.sfxGain);
      this._autoDisconnect(servo, servoGain);
      servo.start(now);
      servo.stop(now + 0.23);

      // 2. Metalik Kilit ve Mandal Kenetlenme Sesi (Mechanical Latch Click)
      const latch = this.ctx.createOscillator();
      const latchGain = this.ctx.createGain();
      latch.type = 'sawtooth';
      latch.frequency.setValueAtTime(1900, now + 0.05);
      latch.frequency.exponentialRampToValueAtTime(650, now + 0.14);

      latchGain.gain.setValueAtTime(0.001, now);
      latchGain.gain.setValueAtTime(0.22, now + 0.05);
      latchGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

      latch.connect(latchGain);
      latchGain.connect(this.sfxGain);
      this._autoDisconnect(latch, latchGain);
      latch.start(now + 0.05);
      latch.stop(now + 0.15);
    } catch (e) {}
  }

  // Kristal Kalkan Parçalanma / Kırılma Sesi (Shatter SFX)
  playShieldBreak() {
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const duration = 0.32;

      // Cam şangırtısı yüksek rezonans
      const osc1 = this.ctx.createOscillator();
      const gain1 = this.ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(2900, now);
      osc1.frequency.exponentialRampToValueAtTime(750, now + duration);
      gain1.gain.setValueAtTime(0.35, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc1.connect(gain1);
      gain1.connect(this.sfxGain);
      this._autoDisconnect(osc1, gain1);
      osc1.start(now);
      osc1.stop(now + duration);

      // İkinci cam kırılma çınlaması
      const osc2 = this.ctx.createOscillator();
      const gain2 = this.ctx.createGain();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(3800, now);
      osc2.frequency.exponentialRampToValueAtTime(1100, now + 0.22);
      gain2.gain.setValueAtTime(0.25, now);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc2.connect(gain2);
      gain2.connect(this.sfxGain);
      this._autoDisconnect(osc2, gain2);
      osc2.start(now);
      osc2.stop(now + 0.22);

      // Koruyucu bariyer düşüş gürültüsü
      if (this.sharedNoiseBuffer) {
        const noise = this.ctx.createBufferSource();
        noise.buffer = this.sharedNoiseBuffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(3200, now);
        filter.Q.setValueAtTime(3, now);
        const nGain = this.ctx.createGain();
        nGain.gain.setValueAtTime(0.28, now);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + duration);
        noise.connect(filter);
        filter.connect(nGain);
        nGain.connect(this.sfxGain);
        this._autoDisconnect(noise, filter, nGain);
        noise.start(now);
        noise.stop(now + duration);
      }
    } catch (e) {}
  }

  // Kristal Vakumlama "Pop/Plink" Dopamin Sesi
  playCrystalPop(streak = 0) {
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const baseFreq = 540 * Math.pow(1.045, Math.min(streak, 14));
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.5, now + 0.07);

      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      this._autoDisconnect(osc, gain);
      osc.start(now);
      osc.stop(now + 0.08);
    } catch (e) {}
  }

  // Keskin Nişancı Elektro-Ray (Railgun) Ağır Atış Sesi
  playRailgun(pitchMult = 1.0) {
    if (this.isMuted || !this.ctx) return;
    try {
      const p = Math.max(0.5, Math.min(2.5, pitchMult || 1.0));
      const now = this.ctx.currentTime;
      // 1. Derin Sub-Bass Patlaması
      const bass = this.ctx.createOscillator();
      const bGain = this.ctx.createGain();
      bass.type = 'sine';
      bass.frequency.setValueAtTime(220 * p, now);
      bass.frequency.exponentialRampToValueAtTime(32 * p, now + 0.35);

      bGain.gain.setValueAtTime(0.45, now);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

      bass.connect(bGain);
      bGain.connect(this.sfxGain);
      this._autoDisconnect(bass, bGain);
      bass.start(now);
      bass.stop(now + 0.35);

      // 2. Yüksek Voltaj Şimşek / Ray Işıması
      const ray = this.ctx.createOscillator();
      const rGain = this.ctx.createGain();
      ray.type = 'sawtooth';
      ray.frequency.setValueAtTime(1450 * p, now);
      ray.frequency.exponentialRampToValueAtTime(180 * p, now + 0.28);

      rGain.gain.setValueAtTime(0.25, now);
      rGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

      ray.connect(rGain);
      rGain.connect(this.sfxGain);
      this._autoDisconnect(ray, rGain);
      ray.start(now);
      ray.stop(now + 0.28);
    } catch (e) {}
  }

  // Zafer / Çark Ödülü Kutlama Sesi
  playVictory() {
    this.playJackpot();
  }

  // 8. Gövde Hasarı / Kalp Atışı & Statik Glitch Sesi
  playHeartbeatGlitch() {
    this.lastPlayedSound = 'heartbeat_glitch';
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(95, now);
      osc.frequency.exponentialRampToValueAtTime(35, now + 0.18);

      gain.gain.setValueAtTime(0.5, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      this._autoDisconnect(osc, gain);
      osc.start(now);
      osc.stop(now + 0.18);
    } catch (e) {}
  }

  // Kritik Hasar Gerilim Nabzı & Çift Kalp Atışı (Low-HP Clutch Adrenaline Heartbeat & Warning Pulse)
  playWarningPulse() {
    this.lastPlayedSound = 'warning_pulse';
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      // İlk bas darbesi (Lub)
      const osc1 = this.ctx.createOscillator();
      const gain1 = this.ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(85, now);
      osc1.frequency.exponentialRampToValueAtTime(38, now + 0.12);
      gain1.gain.setValueAtTime(0.36, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc1.connect(gain1);
      gain1.connect(this.sfxGain);
      this._autoDisconnect(osc1, gain1);
      osc1.start(now);
      osc1.stop(now + 0.13);

      // İkinci bas darbesi (Dub - daha tok ve rezonant)
      const osc2 = this.ctx.createOscillator();
      const gain2 = this.ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(105, now + 0.13);
      osc2.frequency.exponentialRampToValueAtTime(32, now + 0.28);
      gain2.gain.setValueAtTime(0.32, now + 0.13);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc2.connect(gain2);
      gain2.connect(this.sfxGain);
      this._autoDisconnect(osc2, gain2);
      osc2.start(now + 0.13);
      osc2.stop(now + 0.29);
    } catch (e) {}
  }

  // 9. Mitik Evrim Kartı Açılışı (Rising Arcane Charge -> Thunderous Bass Drop -> Celestial Choir Chime)
  playMythicEvolutionReveal() {
    this.lastPlayedSound = 'mythic_evolution_reveal';
    if (this.isMuted || !this.ctx) return;
    try {
      this._acquireVoice(AUDIO_PRIORITY.BOSS_EVO, 0.9);
      this.duckMusic(-4, 0.18);
      const now = this.ctx.currentTime;

      // Faz 1 (0 - 340ms): Yükselen Arcane Şarj (Enerji Küreleri İçe Çekilirken)
      const chargeOsc = this.ctx.createOscillator();
      const chargeFilter = this.ctx.createBiquadFilter();
      const chargeGain = this.ctx.createGain();
      chargeOsc.type = 'sawtooth';
      chargeOsc.frequency.setValueAtTime(160, now);
      chargeOsc.frequency.exponentialRampToValueAtTime(920, now + 0.34);
      chargeFilter.type = 'bandpass';
      chargeFilter.frequency.setValueAtTime(400, now);
      chargeFilter.frequency.exponentialRampToValueAtTime(2400, now + 0.34);
      chargeFilter.Q.setValueAtTime(4.0, now);
      chargeGain.gain.setValueAtTime(0.02, now);
      chargeGain.gain.linearRampToValueAtTime(0.28, now + 0.32);
      chargeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      chargeOsc.connect(chargeFilter);
      chargeFilter.connect(chargeGain);
      chargeGain.connect(this.sfxGain);
      this._autoDisconnect(chargeOsc, chargeFilter, chargeGain);
      chargeOsc.start(now);
      chargeOsc.stop(now + 0.36);

      // Faz 2 (340ms): Thunderous Bass Drop (3D Perspektif Snap & Altın Yıldırım Anı)
      const dropTime = now + 0.34;
      const bassOsc = this.ctx.createOscillator();
      const bassGain = this.ctx.createGain();
      bassOsc.type = 'sine';
      bassOsc.frequency.setValueAtTime(135, dropTime);
      bassOsc.frequency.exponentialRampToValueAtTime(28, dropTime + 0.48);
      bassGain.gain.setValueAtTime(0.55, dropTime);
      bassGain.gain.exponentialRampToValueAtTime(0.001, dropTime + 0.50);
      bassOsc.connect(bassGain);
      bassGain.connect(this.sfxGain);
      this._autoDisconnect(bassOsc, bassGain);
      bassOsc.start(dropTime);
      bassOsc.stop(dropTime + 0.50);

      // Faz 3 (360ms - 1.35s): Celestial Choir Chime (Göksel Koro Akoru + Mitik Yıldız Parıltısı)
      const chordNotes = [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98]; // C5 Maj9
      chordNotes.forEach((freq, idx) => {
        const noteStart = dropTime + 0.02 + idx * 0.035;
        const choirOsc = this.ctx.createOscillator();
        const shimmerOsc = this.ctx.createOscillator();
        const noteGain = this.ctx.createGain();

        choirOsc.type = 'triangle';
        shimmerOsc.type = 'sine';
        choirOsc.frequency.setValueAtTime(freq, noteStart);
        shimmerOsc.frequency.setValueAtTime(freq * 1.003, noteStart); // hafif detune koro genişliği

        noteGain.gain.setValueAtTime(0.001, noteStart);
        noteGain.gain.linearRampToValueAtTime(0.14 / Math.sqrt(idx + 1), noteStart + 0.06);
        noteGain.gain.exponentialRampToValueAtTime(0.001, noteStart + 0.92);

        choirOsc.connect(noteGain);
        shimmerOsc.connect(noteGain);
        noteGain.connect(this.sfxGain);
        this._autoDisconnect(choirOsc, noteGain);
        this._autoDisconnect(shimmerOsc, noteGain);
        choirOsc.start(noteStart);
        shimmerOsc.start(noteStart);
        choirOsc.stop(noteStart + 0.95);
        shimmerOsc.stop(noteStart + 0.95);
      });
    } catch (e) {}
  }

  // 10. Jackpot Sandık Gerilim Tıkırtısı (0ms-800ms Hızlanan 8-Bit Selection Click)
  playChestTremorTick(progress = 0) {
    this.lastPlayedSound = 'chest_tremor_tick';
    if (this.isMuted || !this.ctx) return;
    try {
      const p = Math.max(0, Math.min(1, progress || 0));
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      const baseFreq = 260 + p * 420;
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.setValueAtTime(baseFreq * 1.35, now + 0.012);

      gain.gain.setValueAtTime(0.16 + p * 0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.028);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      this._autoDisconnect(osc, gain);
      osc.start(now);
      osc.stop(now + 0.03);
    } catch (e) {}
  }

  // 11. Jackpot Sandık Kırılma & Gökyüzü Sütunu Patlaması (800ms Heavy Impact)
  playChestHeavyImpact() {
    this.lastPlayedSound = 'chest_heavy_impact';
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;

      // 1. Sismik 8-Bit Sub-Bass Darbesi
      const bass = this.ctx.createOscillator();
      const bGain = this.ctx.createGain();
      bass.type = 'triangle';
      bass.frequency.setValueAtTime(180, now);
      bass.frequency.exponentialRampToValueAtTime(34, now + 0.38);
      bGain.gain.setValueAtTime(0.52, now);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.40);
      bass.connect(bGain);
      bGain.connect(this.sfxGain);
      this._autoDisconnect(bass, bGain);
      bass.start(now);
      bass.stop(now + 0.40);

      // 2. Keskin 8-Bit Kilit Kırılma & Sütun Fırlama Akoru
      const lead = this.ctx.createOscillator();
      const lGain = this.ctx.createGain();
      lead.type = 'square';
      lead.frequency.setValueAtTime(523.25, now);
      lead.frequency.setValueAtTime(1046.50, now + 0.045);
      lead.frequency.setValueAtTime(1567.98, now + 0.09);
      lGain.gain.setValueAtTime(0.28, now);
      lGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      lead.connect(lGain);
      lGain.connect(this.sfxGain);
      this._autoDisconnect(lead, lGain);
      lead.start(now);
      lead.stop(now + 0.29);

      // 3. Beyaz Gürültü Patlama Katmanı
      if (this.sharedNoiseBuffer) {
        const noise = this.ctx.createBufferSource();
        noise.buffer = this.sharedNoiseBuffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1200, now);
        filter.Q.setValueAtTime(1.5, now);
        const nGain = this.ctx.createGain();
        nGain.gain.setValueAtTime(0.32, now);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        noise.connect(filter);
        filter.connect(nGain);
        nGain.connect(this.sfxGain);
        this._autoDisconnect(noise, filter, nGain);
        noise.start(now);
        noise.stop(now + 0.25);
      }
    } catch (e) {}
  }

  // 12. Piksel Hazine Fıskiyesi Artan Perdeli Chiptune Sesi (Her 80ms'de Ascending Pitch)
  playFountainPitchTick(stepIndex = 0) {
    this.lastPlayedSound = 'fountain_pitch_tick';
    const clampedStep = Math.max(0, Math.min(32, stepIndex | 0));
    const freq = Math.round(440 * Math.pow(1.048, clampedStep));
    this.lastFountainPitchFreq = freq;
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.setValueAtTime(freq * 1.5, now + 0.025);

      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.068);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      this._autoDisconnect(osc, gain);
      osc.start(now);
      osc.stop(now + 0.07);
    } catch (e) {}
  }

  // 13. Müjde Kartı Açılışı 8-Bit Efsanevi Fanfar (3000ms+ Elastic Reveal)
  playLegendaryFanfare() {
    this.lastPlayedSound = 'legendary_fanfare';
    if (this.isMuted || !this.ctx) return;
    try {
      this._acquireVoice(AUDIO_PRIORITY.BOSS_EVO, 0.85);
      this.duckMusic(-4, 0.18);
      const now = this.ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.50, 1318.51, 1567.98];
      for (let i = 0; i < notes.length; i++) {
        const start = now + i * 0.055;
        const dur = i === notes.length - 1 ? 0.45 : 0.14;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(notes[i], start);
        gain.gain.setValueAtTime(0.22, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        this._autoDisconnect(osc, gain);
        osc.start(start);
        osc.stop(start + dur + 0.01);
      }
    } catch (e) {}
  }

  // 14. Sci-Fi Robotic Vocoder Radio Announcer & Combat Callouts
  getRadioAnnouncerProfile(eventKey) {
    const profiles = {
      hull_breach: {
        carrierHz: 110,
        modHz: 28,
        formants: [
          { f1: 720, f2: 1240, pitch: 118, dur: 0.085 },
          { f1: 540, f2: 1680, pitch: 110, dur: 0.075 },
          { f1: 810, f2: 1180, pitch: 132, dur: 0.095 },
          { f1: 420, f2: 1920, pitch: 146, dur: 0.115 },
          { f1: 680, f2: 1420, pitch: 124, dur: 0.125 }
        ],
        defaultText: 'WARNING: HULL BREACH — ADRENALINE OVERDRIVE!'
      },
      boss_detected: {
        carrierHz: 96,
        modHz: 24,
        formants: [
          { f1: 640, f2: 1150, pitch: 98, dur: 0.095 },
          { f1: 480, f2: 1520, pitch: 92, dur: 0.085 },
          { f1: 760, f2: 1320, pitch: 108, dur: 0.105 },
          { f1: 580, f2: 1740, pitch: 96, dur: 0.115 },
          { f1: 420, f2: 1080, pitch: 86, dur: 0.140 }
        ],
        defaultText: 'WARNING: SECTOR FLAGSHIP DETECTED!'
      },
      boss_enraged: {
        carrierHz: 124,
        modHz: 34,
        formants: [
          { f1: 820, f2: 1480, pitch: 130, dur: 0.080 },
          { f1: 620, f2: 1860, pitch: 145, dur: 0.085 },
          { f1: 890, f2: 1620, pitch: 164, dur: 0.095 },
          { f1: 740, f2: 2050, pitch: 152, dur: 0.110 },
          { f1: 520, f2: 1380, pitch: 138, dur: 0.130 }
        ],
        defaultText: 'ALERT: BOSS PHASE TWO — RAGE PROTOCOL!'
      },
      overdrive_ready: {
        carrierHz: 146,
        modHz: 32,
        formants: [
          { f1: 520, f2: 1450, pitch: 146.8, dur: 0.075 },
          { f1: 680, f2: 1820, pitch: 174.6, dur: 0.080 },
          { f1: 790, f2: 2150, pitch: 220.0, dur: 0.115 },
          { f1: 640, f2: 2380, pitch: 293.6, dur: 0.145 }
        ],
        defaultText: 'OVERDRIVE CHARGED!'
      },
      singularity_active: {
        carrierHz: 104,
        modHz: 26,
        formants: [
          { f1: 440, f2: 1680, pitch: 116, dur: 0.085 },
          { f1: 590, f2: 1320, pitch: 104, dur: 0.090 },
          { f1: 720, f2: 1940, pitch: 138, dur: 0.095 },
          { f1: 380, f2: 980, pitch: 92, dur: 0.135 },
          { f1: 510, f2: 1560, pitch: 124, dur: 0.125 }
        ],
        defaultText: 'SINGULARITY VORTEX DEPLOYED!'
      }
    };
    return profiles[eventKey] || {
      carrierHz: 115,
      modHz: 28,
      formants: [
        { f1: 600, f2: 1400, pitch: 120, dur: 0.085 },
        { f1: 720, f2: 1750, pitch: 135, dur: 0.095 },
        { f1: 540, f2: 1280, pitch: 112, dur: 0.115 }
      ],
      defaultText: String(eventKey || 'TRANSMISSION ACTIVE').toUpperCase()
    };
  }

  playRadioAnnouncer(eventKey = 'overdrive_ready', customText = '') {
    const key = String(eventKey || 'overdrive_ready');
    const profile = this.getRadioAnnouncerProfile(key);
    this.lastRadioAnnouncement = key;
    this.lastRadioText = customText || profile.defaultText;
    this.lastPlayedSound = 'radio_' + key;
    if (!this.radioAnnouncementHistory) this.radioAnnouncementHistory = [];
    this.radioAnnouncementHistory.push({
      key,
      text: this.lastRadioText,
      timestamp: Date.now()
    });
    if (this.radioAnnouncementHistory.length > 25) {
      this.radioAnnouncementHistory.shift();
    }

    if (this.isMuted || this.muted) {
      return { eventKey: key, played: false, carrierHz: profile.carrierHz, syllables: profile.formants.length };
    }

    // 1. Optional Web Speech Synthesis Robotic Layer (100% safe headless/offline fallback)
    try {
      if (
        typeof window !== 'undefined' &&
        window.speechSynthesis &&
        typeof window.SpeechSynthesisUtterance === 'function' &&
        localStorage.getItem('neon_vocoder_speech') === 'true'
      ) {
        window.speechSynthesis.cancel();
        const utter = new window.SpeechSynthesisUtterance(this.lastRadioText);
        utter.pitch = 0.45;
        utter.rate = 1.15;
        utter.volume = Math.min(1, ((this.sfxLevel || 8) / 8) * 0.55);
        window.speechSynthesis.speak(utter);
      }
    } catch (e) {}

    // 2. Procedural Web Audio Formant/Carrier Vocoder Synthesis
    if (!this.ctx) {
      try { this.init(); } catch (e) {}
    }
    if (!this.ctx || !this.sfxGain) {
      return { eventKey: key, played: true, carrierHz: profile.carrierHz, syllables: profile.formants.length };
    }

    try {
      const now = this.ctx.currentTime;

      // Cut off any overlapping previous radio announcement so vocoder voices never garble
      if (this._activeRadioMasterGain) {
        try {
          if (this._activeRadioMasterGain.gain) {
            if (typeof this._activeRadioMasterGain.gain.cancelScheduledValues === 'function') {
              this._activeRadioMasterGain.gain.cancelScheduledValues(now);
            }
            this._activeRadioMasterGain.gain.setValueAtTime(0.0001, now);
          }
          if (typeof this._activeRadioMasterGain.disconnect === 'function') {
            this._activeRadioMasterGain.disconnect();
          }
        } catch (e) {}
        this._activeRadioMasterGain = null;
        this.preemptedRadioCount = (this.preemptedRadioCount || 0) + 1;
      }

      const radioMasterGain = this.ctx.createGain();
      radioMasterGain.gain.setValueAtTime(1.0, now);
      radioMasterGain.connect(this.sfxGain);
      this._activeRadioMasterGain = radioMasterGain;

      // Radio squelch click (walkie-talkie / cockpit comm open)
      if (this.sharedNoiseBuffer) {
        const sqNoise = this.ctx.createBufferSource();
        sqNoise.buffer = this.sharedNoiseBuffer;
        const sqFilter = this.ctx.createBiquadFilter();
        sqFilter.type = 'bandpass';
        sqFilter.frequency.setValueAtTime(2100, now);
        sqFilter.Q.setValueAtTime(3.2, now);
        const sqGain = this.ctx.createGain();
        sqGain.gain.setValueAtTime(0.18, now);
        sqGain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
        sqNoise.connect(sqFilter);
        sqFilter.connect(sqGain);
        sqGain.connect(radioMasterGain);
        this._autoDisconnect(sqNoise, sqFilter, sqGain);
        sqNoise.start(now);
        sqNoise.stop(now + 0.038);
      }

      // Vocoder Formant Syllables (Sawtooth + Sub-Square Carrier -> Dual Formant Bandpass F1 & F2)
      let cursor = now + 0.04;
      for (let i = 0; i < profile.formants.length; i++) {
        const syl = profile.formants[i];
        const dur = syl.dur || 0.09;
        const start = cursor;
        const end = start + dur;
        cursor = end + 0.018;

        const carrier1 = this.ctx.createOscillator();
        const carrier2 = this.ctx.createOscillator();
        carrier1.type = 'sawtooth';
        carrier2.type = 'square';
        carrier1.frequency.setValueAtTime(syl.pitch || profile.carrierHz, start);
        carrier2.frequency.setValueAtTime((syl.pitch || profile.carrierHz) * 0.5, start);

        const formant1 = this.ctx.createBiquadFilter();
        const formant2 = this.ctx.createBiquadFilter();
        formant1.type = 'bandpass';
        formant2.type = 'bandpass';
        formant1.frequency.setValueAtTime(syl.f1 || 600, start);
        formant2.frequency.setValueAtTime(syl.f2 || 1500, start);
        formant1.Q.setValueAtTime(5.5, start);
        formant2.Q.setValueAtTime(6.5, start);

        const sylGain = this.ctx.createGain();
        sylGain.gain.setValueAtTime(0.001, start);
        sylGain.gain.linearRampToValueAtTime(0.24, start + 0.012);
        sylGain.gain.exponentialRampToValueAtTime(0.001, end);

        carrier1.connect(formant1);
        carrier1.connect(formant2);
        carrier2.connect(formant1);
        formant1.connect(sylGain);
        formant2.connect(sylGain);
        sylGain.connect(radioMasterGain);

        this._autoDisconnect(carrier1, formant1, formant2, sylGain);
        this._autoDisconnect(carrier2, formant1, sylGain);
        carrier1.start(start);
        carrier2.start(start);
        carrier1.stop(end + 0.005);
        carrier2.stop(end + 0.005);
      }

      // Comm close beep + squelch tail
      const closeBeep = this.ctx.createOscillator();
      const closeGain = this.ctx.createGain();
      closeBeep.type = 'sine';
      closeBeep.frequency.setValueAtTime(1950, cursor);
      closeBeep.frequency.setValueAtTime(1420, cursor + 0.025);
      closeGain.gain.setValueAtTime(0.12, cursor);
      closeGain.gain.exponentialRampToValueAtTime(0.001, cursor + 0.055);
      closeBeep.connect(closeGain);
      closeGain.connect(radioMasterGain);
      this._autoDisconnect(closeBeep, closeGain);
      closeBeep.start(cursor);
      closeBeep.stop(cursor + 0.06);
    } catch (e) {}

    return { eventKey: key, played: true, carrierHz: profile.carrierHz, syllables: profile.formants.length };
  }
}

export const sounds = new SoundEngine();
if (typeof window !== 'undefined') {
  window.sounds = sounds;
}

