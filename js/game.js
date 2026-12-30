// Patrulha do Rio — regras do jogo, sem desenho nem som (assim dá para testar no Node).
// Um hidroavião sobe um rio que rola na tela. O rio é gerado em trechos; cada trecho termina numa barragem
// com uma comporta que precisa ser destruída. Combustível cai sempre; as balsas-posto abastecem.
// Copyright (C) 2026 Anderson Höfelmann — GPL-3.0-or-later

export const VW = 180, PLAY_H = 220;         // tela do jogo: 180 de largura, 220 de rio + 20 de painel
export const SEC_LEN = 1800;                 // comprimento de um trecho do rio
export const PLANE_Y = 186;                  // altura do avião na tela
const PLANE_OFF = PLAY_H - PLANE_Y;          // distância entre a borda de baixo da tela e o avião
export const DAM_ROW0 = SEC_LEN - 34, DAM_ROW1 = SEC_LEN - 20;   // linhas da barragem dentro do trecho
export const SPEED = { slow: 32, base: 56, fast: 104 };
export const FUEL_BURN = 3.1, FUEL_FILL = 28;  // por segundo (tanque cheio = 100)
export const POINTS = { boat: 30, heli: 60, jet: 100, fuel: 80, dam: 500 };
export const EXTRA_LIFE_EVERY = 10000;

export function mulberry32(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Gera o trecho k do rio: centro (cx), meia-largura (hw), ilha (centro ic, meia-largura ih) por linha, e os alvos. */
export function makeSection(k, seed) {
    const rnd = mulberry32((seed >>> 0) + k * 1013 + 7);
    const cx = new Float32Array(SEC_LEN), hw = new Float32Array(SEC_LEN), ih = new Float32Array(SEC_LEN);
    const minHW = Math.max(16, 30 - k * 1.6), maxHW = Math.max(46, 72 - k * 1.5);
    const STEP = 90, pts = [];
    // ilhas: 1 ou 2 por trecho (a partir do 1º), em trechos largos
    const islands = [];
    const nIsl = k === 0 ? 1 : 1 + (rnd() < 0.5 ? 1 : 0);
    for (let i = 0; i < nIsl; i++) {
        const s = 380 + Math.floor(rnd() * (SEC_LEN - 1100)), len = 220 + Math.floor(rnd() * 120);
        if (!islands.some((o) => s < o.e + 200 && s + len > o.s - 200)) islands.push({ s, e: s + len });
    }
    for (let r = 0; r <= SEC_LEN; r += STEP) {
        let c = 90, h = 38;
        if (r > STEP && r < SEC_LEN - 2 * STEP) {
            h = minHW + rnd() * (maxHW - minHW);
            if (islands.some((o) => r >= o.s - STEP && r <= o.e + STEP)) h = 66;
            c = 90 + (rnd() * 2 - 1) * Math.max(0, 84 - h);
            // a curva não pode ser mais fechada do que o avião consegue acompanhar
            const prev = pts[pts.length - 1][1];
            c = clamp(c, prev - 36, prev + 36);
            c = clamp(c, 6 + h, VW - 6 - h);
        }
        pts.push([r, c, h]);
    }
    for (let r = 0; r < SEC_LEN; r++) {
        const i = Math.floor(r / STEP), a = pts[i], b = pts[Math.min(i + 1, pts.length - 1)];
        const t = (r - a[0]) / STEP, s = (1 - Math.cos(Math.PI * t)) / 2;
        cx[r] = a[1] + (b[1] - a[1]) * s; hw[r] = a[2] + (b[2] - a[2]) * s;
        for (const o of islands) if (r > o.s && r < o.e) { const u = (r - o.s) / (o.e - o.s); ih[r] = Math.max(0, (hw[r] - 34) * Math.sin(Math.PI * u)); }
    }
    // alvos
    const sec = { k, cx, hw, ih, islands, targets: [] };
    let lastFuel = 0;
    for (let r = 190; r < SEC_LEN - 260; r += 58 + Math.floor(rnd() * 70)) {
        let type;
        const w = rnd();
        if (r - lastFuel > 360) type = 'fuel';
        else if (k >= 1 && w < 0.12) type = 'jet';
        else if (w < 0.36) type = 'fuel';
        else if (w < 0.70) type = 'boat';
        else type = 'heli';
        if (type === 'fuel') lastFuel = r;
        const x = waterX(sec, r, rnd);
        const t = { type, row: r, x, x0: x, vx: 0, moving: false, alive: true };
        if (type === 'boat') { t.moving = rnd() < 0.35 + 0.08 * k; t.vx = (rnd() < 0.5 ? -1 : 1) * Math.min(60, 26 + 5 * k); }
        if (type === 'heli') t.vx = (rnd() < 0.5 ? -1 : 1) * Math.min(55, 26 + 4 * k);
        if (type === 'jet') { const d = rnd() < 0.5 ? -1 : 1; t.vx = d * Math.min(150, 105 + 8 * k); t.x = d > 0 ? -20 : VW + 20; t.x0 = t.x; }
        sec.targets.push(t);
    }
    return sec;
}
/** Um ponto na água na linha r do trecho (num dos canais, se houver ilha). */
function waterX(sec, r, rnd) {
    const c = sec.cx[r], h = sec.hw[r], i = sec.ih[r];
    if (i > 2) { const side = rnd() < 0.5 ? -1 : 1, ch = (h - i) / 2; return c + side * (i + ch) + (rnd() * 2 - 1) * Math.max(0, ch - 12); }
    // longe da margem também nas linhas vizinhas (a margem muda de uma linha para outra)
    let m = h; for (let dr = -12; dr <= 12; dr += 4) { const rr = Math.max(0, Math.min(SEC_LEN - 1, r + dr)); m = Math.min(m, sec.hw[rr] - Math.abs(sec.cx[rr] - c)); }
    return c + (rnd() * 2 - 1) * Math.max(0, m - 14);
}

export class Game {
    constructor(seed = Date.now()) {
        this.seed = seed >>> 0;
        this.sections = new Map();
        this.score = 0; this.lives = 4; this.nextLife = EXTRA_LIFE_EVERY;
        this.kills = 0; this.dams = 0; this.refuels = 0; this.played = 0;
        this.checkpoint = 0;           // trecho onde o avião renasce
        this.damHp = new Map(); this.damBroken = new Set();
        this.events = [];
        this.respawn();
    }
    sec(k) { let s = this.sections.get(k); if (!s) { s = makeSection(k, this.seed); this.sections.set(k, s); if (this.sections.size > 6) for (const key of this.sections.keys()) if (key < k - 2) this.sections.delete(key); } return s; }
    /** A posição (distância rio acima) é água? */
    water(d, x) {
        if (d < 0) return x > 52 && x < 128;
        const k = Math.floor(d / SEC_LEN), r = Math.floor(d - k * SEC_LEN), s = this.sec(k);
        if (r >= DAM_ROW0 && r < DAM_ROW1) { if (!this.damBroken.has(k)) return false; return Math.abs(x - 90) < 36; }
        const dx = Math.abs(x - s.cx[r]);
        return dx < s.hw[r] && dx >= s.ih[r];
    }
    get planeD() { return this.cam + PLANE_OFF; }
    get section() { return Math.floor(this.planeD / SEC_LEN) + 1; }

    respawn() {
        const k = this.checkpoint;
        this.cam = k * SEC_LEN + 10 - PLANE_OFF + 30;
        this.plane = { x: 90, bank: 0, speed: SPEED.base, fuel: 100, cool: 0, inv: 0, refueling: false };
        this.bullets = []; this.booms = [];
        this.targets = []; this.spawned = new Set();
        for (const key of [...this.damBroken]) if (key >= k) this.damBroken.delete(key);
        this.damHp.clear();
        this.state = 'ready'; this.stateT = 1.6; this.lowWarned = false;
        this.events.push({ type: 'ready' });
    }

    /** input: {left, right, up, down, fire} */
    update(dt, input = {}) {
        const ev = this.events, p = this.plane;
        for (const b of this.booms) b.t += dt;
        this.booms = this.booms.filter((b) => b.t < 1.2);
        if (this.state === 'ready') { this.stateT -= dt; if (this.stateT <= 0) { this.state = 'play'; ev.push({ type: 'go' }); } return; }
        if (this.state === 'over') return;
        if (this.state === 'dead') {
            this.stateT -= dt;
            if (this.stateT <= 0) { this.lives--; if (this.lives <= 0) { this.state = 'over'; ev.push({ type: 'over' }); } else this.respawn(); }
            return;
        }
        this.played += dt;
        // velocidade e direção
        const want = input.up ? SPEED.fast : input.down ? SPEED.slow : SPEED.base;
        p.speed += (want - p.speed) * Math.min(1, dt * 3);
        const mv = (input.right ? 1 : 0) - (input.left ? 1 : 0);
        p.x = clamp(p.x + mv * 78 * dt, 4, VW - 4);
        p.bank += (mv - p.bank) * Math.min(1, dt * 10);
        const prevSec = this.section;
        this.cam += p.speed * dt;
        if (this.section > prevSec) ev.push({ type: 'section', n: this.section });
        // seções e alvos à frente
        const k0 = Math.floor(this.cam / SEC_LEN);
        for (let k = k0; k <= Math.floor((this.cam + PLAY_H + 80) / SEC_LEN); k++) if (!this.spawned.has(k) && k >= this.checkpoint) {
            this.spawned.add(k);
            for (const t of this.sec(k).targets) this.targets.push({ ...t, d: k * SEC_LEN + t.row });
        }
        // combustível
        p.fuel -= FUEL_BURN * dt;
        // tiros
        p.cool -= dt;
        if (input.fire && p.cool <= 0) { p.cool = 0.2; this.bullets.push({ x: p.x, d: this.planeD + 9 }); ev.push({ type: 'shot' }); }
        for (const b of this.bullets) b.d += 250 * dt;
        this.bullets = this.bullets.filter((b) => b.d < this.cam + PLAY_H + 10 && !b.dead);
        // alvos
        const pd = this.planeD;
        for (const t of this.targets) {
            if (!t.alive) continue;
            const onScreen = t.d < this.cam + PLAY_H + 20 && t.d > this.cam - 30;
            if (!onScreen) continue;
            if (t.type === 'boat' && t.moving && t.d - pd < 160) {
                const nx = t.x + t.vx * dt;
                if (!this.water(t.d, nx + Math.sign(t.vx) * 10)) t.vx = -t.vx; else t.x = nx;
            } else if (t.type === 'heli') {
                t.x += t.vx * dt; if (Math.abs(t.x - t.x0) > 28) { t.x = t.x0 + Math.sign(t.x - t.x0) * 28; t.vx = -t.vx; }
            } else if (t.type === 'jet' && t.d - this.cam < PLAY_H - 10) {
                t.x += t.vx * dt; if (t.x < -30 || t.x > VW + 30) t.alive = false;
            }
        }
        this.targets = this.targets.filter((t) => t.alive && t.d > this.cam - 40);
        // tiro acerta alvo ou comporta
        for (const b of this.bullets) {
            for (const t of this.targets) {
                if (!t.alive) continue;
                const [hw, hh] = BOX[t.type];
                if (Math.abs(b.x - t.x) < hw + 1 && Math.abs(b.d - t.d) < hh + 3) {
                    t.alive = false; b.dead = true; this.addScore(POINTS[t.type]);
                    if (t.type !== 'fuel') this.kills++;
                    this.booms.push({ x: t.x, d: t.d, t: 0, big: t.type === 'fuel' });
                    ev.push({ type: 'boom', what: t.type, x: t.x, d: t.d, points: POINTS[t.type] });
                    break;
                }
            }
            if (b.dead) continue;
            const k = Math.floor(b.d / SEC_LEN), r = b.d - k * SEC_LEN;
            if (r >= DAM_ROW0 - 2 && r < DAM_ROW1 && !this.damBroken.has(k) && Math.abs(b.x - 90) < 40) {
                b.dead = true;
                const hp = (this.damHp.get(k) ?? 3) - 1; this.damHp.set(k, hp);
                ev.push({ type: 'damhit' });
                if (hp <= 0) {
                    this.damBroken.add(k); this.addScore(POINTS.dam); this.dams++;
                    this.checkpoint = Math.max(this.checkpoint, k + 1);
                    this.booms.push({ x: 90, d: k * SEC_LEN + (DAM_ROW0 + DAM_ROW1) / 2, t: 0, big: true });
                    ev.push({ type: 'dam', points: POINTS.dam, n: k + 2 });
                }
            }
        }
        this.bullets = this.bullets.filter((b) => !b.dead);
        // reabastecer e bater
        p.refueling = false;
        for (const t of this.targets) {
            if (!t.alive) continue;
            const [hw, hh] = BOX[t.type];
            if (Math.abs(t.x - p.x) < hw + (t.type === 'fuel' ? 7 : 6) && Math.abs(t.d - pd) < hh + 6) {
                if (t.type === 'fuel') { p.refueling = true; continue; }
                return this.crash('alvo');
            }
        }
        if (p.refueling) { if (p.fuel < 99.5) { if (!this.wasRefueling) this.refuels++; } p.fuel = Math.min(100, p.fuel + FUEL_FILL * dt); }
        this.wasRefueling = p.refueling;
        if (p.fuel < 22 && !this.lowWarned) { this.lowWarned = true; ev.push({ type: 'lowfuel' }); }
        if (p.fuel > 40) this.lowWarned = false;
        if (p.fuel <= 0) { p.fuel = 0; return this.crash('combustivel'); }
        // margem, ilha ou barragem
        for (const [ox, od] of HIT_POINTS) if (!this.water(pd + od, p.x + ox * (1 - Math.abs(p.bank) * 0.3))) return this.crash('margem');
    }

    crash(why) {
        this.state = 'dead'; this.stateT = 2.2; this.crashWhy = why;
        this.booms.push({ x: this.plane.x, d: this.planeD, t: 0, big: true });
        this.events.push({ type: 'crash', why });
    }
    addScore(n) {
        this.score += n;
        while (this.score >= this.nextLife) { this.lives = Math.min(this.lives + 1, 8); this.nextLife += EXTRA_LIFE_EVERY; this.events.push({ type: 'life' }); }
    }
    /** Linha da tela (y) de uma posição do rio. */
    screenY(d) { return PLAY_H - (d - this.cam); }
}
// meia-largura e meia-altura de cada alvo (para tiros e batidas)
export const BOX = { boat: [9, 4], heli: [8, 3], jet: [8, 4], fuel: [7, 10] };
// pontos do avião que precisam estar sobre a água: bico, pontas das asas, cauda, flutuadores
const HIT_POINTS = [[0, 8], [-9, 3], [9, 3], [0, -8], [-5, -4], [5, -4]];
