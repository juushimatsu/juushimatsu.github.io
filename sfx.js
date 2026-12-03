// ============================================================================
// КИНЕМАТОГРАФИЧНЫЙ ПРОЦЕДУРНЫЙ САУНД-ДИЗАЙН (Web Audio API)
// Мастер-компрессор + сатурация + 3.4s стерео-реверберация + панорамирование
// ============================================================================

(function () {
  class CosmicSFX {
    constructor() {
      this.ctx = null;
      this.masterBus = null;
      this.reverbBus = null;
      this.noiseBuffer = null;
      this.droneStarted = false;
      this._lastBumpTime = 0;
      this._lastBurnTime = 0;
      this.enabled = window.SITE_CONFIG?.enableSound !== false;
    }

    init() {
      if (!this.enabled) return;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
        this._buildMasterChain();
        this._buildBuffers();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (!this.droneStarted) {
        this.startSpaceDrone();
      }
    }

    _buildMasterChain() {
      const ctx = this.ctx;

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -13;
      compressor.knee.value = 16;
      compressor.ratio.value = 4.8;
      compressor.attack.value = 0.003;
      compressor.release.value = 0.24;

      const shaper = ctx.createWaveShaper();
      const curve = new Float32Array(1024);
      for (let i = 0; i < 1024; i++) {
        const x = (i * 2) / 1024 - 1;
        curve[i] = Math.tanh(x * 1.85);
      }
      shaper.curve = curve;

      const masterGain = ctx.createGain();
      masterGain.gain.value = 0.94;

      this.masterBus = ctx.createGain();
      this.masterBus.gain.value = 1.0;
      this.masterBus.connect(shaper);
      shaper.connect(compressor);
      compressor.connect(masterGain);
      masterGain.connect(ctx.destination);

      // Глубокая 3.4-секундная стерео-реверберация тёмного космического пространства
      const convolver = ctx.createConvolver();
      convolver.buffer = this._createSpaceReverbIR(3.4);

      const wetGain = ctx.createGain();
      wetGain.gain.value = 0.38;

      this.reverbBus = ctx.createGain();
      this.reverbBus.gain.value = 1.0;
      this.reverbBus.connect(convolver);
      convolver.connect(wetGain);
      wetGain.connect(this.masterBus);
    }

    _createSpaceReverbIR(seconds) {
      const rate = this.ctx.sampleRate;
      const length = Math.floor(rate * seconds);
      const ir = this.ctx.createBuffer(2, length, rate);

      for (let ch = 0; ch < 2; ch++) {
        const data = ir.getChannelData(ch);
        let lp = 0;
        for (let i = 0; i < length; i++) {
          const t = i / length;
          const decay = Math.pow(1 - t, 2.55);
          const white = Math.random() * 2 - 1;
          lp = lp * 0.74 + white * 0.26;
          data[i] = lp * decay;
        }
      }
      return ir;
    }

    _buildBuffers() {
      const rate = this.ctx.sampleRate;
      const len = rate * 3.5;
      const buf = this.ctx.createBuffer(2, len, rate);
      for (let ch = 0; ch < 2; ch++) {
        const d = buf.getChannelData(ch);
        let b0 = 0, b1 = 0, b2 = 0;
        for (let i = 0; i < len; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.997 * b0 + white * 0.029;
          b1 = 0.985 * b1 + white * 0.032;
          b2 = 0.950 * b2 + white * 0.048;
          d[i] = (b0 + b1 + b2 + white * 0.2) * 1.45;
        }
      }
      this.noiseBuffer = buf;
    }

    _createPanner(pan = 0) {
      if (this.ctx.createStereoPanner) {
        const p = this.ctx.createStereoPanner();
        p.pan.value = Math.max(-1, Math.min(1, pan));
        return p;
      }
      const g = this.ctx.createGain();
      return g;
    }

    startSpaceDrone() {
      if (!this.enabled || !this.ctx || this.droneStarted) return;
      this.droneStarted = true;
      const now = this.ctx.currentTime;

      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      osc1.type = 'sine';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(41.2, now);
      osc2.frequency.setValueAtTime(61.7, now);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(110, now);

      const droneGain = this.ctx.createGain();
      droneGain.gain.setValueAtTime(0.0001, now);
      droneGain.gain.linearRampToValueAtTime(0.05, now + 2.5);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(droneGain);
      droneGain.connect(this.masterBus);
      droneGain.connect(this.reverbBus);

      osc1.start(now);
      osc2.start(now);
    }

    // Двойной доплеровский свист + инфразвуковое нагнетание подлёта астероида
    playAsteroidApproach(duration = 0.7, isFinal = false, pan = 0) {
      if (!this.enabled || !this.ctx || !this.noiseBuffer) return;
      const now = this.ctx.currentTime;
      const panner = this._createPanner(pan);
      panner.connect(this.masterBus);
      panner.connect(this.reverbBus);

      // 1. Двойной резонансный доплеровский шлейф
      [1.0, 1.45].forEach((mult, idx) => {
        const noise = this.ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;

        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.Q.value = isFinal ? 3.5 : 2.6;
        bp.frequency.setValueAtTime((isFinal ? 170 : 260) * mult, now);
        bp.frequency.exponentialRampToValueAtTime((isFinal ? 1480 : 1080) * mult, now + duration * 0.88);
        bp.frequency.exponentialRampToValueAtTime(140, now + duration);

        const nGain = this.ctx.createGain();
        nGain.gain.setValueAtTime(0.001, now);
        nGain.gain.exponentialRampToValueAtTime((isFinal ? 0.22 : 0.13) / (idx + 1), now + duration * 0.86);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

        noise.connect(bp);
        bp.connect(nGain);
        nGain.connect(panner);
        noise.start(now, Math.random() * 0.6, duration + 0.05);
      });

      // 2. Глубокое низкочастотное напряжение перед ударом
      const sub = this.ctx.createOscillator();
      sub.type = 'sawtooth';
      sub.frequency.setValueAtTime(isFinal ? 34 : 46, now);
      sub.frequency.exponentialRampToValueAtTime(isFinal ? 88 : 74, now + duration);

      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(90, now);
      lp.frequency.exponentialRampToValueAtTime(isFinal ? 360 : 240, now + duration);

      const sGain = this.ctx.createGain();
      sGain.gain.setValueAtTime(0.001, now);
      sGain.gain.linearRampToValueAtTime(isFinal ? 0.18 : 0.09, now + duration * 0.9);
      sGain.gain.exponentialRampToValueAtTime(0.001, now + duration + 0.04);

      sub.connect(lp);
      lp.connect(sGain);
      sGain.connect(this.masterBus);
      sub.start(now);
      sub.stop(now + duration + 0.06);
    }

    // Мощный 4-слойный киношный удар астероида по коре спутника
    playAsteroidImpact(stageIndex = 0, isFinal = false, pan = 0) {
      if (!this.enabled || !this.ctx || !this.noiseBuffer) return;
      const now = this.ctx.currentTime;
      const weight = 1.05 + stageIndex * 0.16;

      const panner = this._createPanner(pan);
      panner.connect(this.masterBus);
      panner.connect(this.reverbBus);

      // Слой 1: Кинетический FM-щелчок раскола камня (2600Hz -> 240Hz за 45мс)
      const transientOsc = this.ctx.createOscillator();
      transientOsc.type = 'triangle';
      transientOsc.frequency.setValueAtTime(2600, now);
      transientOsc.frequency.exponentialRampToValueAtTime(240, now + 0.045);
      const tGain = this.ctx.createGain();
      tGain.gain.setValueAtTime(0.32 * weight, now);
      tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      transientOsc.connect(tGain);
      tGain.connect(panner);
      transientOsc.start(now);
      transientOsc.stop(now + 0.06);

      const snap = this.ctx.createBufferSource();
      snap.buffer = this.noiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(1100, now);
      const snapGain = this.ctx.createGain();
      snapGain.gain.setValueAtTime(0.35 * weight, now);
      snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      snap.connect(hp);
      hp.connect(snapGain);
      snapGain.connect(panner);
      snap.start(now, 0.1, 0.065);

      // Слой 2: Двойной сейсмический саб-удар (строго по центру для максимальной массы)
      const sub1 = this.ctx.createOscillator();
      sub1.type = 'sine';
      sub1.frequency.setValueAtTime(125, now);
      sub1.frequency.exponentialRampToValueAtTime(24, now + 0.48);
      const sub1Gain = this.ctx.createGain();
      sub1Gain.gain.setValueAtTime(0.46 * weight, now);
      sub1Gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
      sub1.connect(sub1Gain);
      sub1Gain.connect(this.masterBus);
      sub1.start(now);
      sub1.stop(now + 0.6);

      const sub2 = this.ctx.createOscillator();
      sub2.type = 'triangle';
      sub2.frequency.setValueAtTime(62, now);
      sub2.frequency.exponentialRampToValueAtTime(18, now + 0.54);
      const sub2Gain = this.ctx.createGain();
      sub2Gain.gain.setValueAtTime(0.32 * weight, now);
      sub2Gain.gain.exponentialRampToValueAtTime(0.001, now + 0.62);
      sub2.connect(sub2Gain);
      sub2Gain.connect(this.masterBus);
      sub2.start(now);
      sub2.stop(now + 0.64);

      // Слой 3: Тектонический рёв разлома в духе «Дюны» (расстроенные пилы в резонансном фильтре)
      const roarFilter = this.ctx.createBiquadFilter();
      roarFilter.type = 'lowpass';
      roarFilter.Q.value = 3.2;
      roarFilter.frequency.setValueAtTime(460, now + 0.02);
      roarFilter.frequency.exponentialRampToValueAtTime(75, now + 1.05);

      const roarGain = this.ctx.createGain();
      roarGain.gain.setValueAtTime(0.001, now);
      roarGain.gain.linearRampToValueAtTime(0.16 * weight, now + 0.05);
      roarGain.gain.exponentialRampToValueAtTime(0.001, now + 1.15);

      roarFilter.connect(roarGain);
      roarGain.connect(panner);

      [55.0, 55.45, 82.4].forEach((freq) => {
        const osc = this.ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.58, now + 1.05);
        osc.connect(roarFilter);
        osc.start(now);
        osc.stop(now + 1.18);
      });

      // Слой 4: 12 стерео-разбросанных обломков породы и треск коры
      for (let i = 0; i < 12; i++) {
        const delay = 0.025 + i * 0.045 + Math.random() * 0.035;
        const cSrc = this.ctx.createBufferSource();
        cSrc.buffer = this.noiseBuffer;

        const cFilter = this.ctx.createBiquadFilter();
        cFilter.type = 'bandpass';
        cFilter.frequency.setValueAtTime(180 + Math.random() * 1720, now + delay);
        cFilter.Q.value = 2.0;

        const cPanner = this._createPanner(pan * 0.6 + (Math.random() - 0.5) * 0.9);
        const cGain = this.ctx.createGain();
        const amp = Math.max(0.025, (0.18 - i * 0.011) * weight);
        cGain.gain.setValueAtTime(amp, now + delay);
        cGain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.16);

        cSrc.connect(cFilter);
        cFilter.connect(cGain);
        cGain.connect(cPanner);
        cPanner.connect(this.masterBus);
        cPanner.connect(this.reverbBus);
        cSrc.start(now + delay, Math.random() * 1.4, 0.18);
      }
    }

    // Колоссальный IMAX-взрыв: вакуумная имплозия -> 35мс тишины -> детонация
    playFinalShatter() {
      if (!this.enabled || !this.ctx || !this.noiseBuffer) return;
      const now = this.ctx.currentTime;

      // Фаза 1: 220мс гравитационная вакуумная имплозия (всасывание звука)
      const suck = this.ctx.createBufferSource();
      suck.buffer = this.noiseBuffer;
      const sFilter = this.ctx.createBiquadFilter();
      sFilter.type = 'bandpass';
      sFilter.frequency.setValueAtTime(2200, now);
      sFilter.frequency.exponentialRampToValueAtTime(110, now + 0.21);
      const sGain = this.ctx.createGain();
      sGain.gain.setValueAtTime(0.01, now);
      sGain.gain.exponentialRampToValueAtTime(0.32, now + 0.20);
      sGain.gain.linearRampToValueAtTime(0.0001, now + 0.22);
      suck.connect(sFilter);
      sFilter.connect(sGain);
      sGain.connect(this.masterBus);
      suck.start(now, 0.2, 0.23);

      const implSub = this.ctx.createOscillator();
      implSub.type = 'sine';
      implSub.frequency.setValueAtTime(115, now);
      implSub.frequency.exponentialRampToValueAtTime(30, now + 0.21);
      const iGain = this.ctx.createGain();
      iGain.gain.setValueAtTime(0.01, now);
      iGain.gain.exponentialRampToValueAtTime(0.28, now + 0.20);
      iGain.gain.linearRampToValueAtTime(0.0001, now + 0.22);
      implSub.connect(iGain);
      iGain.connect(this.masterBus);
      implSub.start(now);
      implSub.stop(now + 0.23);

      // 35мс мёртвой тишины для взрывного контраста!
      const t0 = now + 0.255;

      // Фаза 2А: 2.6-секундная 16Hz сейсмическая ударная волна
      const boom1 = this.ctx.createOscillator();
      boom1.type = 'triangle';
      boom1.frequency.setValueAtTime(95, t0);
      boom1.frequency.exponentialRampToValueAtTime(16, t0 + 2.35);
      const b1Gain = this.ctx.createGain();
      b1Gain.gain.setValueAtTime(0.62, t0);
      b1Gain.gain.exponentialRampToValueAtTime(0.001, t0 + 2.6);
      boom1.connect(b1Gain);
      b1Gain.connect(this.masterBus);
      b1Gain.connect(this.reverbBus);
      boom1.start(t0);
      boom1.stop(t0 + 2.65);

      const boom2 = this.ctx.createOscillator();
      boom2.type = 'sine';
      boom2.frequency.setValueAtTime(140, t0);
      boom2.frequency.exponentialRampToValueAtTime(22, t0 + 1.4);
      const b2Gain = this.ctx.createGain();
      b2Gain.gain.setValueAtTime(0.45, t0);
      b2Gain.gain.exponentialRampToValueAtTime(0.001, t0 + 1.65);
      boom2.connect(b2Gain);
      b2Gain.connect(this.masterBus);
      boom2.start(t0);
      boom2.stop(t0 + 1.7);

      // Фаза 2B: Полноспектральный разрыв коры (6500Hz -> 110Hz за 3.0 сек)
      const blast = this.ctx.createBufferSource();
      blast.buffer = this.noiseBuffer;
      const blLp = this.ctx.createBiquadFilter();
      blLp.type = 'lowpass';
      blLp.frequency.setValueAtTime(6500, t0);
      blLp.frequency.exponentialRampToValueAtTime(110, t0 + 2.95);
      const blGain = this.ctx.createGain();
      blGain.gain.setValueAtTime(0.52, t0);
      blGain.gain.exponentialRampToValueAtTime(0.001, t0 + 3.05);
      blast.connect(blLp);
      blLp.connect(blGain);
      blGain.connect(this.masterBus);
      blGain.connect(this.reverbBus);
      blast.start(t0, 0, 3.1);

      // Фаза 2C: Тёмный киношный «медный» дрон-аккорд последствий
      const brassLp = this.ctx.createBiquadFilter();
      brassLp.type = 'lowpass';
      brassLp.frequency.setValueAtTime(340, t0);
      brassLp.frequency.exponentialRampToValueAtTime(95, t0 + 2.8);
      const brassGain = this.ctx.createGain();
      brassGain.gain.setValueAtTime(0.001, t0);
      brassGain.gain.linearRampToValueAtTime(0.14, t0 + 0.18);
      brassGain.gain.exponentialRampToValueAtTime(0.001, t0 + 2.9);
      brassLp.connect(brassGain);
      brassGain.connect(this.reverbBus);

      [36.7, 55.0, 73.4].forEach((freq) => {
        const osc = this.ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, t0);
        osc.connect(brassLp);
        osc.start(t0);
        osc.stop(t0 + 2.95);
      });

      // Фаза 2D: 18 стерео-разлетающихся каменных осколков в хвосте реверберации
      for (let i = 0; i < 18; i++) {
        const dt = 0.06 + i * 0.085 + Math.random() * 0.05;
        const deb = this.ctx.createBufferSource();
        deb.buffer = this.noiseBuffer;

        const dBp = this.ctx.createBiquadFilter();
        dBp.type = 'bandpass';
        dBp.frequency.setValueAtTime(200 + Math.random() * 1450, t0 + dt);
        dBp.Q.value = 2.1;

        const dPan = this._createPanner((Math.random() - 0.5) * 1.8);
        const dGain = this.ctx.createGain();
        dGain.gain.setValueAtTime(0.16 * Math.pow(0.88, i), t0 + dt);
        dGain.gain.exponentialRampToValueAtTime(0.001, t0 + dt + 0.24);

        deb.connect(dBp);
        dBp.connect(dGain);
        dGain.connect(dPan);
        dPan.connect(this.masterBus);
        dPan.connect(this.reverbBus);
        deb.start(t0 + dt, Math.random() * 1.6, 0.26);
      }
    }

    // Нежный кристаллический отклик при наведении на осколок/карточку (оставлен без изменений)
    playShardHover(index = 0) {
      if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const freqs = [440.0, 523.25, 587.33, 659.25, 783.99];
      const freq = freqs[index % freqs.length];

      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.01, now + 0.14);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.032, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

      osc.connect(gain);
      gain.connect(this.masterBus);
      gain.connect(this.reverbBus);
      osc.start(now);
      osc.stop(now + 0.25);
    }

    // Короткий тактильный микро-клик по карточке или осколку (оставлен без изменений)
    playShardClick() {
      if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(320, now + 0.065);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.055, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);

      osc.connect(gain);
      gain.connect(this.masterBus);
      osc.start(now);
      osc.stop(now + 0.08);
    }

    // Короткий каменный стук при столкновении или захвате мелких осколков
    playDebrisBump(intensity = 0.5) {
      if (!this.enabled || !this.ctx || !this.noiseBuffer || this.ctx.state !== 'running') return;
      const perfNow = performance.now();
      if (perfNow - this._lastBumpTime < 65) return;
      this._lastBumpTime = perfNow;

      const now = this.ctx.currentTime;
      const vol = 0.06 * Math.max(0.15, Math.min(1.0, intensity));

      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(480 + Math.random() * 620, now);
      bp.Q.value = 3.6;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

      src.connect(bp);
      bp.connect(gain);
      gain.connect(this.masterBus);
      gain.connect(this.reverbBus);
      src.start(now, Math.random() * 1.5, 0.065);
    }

    // Сгорание осколка в плотных слоях атмосферы газового гиганта (гиперзвуковой плазменный вход + гул)
    playAtmosphereBurn(pan = -0.65) {
      if (!this.enabled || !this.ctx || !this.noiseBuffer || this.ctx.state !== 'running') return;
      const perfNow = performance.now();
      if (perfNow - this._lastBurnTime < 180) return;
      this._lastBurnTime = perfNow;

      const now = this.ctx.currentTime;
      const panner = this._createPanner(pan);
      panner.connect(this.masterBus);
      panner.connect(this.reverbBus);

      // Слой 1: Шипящий плазменный вход в атмосферу (2600Hz -> 900Hz за 0.65с)
      const hiss = this.ctx.createBufferSource();
      hiss.buffer = this.noiseBuffer;

      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 2.4;
      bp.frequency.setValueAtTime(2600, now);
      bp.frequency.exponentialRampToValueAtTime(900, now + 0.65);

      const hGain = this.ctx.createGain();
      hGain.gain.setValueAtTime(0.001, now);
      hGain.gain.linearRampToValueAtTime(0.11, now + 0.08);
      hGain.gain.exponentialRampToValueAtTime(0.001, now + 0.68);

      hiss.connect(bp);
      bp.connect(hGain);
      hGain.connect(panner);
      hiss.start(now, Math.random() * 0.8, 0.72);

      // Слой 2: Глубокий аэродинамический гул ударной волны болида (240Hz -> 95Hz)
      const rumble = this.ctx.createBufferSource();
      rumble.buffer = this.noiseBuffer;

      const rLp = this.ctx.createBiquadFilter();
      rLp.type = 'lowpass';
      rLp.Q.value = 1.6;
      rLp.frequency.setValueAtTime(240, now);
      rLp.frequency.exponentialRampToValueAtTime(95, now + 0.65);

      const rGain = this.ctx.createGain();
      rGain.gain.setValueAtTime(0.001, now);
      rGain.gain.linearRampToValueAtTime(0.14, now + 0.12);
      rGain.gain.exponentialRampToValueAtTime(0.001, now + 0.68);

      rumble.connect(rLp);
      rLp.connect(rGain);
      rGain.connect(panner);
      rumble.start(now, Math.random() * 1.1, 0.72);
    }

    // Приглушённый стратосферный хлопок в момент финального разрушения болида над облаками
    playAirburstPop(pan = -0.65) {
      if (!this.enabled || !this.ctx || !this.noiseBuffer || this.ctx.state !== 'running') return;
      const perfNow = performance.now();
      if (this._lastAirburstTime && perfNow - this._lastAirburstTime < 140) return;
      this._lastAirburstTime = perfNow;

      const now = this.ctx.currentTime;
      const panner = this._createPanner(pan);
      panner.connect(this.masterBus);
      panner.connect(this.reverbBus);

      const popSub = this.ctx.createOscillator();
      popSub.type = 'sine';
      popSub.frequency.setValueAtTime(110, now);
      popSub.frequency.exponentialRampToValueAtTime(28, now + 0.18);

      const popGain = this.ctx.createGain();
      popGain.gain.setValueAtTime(0.18, now);
      popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

      popSub.connect(popGain);
      popGain.connect(panner);
      popSub.start(now);
      popSub.stop(now + 0.22);

      const popPuff = this.ctx.createBufferSource();
      popPuff.buffer = this.noiseBuffer;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(640, now);
      lp.frequency.exponentialRampToValueAtTime(140, now + 0.18);

      const pfGain = this.ctx.createGain();
      pfGain.gain.setValueAtTime(0.12, now);
      pfGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

      popPuff.connect(lp);
      lp.connect(pfGain);
      pfGain.connect(panner);
      popPuff.start(now, Math.random() * 1.2, 0.22);
    }
  }

  window.cosmicSFX = new CosmicSFX();
})();
