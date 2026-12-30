// Patrulha do Rio — arte em pixel art: fonte 3x5, avião, alvos e o desenho de cada trecho do rio.
// Tudo é desenhado no código, pixel a pixel (sem imagens externas).
// Copyright (C) 2026 Anderson Höfelmann — GPL-3.0-or-later
import { VW, SEC_LEN, DAM_ROW0, DAM_ROW1, mulberry32 } from './game.js';

export const C = {
    out: '#10141c', j1: '#1f5a2e', j2: '#2a7a3c', j3: '#3c9a4a', j4: '#174523', sand: '#d9b874', sand2: '#b8954f',
    w1: '#1d5a86', w2: '#2c74a6', w3: '#5aa6d6', foam: '#cfeaff', shadow: '#16496e',
    yellow: '#ffd23f', orange: '#ff9a2b', red: '#ff4b3e', green: '#39d98a', cyan: '#8fd8ff', white: '#ffffff', gray: '#a8b1c2',
};
export function canvas(w, h) {
    if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
    const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
}

// ── fonte 3x5 (letras sem acento, como nos fliperamas antigos) ──
const FONT = {
    A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100',
    G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111',
    M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100', Q: '010101101110011', R: '110101110101101',
    S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101',
    Y: '101101010010010', Z: '111001010100111',
    0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110', 4: '101101111001001', 5: '111100110001110',
    6: '011100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001110',
    ':': '000010000010000', '.': '000000000000010', '!': '010010010000010', '-': '000000111000000', '/': '001001010100100', '?': '110001010000010',
    "'": '010010000000000', '+': '000010111010000', 'x': '000101010101000', 'o': '000010101010000', ',': '000000000010100', '%': '101001010100101',
    '<': '001010100010001', '>': '100010001010100', '$': '011110010011110', '*': '000101010101000', ' ': '000000000000000',
};
const strip = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export function textWidth(s, scale = 1) { return strip(String(s)).length * 4 * scale - scale; }
/** Escreve um texto com a fonte de pixel. align: 'left' | 'center' | 'right'. shadow: cor da sombra (opcional). */
export function text(ctx, s, x, y, color, scale = 1, align = 'left', shadow = null) {
    s = strip(String(s)).toUpperCase().replace(/O(?=\s?ANDAR)/g, 'o');
    const w = textWidth(s, scale);
    let x0 = Math.round(align === 'center' ? x - w / 2 : align === 'right' ? x - w : x);
    y = Math.round(y);
    for (const pass of shadow ? [shadow, color] : [color]) {
        const off = pass === shadow && shadow ? scale : 0;
        ctx.fillStyle = pass;
        let cx = x0;
        for (const ch of s) {
            const g = FONT[ch] || FONT[ch.toUpperCase()] || FONT['?'];
            for (let i = 0; i < 15; i++) if (g[i] === '1') ctx.fillRect(cx + (i % 3) * scale + off, y + Math.floor(i / 3) * scale + off, scale, scale);
            cx += 4 * scale;
        }
    }
}


function sprite(rows, pal) {
    const h = rows.length, w = Math.max(...rows.map((r) => r.length));
    const c = canvas(w, h), x = c.getContext('2d');
    rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const col = pal[r[i]]; if (col) { x.fillStyle = col; x.fillRect(i, j, 1, 1); } } });
    return { c, w, h, flip: flipOf(c, w, h) };
}
function flipOf(src, w, h) { const c = canvas(w, h), x = c.getContext('2d'); x.translate(w, 0); x.scale(-1, 1); x.drawImage(src, 0, 0); return c; }
/** Desenha um sprite com os pés em (x, yFeet), virado para a direita (dir 1) ou esquerda (-1). */
export function draw(ctx, s, x, yFeet, dir = 1) { ctx.drawImage(dir < 0 ? s.flip : s.c, Math.round(x - s.w / 2), Math.round(yFeet - s.h)); }

/** Desenha um sprite centrado em (x, y). */
export function drawC(ctx, s, x, y, flip = false) { ctx.drawImage(flip ? s.flip : s.c, Math.round(x - s.w / 2), Math.round(y - s.h / 2)); }

export const SPR = {};
const PLANE = [
    '.........OO.........',
    '........OyyO........',
    '........OyyO........',
    '.......OyGGyO.......',
    '.......OyGGyO.......',
    'OOOOOOOOyyyyOOOOOOOO',
    'ORwwwwwwyyyywwwwwwBO',
    'OOOOOOOOyyyyOOOOOOOO',
    '.......OyyyyO.......',
    '....OO..OyyO..OO....',
    '...OppO.OyyO.OppO...',
    '...OppO..OO..OppO...',
    '...OppO.OyyO.OppO...',
    '...OppO.OyyO.OppO...',
    '...OOOO.OyyO.OOOO...',
    '......OOOyyOOO......',
    '......OwwwwwwO......',
    '......OOOOOOOO......'];
const PLANE_BANK = [   // asas inclinadas (curva para a esquerda; espelhado para a direita)
    '.........OO.........',
    '........OyyO........',
    '........OyyO........',
    '.......OyGGyO.......',
    '.......OyGGyO.......',
    '..OOOOOOyyyyOOOOOOOO',
    '..ORwwwwyyyywwwwwwBO',
    '..OOOOOOyyyyOOOOOOOO',
    '.......OyyyyO.......',
    '.....OO.OyyO..OO....',
    '....OpO.OyyO.OppO...',
    '....OpO..OO..OppO...',
    '....OpO.OyyO.OppO...',
    '....OpO.OyyO.OppO...',
    '....OOO.OyyO.OOOO...',
    '......OOOyyOOO......',
    '......OwwwwwO.......',
    '......OOOOOOO.......'];
const PLANE_PAL = { O: C.out, y: '#ffb020', w: C.white, p: '#d7dbe4', G: C.cyan, R: C.red, B: C.green };
export function buildSprites() {
    SPR.plane = sprite(PLANE, PLANE_PAL);
    SPR.planeL = sprite(PLANE_BANK, PLANE_PAL);
    SPR.planeShadow = sprite(PLANE.map((r) => r.replace(/[^.]/g, 's')), { s: 'rgba(10,40,70,0.45)' });
    const boat = ['......OOOOOOOOO....', '....OOrrrrrrrrrOO..', '..OOrrrrOOOrrrrrrO.', 'OOrrrrrOwwwOrrrrrrO', 'OOrrrrrOwwwOrrrrrrO', '..OOrrrrOOOrrrrrrO.', '....OOrrrrrrrrrOO..', '......OOOOOOOOO....'];
    SPR.boat = sprite(boat, { O: C.out, r: '#e2e8f0', w: '#39c8ff' });
    SPR.boat2 = sprite(boat, { O: C.out, r: '#f4b860', w: '#39c8ff' });
    const heli = ['...OOOOOOOOOO....', '..OgggggGGGgOOOOOOOO', '.OggggggGGGggggggggO', '.OgggggggggggOOOOOOOO', '..OOOOOOOOOOOO..OWO.', '...O......O.....OOO.', '..OOOOOOOOOOOO......'];
    SPR.heli = sprite(heli, { O: C.out, g: '#4b5d2e', G: C.cyan, W: '#d7dbe4' });
    SPR.heliShadow = sprite(heli.map((r) => r.replace(/[^.]/g, 's')), { s: 'rgba(10,40,70,0.4)' });
    SPR.rotor1 = sprite(['WWWWWWWWWWWWWWWWWW'], { W: '#d7dbe4' });
    SPR.rotor2 = sprite(['....WWWWWWWWWW....'], { W: '#d7dbe4' });
    SPR.fuel = sprite(['OOOOOOOOOOOOOO', 'OwwrrwwrrwwrrO', 'OddddddddddddO', 'OdOOOOOOOOOOdO', 'OdOyyyyyyyyOdO', 'OdOyyhyyyyyOdO', 'OdOyyyyyyyyOdO', 'OdOyOOOOOOyOdO', 'OdOyyyyyyyyOdO', 'OdOyyyyyyyyOdO', 'OdOOOOOOOOOOdO', 'OddddddddddddO', 'OddOOOOOdddddO', 'OddOgggOdddddO', 'OddOgWgOdOOddO', 'OddOgggOdOOddO', 'OddOOOOOdddddO', 'OddddddddddddO', 'OwwrrwwrrwwrrO', 'OOOOOOOOOOOOOO'],
        { O: C.out, w: C.white, r: C.red, d: '#8a5a33', y: C.yellow, h: '#fff6c8', g: C.green, W: C.white });
    SPR.jet = sprite(['......OO........', '.....OrrO.......', 'OO..OrrrrO......', 'OrOOrrrrrrOOOOO.', 'OrrrrrrcrrrrrrrO', 'OrOOrrrrrrOOOOO.', 'OO..OrrrrO......', '.....OrrO.......', '......OO........'], { O: C.out, r: '#9aa1ad', c: C.cyan });
    SPR.life = sprite(['...OO...', '..OyyO..', 'OOOyyOOO', 'OwwyywwO', 'OOOyyOOO', '..OyyO..', '..OOOO..'], PLANE_PAL);
}

/** Desenha o trecho k do rio numa tela de 180 x SEC_LEN (linha 0 do trecho embaixo). */
export function buildSectionArt(sec) {
    const H = SEC_LEN, cv = canvas(VW, H), x = cv.getContext('2d');
    const img = x.createImageData(VW, H), D = img.data;
    const rnd = mulberry32(9001 + sec.k * 31);
    const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    const P = Object.fromEntries(Object.entries(C).map(([k, v]) => [k, rgb(v)]));
    const set = (px, py, c) => { if (px < 0 || px >= VW || py < 0 || py >= H) return; const i = (py * VW + px) * 4; D[i] = c[0]; D[i + 1] = c[1]; D[i + 2] = c[2]; D[i + 3] = 255; };
    const kind = new Uint8Array(VW * H);   // 0 mata, 1 água, 2 areia
    for (let r = 0; r < H; r++) {
        const y = H - 1 - r, c = sec.cx[r], h = sec.hw[r], ih = sec.ih[r];
        for (let px = 0; px < VW; px++) {
            const d = Math.abs(px - c);
            let k = 0;
            if (d < h && d >= ih) k = 1;
            else if ((d >= h && d < h + 2) || (ih > 0 && d < ih && d >= ih - 2)) k = 2;
            kind[y * VW + px] = k;
            set(px, y, k === 1 ? P.w1 : k === 2 ? ((px + r) % 3 === 0 ? P.sand2 : P.sand) : P.j1);
        }
    }
    // ondulações
    for (let n = 0; n < H * 1.2; n++) {
        const px = Math.floor(rnd() * VW), py = Math.floor(rnd() * H), len = 2 + Math.floor(rnd() * 3);
        let ok = true; for (let i = 0; i < len; i++) if (kind[py * VW + Math.min(VW - 1, px + i)] !== 1) ok = false;
        if (ok) for (let i = 0; i < len; i++) set(px + i, py, rnd() < 0.72 ? P.w2 : P.w3);
    }
    // copas das árvores
    for (let n = 0; n < H * 1.05; n++) {
        const cx = Math.floor(rnd() * VW), cy = Math.floor(rnd() * H), rr = 3 + Math.floor(rnd() * 3);
        for (let j = -rr; j <= rr; j++) for (let i = -rr; i <= rr; i++) {
            if (i * i + j * j > rr * rr) continue;
            const px = cx + i, py = cy + j; if (px < 0 || px >= VW || py < 0 || py >= H || kind[py * VW + px] !== 0) continue;
            set(px, py, i + j < -rr / 2 ? P.j3 : i + j > rr / 2 ? P.j4 : P.j2);
        }
    }
    x.putImageData(img, 0, 0);
    const rect = (a, b, w, h, c) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
    // pedras na beira, casas de palafita e canoas
    for (let r = 160; r < SEC_LEN - 200; r += 120 + Math.floor(rnd() * 160)) {
        const side = rnd() < 0.5 ? -1 : 1, c = sec.cx[r], h = sec.hw[r], y = H - 1 - r;
        const bx = Math.round(c + side * (h + 3));
        if (rnd() < 0.45 && (side < 0 ? bx > 28 : bx < VW - 28)) {
            const hx = side < 0 ? bx - 22 : bx + 2;
            rect(hx, y + 6, 20, 3, '#7a4a2a'); rect(hx, y + 9, 20, 1, C.out);
            rect(hx + 2, y - 2, 16, 8, '#c98a5a'); rect(hx + 2, y - 2, 16, 1, '#e2b07a'); rect(hx + 7, y, 3, 6, '#3a2414'); rect(hx + 12, y, 4, 3, C.cyan);
            for (let j = 0; j < 4; j++) rect(hx + j, y - 3 - j, 20 - 2 * j, 1, j % 2 ? '#c44c38' : '#a33b2b');
            const tx = side < 0 ? hx + 20 : hx - 8; rect(tx, y + 7, 8, 2, '#9a7340');
            const cnx = side < 0 ? bx + 2 : bx - 14;
            rect(cnx + 2, y + 11, 8, 1, C.out); rect(cnx, y + 12, 12, 1, C.out); rect(cnx + 2, y + 12, 8, 1, '#b9773e'); rect(cnx + 2, y + 13, 8, 1, C.out);
        } else {
            rect(bx - 2, y - 1, 5, 4, C.out); rect(bx - 1, y, 3, 2, '#6b7280'); rect(bx, y, 1, 1, '#9aa1ad');
        }
    }
    // barragem (a comporta do meio é desenhada à parte, pois pode estar quebrada)
    const y0 = H - DAM_ROW1, h = DAM_ROW1 - DAM_ROW0;
    rect(0, y0, VW, h, '#6b7280'); rect(0, y0, VW, 2, '#9aa1ad'); rect(0, y0 + h - 2, VW, 2, '#4a5060');
    for (let i = 0; i < VW; i += 6) rect(i, y0, 3, 1, '#c4cbd8');
    for (const gx of [16, 140]) { rect(gx, y0 + 3, 22, 8, C.out); rect(gx + 1, y0 + 4, 20, 6, '#3a3f52'); }
    rect(54, y0, 72, h, C.w1);
    // água espumando abaixo da barragem
    for (let j = 0; j < 8; j++) for (let i = 54; i < 126; i++) if ((i + j) % 3 === 0 && rnd() < 0.6) rect(i, y0 + h + j, 1, 1, C.foam);
    return cv;
}
