"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ALL_SKINS = exports.PADDLE_SKINS = exports.BALL_SKINS = void 0;
exports.getSkin = getSkin;
/**
 * Original vector skins — pure geometric designs, no characters or logos.
 * `style` selects the renderer branch; `colors` feeds the gradients.
 */
exports.BALL_SKINS = [
    {
        id: 'core-orb',
        name: 'Core Orb',
        kind: 'ball',
        style: 0,
        cost: 0,
        colors: { a: '#F8FAFC', b: '#38BDF8', c: '#0EA5E9', glow: '#38BDF8' },
        tagline: 'Starter. Cool cyan core with a bright rim.',
    },
    {
        id: 'pulse-ring',
        name: 'Pulse Ring',
        kind: 'ball',
        style: 1,
        cost: 400,
        colors: { a: '#F5F3FF', b: '#A78BFA', c: '#6D28D9', glow: '#A78BFA' },
        tagline: 'Violet orb wrapped in a rotating energy ring.',
    },
    {
        id: 'prism-shard',
        name: 'Prism Shard',
        kind: 'ball',
        style: 2,
        cost: 800,
        colors: { a: '#FFFFFF', b: '#22D3EE', c: '#FB7185', glow: '#22D3EE' },
        tagline: 'Faceted crystal splitting light into cyan and coral.',
    },
    {
        id: 'solar-flare',
        name: 'Solar Flare',
        kind: 'ball',
        style: 3,
        cost: 1500,
        colors: { a: '#FEF3C7', b: '#F59E0B', c: '#FB7185', glow: '#F59E0B' },
        tagline: 'A captive sun with a pulsing corona.',
    },
];
exports.PADDLE_SKINS = [
    {
        id: 'carbon-rail',
        name: 'Carbon Rail',
        kind: 'paddle',
        style: 0,
        cost: 0,
        colors: { a: '#E0F2FE', b: '#38BDF8', c: '#0EA5E9', glow: '#38BDF8' },
        tagline: 'Starter. Matte carbon bar with a cyan edge.',
    },
    {
        id: 'volt-bar',
        name: 'Volt Bar',
        kind: 'paddle',
        style: 1,
        cost: 400,
        colors: { a: '#FEF08A', b: '#FBBF24', c: '#F59E0B', glow: '#FBBF24' },
        tagline: 'Charged conductor carrying a live current.',
    },
    {
        id: 'neon-glide',
        name: 'Neon Glide',
        kind: 'paddle',
        style: 2,
        cost: 800,
        colors: { a: '#F5D0FE', b: '#E879F9', c: '#A78BFA', glow: '#E879F9' },
        tagline: 'Hover rail with twin thruster underglow.',
    },
    {
        id: 'aegis-plate',
        name: 'Aegis Plate',
        kind: 'paddle',
        style: 3,
        cost: 1500,
        colors: { a: '#ECFDF5', b: '#34D399', c: '#0F766E', glow: '#34D399' },
        tagline: 'Layered shield plating around an emerald core.',
    },
];
exports.ALL_SKINS = [...exports.BALL_SKINS, ...exports.PADDLE_SKINS];
function getSkin(kind, id) {
    const list = kind === 'ball' ? exports.BALL_SKINS : exports.PADDLE_SKINS;
    return list.find((s) => s.id === id) ?? list[0];
}
