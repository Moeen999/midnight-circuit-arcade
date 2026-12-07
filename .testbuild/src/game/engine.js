"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EVT = exports.LIFE_BONUS = exports.CLEAR_BONUS = exports.TRAIL_POINTS = exports.DROP_POOL = exports.FLOAT_POOL = exports.PARTICLE_POOL = exports.DROP_COOLDOWN = exports.DROP_CHANCE = exports.WIDE_SCALE = exports.MULT_DURATION = exports.POWER_DURATION = exports.WIDE_DURATION = exports.MAX_LIVES = exports.START_LIVES = exports.MAX_BALLS = void 0;
exports.clamp = clamp;
exports.rand = rand;
exports.computeLayout = computeLayout;
exports.aliveBalls = aliveBalls;
exports.setPaddleX = setPaddleX;
exports.stickBall = stickBall;
exports.createGame = createGame;
exports.launch = launch;
exports.dropColor = dropColor;
exports.step = step;
exports.forceBall = forceBall;
exports.emptyHud = emptyHud;
const levels_1 = require("./levels");
const theme_1 = require("./theme");
exports.MAX_BALLS = 4;
exports.START_LIVES = 3;
exports.MAX_LIVES = 5;
exports.WIDE_DURATION = 12;
exports.POWER_DURATION = 10;
exports.MULT_DURATION = 12;
exports.WIDE_SCALE = 1.55;
exports.DROP_CHANCE = 0.16;
exports.DROP_COOLDOWN = 2.4;
exports.PARTICLE_POOL = 220;
exports.FLOAT_POOL = 12;
exports.DROP_POOL = 6;
exports.TRAIL_POINTS = 7;
exports.CLEAR_BONUS = 300;
exports.LIFE_BONUS = 200;
const TAU = Math.PI * 2;
/** Event codes drained by the frame loop and forwarded to JS for audio/haptics. */
exports.EVT = {
    launch: 1,
    paddle: 2,
    wall: 3,
    brickHit: 4,
    brickBreak: 5,
    multi: 6,
    wide: 7,
    power: 8,
    life: 9,
    mult: 10,
    ballLost: 11,
    lifeLost: 12,
    cleared: 13,
    gameOver: 14,
};
function clamp(v, lo, hi) {
    'worklet';
    return v < lo ? lo : v > hi ? hi : v;
}
/** Deterministic xorshift32 — keeps physics reproducible and worklet-safe. */
function rand(s) {
    'worklet';
    let x = s.rng | 0;
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    if (x === 0)
        x = 0x2545f491 | 0;
    s.rng = x | 0;
    return ((s.rng >>> 0) % 1000000) / 1000000;
}
function computeLayout(width, height) {
    'worklet';
    const wall = clamp(width * 0.016, 5, 8);
    const gap = clamp(width * 0.011, 3, 5);
    const cols = 10;
    const inner = width - wall * 2;
    const brickW = (inner - gap * (cols - 1)) / cols;
    const brickH = clamp(brickW * 0.56, 15, 22);
    const top = wall + clamp(height * 0.03, 14, 28);
    const paddleW = clamp(width * 0.24, 76, 124);
    const paddleH = clamp(width * 0.035, 12, 16);
    const paddleY = height - clamp(height * 0.06, 30, 52);
    const ballR = clamp(width * 0.0165, 5, 7);
    return { wall, cols, brickW, brickH, gap, top, left: wall, paddleW, paddleH, paddleY, ballR };
}
function aliveBalls(s) {
    'worklet';
    let n = 0;
    for (const b of s.balls)
        if (b.alive)
            n++;
    return n;
}
function setVel(b, angle, speed) {
    'worklet';
    b.vx = Math.cos(angle) * speed;
    b.vy = Math.sin(angle) * speed;
}
function setPaddleX(s, x) {
    'worklet';
    const p = s.paddle;
    const half = p.w / 2;
    p.x = clamp(x, s.layout.wall + half, s.width - s.layout.wall - half);
}
/** Keeps the stuck ball on the paddle and points the aim guide from paddle position. */
function stickBall(s) {
    'worklet';
    const p = s.paddle;
    const b = s.balls[0];
    b.x = p.x;
    b.y = p.y - b.r - 1;
    const reach = s.width / 2 - s.layout.wall - p.w / 2;
    const t = reach > 0 ? clamp((p.x - s.width / 2) / reach, -1, 1) : 0;
    s.aimAngle = -Math.PI / 2 + t * 0.62;
}
function createGame(cfg) {
    const layout = computeLayout(cfg.width ?? 1, cfg.height ?? 1);
    const width = cfg.width ?? 1;
    const height = cfg.height ?? 1;
    const endless = cfg.mode === 'endless';
    const stage = endless ? Math.max(1, cfg.wave) : Math.max(1, cfg.level);
    const cells = endless ? (0, levels_1.waveCells)(stage, cfg.seed) : (0, levels_1.levelCells)(stage - 1);
    const name = endless ? `Wave ${stage}` : levels_1.LEVELS[Math.min(levels_1.LEVELS.length - 1, stage - 1)].name;
    const bricks = [];
    cells.forEach((row, r) => {
        row.forEach((hp, c) => {
            if (hp <= 0)
                return;
            bricks.push({
                x: layout.left + c * (layout.brickW + layout.gap),
                y: layout.top + r * (layout.brickH + layout.gap),
                w: layout.brickW,
                h: layout.brickH,
                hp,
                maxHp: hp,
                alive: true,
                flash: 0,
            });
        });
    });
    const th = (0, levels_1.starThresholds)(cells);
    const speedMul = endless ? 1 + Math.min(0.3, (stage - 1) * 0.02) : levels_1.LEVELS[Math.min(levels_1.LEVELS.length - 1, stage - 1)].speed;
    const baseSpeed = clamp(height * 0.62, 340, 520) * speedMul;
    const balls = [];
    for (let i = 0; i < exports.MAX_BALLS; i++) {
        balls.push({
            x: width / 2,
            y: layout.paddleY - layout.ballR - 1,
            vx: 0,
            vy: 0,
            r: layout.ballR,
            alive: i === 0,
            stuck: i === 0,
            trail: new Array(exports.TRAIL_POINTS * 2).fill(0),
        });
    }
    const particles = Array.from({ length: exports.PARTICLE_POOL }, () => ({
        x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 1, color: 0, alive: false,
    }));
    const floats = Array.from({ length: exports.FLOAT_POOL }, () => ({
        x: 0,
        y: 0,
        vy: 0,
        life: 0,
        maxLife: 1,
        kind: 'score',
        value: 0,
        color: 0,
        size: 14,
        alive: false,
    }));
    const drops = Array.from({ length: exports.DROP_POOL }, () => ({
        x: 0, y: 0, vy: 0, type: 'multi', alive: false, t: 0,
    }));
    const carry = cfg.carry ?? null;
    const state = {
        mode: cfg.mode,
        level: endless ? 0 : stage,
        wave: stage,
        endless,
        name,
        width,
        height,
        layout,
        phase: 'aim',
        time: 0,
        hitStop: 0,
        endDelay: 0,
        paddle: { x: width / 2, y: layout.paddleY, w: layout.paddleW, baseW: layout.paddleW, h: layout.paddleH, flash: 0 },
        balls,
        bricks,
        drops,
        particles,
        floats,
        score: carry ? carry.score : 0,
        lives: carry ? carry.lives : exports.START_LIVES,
        combo: 0,
        speed: baseSpeed,
        baseSpeed,
        maxSpeed: baseSpeed * 1.2,
        boosts: { wide: 0, power: 0, mult: 0 },
        star2: th.star2,
        star3: th.star3,
        stars: 0,
        bonus: 0,
        bricksLeft: bricks.length,
        bricksTotal: bricks.length,
        shake: 0,
        flashRed: 0,
        aimAngle: -Math.PI / 2,
        rng: (cfg.seed >>> 0) || 0x9e3779b9,
        dropCooldown: 0,
        dropChance: exports.DROP_CHANCE,
        events: [],
        stats: carry ? { ...carry.stats } : { bricks: 0, powerups: 0, maxCombo: 0, livesLost: 0 },
        hudClock: 0,
        skinBall: cfg.skinBall,
        skinPaddle: cfg.skinPaddle,
    };
    stickBall(state);
    return state;
}
function launch(s) {
    'worklet';
    if (s.phase !== 'aim')
        return;
    const b = s.balls[0];
    b.stuck = false;
    setVel(b, s.aimAngle, s.speed);
    s.phase = 'play';
    s.events.push(exports.EVT.launch);
}
function pushTrail(b) {
    'worklet';
    for (let i = exports.TRAIL_POINTS - 1; i > 0; i--) {
        b.trail[i * 2] = b.trail[(i - 1) * 2];
        b.trail[i * 2 + 1] = b.trail[(i - 1) * 2 + 1];
    }
    b.trail[0] = b.x;
    b.trail[1] = b.y;
}
function addFloat(s, kind, x, y, color, size, value = 0) {
    'worklet';
    const f = s.floats.find((q) => !q.alive);
    if (!f)
        return;
    f.kind = kind;
    f.value = value;
    f.x = x;
    f.y = y;
    f.vy = -46;
    f.life = f.maxLife = 1.0;
    f.color = color;
    f.size = size;
    f.alive = true;
}
function spawn(s, x, y, color, n, speed, up) {
    'worklet';
    for (let i = 0; i < n; i++) {
        const q = s.particles.find((q) => !q.alive);
        if (!q)
            return;
        const a = rand(s) * TAU;
        const sp = speed * (0.35 + rand(s) * 0.65);
        q.x = x;
        q.y = y;
        q.vx = Math.cos(a) * sp;
        q.vy = Math.sin(a) * sp - (up ? speed * 0.55 : 0);
        q.life = q.maxLife = 0.35 + rand(s) * 0.45;
        q.size = 1.6 + rand(s) * 2.6;
        q.color = color;
        q.alive = true;
    }
}
function comboMult(s) {
    'worklet';
    return 1 + Math.min(Math.max(0, s.combo - 1), 10) * 0.1;
}
function scoreMult(s) {
    'worklet';
    return comboMult(s) * (s.boosts.mult > 0 ? 2 : 1);
}
function hpColor(hp) {
    'worklet';
    return hp >= 4 ? theme_1.rgba.hp4 : hp === 3 ? theme_1.rgba.hp3 : hp === 2 ? theme_1.rgba.hp2 : theme_1.rgba.hp1;
}
function maybeDrop(s, x, y) {
    'worklet';
    if (s.dropCooldown > 0 || rand(s) >= s.dropChance)
        return;
    const slot = s.drops.find((d) => !d.alive);
    if (!slot)
        return;
    const r = rand(s);
    let type;
    if (r < 0.24)
        type = 'wide';
    else if (r < 0.46)
        type = 'multi';
    else if (r < 0.68)
        type = 'power';
    else if (r < 0.9)
        type = 'mult';
    else
        type = 'life';
    if (type === 'life' && s.lives >= exports.MAX_LIVES)
        type = 'multi';
    slot.x = x;
    slot.y = y;
    slot.vy = 200;
    slot.type = type;
    slot.alive = true;
    slot.t = rand(s) * 6;
    s.dropCooldown = exports.DROP_COOLDOWN;
}
/** Returns true when new balls spawned; false when converted to score at the ball cap. */
function activateMulti(s) {
    'worklet';
    const src = s.balls.find((b) => b.alive);
    if (!src)
        return false;
    const room = exports.MAX_BALLS - aliveBalls(s);
    if (room <= 0) {
        s.score += 250;
        addFloat(s, 'maxBalls', s.paddle.x, s.paddle.y - 34, theme_1.rgba.amber, 15, 250);
        return false;
    }
    const base = Math.atan2(src.vy, src.vx);
    const n = Math.min(2, room);
    for (let i = 0; i < n; i++) {
        const b = s.balls.find((q) => !q.alive);
        if (!b)
            break;
        setVel(b, base + (i === 0 ? 0.42 : -0.42), s.speed);
        b.x = src.x;
        b.y = src.y;
        b.alive = true;
        b.stuck = false;
        for (let j = 0; j < exports.TRAIL_POINTS; j++) {
            b.trail[j * 2] = src.x;
            b.trail[j * 2 + 1] = src.y;
        }
    }
    s.events.push(exports.EVT.multi);
    return true;
}
function dropColor(type) {
    'worklet';
    switch (type) {
        case 'multi':
            return theme_1.rgba.amber;
        case 'wide':
            return theme_1.rgba.accent;
        case 'power':
            return theme_1.rgba.hp3;
        case 'life':
            return theme_1.rgba.success;
        default:
            return theme_1.rgba.hp2;
    }
}
function collect(s, d) {
    'worklet';
    s.stats.powerups++;
    const px = s.paddle.x;
    const py = s.paddle.y - 34;
    switch (d.type) {
        case 'multi':
            if (activateMulti(s))
                addFloat(s, 'multi', px, py, theme_1.rgba.amber, 16);
            break;
        case 'wide':
            s.boosts.wide = exports.WIDE_DURATION;
            addFloat(s, 'wide', px, py, theme_1.rgba.accent, 16);
            s.events.push(exports.EVT.wide);
            break;
        case 'power':
            s.boosts.power = exports.POWER_DURATION;
            addFloat(s, 'power', px, py, theme_1.rgba.hp3, 16);
            s.events.push(exports.EVT.power);
            break;
        case 'life':
            if (s.lives < exports.MAX_LIVES) {
                s.lives++;
                addFloat(s, 'life', px, py, theme_1.rgba.success, 16, 1);
            }
            else {
                s.score += 300;
                addFloat(s, 'maxLife', px, py, theme_1.rgba.success, 16, 300);
            }
            s.events.push(exports.EVT.life);
            break;
        default:
            s.boosts.mult = exports.MULT_DURATION;
            addFloat(s, 'mult', px, py, theme_1.rgba.hp2, 16);
            s.events.push(exports.EVT.mult);
            break;
    }
    spawn(s, d.x, d.y, dropColor(d.type), 18, 260, true);
}
function onCleared(s) {
    'worklet';
    s.phase = 'won';
    s.bonus = exports.CLEAR_BONUS + s.lives * exports.LIFE_BONUS;
    s.score += s.bonus;
    s.stars = s.endless ? 0 : s.score >= s.star3 ? 3 : s.score >= s.star2 ? 2 : 1;
    s.endDelay = 1.25;
    s.shake = 6;
    s.hitStop = 0;
    s.combo = 0;
    for (let i = 0; i < 3; i++) {
        spawn(s, s.width * (0.25 + 0.25 * i), s.height * (0.3 + 0.1 * i), [theme_1.rgba.amber, theme_1.rgba.accent, theme_1.rgba.hp2][i], 22, 340, true);
    }
}
function hitBrick(s, k, x, y) {
    'worklet';
    k.hp -= s.boosts.power > 0 ? 2 : 1;
    k.flash = 1;
    s.combo++;
    if (s.combo > s.stats.maxCombo)
        s.stats.maxCombo = s.combo;
    const mult = scoreMult(s);
    s.score += Math.round(10 * mult);
    const cx = k.x + k.w / 2;
    const cy = k.y + k.h / 2;
    if (k.hp <= 0) {
        k.alive = false;
        s.bricksLeft--;
        s.stats.bricks++;
        const pts = Math.round((0, levels_1.brickValue)(k.maxHp) * mult);
        s.score += pts;
        spawn(s, cx, cy, hpColor(k.maxHp), 12, 300, false);
        spawn(s, cx, cy, theme_1.rgba.white, 4, 220, false);
        s.shake = Math.max(s.shake, s.boosts.power > 0 ? 5 : 3);
        s.hitStop = Math.max(s.hitStop, s.boosts.power > 0 ? 0.035 : 0.016);
        addFloat(s, 'score', cx, k.y, theme_1.rgba.text, 13, pts);
        s.events.push(exports.EVT.brickBreak);
        maybeDrop(s, cx, cy);
        if (s.bricksLeft <= 0)
            onCleared(s);
    }
    else {
        spawn(s, x, y, hpColor(k.hp), 5, 180, false);
        s.shake = Math.max(s.shake, 1.4);
        s.events.push(exports.EVT.brickHit);
    }
}
function resetToAim(s) {
    'worklet';
    s.phase = 'aim';
    s.combo = 0;
    for (const b of s.balls) {
        b.alive = false;
        b.stuck = false;
        b.vx = 0;
        b.vy = 0;
    }
    const b = s.balls[0];
    b.alive = true;
    b.stuck = true;
    for (let i = 0; i < b.trail.length; i++)
        b.trail[i] = 0;
    stickBall(s);
}
function onBallLost(s, b) {
    'worklet';
    b.alive = false;
    spawn(s, b.x, s.height - 6, theme_1.rgba.danger, 14, 280, true);
    s.events.push(exports.EVT.ballLost);
    if (aliveBalls(s) > 0)
        return;
    s.lives--;
    s.stats.livesLost++;
    s.flashRed = 1;
    for (const d of s.drops)
        d.alive = false;
    if (s.lives <= 0) {
        s.lives = 0;
        s.phase = 'lost';
        s.endDelay = 1.0;
        s.shake = 8;
        s.hitStop = 0;
    }
    else {
        s.hitStop = 0.1;
        resetToAim(s);
    }
    s.events.push(exports.EVT.lifeLost);
}
function wallHit(s, b) {
    'worklet';
    spawn(s, b.x, b.y, theme_1.rgba.accent, 3, 140, false);
    s.events.push(exports.EVT.wall);
}
/** Never let a ball travel (near) horizontally — that is how infinite loops start. */
function enforceMinVertical(s, b) {
    'worklet';
    const sp = Math.hypot(b.vx, b.vy);
    if (sp < 1)
        return;
    const minVy = sp * 0.24;
    if (Math.abs(b.vy) >= minVy)
        return;
    const sign = b.vy === 0 ? (rand(s) < 0.5 ? -1 : 1) : b.vy < 0 ? -1 : 1;
    const vx = Math.sqrt(Math.max(0, sp * sp - minVy * minVy)) * (b.vx < 0 ? -1 : 1);
    b.vy = sign * minVy;
    b.vx = vx;
}
function collideBricks(s, b) {
    'worklet';
    for (const k of s.bricks) {
        if (!k.alive)
            continue;
        const dx = b.x - (k.x + k.w / 2);
        const dy = b.y - (k.y + k.h / 2);
        const ox = k.w / 2 + b.r - Math.abs(dx);
        if (ox <= 0)
            continue;
        const oy = k.h / 2 + b.r - Math.abs(dy);
        if (oy <= 0)
            continue;
        if (ox < oy) {
            b.x += dx > 0 ? ox : -ox;
            if (dx > 0 !== b.vx > 0)
                b.vx = -b.vx;
        }
        else {
            b.y += dy > 0 ? oy : -oy;
            if (dy > 0 !== b.vy > 0)
                b.vy = -b.vy;
        }
        hitBrick(s, k, b.x, b.y);
        break;
    }
}
function stepBall(s, b, dt) {
    'worklet';
    const L = s.layout;
    const r = b.r;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    const minX = L.wall + r;
    const maxX = s.width - L.wall - r;
    if (b.x < minX) {
        b.x = minX;
        if (b.vx < 0)
            b.vx = -b.vx;
        wallHit(s, b);
    }
    else if (b.x > maxX) {
        b.x = maxX;
        if (b.vx > 0)
            b.vx = -b.vx;
        wallHit(s, b);
    }
    if (b.y < L.wall + r) {
        b.y = L.wall + r;
        if (b.vy < 0)
            b.vy = -b.vy;
        wallHit(s, b);
    }
    const p = s.paddle;
    if (b.vy > 0 &&
        b.y + r >= p.y &&
        b.y - r <= p.y + p.h &&
        b.x + r >= p.x - p.w / 2 &&
        b.x - r <= p.x + p.w / 2) {
        const t = clamp((b.x - p.x) / (p.w / 2), -1, 1);
        const angle = -Math.PI / 2 + t * 0.96;
        s.speed = Math.min(s.maxSpeed, s.speed + s.baseSpeed * 0.008);
        setVel(b, angle, s.speed);
        b.y = p.y - r - 0.5;
        s.combo = 0;
        p.flash = 1;
        spawn(s, b.x, p.y, theme_1.rgba.accent, 6, 200, true);
        s.events.push(exports.EVT.paddle);
    }
    collideBricks(s, b);
    if (b.y - r > s.height + 4) {
        onBallLost(s, b);
        return;
    }
    enforceMinVertical(s, b);
}
function updateFx(s, dt) {
    'worklet';
    for (const k of s.bricks)
        if (k.flash > 0)
            k.flash = Math.max(0, k.flash - dt * 6);
    for (const q of s.particles) {
        if (!q.alive)
            continue;
        q.life -= dt;
        if (q.life <= 0) {
            q.alive = false;
            continue;
        }
        q.vy += 900 * dt;
        q.x += q.vx * dt;
        q.y += q.vy * dt;
    }
    for (const f of s.floats) {
        if (!f.alive)
            continue;
        f.life -= dt;
        if (f.life <= 0) {
            f.alive = false;
            continue;
        }
        f.y += f.vy * dt;
        f.vy *= 1 - Math.min(0.9, dt * 2.2);
    }
    s.shake = Math.max(0, s.shake - dt * 16);
    s.flashRed = Math.max(0, s.flashRed - dt * 2.5);
}
/** Advance the simulation by dt seconds. Safe to call with clamped, variable frame times. */
function step(s, dt) {
    'worklet';
    if (s.endDelay > 0) {
        updateFx(s, dt);
        s.endDelay -= dt;
        if (s.endDelay <= 0) {
            s.endDelay = 0;
            s.events.push(s.phase === 'won' ? exports.EVT.cleared : exports.EVT.gameOver);
        }
        return;
    }
    if (s.hitStop > 0) {
        s.hitStop -= dt;
        updateFx(s, dt);
        return;
    }
    s.time += dt;
    const p = s.paddle;
    const targetW = s.boosts.wide > 0 ? p.baseW * exports.WIDE_SCALE : p.baseW;
    if (p.w !== targetW) {
        p.w += (targetW - p.w) * Math.min(1, dt * 12);
        if (Math.abs(p.w - targetW) < 0.5)
            p.w = targetW;
    }
    setPaddleX(s, p.x);
    p.flash = Math.max(0, p.flash - dt * 5);
    if (s.boosts.wide > 0)
        s.boosts.wide = Math.max(0, s.boosts.wide - dt);
    if (s.boosts.power > 0)
        s.boosts.power = Math.max(0, s.boosts.power - dt);
    if (s.boosts.mult > 0)
        s.boosts.mult = Math.max(0, s.boosts.mult - dt);
    s.dropCooldown = Math.max(0, s.dropCooldown - dt);
    updateFx(s, dt);
    if (s.phase === 'aim') {
        stickBall(s);
        return;
    }
    if (s.phase !== 'play')
        return;
    let maxV = 0;
    for (const b of s.balls) {
        if (b.alive) {
            const v = Math.abs(b.vx) + Math.abs(b.vy);
            if (v > maxV)
                maxV = v;
        }
    }
    const maxStep = Math.max(3, Math.min(s.layout.brickH, s.layout.ballR * 2) * 0.45);
    const sub = clamp(Math.ceil((maxV * dt) / maxStep), 1, 12);
    const h = dt / sub;
    for (let i = 0; i < sub; i++) {
        if (s.phase !== 'play')
            break;
        for (const b of s.balls)
            if (b.alive)
                stepBall(s, b, h);
    }
    for (const b of s.balls)
        if (b.alive)
            pushTrail(b);
    for (const d of s.drops) {
        if (!d.alive)
            continue;
        d.y += d.vy * dt;
        d.t += dt;
        if (d.y - 12 > s.height) {
            d.alive = false;
            continue;
        }
        if (d.y + 11 >= p.y && d.y - 11 <= p.y + p.h && Math.abs(d.x - p.x) <= p.w / 2 + 11) {
            d.alive = false;
            collect(s, d);
        }
    }
}
/** Place the primary ball with an explicit velocity and mark the round as playing. */
function forceBall(s, x, y, angle, speed) {
    'worklet';
    const b = s.balls[0];
    b.x = x;
    b.y = y;
    b.alive = true;
    b.stuck = false;
    setVel(b, angle, speed);
    s.speed = speed;
    s.phase = 'play';
}
function emptyHud() {
    return {
        score: 0,
        lives: exports.START_LIVES,
        wave: 1,
        phase: 'aim',
        stars: 0,
        star2: 0,
        star3: 0,
        bricksLeft: 0,
        bricksTotal: 0,
        bonus: 0,
        stats: { bricks: 0, powerups: 0, maxCombo: 0, livesLost: 0 },
    };
}
