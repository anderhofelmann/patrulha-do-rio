// Testes das regras da Patrulha do Rio (rode com: node tests/game_test.mjs)
import { Game, makeSection, SEC_LEN, FUEL_BURN, POINTS, VW, SPEED } from '../js/game.js';

let fails = 0;
const ok = (cond, msg) => { console.log((cond ? '  ok   ' : '  FALHA ') + msg); if (!cond) fails++; };
const DT = 1 / 120;
const run = (g, secs, inp = {}) => { for (let t = 0; t < secs && g.state !== 'over'; t += DT) g.update(DT, typeof inp === 'function' ? inp(g) : inp); };
const flying = (seed = 1) => { const g = new Game(seed); run(g, 1.7); g.targets = []; g.spawned = new Set([0, 1, 2, 3, 4, 5]); return g; };
const center = (g) => { const p = g.plane, d = g.planeD + 30, k = Math.floor(d / SEC_LEN), r = Math.floor(d - k * SEC_LEN), s = g.sec(k); let tx = s.cx[r]; if (s.ih[r] > 2) tx += (p.x < s.cx[r] ? -1 : 1) * (s.ih[r] + (s.hw[r] - s.ih[r]) / 2); return { left: tx < p.x - 1.5, right: tx > p.x + 1.5 }; };

console.log('O rio');
{
    let okW = true, okJoin = true, okBends = true, okIsl = true;
    for (let k = 0; k < 12; k++) {
        const s = makeSection(k, 77);
        for (let r = 0; r < SEC_LEN; r++) {
            if (s.hw[r] < 15.5 || s.cx[r] - s.hw[r] < 4 || s.cx[r] + s.hw[r] > VW - 4) okW = false;
            if (s.ih[r] > 0 && s.hw[r] - s.ih[r] < 33.9) okIsl = false;
            // na velocidade normal (56 linhas por segundo) o avião desvia até 78 pixels por segundo
            if (r > 0 && Math.abs(s.cx[r] - s.cx[r - 1]) * SPEED.base > 78 * 0.8) okBends = false;
        }
        if (Math.abs(s.cx[0] - 90) > 0.1 || Math.abs(s.cx[SEC_LEN - 1] - 90) > 2) okJoin = false;
    }
    ok(okW, 'o rio nunca fica estreito demais nem sai da tela');
    ok(okIsl, 'os canais ao lado das ilhas têm sempre largura para passar');
    ok(okBends, 'na velocidade normal, o avião acompanha qualquer curva com folga');
    ok(okJoin, 'os trechos se emendam no meio da tela (onde fica a barragem)');
    const a = makeSection(3, 5), b = makeSection(3, 5);
    ok(a.cx.every((v, i) => v === b.cx[i]) && a.targets.length === b.targets.length, 'o mesmo trecho é sempre igual (para recomeçar do ponto de retorno)');
    const s0 = makeSection(0, 5), s8 = makeSection(8, 5);
    const avg = (s) => s.hw.reduce((x, y) => x + y, 0) / SEC_LEN;
    ok(avg(s8) < avg(s0), `trechos mais adiante são mais estreitos (largura média ${avg(s0).toFixed(0)} → ${avg(s8).toFixed(0)})`);
    let gap = 0; for (const k of [0, 1, 2, 5]) { let last = 0; for (const t of makeSection(k, 9).targets) if (t.type === 'fuel') { gap = Math.max(gap, t.row - last); last = t.row; } }
    ok(gap <= 500, `sempre há balsa-posto a cada pouco (maior intervalo: ${gap})`);
}

console.log('Voo e batidas');
{
    const g = flying(); run(g, 6, center);
    ok(g.state === 'play', 'seguindo o meio do rio, o avião voa sem bater');
    const h = flying(); for (let t = 0; t < 8 && h.state === 'play'; t += DT) h.update(DT, { left: true });
    ok(h.state === 'dead' && h.crashWhy === 'margem', 'virar sempre para um lado bate na margem');
    const d0 = flying(); const c0 = d0.cam; run(d0, 1, { ...center(d0), up: true }); const fast = d0.cam - c0;
    const d1 = flying(); const c1 = d1.cam; run(d1, 1, { ...center(d1), down: true }); const slow = d1.cam - c1;
    ok(fast > slow * 1.8, `acelerar e frear mudam a velocidade (${slow.toFixed(0)} → ${fast.toFixed(0)} por segundo)`);
}

console.log('Combustível');
{
    const g = flying(); g.plane.fuel = 10; run(g, 4, center);
    ok(g.state === 'dead' && g.crashWhy === 'combustivel', 'sem combustível o avião cai');
    const h = flying(); const f0 = h.plane.fuel; run(h, 2, center);
    ok(Math.abs(f0 - h.plane.fuel - 2 * FUEL_BURN) < 0.3, 'o combustível cai sempre');
    const r = flying(); r.plane.fuel = 30;
    r.targets.push({ type: 'fuel', x: r.plane.x, d: r.planeD + 10, alive: true, row: 0, vx: 0 });
    run(r, 0.4, {});
    ok(r.plane.fuel > 33 && r.refuels === 1, 'passar por cima da balsa-posto enche o tanque');
}

console.log('Tiros e pontos');
{
    const g = flying();
    g.targets.push({ type: 'boat', x: g.plane.x, d: g.planeD + 70, alive: true, row: 0, vx: 0, moving: false });
    run(g, 0.6, { fire: true });
    ok(g.score === POINTS.boat && g.kills === 1, 'tiro derruba a lancha: +30');
    const h = flying();
    h.targets.push({ type: 'fuel', x: h.plane.x, d: h.planeD + 70, alive: true, row: 0, vx: 0 });
    run(h, 0.6, { fire: true });
    ok(h.score === POINTS.fuel && h.kills === 0, 'atirar na balsa-posto dá +80 (e o posto some)');
    const j = flying();
    j.targets.push({ type: 'heli', x: j.plane.x, x0: j.plane.x, d: j.planeD + 14, alive: true, row: 0, vx: 0 });
    run(j, 0.3, {});
    ok(j.state === 'dead' && j.crashWhy === 'alvo', 'bater num helicóptero derruba o avião');
}

console.log('Barragem');
{
    const g = flying(); g.cam = SEC_LEN - 34 - 120; g.plane.x = 90;
    run(g, 2.2, { fire: true });
    ok(g.damBroken.has(0) && g.dams === 1 && g.score >= POINTS.dam, 'três tiros destroem a comporta: +500');
    ok(g.checkpoint === 1, 'a barragem destruída vira o ponto de retorno');
    run(g, 2, {}); ok(g.state === 'play' && g.section === 2, 'passa pela comporta e entra no trecho 2');
    const h = flying(); h.cam = SEC_LEN - 34 - 60; h.plane.x = 90; run(h, 2, {});
    ok(h.state === 'dead', 'sem destruir a comporta, o avião bate na barragem');
    run(h, 2.5, {});
    ok(h.lives === 3 && (h.state === 'ready' || h.state === 'play') && h.planeD < 260, 'cair tira uma vida e volta ao ponto de retorno');
}
{
    const g = flying(); g.checkpoint = 2; g.plane.fuel = 1; run(g, 1, center); run(g, 2.5, {});
    ok(g.section === 3 && g.plane.fuel === 100, 'depois de cair, recomeça do começo do trecho guardado, com o tanque cheio');
}

console.log('Vidas');
{
    const g = flying(); g.addScore(10000); ok(g.lives === 5, 'a cada 10.000 pontos, um avião extra');
    const h = flying(); h.lives = 1; h.plane.fuel = 0.5; run(h, 4, center);
    ok(h.state === 'over', 'sem aviões, fim de jogo');
}

console.log(fails ? `\n${fails} TESTE(S) FALHARAM` : '\nTodos os testes passaram.');
process.exit(fails ? 1 : 0);
