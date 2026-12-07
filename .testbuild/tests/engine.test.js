"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const strict_1 = __importDefault(require("node:assert/strict"));
const node_test_1 = require("node:test");
const engine_1 = require("../src/game/engine");
const levels_1 = require("../src/game/levels");
const W = 400;
const H = 760;
function makeGame(overrides = {}) {
    return (0, engine_1.createGame)({
        mode: 'level',
        level: 1,
        wave: 1,
        width: W,
        height: H,
        seed: 42,
        skinBall: { id: 't', name: 't', kind: 'ball', style: 0, cost: 0, colors: { a: '#fff', b: '#fff', c: '#fff', glow: '#fff' }, tagline: '' },
        skinPaddle: { id: 'p', name: 'p', kind: 'paddle', style: 0, cost: 0, colors: { a: '#fff', b: '#fff', c: '#fff', glow: '#fff' }, tagline: '' },
        carry: null,
        ...overrides,
    });
}
(0, node_test_1.test)('layout fits inside the walls', () => {
    const s = makeGame();
    const L = s.layout;
    strict_1.default.ok(L.wall > 0);
    strict_1.default.ok(L.left + L.cols * L.brickW + (L.cols - 1) * L.gap <= W - L.wall + 0.01);
    strict_1.default.ok(L.paddleY < H && L.paddleY > H * 0.8);
    strict_1.default.ok(L.ballR >= 5);
});
(0, node_test_1.test)('level 1 builds the right brick count and stars exist', () => {
    const s = makeGame();
    const cells = (0, levels_1.levelCells)(0);
    const expect = cells.flat().filter((hp) => hp > 0).length;
    strict_1.default.equal(s.bricksTotal, expect);
    strict_1.default.equal(s.bricksLeft, expect);
    strict_1.default.ok(s.star2 < s.star3);
    strict_1.default.ok(levels_1.LEVELS.length >= 25);
});
(0, node_test_1.test)('every handcrafted level row is exactly COLS wide', () => {
    const errors = (0, levels_1.validateLevels)();
    strict_1.default.deepEqual(errors, []);
    for (let i = 0; i < levels_1.LEVELS.length; i++) {
        const cells = (0, levels_1.levelCells)(i);
        for (const row of cells)
            strict_1.default.equal(row.length, levels_1.COLS);
    }
});
(0, node_test_1.test)('level bricks never extend past the right wall', () => {
    for (let i = 0; i < levels_1.LEVELS.length; i++) {
        const s = makeGame({ level: i + 1 });
        const right = W - s.layout.wall;
        for (const k of s.bricks) {
            strict_1.default.ok(k.x + k.w <= right + 0.01, `level ${i + 1} brick past wall at x=${k.x}`);
        }
    }
});
(0, node_test_1.test)('launch transitions aim -> play and pushes a launch event', () => {
    const s = makeGame();
    strict_1.default.equal(s.phase, 'aim');
    (0, engine_1.launch)(s);
    strict_1.default.equal(s.phase, 'play');
    strict_1.default.ok(s.events.includes(1)); // EVT.launch
    strict_1.default.ok(s.balls[0].vy < 0, 'ball launches upward');
});
(0, node_test_1.test)('wall bounce reflects horizontal velocity', () => {
    const s = makeGame();
    (0, engine_1.forceBall)(s, W / 2, H / 2, Math.PI, 420); // straight left
    for (let i = 0; i < 600 && s.balls[0].vx < 0; i++)
        (0, engine_1.step)(s, 1 / 120);
    strict_1.default.ok(s.balls[0].vx > 0, 'velocity flipped after hitting the left wall');
});
(0, node_test_1.test)('paddle bounce sends the ball upward', () => {
    const s = makeGame();
    (0, engine_1.forceBall)(s, W / 2, s.layout.paddleY - 30, Math.PI / 2, 420); // straight down onto the paddle
    for (let i = 0; i < 240 && s.balls[0].vy > 0; i++)
        (0, engine_1.step)(s, 1 / 120);
    strict_1.default.ok(s.balls[0].vy < 0, 'ball bounced off the paddle');
    strict_1.default.ok(s.balls[0].y < s.layout.paddleY, 'ball stayed above the paddle');
});
(0, node_test_1.test)('near-horizontal trajectories are clamped to a minimum vertical speed', () => {
    const s = makeGame();
    (0, engine_1.forceBall)(s, W / 2, H / 2, -0.03, 500); // almost horizontal
    const speed = Math.hypot(s.balls[0].vx, s.balls[0].vy);
    for (let i = 0; i < 120; i++)
        (0, engine_1.step)(s, 1 / 120);
    const b = s.balls[0];
    const sp = Math.hypot(b.vx, b.vy);
    strict_1.default.ok(Math.abs(b.vy) >= sp * 0.24 - 1e-6, `|vy|=${Math.abs(b.vy)} vs min ${sp * 0.24}`);
    strict_1.default.ok(Math.abs(speed - sp) < speed * 0.05, 'speed is roughly conserved');
});
(0, node_test_1.test)('bricks take damage, break, and award score', () => {
    const s = makeGame();
    (0, engine_1.forceBall)(s, s.bricks[0].x + s.bricks[0].w / 2, s.bricks[0].y + s.bricks[0].h + 40, -Math.PI / 2, 420);
    const score0 = s.score;
    for (let i = 0; i < 600; i++) {
        (0, engine_1.step)(s, 1 / 120);
        if (s.events.includes(4) || s.events.includes(5))
            break; // hit or break
    }
    strict_1.default.ok(s.score > score0, 'score increased after a brick hit');
    strict_1.default.ok(s.combo > 0);
});
(0, node_test_1.test)('losing the last ball costs a life and returns to aim', () => {
    const s = makeGame();
    (0, engine_1.setPaddleX)(s, 40); // park the paddle so the ball cannot be saved
    const lives0 = s.lives;
    (0, engine_1.forceBall)(s, W / 2, H / 2, Math.PI / 2, 420); // straight down, never hits paddle
    for (let i = 0; i < 1200; i++)
        (0, engine_1.step)(s, 1 / 120);
    strict_1.default.equal(s.lives, lives0 - 1);
    strict_1.default.equal(s.phase, 'aim');
});
(0, node_test_1.test)('clearing every brick wins the round and awards stars', () => {
    const s = makeGame({ level: 1 });
    for (const k of s.bricks)
        k.hp = 1;
    // destroy all but one brick via direct damage through step() is slow; simulate clear:
    for (let i = 1; i < s.bricks.length; i++) {
        s.bricks[i].alive = false;
        s.bricksLeft--;
    }
    const last = s.bricks[0];
    (0, engine_1.forceBall)(s, last.x + last.w / 2, last.y + last.h + 40, -Math.PI / 2, 420);
    let won = false;
    for (let i = 0; i < 1200; i++) {
        (0, engine_1.step)(s, 1 / 120);
        if (s.phase === 'won') {
            won = true;
            break;
        }
    }
    strict_1.default.ok(won, 'phase reached won');
    strict_1.default.ok(s.stars >= 1 && s.stars <= 3);
    strict_1.default.ok(s.bonus > 0);
});
(0, node_test_1.test)('endless waves are deterministic and grow with the wave index', () => {
    const a = (0, levels_1.waveCells)(5, 99);
    const b = (0, levels_1.waveCells)(5, 99);
    strict_1.default.deepEqual(a, b);
    const w1 = (0, levels_1.waveCells)(1, 99);
    const w9 = (0, levels_1.waveCells)(9, 99);
    strict_1.default.ok(w9.length >= w1.length);
    strict_1.default.ok((0, levels_1.waveCells)(3, 7).length >= 4);
});
(0, node_test_1.test)('star thresholds scale with brick value', () => {
    const cells = (0, levels_1.levelCells)(9); // Vault, has armored bricks
    const th = (0, levels_1.starThresholds)(cells);
    let base = 0;
    for (const row of cells)
        for (const hp of row)
            if (hp > 0)
                base += (0, levels_1.brickValue)(hp);
    strict_1.default.equal(th.base, base);
    strict_1.default.ok(th.star2 > base && th.star3 > th.star2);
});
(0, node_test_1.test)('paddle stays within the walls when dragged', () => {
    const s = makeGame();
    (0, engine_1.setPaddleX)(s, -500);
    strict_1.default.ok(s.paddle.x >= s.layout.wall + s.paddle.w / 2 - 0.01);
    (0, engine_1.setPaddleX)(s, W + 500);
    strict_1.default.ok(s.paddle.x <= W - s.layout.wall - s.paddle.w / 2 + 0.01);
});
(0, node_test_1.test)('wide paddle boost enlarges the paddle and expires', () => {
    const s = makeGame();
    const base = s.paddle.baseW;
    s.boosts.wide = 3;
    for (let i = 0; i < 120; i++)
        (0, engine_1.step)(s, 1 / 60);
    strict_1.default.ok(s.paddle.w > base * engine_1.WIDE_SCALE - 1);
    s.boosts.wide = 0.01;
    for (let i = 0; i < 120; i++)
        (0, engine_1.step)(s, 1 / 60);
    strict_1.default.ok(Math.abs(s.paddle.w - base) < 2, 'paddle returned to base width');
});
(0, node_test_1.test)('no tunneling at high speed: fast ball still collides with bricks', () => {
    const s = makeGame();
    const target = s.bricks[Math.floor(s.bricks.length / 2)];
    (0, engine_1.forceBall)(s, target.x + target.w / 2, target.y + target.h + 120, -Math.PI / 2, 700);
    let hit = false;
    for (let i = 0; i < 400; i++) {
        (0, engine_1.step)(s, 1 / 120);
        if (s.events.includes(4) || s.events.includes(5)) {
            hit = true;
            break;
        }
        if (s.balls[0].y < target.y - 10)
            break;
    }
    strict_1.default.ok(hit, 'fast ball registered a brick collision');
});
(0, node_test_1.test)('constants are sane', () => {
    strict_1.default.equal(engine_1.MAX_BALLS, 4);
    strict_1.default.equal(engine_1.START_LIVES, 3);
    strict_1.default.equal((0, engine_1.clamp)(5, 0, 1), 1);
    strict_1.default.equal((0, engine_1.clamp)(-5, 0, 1), 0);
});
