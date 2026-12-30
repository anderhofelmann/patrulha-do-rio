// Patrulha do Rio — ronco do motor, tiros, explosões e a música (original, feita para o jogo), tudo gerado na hora.
// Copyright (C) 2026 Anderson Höfelmann — GPL-3.0-or-later

const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);
// melodia aventureira em Ré menor, uma nota por colcheia (0 = pausa)
const LEAD = [
    62, 0, 65, 69, 74, 0, 72, 69, 70, 0, 69, 67, 69, 0, 0, 0,
    62, 0, 65, 69, 74, 0, 76, 77, 76, 74, 72, 70, 72, 0, 0, 0,
    70, 0, 74, 77, 79, 0, 77, 74, 72, 0, 76, 79, 81, 0, 79, 77,
    76, 74, 72, 69, 70, 0, 72, 74, 73, 0, 76, 0, 74, 0, 0, 0,
];
const BASS = [38, 50, 38, 50, 38, 50, 38, 50, 34, 46, 34, 46, 36, 48, 36, 48, 38, 50, 38, 50, 38, 50, 38, 50, 34, 46, 34, 46, 33, 45, 33, 45,
    34, 46, 34, 46, 34, 46, 34, 46, 36, 48, 36, 48, 41, 53, 41, 53, 43, 55, 43, 55, 41, 53, 41, 53, 33, 45, 33, 45, 38, 50, 38, 50];

export class Sound {
    constructor() { this.ctx = null; this.music = true; this.fx = true; this.volMusic = 0.6; this.volFx = 0.8; this.playing = false; this.step = 0; this.nextT = 0; }
    unlock() {
        if (!this.ctx) {
            const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
            const c = this.ctx = new AC();
            this.master = c.createGain(); this.master.gain.value = 0.5; this.master.connect(c.destination);
            this.mus = c.createGain(); this.mus.connect(this.master);
            this.sfx = c.createGain(); this.sfx.connect(this.master);
            const len = c.sampleRate; this.noise = c.createBuffer(1, len, c.sampleRate);
            const d = this.noise.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
            // motor: duas ondas graves desafinadas + ruído filtrado, com volume controlado pelo jogo
            this.eng = c.createGain(); this.eng.gain.value = 0; this.eng.connect(this.sfx);
            this.o1 = c.createOscillator(); this.o1.type = 'sawtooth'; this.o1.frequency.value = 70;
            this.o2 = c.createOscillator(); this.o2.type = 'square'; this.o2.frequency.value = 71.5;
            const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
            this.o1.connect(lp); this.o2.connect(lp); lp.connect(this.eng);
            const ns = c.createBufferSource(); ns.buffer = this.noise; ns.loop = true;
            const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 0.7;
            this.engN = c.createGain(); this.engN.gain.value = 0.25; ns.connect(bp); bp.connect(this.engN); this.engN.connect(this.eng);
            this.o1.start(); this.o2.start(); ns.start();
            this.applyVolumes();
        }
        if (this.ctx.state === 'suspended') this.ctx.resume();
    }
    applyVolumes() { if (!this.ctx) return; this.mus.gain.value = this.music ? this.volMusic * 0.3 : 0; this.sfx.gain.value = this.fx ? this.volFx * 0.6 : 0; }
    /** Ronco do motor: on = voando; speed = 0 (devagar) a 1 (acelerado). */
    engine(on, speed = 0.5) {
        if (!this.ctx) return; const t = this.ctx.currentTime;
        this.eng.gain.setTargetAtTime(on ? 0.13 : 0, t, 0.08);
        this.o1.frequency.setTargetAtTime(58 + speed * 46, t, 0.15); this.o2.frequency.setTargetAtTime(59.5 + speed * 47, t, 0.15);
    }
    tone(type, f0, f1, dur, vol = 0.3, when = 0, dest = this.sfx) {
        const c = this.ctx; if (!c) return;
        const t = c.currentTime + when, o = c.createOscillator(), g = c.createGain();
        o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
        g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
        o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.02);
    }
    hiss(dur, vol = 0.25, when = 0, freq = 1000, type = 'highpass', dest = this.sfx) {
        const c = this.ctx; if (!c) return;
        const t = c.currentTime + when, s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter();
        s.buffer = this.noise; f.type = type; f.frequency.value = freq;
        g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
        s.connect(f); f.connect(g); g.connect(dest); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
    }
    play(name) {
        if (!this.ctx || !this.fx) return;
        switch (name) {
            case 'shot': this.tone('square', 1400, 500, 0.07, 0.07); break;
            case 'boom': this.hiss(0.45, 0.45, 0, 700, 'lowpass'); this.tone('triangle', 120, 40, 0.4, 0.3); break;
            case 'bigboom': this.hiss(1.1, 0.6, 0, 500, 'lowpass'); this.tone('triangle', 90, 30, 0.9, 0.4); break;
            case 'damhit': this.tone('square', 220, 160, 0.08, 0.15); this.hiss(0.08, 0.2, 0, 2000); break;
            case 'dam': this.play('bigboom'); [523, 659, 784, 1047].forEach((f, i) => this.tone('square', f, f, 0.12, 0.16, 0.3 + i * 0.09)); break;
            case 'refuel': this.tone('square', 880, 880, 0.05, 0.08); break;
            case 'lowfuel': for (let i = 0; i < 3; i++) { this.tone('square', 988, 988, 0.12, 0.15, i * 0.3); this.tone('square', 740, 740, 0.12, 0.15, i * 0.3 + 0.14); } break;
            case 'crash': this.play('bigboom'); break;
            case 'go': [587, 740, 880, 1175].forEach((f, i) => this.tone('square', f, f, 0.09, 0.16, i * 0.07)); break;
            case 'ready': this.tone('triangle', 440, 440, 0.15, 0.2); this.tone('triangle', 587, 587, 0.25, 0.2, 0.18); break;
            case 'section': this.tone('triangle', 784, 1175, 0.3, 0.18); break;
            case 'life': [659, 784, 988, 1319].forEach((f, i) => this.tone('square', f, f, 0.08, 0.16, i * 0.07)); break;
            case 'over': [392, 370, 349, 294].forEach((f, i) => this.tone('triangle', f, f, 0.35, 0.3, i * 0.32)); break;
            case 'click': this.tone('square', 880, 880, 0.03, 0.1); break;
        }
    }
    startMusic() { if (this.playing || !this.ctx) return; this.playing = true; this.step = 0; this.nextT = this.ctx.currentTime + 0.05; this.timer = setInterval(() => this.schedule(), 40); }
    stopMusic() { this.playing = false; clearInterval(this.timer); }
    schedule() {
        const c = this.ctx; if (!c) return;
        const eighth = 60 / 144 / 2;
        while (this.nextT < c.currentTime + 0.15) {
            const i = this.step % LEAD.length, when = this.nextT - c.currentTime;
            if (LEAD[i]) this.tone('square', NOTE(LEAD[i]), NOTE(LEAD[i]), eighth * 0.85, 0.13, when, this.mus);
            this.tone('triangle', NOTE(BASS[i]), NOTE(BASS[i]), eighth * 0.9, 0.32, when, this.mus);
            if (i % 4 === 0) this.hiss(0.08, 0.16, when, 200, 'lowpass', this.mus);
            if (i % 4 === 2) this.hiss(0.05, 0.1, when, 4000, 'highpass', this.mus);
            this.step++; this.nextT += eighth;
        }
    }
}
