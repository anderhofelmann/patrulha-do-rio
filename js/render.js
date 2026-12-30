// Patrulha do Rio — desenha um quadro do jogo (180 x 240 pixels).
// Copyright (C) 2026 Anderson Höfelmann — GPL-3.0-or-later
import { VW, PLAY_H, SEC_LEN, PLANE_Y, DAM_ROW0, DAM_ROW1, mulberry32 } from './game.js';
import { C, SPR, buildSprites, buildSectionArt, drawC, text } from './art.js';

export const VH = 240;

export class Renderer {
    constructor(ctx) {
        this.ctx = ctx; ctx.imageSmoothingEnabled = false;
        buildSprites();
        this.art = new Map(); this.t = 0; this.popups = []; this.shake = 0; this.flash = 0;
    }
    sectionArt(g, k) {
        let a = this.art.get(k);
        if (!a) { a = buildSectionArt(g.sec(k)); this.art.set(k, a); for (const key of this.art.keys()) if (key < k - 2 || key > k + 3) this.art.delete(key); }
        return a;
    }
    event(e, g) {
        if (e.type === 'boom') { this.popups.push({ txt: '+' + e.points, x: e.x, d: e.d, t: 0, c: C.yellow }); this.shake = Math.max(this.shake, 0.12); }
        if (e.type === 'dam') { this.popups.push({ txt: '+500', x: 90, d: g.planeD + 60, t: 0, c: C.green }); this.shake = 0.4; this.flash = 0.15; }
        if (e.type === 'crash') { this.shake = 0.5; this.flash = 0.2; }
        if (e.type === 'life') this.popups.push({ txt: 'VIDA EXTRA!', x: 90, d: g.planeD + 30, t: 0, c: C.cyan });
    }

    frame(g, dt) {
        const x = this.ctx; this.t += dt;
        if (this.shake > 0) this.shake -= dt;
        if (this.flash > 0) this.flash -= dt;
        const sh = this.shake > 0 ? Math.round(Math.sin(this.t * 80) * 2) : 0;
        const cam = Math.floor(g.cam);
        x.fillStyle = C.out; x.fillRect(0, 0, VW, VH);
        x.save(); x.translate(sh, 0);
        x.beginPath(); x.rect(-4, 0, VW + 8, PLAY_H); x.clip();
        // trechos visíveis
        const k0 = Math.max(0, Math.floor((cam - 2) / SEC_LEN)), k1 = Math.floor((cam + PLAY_H) / SEC_LEN);
        if (cam < 0) { x.fillStyle = C.j1; x.fillRect(0, 0, VW, PLAY_H); }
        for (let k = k0; k <= k1; k++) {
            const top = (k + 1) * SEC_LEN - 1;          // d da linha de cima do desenho
            x.drawImage(this.sectionArt(g, k), 0, Math.round(PLAY_H - (top - cam)) - 1);
            this.gate(g, k, cam);
        }
        // brilho na água
        x.fillStyle = 'rgba(255,255,255,0.55)';
        const rnd = mulberry32(Math.floor(this.t * 4));
        for (let i = 0; i < 6; i++) { const px = Math.floor(rnd() * VW), py = Math.floor(rnd() * PLAY_H), d = cam + PLAY_H - py; if (g.water(d, px)) x.fillRect(px, py, 2, 1); }
        // alvos
        for (const t of g.targets) {
            if (!t.alive) continue;
            const y = g.screenY(t.d); if (y < -20 || y > PLAY_H + 20) continue;
            if (t.type === 'boat') {
                const f = t.vx < 0;
                if (t.moving && Math.abs(t.d - g.planeD) < 160) { x.fillStyle = C.foam; for (let i = 2; i < 12; i += 2) { const wx = t.x + (f ? 1 : -1) * (9 + i); x.fillRect(Math.round(wx), Math.round(y - 3 - i / 4), 1, 1); x.fillRect(Math.round(wx), Math.round(y + 3 + i / 4), 1, 1); } }
                drawC(x, (t.row % 2) ? SPR.boat : SPR.boat2, t.x, y, f);
            } else if (t.type === 'heli') {
                const f = t.vx < 0;
                drawC(x, SPR.heliShadow, t.x + 6, y + 11, f);
                drawC(x, SPR.heli, t.x, y, f);
                drawC(x, Math.floor(this.t * 24) % 2 ? SPR.rotor1 : SPR.rotor2, t.x - (f ? -2 : 2), y - 5);
            } else if (t.type === 'fuel') {
                drawC(x, SPR.fuel, t.x, y);
                if (Math.floor(this.t * 3) % 2) { x.fillStyle = C.foam; x.fillRect(Math.round(t.x - 9), Math.round(y - 6), 1, 1); x.fillRect(Math.round(t.x + 8), Math.round(y + 4), 1, 1); }
            } else if (t.type === 'jet') drawC(x, SPR.jet, t.x, y, t.vx < 0);
        }
        // tiros
        for (const b of g.bullets) { const y = g.screenY(b.d); x.fillStyle = '#ffe066'; x.fillRect(Math.round(b.x) - 1, Math.round(y) - 3, 2, 5); x.fillStyle = C.white; x.fillRect(Math.round(b.x) - 1, Math.round(y) - 3, 2, 1); }
        // avião
        const p = g.plane;
        if (g.state !== 'dead' && g.state !== 'over') {
            const spr = Math.abs(p.bank) > 0.4 ? SPR.planeL : SPR.plane, flip = p.bank > 0.4;
            drawC(x, SPR.planeShadow, p.x + 7, PLANE_Y + 9, flip);
            drawC(x, spr, p.x, PLANE_Y, flip);
            // hélice girando
            x.fillStyle = Math.floor(this.t * 30) % 2 ? '#d7dbe4' : C.out; x.fillRect(Math.round(p.x) - 3, PLANE_Y - 10, 6, 1);
            if (p.refueling) { x.fillStyle = C.green; for (let i = 0; i < 3; i++) if (Math.floor(this.t * 8 + i) % 3 === 0) x.fillRect(Math.round(p.x) - 1, PLANE_Y + 10 + i * 3, 2, 2); }
        }
        // explosões
        for (const b of g.booms) this.boom(b, g.screenY(b.d));
        for (const pp of this.popups) { pp.t += dt; text(x, pp.txt, pp.x, g.screenY(pp.d) - pp.t * 16, pp.c, 1, 'center', C.out); }
        this.popups = this.popups.filter((pp) => pp.t < 1);
        x.restore();
        if (this.flash > 0) { x.fillStyle = 'rgba(255,240,200,' + (this.flash * 3).toFixed(2) + ')'; x.fillRect(0, 0, VW, PLAY_H); }
        this.hud(g);
        this.messages(g);
    }

    gate(g, k, cam) {
        if (g.damBroken.has(k)) {   // destroços
            const y = Math.round(PLAY_H - (k * SEC_LEN + DAM_ROW1 - 1 - cam));
            const x = this.ctx; x.fillStyle = '#4a5060';
            for (const gx of [54, 60, 118, 122]) x.fillRect(gx, y + 2, 4, 3);
            x.fillStyle = C.foam; for (let i = 0; i < 18; i++) x.fillRect(56 + ((i * 37 + Math.floor(this.t * 20)) % 68), y + ((i * 13) % 14), 1, 1);
            return;
        }
        const x = this.ctx, y = Math.round(PLAY_H - (k * SEC_LEN + DAM_ROW1 - 1 - cam)), h = DAM_ROW1 - DAM_ROW0;
        if (y > PLAY_H + 4 || y + h < -4) return;
        const hp = g.damHp.get(k) ?? 3;
        x.fillStyle = C.out; x.fillRect(54, y, 72, h);
        x.fillStyle = '#3a3f52'; x.fillRect(55, y + 2, 70, h - 3);
        x.fillStyle = '#2b2f3d'; for (let s = 0; s < 70; s += 5) x.fillRect(56 + s, y + 2, 2, h - 3);
        for (let s = 0; s < 72; s += 4) { x.fillStyle = (s / 4) % 2 ? C.white : C.red; x.fillRect(54 + s, y, 4, 2); }
        // rachaduras conforme leva tiros
        x.fillStyle = C.orange;
        if (hp <= 2) { x.fillRect(80, y + 4, 1, 6); x.fillRect(81, y + 6, 2, 1); }
        if (hp <= 1) { x.fillRect(97, y + 3, 1, 8); x.fillRect(95, y + 8, 2, 1); x.fillRect(70, y + 5, 3, 1); }
        // luz piscando: atire aqui
        if (Math.floor(this.t * 3) % 2) { x.fillStyle = C.yellow; x.fillRect(89, y + 6, 2, 2); }
    }

    boom(b, y) {
        const x = this.ctx, r = mulberry32(Math.floor(b.x * 7 + b.d));
        const n = b.big ? 26 : 14, R = (b.big ? 18 : 10) * Math.min(1, b.t * 4);
        for (let i = 0; i < n; i++) {
            const a = r() * 6.28, d = r() * R, px = b.x + Math.cos(a) * d, py = y + Math.sin(a) * d * 0.8;
            const life = b.t / 1.2;
            x.fillStyle = life < 0.25 ? (d < R * 0.4 ? '#fff6c8' : C.yellow) : life < 0.55 ? (d < R * 0.5 ? C.yellow : C.orange) : life < 0.8 ? C.red : '#4a5060';
            const s = life < 0.6 ? 2 : 1;
            x.fillRect(Math.round(px), Math.round(py), s, s);
        }
    }

    hud(g) {
        const x = this.ctx, y0 = PLAY_H;
        x.fillStyle = '#0b0d14'; x.fillRect(0, y0, VW, 20); x.fillStyle = '#3b4262'; x.fillRect(0, y0, VW, 1);
        text(x, 'PONTOS', 3, y0 + 4, C.gray); text(x, String(g.score).padStart(6, '0'), 3, y0 + 11, C.yellow);
        // combustível
        const fx = 50, fw = 70, f = g.plane.fuel / 100;
        text(x, 'E', fx - 6, y0 + 8, C.red); text(x, 'F', fx + fw + 3, y0 + 8, C.green);
        x.fillStyle = C.out; x.fillRect(fx, y0 + 5, fw, 10); x.fillStyle = '#1b2038'; x.fillRect(fx + 1, y0 + 6, fw - 2, 8);
        const low = f < 0.22, blink = low && Math.floor(this.t * 5) % 2;
        for (let i = 0; i < fw - 2; i += 2) {
            if (i / (fw - 2) > f) break;
            x.fillStyle = blink ? '#5a1a14' : i < 14 ? C.red : i < 30 ? C.yellow : C.green;
            x.fillRect(fx + 1 + i, y0 + 7, 1, 6);
        }
        x.fillStyle = C.white; x.fillRect(fx + fw / 2, y0 + 4, 1, 12);
        // vidas e trecho
        for (let i = 0; i < Math.min(g.lives - (g.state === 'dead' ? 0 : 1), 5); i++) x.drawImage(SPR.life.c, VW - 11 - i * 9, y0 + 11);
        text(x, 'TRECHO ' + g.section, VW - 3, y0 + 4, C.cyan, 1, 'right');
    }

    messages(g) {
        const x = this.ctx;
        const big = (s, c, y = 90, sc = 2) => { const w = s.length * 4 * sc + 10; x.fillStyle = 'rgba(11,13,20,0.82)'; x.fillRect(VW / 2 - w / 2, y - 6, w, 5 * sc + 12); text(x, s, VW / 2, y, c, sc, 'center', C.out); };
        if (g.state === 'ready') { big('TRECHO ' + g.section, C.cyan, 80); text(x, 'DESTRUA A COMPORTA DA BARRAGEM', VW / 2, 104, C.white, 1, 'center', C.out); }
        if (g.state === 'dead') {
            const why = { margem: 'BATEU NA MARGEM!', alvo: 'ABATIDO!', combustivel: 'ACABOU O COMBUSTIVEL!' }[g.crashWhy] || 'CAIU!';
            big(why, C.red, 90, why.length > 12 ? 1 : 2);
        }
        if (g.state === 'over') big('FIM DE JOGO', C.red, 90);
        if (g.state === 'play' && g.plane.fuel < 22 && Math.floor(this.t * 3) % 2) text(x, 'COMBUSTIVEL!', VW / 2, PLAY_H - 12, C.red, 1, 'center', C.out);
    }
}
