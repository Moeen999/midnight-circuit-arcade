"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.drawBrick = drawBrick;
exports.drawBallSprite = drawBallSprite;
exports.drawPaddleSprite = drawPaddleSprite;
exports.buildScene = buildScene;
exports.buildBackdrop = buildBackdrop;
exports.buildPreview = buildPreview;
/**
 * Skia renderer (Expo Go-safe). Every function is a 'worklet' so the scene is
 * recorded on the UI thread each frame. IMPORTANT: only Skia APIs that exist
 * on the UI-runtime global in Expo Go are used — Paint, RRectXY, XYWHRect,
 * PictureRecorder, canvas draws, and MakeLinearGradient. No MaskFilter/blur,
 * no PathBuilder, no dash path effects, no radial gradients, no canvas text:
 * those factories are missing on the worklet runtime and crash with
 * "undefined is not a function". Glows are emulated with layered translucent
 * shapes; outlines with line segments and dotted rings.
 *
 * Colors are 0xRRGGBB integers from theme.ts; `col()` converts them to the
 * Float32Array RGBA format Skia paints expect.
 */
const react_native_skia_1 = require("@shopify/react-native-skia");
const engine_1 = require("./engine");
const theme_1 = require("./theme");
const TAU = Math.PI * 2;
/** 0xRRGGBB int (+ optional alpha 0..1) -> SkColor (unpremultiplied RGBA floats). */
function col(c, a = 1) {
    'worklet';
    return new Float32Array([((c >>> 16) & 255) / 255, ((c >>> 8) & 255) / 255, (c & 255) / 255, a]);
}
function mix(a, b, t) {
    'worklet';
    const ar = (a >>> 16) & 255;
    const ag = (a >>> 8) & 255;
    const ab = a & 255;
    const br = (b >>> 16) & 255;
    const bg = (b >>> 8) & 255;
    const bb = b & 255;
    const r = (ar + (br - ar) * t) | 0;
    const g = (ag + (bg - ag) * t) | 0;
    const bl = (ab + (bb - ab) * t) | 0;
    return (r << 16) | (g << 8) | bl;
}
function alpha(color, a) {
    'worklet';
    const v = a <= 0 ? 0 : a >= 1 ? 255 : (a * 255) | 0;
    return (v << 16) | (color & 0xffffff);
}
function fill(color, a = 1) {
    'worklet';
    const p = react_native_skia_1.Skia.Paint();
    p.setAntiAlias(true);
    p.setColor(col(color, a));
    return p;
}
function stroke(color, width, a = 1) {
    'worklet';
    const p = fill(color, a);
    p.setStyle(react_native_skia_1.PaintStyle.Stroke);
    p.setStrokeWidth(width);
    p.setStrokeCap(react_native_skia_1.StrokeCap.Round);
    p.setStrokeJoin(react_native_skia_1.StrokeJoin.Round);
    return p;
}
function linear(x0, y0, x1, y1, colors) {
    'worklet';
    const p = fill(theme_1.rgba.white);
    const sh = react_native_skia_1.Skia.Shader.MakeLinearGradient({ x: x0, y: y0 }, { x: x1, y: y1 }, colors.map((c) => col(c)), null, react_native_skia_1.TileMode.Clamp);
    p.setShader(sh);
    return p;
}
function hexInt(css) {
    'worklet';
    return css.startsWith('#') ? Number.parseInt(css.slice(1), 16) : 0x38bdf8;
}
/** Soft halo without MaskFilter: stacked translucent rings. */
function halo(c, x, y, r, color, strength) {
    'worklet';
    c.drawCircle(x, y, r * 2.4, fill(color, 0.06 * strength));
    c.drawCircle(x, y, r * 1.9, fill(color, 0.1 * strength));
    c.drawCircle(x, y, r * 1.45, fill(color, 0.16 * strength));
    c.drawCircle(x, y, r * 1.15, fill(color, 0.22 * strength));
}
/** Rounded-rect halo without MaskFilter: stacked translucent rrects. */
function haloRRect(c, x, y, w, h, color, strength) {
    'worklet';
    const grow = (g, a) => c.drawRRect(react_native_skia_1.Skia.RRectXY(react_native_skia_1.Skia.XYWHRect(x - g, y - g, w + g * 2, h + g * 2), h / 2 + g, h / 2 + g), fill(color, a));
    grow(10, 0.08 * strength);
    grow(6, 0.12 * strength);
    grow(3, 0.16 * strength);
}
/** Dotted ring (replaces dash path effects). `phase` animates the dots around the ring. */
function dottedRing(c, x, y, r, color, dots, phase, size = 1.6) {
    'worklet';
    const p = fill(color, 0.85);
    for (let i = 0; i < dots; i++) {
        const a = phase + (i * TAU) / dots;
        c.drawCircle(x + Math.cos(a) * r, y + Math.sin(a) * r, size, p);
    }
}
function drawBrick(c, k) {
    'worklet';
    // Armored bricks stay amber while alive; others shift color as they lose HP.
    const base = k.maxHp >= 4 ? theme_1.rgba.hp4 : k.hp >= 3 ? theme_1.rgba.hp3 : k.hp === 2 ? theme_1.rgba.hp2 : theme_1.rgba.hp1;
    const rr = react_native_skia_1.Skia.RRectXY(react_native_skia_1.Skia.XYWHRect(k.x, k.y, k.w, k.h), 3.5, 3.5);
    c.drawRRect(rr, linear(k.x, k.y, k.x, k.y + k.h, [mix(base, theme_1.rgba.white, 0.36), base]));
    if (k.maxHp >= 4) {
        // Dark core with a chevron mark; the core shrinks as the armor is chipped.
        const wear = k.hp / k.maxHp;
        const iw = k.w * (0.3 + 0.24 * wear);
        const ih = k.h * (0.22 + 0.26 * wear);
        const ix = k.x + (k.w - iw) / 2;
        const iy = k.y + (k.h - ih) / 2;
        const core = react_native_skia_1.Skia.RRectXY(react_native_skia_1.Skia.XYWHRect(ix, iy, iw, ih), 2, 2);
        c.drawRRect(core, fill(mix(theme_1.rgba.bg, base, 0.16)));
        c.drawRRect(core, stroke(theme_1.rgba.white, 1, 0.55));
        const cx = ix + iw / 2;
        const cy = iy + ih / 2;
        c.drawLine(cx - iw * 0.3, cy + ih * 0.24, cx, cy - ih * 0.24, stroke(base, 1.4, 0.95));
        c.drawLine(cx, cy - ih * 0.24, cx + iw * 0.3, cy + ih * 0.24, stroke(base, 1.4, 0.95));
        c.drawRRect(rr, stroke(theme_1.rgba.white, 1, 0.5));
    }
    else {
        c.drawRRect(react_native_skia_1.Skia.RRectXY(react_native_skia_1.Skia.XYWHRect(k.x + 1.5, k.y + 1.5, k.w - 3, k.h * 0.32), 2, 2), fill(theme_1.rgba.white, 0.26));
        if (k.maxHp > 1) {
            const pip = fill(theme_1.rgba.white, 0.8);
            for (let i = 0; i < k.hp; i++) {
                c.drawCircle(k.x + k.w / 2 - (k.hp - 1) * 3 + i * 6, k.y + k.h - 3.5, 1.3, pip);
            }
        }
    }
    if (k.flash > 0)
        c.drawRRect(rr, fill(theme_1.rgba.white, k.flash * 0.85));
}
function drawBallSprite(c, x, y, r, skin, time, power, trail) {
    'worklet';
    const aInt = hexInt(skin.colors.a);
    const bInt = hexInt(skin.colors.b);
    const dInt = hexInt(skin.colors.c);
    const gInt = hexInt(skin.colors.glow);
    if (trail) {
        const tp = fill(gInt);
        for (let i = engine_1.TRAIL_POINTS - 1; i >= 1; i--) {
            const f = 1 - i / engine_1.TRAIL_POINTS;
            tp.setColor(col(gInt, 0.05 + f * 0.2));
            c.drawCircle(trail[i * 2], trail[i * 2 + 1], r * (0.2 + f * 0.55), tp);
        }
    }
    halo(c, x, y, r * (power ? 1.6 : 1), power ? theme_1.rgba.amber : gInt, 1);
    switch (skin.style) {
        case 1: {
            c.drawCircle(x, y, r, linear(x - r, y - r, x + r, y + r, [aInt, bInt, dInt]));
            dottedRing(c, x, y, r + 3.5, theme_1.rgba.white, 10, time * 2.2, 1.5);
            c.drawCircle(x, y, r, stroke(theme_1.rgba.white, 1, 0.5));
            break;
        }
        case 2: {
            // Faceted shard: hexagon outline drawn as line segments.
            const rot = time * 2.6;
            const seg = stroke(theme_1.rgba.white, 1, 0.7);
            for (let i = 0; i < 6; i++) {
                const a0 = rot + (i * TAU) / 6;
                const a1 = rot + ((i + 1) * TAU) / 6;
                c.drawLine(x + Math.cos(a0) * r * 1.12, y + Math.sin(a0) * r * 1.12, x + Math.cos(a1) * r * 1.12, y + Math.sin(a1) * r * 1.12, seg);
            }
            c.drawCircle(x, y, r, linear(x - r, y - r, x + r, y + r, [dInt, bInt]));
            c.drawCircle(x - r * 0.3, y - r * 0.3, r * 0.32, fill(aInt, 0.85));
            break;
        }
        case 3: {
            const pulse = 1 + Math.sin(time * 9) * 0.14;
            const ray = stroke(gInt, 2);
            for (let i = 0; i < 8; i++) {
                const an = (i * TAU) / 8 + time * 1.2;
                ray.setColor(col(gInt, 0.25 + 0.35 * (i % 2)));
                c.drawLine(x + Math.cos(an) * r * 1.1, y + Math.sin(an) * r * 1.1, x + Math.cos(an) * r * 1.75 * pulse, y + Math.sin(an) * r * 1.75 * pulse, ray);
            }
            c.drawCircle(x, y, r, linear(x - r, y - r, x + r, y + r, [aInt, bInt, dInt]));
            break;
        }
        default: {
            c.drawCircle(x, y, r, linear(x - r, y - r, x + r, y + r, [aInt, bInt, dInt]));
            c.drawCircle(x, y, r, stroke(theme_1.rgba.white, 1, 0.7));
            c.drawCircle(x - r * 0.32, y - r * 0.36, r * 0.22, fill(theme_1.rgba.white, 0.9));
            break;
        }
    }
}
function drawPaddleSprite(c, x, y, w, h, skin, time, flash, wide) {
    'worklet';
    const aInt = hexInt(skin.colors.a);
    const bInt = hexInt(skin.colors.b);
    const dInt = hexInt(skin.colors.c);
    const gInt = hexInt(skin.colors.glow);
    const half = w / 2;
    const rr = react_native_skia_1.Skia.RRectXY(react_native_skia_1.Skia.XYWHRect(x - half, y, w, h), h / 2, h / 2);
    haloRRect(c, x - half, y, w, h, gInt, wide ? 1.6 : 1 + flash * 0.6);
    c.drawRRect(rr, linear(x, y, x, y + h, [bInt, dInt]));
    switch (skin.style) {
        case 1: {
            c.drawRRect(react_native_skia_1.Skia.RRectXY(react_native_skia_1.Skia.XYWHRect(x - half + 4, y + 3.5, w - 8, h - 7), 4, 4), fill(theme_1.rgba.bg, 0.3));
            const chev = stroke(aInt, 1.8);
            const step = 18;
            const off = (time * 46) % step;
            for (let cx = x - half + 6 + off; cx < x + half - 6; cx += step) {
                c.drawLine(cx - 3, y + h - 4.5, cx + 2, y + h / 2, chev);
                c.drawLine(cx + 2, y + h / 2, cx - 3, y + 4.5, chev);
            }
            break;
        }
        case 2: {
            c.drawRRect(react_native_skia_1.Skia.RRectXY(react_native_skia_1.Skia.XYWHRect(x - half + 5, y + 3, w - 10, h - 6), 4, 4), fill(theme_1.rgba.bg, 0.35));
            // Twin thruster underglow (no blur — layered dots).
            const t1 = fill(bInt, 0.5);
            c.drawCircle(x - half + 7, y + h + 2, 3.2, t1);
            c.drawCircle(x - half + 7, y + h + 2, 5.4, fill(bInt, 0.2));
            c.drawCircle(x + half - 7, y + h + 2, 3.2, t1);
            c.drawCircle(x + half - 7, y + h + 2, 5.4, fill(bInt, 0.2));
            c.drawRRect(react_native_skia_1.Skia.RRectXY(react_native_skia_1.Skia.XYWHRect(x - w * 0.18, y + h / 2 - 1.2, w * 0.36, 2.4), 1.2, 1.2), fill(aInt, 0.9));
            break;
        }
        case 3: {
            const seg = fill(theme_1.rgba.bg, 0.28);
            c.drawRect(react_native_skia_1.Skia.XYWHRect(x - w / 6 - 1, y + 2, 2, h - 4), seg);
            c.drawRect(react_native_skia_1.Skia.XYWHRect(x + w / 6 - 1, y + 2, 2, h - 4), seg);
            c.drawRRect(react_native_skia_1.Skia.RRectXY(react_native_skia_1.Skia.XYWHRect(x - w * 0.12, y + h * 0.22, w * 0.24, h * 0.56), 3, 3), linear(x, y + h * 0.22, x, y + h * 0.78, [aInt, bInt]));
            break;
        }
        default: {
            c.drawRRect(react_native_skia_1.Skia.RRectXY(react_native_skia_1.Skia.XYWHRect(x - half + 5, y + 3.5, w - 8, h - 7), 4, 4), fill(theme_1.rgba.bg, 0.45));
            c.drawLine(x - half + 8, y + h / 2, x + half - 8, y + h / 2, stroke(aInt, 1.2, 0.55));
            break;
        }
    }
    c.drawRRect(rr, stroke(theme_1.rgba.white, 1, 0.35 + flash * 0.4));
    if (flash > 0)
        c.drawRRect(rr, fill(theme_1.rgba.white, flash * 0.45));
}
function drawDrop(c, d, time) {
    'worklet';
    const colInt = (0, engine_1.dropColor)(d.type);
    const x = d.x;
    const y = d.y + Math.sin(time * 5 + d.t) * 1.5;
    const rr = react_native_skia_1.Skia.RRectXY(react_native_skia_1.Skia.XYWHRect(x - 11, y - 11, 22, 22), 7, 7);
    halo(c, x, y, 10, colInt, 0.9);
    c.drawRRect(rr, fill(mix(theme_1.rgba.bg, colInt, 0.2)));
    c.drawRRect(rr, stroke(colInt, 1.5));
    const mark = stroke(colInt, 2.2);
    switch (d.type) {
        case 'multi': {
            const f = fill(colInt);
            c.drawCircle(x - 4.5, y + 3, 2.3, f);
            c.drawCircle(x + 4.5, y + 3, 2.3, f);
            c.drawCircle(x, y - 4.5, 2.3, f);
            return;
        }
        case 'wide': {
            c.drawLine(x - 7, y, x + 7, y, mark);
            c.drawLine(x - 7, y, x - 3, y - 4, mark);
            c.drawLine(x - 7, y, x - 3, y + 4, mark);
            c.drawLine(x + 7, y, x + 3, y - 4, mark);
            c.drawLine(x + 7, y, x + 3, y + 4, mark);
            break;
        }
        case 'power': {
            c.drawLine(x, y - 7, x, y + 7, mark);
            c.drawLine(x - 7, y, x + 7, y, mark);
            c.drawLine(x - 4.5, y - 4.5, x + 4.5, y + 4.5, mark);
            c.drawLine(x - 4.5, y + 4.5, x + 4.5, y - 4.5, mark);
            break;
        }
        case 'life': {
            c.drawLine(x - 5.5, y, x + 5.5, y, mark);
            c.drawLine(x, y - 5.5, x, y + 5.5, mark);
            break;
        }
        default: {
            c.drawLine(x - 5, y - 5, x + 5, y + 5, mark);
            c.drawLine(x + 5, y - 5, x - 5, y + 5, mark);
            break;
        }
    }
}
function drawAim(c, s) {
    'worklet';
    const b = s.balls[0];
    const a = s.aimAngle;
    const len = Math.min(230, s.height * 0.34);
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    const sx = b.x + cos * (b.r + 4);
    const sy = b.y + sin * (b.r + 4);
    // Dotted trajectory guide (no dash path effects): fading dots along the ray.
    const dot = fill(theme_1.rgba.accent);
    const dots = 9;
    for (let i = 0; i < dots; i++) {
        const t = (i + 0.5) / dots;
        dot.setColor(col(theme_1.rgba.accent, 0.75 * (1 - t)));
        c.drawCircle(sx + cos * len * t, sy + sin * len * t, 2.4 * (1 - t * 0.55), dot);
    }
    const ex = b.x + cos * len;
    const ey = b.y + sin * len;
    const head = stroke(theme_1.rgba.accent, 2.4, 0.95);
    c.drawLine(ex, ey, ex - Math.cos(a - 0.5) * 11, ey - Math.sin(a - 0.5) * 11, head);
    c.drawLine(ex, ey, ex - Math.cos(a + 0.5) * 11, ey - Math.sin(a + 0.5) * 11, head);
    c.drawCircle(b.x, b.y, b.r + 2.5, stroke(theme_1.rgba.accent, 1.2, 0.5 + Math.sin(s.time * 6) * 0.3));
}
function drawBackground(c, s) {
    'worklet';
    const L = s.layout;
    c.clear(col(theme_1.rgba.bg));
    const grid = stroke(theme_1.rgba.accent, 1, 0.05);
    const step = 26;
    for (let x = L.wall; x < s.width - L.wall; x += step)
        c.drawLine(x, L.wall, x, s.height, grid);
    for (let y = L.wall; y < s.height; y += step)
        c.drawLine(L.wall, y, s.width - L.wall, y, grid);
    const rail = fill(mix(theme_1.rgba.border, theme_1.rgba.accent, 0.12));
    c.drawRect(react_native_skia_1.Skia.XYWHRect(0, 0, L.wall, s.height), rail);
    c.drawRect(react_native_skia_1.Skia.XYWHRect(s.width - L.wall, 0, L.wall, s.height), rail);
    c.drawRect(react_native_skia_1.Skia.XYWHRect(0, 0, s.width, L.wall), rail);
    const edge = stroke(theme_1.rgba.accent, 1.5, 0.55);
    c.drawLine(L.wall, L.wall, L.wall, s.height, edge);
    c.drawLine(s.width - L.wall, L.wall, s.width - L.wall, s.height, edge);
    c.drawLine(L.wall, L.wall, s.width - L.wall, L.wall, edge);
    const zoneH = 48;
    c.drawRect(react_native_skia_1.Skia.XYWHRect(L.wall, s.height - zoneH, s.width - L.wall * 2, zoneH), linear(0, s.height - zoneH, 0, s.height, [alpha(theme_1.rgba.danger, 0), alpha(theme_1.rgba.danger, 0.2)]));
}
function drawParticles(c, s) {
    'worklet';
    const p = fill(theme_1.rgba.white);
    for (const q of s.particles) {
        if (!q.alive)
            continue;
        const t = q.life / q.maxLife;
        p.setColor(col(q.color, Math.min(1, t * 1.4)));
        c.drawCircle(q.x, q.y, q.size * (0.5 + t * 0.5), p);
    }
}
/** 7-segment digit — worklet-safe substitute for canvas text. */
function drawDigit(c, digit, x, y, w, h, color, a) {
    'worklet';
    const t = Math.max(1.2, w * 0.18);
    const on = (mask) => (digit >= 0 && digit <= 9 ? (([0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f][digit] & mask) !== 0) : false);
    const horiz = (yy) => c.drawRRect(react_native_skia_1.Skia.RRectXY(react_native_skia_1.Skia.XYWHRect(x + t * 0.35, yy, w - t * 0.7, t), t / 2, t / 2), fill(color, a));
    const vert = (xx, yy) => c.drawRRect(react_native_skia_1.Skia.RRectXY(react_native_skia_1.Skia.XYWHRect(xx, yy, t, h / 2 - t * 0.6), t / 2, t / 2), fill(color, a));
    if (on(0x01))
        horiz(y);
    if (on(0x02))
        vert(x + w - t, y + t * 0.4);
    if (on(0x04))
        vert(x + w - t, y + h / 2 + t * 0.1);
    if (on(0x08))
        horiz(y + h - t);
    if (on(0x10))
        vert(x, y + h / 2 + t * 0.1);
    if (on(0x20))
        vert(x, y + t * 0.4);
    if (on(0x40))
        horiz(y + h / 2 - t / 2);
}
function drawPlus(c, x, y, s, color, a) {
    'worklet';
    const t = Math.max(1.4, s * 0.22);
    c.drawRRect(react_native_skia_1.Skia.RRectXY(react_native_skia_1.Skia.XYWHRect(x - s / 2, y - t / 2, s, t), t / 2, t / 2), fill(color, a));
    c.drawRRect(react_native_skia_1.Skia.RRectXY(react_native_skia_1.Skia.XYWHRect(x - t / 2, y - s / 2, t, s), t / 2, t / 2), fill(color, a));
}
function drawNumber(c, value, cx, cy, digitW, digitH, color, a) {
    'worklet';
    const n = Math.max(0, Math.floor(value));
    const digits = [];
    let v = n;
    do {
        digits.push(v % 10);
        v = Math.floor(v / 10);
    } while (v > 0);
    digits.reverse();
    const gap = digitW * 0.18;
    const total = digits.length * digitW + (digits.length - 1) * gap;
    let x = cx - total / 2;
    for (const d of digits) {
        drawDigit(c, d, x, cy - digitH / 2, digitW, digitH, color, a);
        x += digitW + gap;
    }
}
function drawFloatMark(c, kind, x, y, color, a) {
    'worklet';
    const mark = stroke(color, 2.1, a);
    switch (kind) {
        case 'multi': {
            const f = fill(color, a);
            c.drawCircle(x - 5, y + 2, 2.4, f);
            c.drawCircle(x + 5, y + 2, 2.4, f);
            c.drawCircle(x, y - 4, 2.4, f);
            break;
        }
        case 'wide':
            c.drawLine(x - 8, y, x + 8, y, mark);
            c.drawLine(x - 8, y, x - 4, y - 4, mark);
            c.drawLine(x - 8, y, x - 4, y + 4, mark);
            c.drawLine(x + 8, y, x + 4, y - 4, mark);
            c.drawLine(x + 8, y, x + 4, y + 4, mark);
            break;
        case 'power':
            c.drawLine(x, y - 7, x, y + 7, mark);
            c.drawLine(x - 7, y, x + 7, y, mark);
            c.drawLine(x - 4.5, y - 4.5, x + 4.5, y + 4.5, mark);
            c.drawLine(x - 4.5, y + 4.5, x + 4.5, y - 4.5, mark);
            break;
        case 'life':
        case 'maxLife':
            c.drawLine(x - 6, y, x + 6, y, mark);
            c.drawLine(x, y - 6, x, y + 6, mark);
            break;
        case 'mult':
            c.drawLine(x - 5, y - 5, x + 5, y + 5, mark);
            c.drawLine(x + 5, y - 5, x - 5, y + 5, mark);
            break;
        default:
            break;
    }
}
function drawFloats(c, s) {
    'worklet';
    for (const f of s.floats) {
        if (!f.alive)
            continue;
        const t = f.life / f.maxLife;
        const a = Math.min(1, t * 1.35);
        const rise = (1 - t) * 6;
        const x = f.x;
        const y = f.y - rise;
        if (f.kind === 'score') {
            const digitH = Math.max(10, f.size * 0.95);
            const digitW = digitH * 0.62;
            drawPlus(c, x - digitW * 1.35, y, digitH * 0.55, f.color, a);
            drawNumber(c, f.value, x + digitW * 0.35, y, digitW, digitH, f.color, a);
            continue;
        }
        const showValue = f.kind === 'maxBalls' || f.kind === 'maxLife' || (f.kind === 'life' && f.value > 0);
        const chipW = showValue ? 54 : 34;
        const chipH = 22;
        const rr = react_native_skia_1.Skia.RRectXY(react_native_skia_1.Skia.XYWHRect(x - chipW / 2, y - chipH / 2, chipW, chipH), 8, 8);
        c.drawRRect(rr, fill(mix(theme_1.rgba.bg, f.color, 0.22), a * 0.92));
        c.drawRRect(rr, stroke(f.color, 1.4, a));
        if (showValue) {
            drawFloatMark(c, f.kind, x - 14, y, f.color, a);
            drawPlus(c, x + 2, y, 8, f.color, a);
            drawNumber(c, f.value, x + 16, y, 7.5, 12, f.color, a);
        }
        else {
            drawFloatMark(c, f.kind, x, y, f.color, a);
        }
    }
}
/** Record the entire playfield for this frame. */
function buildScene(s) {
    'worklet';
    const rec = react_native_skia_1.Skia.PictureRecorder();
    const c = rec.beginRecording(react_native_skia_1.Skia.XYWHRect(0, 0, s.width, s.height));
    drawBackground(c, s);
    c.save();
    if (s.shake > 0.1)
        c.translate((Math.random() - 0.5) * s.shake, (Math.random() - 0.5) * s.shake);
    for (const k of s.bricks)
        if (k.alive)
            drawBrick(c, k);
    for (const d of s.drops)
        if (d.alive)
            drawDrop(c, d, s.time);
    const p = s.paddle;
    drawPaddleSprite(c, p.x, p.y, p.w, p.h, s.skinPaddle, s.time, p.flash, s.boosts.wide > 0);
    const power = s.boosts.power > 0;
    for (const b of s.balls)
        if (b.alive)
            drawBallSprite(c, b.x, b.y, b.r, s.skinBall, s.time, power, b.trail);
    if (s.phase === 'aim')
        drawAim(c, s);
    drawParticles(c, s);
    drawFloats(c, s);
    c.restore();
    if (s.flashRed > 0) {
        c.drawRect(react_native_skia_1.Skia.XYWHRect(0, 0, s.width, s.height), fill(theme_1.rgba.danger, s.flashRed * 0.28));
    }
    return rec.finishRecordingAsPicture();
}
function buildBackdrop(w, h) {
    'worklet';
    const rec = react_native_skia_1.Skia.PictureRecorder();
    const c = rec.beginRecording(react_native_skia_1.Skia.XYWHRect(0, 0, w, h));
    c.clear(col(theme_1.rgba.bg));
    const grid = stroke(theme_1.rgba.accent, 1, 0.045);
    for (let x = 20; x < w; x += 26)
        c.drawLine(x, 0, x, h, grid);
    for (let y = 20; y < h; y += 26)
        c.drawLine(0, y, w, y, grid);
    // Corner glows: diagonal linear-gradient rects (radial gradients are not
    // available on the UI-runtime global).
    c.drawRect(react_native_skia_1.Skia.XYWHRect(0, 0, w, h), linear(w, 0, w * 0.25, h * 0.5, [alpha(theme_1.rgba.accent, 0.14), alpha(theme_1.rgba.accent, 0)]));
    c.drawRect(react_native_skia_1.Skia.XYWHRect(0, 0, w, h), linear(0, h, w * 0.5, h * 0.25, [alpha(theme_1.rgba.hp2, 0.14), alpha(theme_1.rgba.hp2, 0)]));
    const tr = stroke(theme_1.rgba.accent, 1.5, 0.14);
    const node = fill(theme_1.rgba.accent, 0.3);
    const traces = [
        [0.08, 0.18, 0.3, 0.18, 0.3, 0.3],
        [0.92, 0.3, 0.74, 0.3, 0.74, 0.46],
        [0.06, 0.62, 0.2, 0.62, 0.2, 0.5],
        [0.94, 0.7, 0.8, 0.7, 0.8, 0.84],
        [0.3, 0.92, 0.3, 0.84, 0.46, 0.84],
        [0.7, 0.1, 0.56, 0.1, 0.56, 0.2],
    ];
    for (const q of traces) {
        c.drawLine(q[0] * w, q[1] * h, q[2] * w, q[3] * h, tr);
        c.drawLine(q[2] * w, q[3] * h, q[4] * w, q[5] * h, tr);
        c.drawCircle(q[4] * w, q[5] * h, 3.5, node);
    }
    return rec.finishRecordingAsPicture();
}
/** Skin previews: a single ball, a single paddle, or a live "pair" demo driven by t ∈ [0,1]. */
function buildPreview(w, h, kind, ball, paddle, t) {
    'worklet';
    const rec = react_native_skia_1.Skia.PictureRecorder();
    const c = rec.beginRecording(react_native_skia_1.Skia.XYWHRect(0, 0, w, h));
    c.clear(col(theme_1.rgba.surface));
    const grid = stroke(theme_1.rgba.accent, 1, 0.07);
    for (let x = 12; x < w; x += 18)
        c.drawLine(x, 0, x, h, grid);
    for (let y = 12; y < h; y += 18)
        c.drawLine(0, y, w, y, grid);
    const cx = w / 2;
    if (kind === 'ball') {
        drawBallSprite(c, cx, h / 2, Math.min(w, h) * 0.26, ball, t, false);
    }
    else if (kind === 'paddle') {
        drawPaddleSprite(c, cx, h / 2 - 7, Math.min(w * 0.68, 150), 14, paddle, t, 0, false);
    }
    else {
        const bx = (tt) => cx + Math.sin(tt * TAU) * (w * 0.28);
        const by = (tt) => h * 0.5 - Math.abs(Math.sin(tt * TAU * 2)) * h * 0.26;
        drawPaddleSprite(c, cx + Math.sin(t * TAU) * (w * 0.3), h - 34, Math.min(w * 0.34, 120), 14, paddle, t, 0, false);
        const trail = [];
        for (let i = engine_1.TRAIL_POINTS - 1; i >= 0; i--) {
            const tt = t - i * 0.02;
            trail.push(bx(tt), by(tt));
        }
        drawBallSprite(c, bx(t), by(t), 7, ball, t, false, trail);
    }
    return rec.finishRecordingAsPicture();
}
