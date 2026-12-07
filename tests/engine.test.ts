import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  MAX_BALLS,
  START_LIVES,
  WIDE_SCALE,
  clamp,
  createGame,
  forceBall,
  launch,
  setPaddleX,
  step,
} from '../src/game/engine';
import { COLS, LEVELS, brickValue, levelCells, starThresholds, validateLevels, waveCells } from '../src/game/levels';
import type { GameState } from '../src/game/types';

const W = 400;
const H = 760;

function makeGame(overrides: Partial<Parameters<typeof createGame>[0]> = {}): GameState {
  return createGame({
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

test('layout fits inside the walls', () => {
  const s = makeGame();
  const L = s.layout;
  assert.ok(L.wall > 0);
  assert.ok(L.left + L.cols * L.brickW + (L.cols - 1) * L.gap <= W - L.wall + 0.01);
  assert.ok(L.paddleY < H && L.paddleY > H * 0.8);
  assert.ok(L.ballR >= 5);
});

test('level 1 builds the right brick count and stars exist', () => {
  const s = makeGame();
  const cells = levelCells(0);
  const expect = cells.flat().filter((hp) => hp > 0).length;
  assert.equal(s.bricksTotal, expect);
  assert.equal(s.bricksLeft, expect);
  assert.ok(s.star2 < s.star3);
  assert.ok(LEVELS.length >= 25);
});

test('every handcrafted level row is exactly COLS wide', () => {
  const errors = validateLevels();
  assert.deepEqual(errors, []);
  for (let i = 0; i < LEVELS.length; i++) {
    const cells = levelCells(i);
    for (const row of cells) assert.equal(row.length, COLS);
  }
});

test('level bricks never extend past the right wall', () => {
  for (let i = 0; i < LEVELS.length; i++) {
    const s = makeGame({ level: i + 1 });
    const right = W - s.layout.wall;
    for (const k of s.bricks) {
      assert.ok(k.x + k.w <= right + 0.01, `level ${i + 1} brick past wall at x=${k.x}`);
    }
  }
});

test('launch transitions aim -> play and pushes a launch event', () => {
  const s = makeGame();
  assert.equal(s.phase, 'aim');
  launch(s);
  assert.equal(s.phase, 'play');
  assert.ok(s.events.includes(1)); // EVT.launch
  assert.ok(s.balls[0].vy < 0, 'ball launches upward');
});

test('wall bounce reflects horizontal velocity', () => {
  const s = makeGame();
  forceBall(s, W / 2, H / 2, Math.PI, 420); // straight left
  for (let i = 0; i < 600 && s.balls[0].vx < 0; i++) step(s, 1 / 120);
  assert.ok(s.balls[0].vx > 0, 'velocity flipped after hitting the left wall');
});

test('paddle bounce sends the ball upward', () => {
  const s = makeGame();
  forceBall(s, W / 2, s.layout.paddleY - 30, Math.PI / 2, 420); // straight down onto the paddle
  for (let i = 0; i < 240 && s.balls[0].vy > 0; i++) step(s, 1 / 120);
  assert.ok(s.balls[0].vy < 0, 'ball bounced off the paddle');
  assert.ok(s.balls[0].y < s.layout.paddleY, 'ball stayed above the paddle');
});

test('near-horizontal trajectories are clamped to a minimum vertical speed', () => {
  const s = makeGame();
  forceBall(s, W / 2, H / 2, -0.03, 500); // almost horizontal
  const speed = Math.hypot(s.balls[0].vx, s.balls[0].vy);
  for (let i = 0; i < 120; i++) step(s, 1 / 120);
  const b = s.balls[0];
  const sp = Math.hypot(b.vx, b.vy);
  assert.ok(Math.abs(b.vy) >= sp * 0.24 - 1e-6, `|vy|=${Math.abs(b.vy)} vs min ${sp * 0.24}`);
  assert.ok(Math.abs(speed - sp) < speed * 0.05, 'speed is roughly conserved');
});

test('bricks take damage, break, and award score', () => {
  const s = makeGame();
  forceBall(s, s.bricks[0].x + s.bricks[0].w / 2, s.bricks[0].y + s.bricks[0].h + 40, -Math.PI / 2, 420);
  const score0 = s.score;
  for (let i = 0; i < 600; i++) {
    step(s, 1 / 120);
    if (s.events.includes(4) || s.events.includes(5)) break; // hit or break
  }
  assert.ok(s.score > score0, 'score increased after a brick hit');
  assert.ok(s.combo > 0);
});

test('losing the last ball costs a life and returns to aim', () => {
  const s = makeGame();
  setPaddleX(s, 40); // park the paddle so the ball cannot be saved
  const lives0 = s.lives;
  forceBall(s, W / 2, H / 2, Math.PI / 2, 420); // straight down, never hits paddle
  for (let i = 0; i < 1200; i++) step(s, 1 / 120);
  assert.equal(s.lives, lives0 - 1);
  assert.equal(s.phase, 'aim');
});

test('clearing every brick wins the round and awards stars', () => {
  const s = makeGame({ level: 1 });
  for (const k of s.bricks) k.hp = 1;
  // destroy all but one brick via direct damage through step() is slow; simulate clear:
  for (let i = 1; i < s.bricks.length; i++) {
    s.bricks[i].alive = false;
    s.bricksLeft--;
  }
  const last = s.bricks[0];
  forceBall(s, last.x + last.w / 2, last.y + last.h + 40, -Math.PI / 2, 420);
  let won = false;
  for (let i = 0; i < 1200; i++) {
    step(s, 1 / 120);
    if (s.phase === 'won') { won = true; break; }
  }
  assert.ok(won, 'phase reached won');
  assert.ok(s.stars >= 1 && s.stars <= 3);
  assert.ok(s.bonus > 0);
});

test('endless waves are deterministic and grow with the wave index', () => {
  const a = waveCells(5, 99);
  const b = waveCells(5, 99);
  assert.deepEqual(a, b);
  const w1 = waveCells(1, 99);
  const w9 = waveCells(9, 99);
  assert.ok(w9.length >= w1.length);
  assert.ok(waveCells(3, 7).length >= 4);
});

test('star thresholds scale with brick value', () => {
  const cells = levelCells(9); // Vault, has armored bricks
  const th = starThresholds(cells);
  let base = 0;
  for (const row of cells) for (const hp of row) if (hp > 0) base += brickValue(hp);
  assert.equal(th.base, base);
  assert.ok(th.star2 > base && th.star3 > th.star2);
});

test('paddle stays within the walls when dragged', () => {
  const s = makeGame();
  setPaddleX(s, -500);
  assert.ok(s.paddle.x >= s.layout.wall + s.paddle.w / 2 - 0.01);
  setPaddleX(s, W + 500);
  assert.ok(s.paddle.x <= W - s.layout.wall - s.paddle.w / 2 + 0.01);
});

test('wide paddle boost enlarges the paddle and expires', () => {
  const s = makeGame();
  const base = s.paddle.baseW;
  s.boosts.wide = 3;
  for (let i = 0; i < 120; i++) step(s, 1 / 60);
  assert.ok(s.paddle.w > base * WIDE_SCALE - 1);
  s.boosts.wide = 0.01;
  for (let i = 0; i < 120; i++) step(s, 1 / 60);
  assert.ok(Math.abs(s.paddle.w - base) < 2, 'paddle returned to base width');
});

test('no tunneling at high speed: fast ball still collides with bricks', () => {
  const s = makeGame();
  const target = s.bricks[Math.floor(s.bricks.length / 2)];
  forceBall(s, target.x + target.w / 2, target.y + target.h + 120, -Math.PI / 2, 700);
  let hit = false;
  for (let i = 0; i < 400; i++) {
    step(s, 1 / 120);
    if (s.events.includes(4) || s.events.includes(5)) { hit = true; break; }
    if (s.balls[0].y < target.y - 10) break;
  }
  assert.ok(hit, 'fast ball registered a brick collision');
});

test('constants are sane', () => {
  assert.equal(MAX_BALLS, 4);
  assert.equal(START_LIVES, 3);
  assert.equal(clamp(5, 0, 1), 1);
  assert.equal(clamp(-5, 0, 1), 0);
});
