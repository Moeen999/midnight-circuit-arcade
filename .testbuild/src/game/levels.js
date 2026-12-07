"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LEVELS = exports.COLS = void 0;
exports.brickValue = brickValue;
exports.levelCells = levelCells;
exports.validateLevels = validateLevels;
exports.starThresholds = starThresholds;
exports.waveCells = waveCells;
/**
 * Round definitions. Every round is a 10-column grid; each character is a cell:
 *   '.' empty   '1' 1-HP   '2' 2-HP   '3' 3-HP   '4' armored (4-HP)
 * Speed scales gently with the round index so later layouts feel faster too.
 */
exports.COLS = 10;
exports.LEVELS = [
    { name: 'First Light', speed: 1.0, rows: ['1111111111', '.11111111.', '..111111..'] },
    { name: 'Twin Pillars', speed: 1.0, rows: ['1111..1111', '2222..2222', '1111..1111', '2222..2222'] },
    { name: 'Checkerboard', speed: 1.02, rows: ['1.1.1.1.1.', '.1.1.1.1.1', '2.2.2.2.2.', '.2.2.2.2.2'] },
    { name: 'Diamond Core', speed: 1.03, rows: ['....11....', '..112211..', '.11222211.', '..112211..', '....11....'] },
    { name: 'Ziggurat', speed: 1.04, rows: ['....33....', '...2332...', '..223322..', '.12222221.', '1122222211'] },
    { name: 'Fortress Walls', speed: 1.05, rows: ['33.3333.33', '3.222222.3', '3.2....2.3', '3.222222.3', '33.3333.33'] },
    { name: 'Wave Breaker', speed: 1.06, rows: ['1..2..1..2', '.1..2..1..', '2..1..2..1', '.2..1..2..', '1..2..1..2'] },
    { name: 'Honeycomb', speed: 1.07, rows: ['.22.22.22.', '22.22.22.2', '.11.11.11.', '11.11.11.1', '.22.22.22.'] },
    { name: 'Twin Arches', speed: 1.08, rows: ['22......22', '2..2222..2', '2.2....2.2', '22.2222.22'] },
    { name: 'Vault', speed: 1.09, rows: ['4333333334', '3........3', '3.222222.3', '3.2....2.3', '3.222222.3', '3........3', '4333333334'] },
    { name: 'Circuit Board', speed: 1.1, rows: ['3.3.3.3.3.', '..........', '2.222222.2', '.2......2.', '2.222222.2', '..........', '3.3.3.3.3.'] },
    { name: 'Signal Tree', speed: 1.1, rows: ['....22....', '....22....', '.22222222.', '..222222..', '...2222...', '....22....'] },
    { name: 'Bastion', speed: 1.11, rows: ['.44.44.44.', '4333333334', '43.3333.34', '4333333334', '.44.44.44.'] },
    { name: 'Phalanx', speed: 1.12, rows: ['3333333333', '2222222222', '1111111111', '2222222222', '3333333333'] },
    { name: 'Labyrinth', speed: 1.13, rows: ['33.3333.33', '3.2....2.3', '3.211112.3', '3.2....2.3', '33.3333.33'] },
    { name: 'Hourglass', speed: 1.13, rows: ['3333333333', '.22222222.', '..222222..', '...1111...', '..333333..', '.33333333.', '3333333333'] },
    { name: 'Hex Gate', speed: 1.14, rows: ['..44..44..', '.43344334.', '4333333334', '.43344334.', '..44..44..'] },
    { name: 'Twin Towers', speed: 1.15, rows: ['3334..4333', '2223..3222', '2223..3222', '1112..2111', '1112..2111'] },
    { name: 'Cascade', speed: 1.15, rows: ['1234..4321', '.123..321.', '..12..21..', '...1..1...'] },
    { name: 'Prism Tower', speed: 1.16, rows: ['....44....', '...4334...', '...4334...', '..432234..', '..432234..', '.43211234.', '.43211234.', '4321111234'] },
    { name: 'Redoubt', speed: 1.17, rows: ['4.3.4.3.4.', '.3.3.3.3.3', '4.3.4.3.4.', '.3.3.3.3.3', '4.3.4.3.4.'] },
    { name: 'Ion Storm', speed: 1.17, rows: ['2.31.1.32.', '.13.222.31', '3.1.44.1.3', '.2.31.13.2', '1.2.3.2.1.'] },
    { name: 'Citadel', speed: 1.18, rows: ['.4......4.', '4333333334', '4.322223.4', '4.3.11.3.4', '4.322223.4', '4333333334', '.4......4.'] },
    { name: 'Gravity Well', speed: 1.19, rows: ['44.3333.44', '4.3.33.3.4', '..233332..', '.1.3113.1.', '..233332..', '4.3.33.3.4', '44.3333.44'] },
    { name: 'Final Circuit', speed: 1.2, rows: ['44.3333.44', '4.3.44.3.4', '4.3.33.3.4', '44.3333.44', '44.3333.44', '4.3.33.3.4', '4.3.44.3.4', '44.3333.44'] },
];
/** Base points a brick is worth when destroyed (hits are worth 10 each on top). */
const DESTROY_VALUE = [0, 40, 70, 100, 140];
function brickValue(hp) {
    'worklet';
    const idx = Math.min(DESTROY_VALUE.length - 1, Math.max(0, Math.floor(hp)));
    return hp * 10 + DESTROY_VALUE[idx];
}
/** Parse a round's rows into an HP grid (0 = empty). Always exactly COLS wide. */
function levelCells(index) {
    const def = exports.LEVELS[Math.max(0, Math.min(exports.LEVELS.length - 1, index))];
    return def.rows.map((row) => {
        const cells = [];
        for (let i = 0; i < exports.COLS; i++) {
            const ch = row[i] ?? '.';
            cells.push(ch === '.' ? 0 : Number(ch) || 0);
        }
        return cells;
    });
}
/** QA helper: every handcrafted row must be exactly COLS characters. */
function validateLevels() {
    const errors = [];
    exports.LEVELS.forEach((level, li) => {
        level.rows.forEach((row, ri) => {
            if (row.length !== exports.COLS) {
                errors.push(`Level ${li + 1} "${level.name}" row ${ri} length ${row.length} (expected ${exports.COLS})`);
            }
        });
    });
    return errors;
}
/**
 * 1–3 star thresholds. 1 star is awarded for clearing; 2 and 3 stars are
 * score thresholds derived from the layout's base value, so they scale with
 * each round's size and toughness.
 */
function starThresholds(cells) {
    let base = 0;
    for (const row of cells) {
        for (const hp of row) {
            if (hp > 0)
                base += brickValue(hp);
        }
    }
    const round10 = (n) => Math.max(10, Math.round(n / 10) * 10);
    return { base, star2: round10(base * 1.35), star3: round10(base * 1.95) };
}
/**
 * Deterministic endless-wave generator. The same (wave, seed) pair always
 * yields the same layout so a run can be replayed.
 */
function waveCells(wave, seed) {
    let r = ((seed >>> 0) ^ Math.imul(wave, 2654435761)) >>> 0;
    const next = () => {
        r = (r + 0x6d2b79f5) | 0;
        let t = r;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const w = Math.max(1, Math.floor(wave));
    const rows = Math.min(9, 4 + Math.floor(w / 2));
    const tier = Math.min(3, Math.floor((w - 1) / 3));
    const form = (w - 1) % 6;
    const cells = [];
    for (let y = 0; y < rows; y++) {
        const row = [];
        for (let x = 0; x < exports.COLS; x++) {
            let on = true;
            let hp = 1 + tier;
            switch (form) {
                case 0:
                    on = (x + y) % 2 === 0;
                    if (tier >= 1 && y % 2 === 1)
                        hp -= 1;
                    break;
                case 1: {
                    const half = rows / 2;
                    const width = Math.round(((y < half ? y + 1 : rows - y) / half) * (exports.COLS / 2));
                    on = x >= exports.COLS / 2 - width && x < exports.COLS / 2 + width;
                    break;
                }
                case 2: {
                    const edge = y === 0 || y === rows - 1 || x === 0 || x === exports.COLS - 1;
                    const gate = y === Math.floor(rows / 2) && x >= 3 && x <= 6;
                    on = edge || (!gate && y === 1) || (!gate && y === rows - 2);
                    hp = edge ? 4 : hp + 1;
                    break;
                }
                case 3:
                    on = x % 3 !== 2;
                    hp = 1 + tier + (x % 2);
                    break;
                case 4:
                    on = next() < 0.62;
                    hp = 1 + Math.floor(next() * (tier + 1));
                    break;
                default:
                    on = x >= y && x < exports.COLS - y;
                    if (y === 0)
                        hp = Math.min(4, 2 + tier);
                    break;
            }
            hp = Math.min(4, Math.max(1, hp));
            if (on && w >= 4 && next() < 0.06 + Math.min(0.12, w * 0.004))
                hp = 4;
            row.push(on ? hp : 0);
        }
        cells.push(row);
    }
    return cells;
}
