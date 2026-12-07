export type GameMode = 'level' | 'endless';
export type Phase = 'aim' | 'play' | 'won' | 'lost';
export type DropType = 'multi' | 'wide' | 'power' | 'life' | 'mult';
export type SkinKind = 'ball' | 'paddle';

export interface SkinSpec {
  id: string;
  name: string;
  kind: SkinKind;
  /** Index of the renderer branch used to draw this skin. */
  style: number;
  cost: number;
  colors: { a: string; b: string; c: string; glow: string };
  tagline: string;
}

export interface Layout {
  wall: number;
  cols: number;
  brickW: number;
  brickH: number;
  gap: number;
  top: number;
  left: number;
  paddleW: number;
  paddleH: number;
  paddleY: number;
  ballR: number;
}

export interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alive: boolean;
  stuck: boolean;
  /** Ring buffer of recent positions: [x0, y0, x1, y1, ...]. */
  trail: number[];
}

export interface Brick {
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  flash: number;
}

export interface Drop {
  x: number;
  y: number;
  vy: number;
  type: DropType;
  alive: boolean;
  t: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: number;
  alive: boolean;
}

/** Floating popup kinds — drawn as Skia glyphs (no canvas text on worklets). */
export type FloatKind = 'score' | 'multi' | 'wide' | 'power' | 'life' | 'mult' | 'maxBalls' | 'maxLife';

export interface FloatText {
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
  kind: FloatKind;
  /** Points shown for score / max-cap popups. */
  value: number;
  color: number;
  size: number;
  alive: boolean;
}

export interface Paddle {
  x: number;
  y: number;
  w: number;
  baseW: number;
  h: number;
  flash: number;
}

export interface Boosts {
  wide: number;
  power: number;
  mult: number;
}

export interface RunStats {
  bricks: number;
  powerups: number;
  maxCombo: number;
  livesLost: number;
}

export interface GameState {
  mode: GameMode;
  level: number;
  wave: number;
  endless: boolean;
  name: string;
  width: number;
  height: number;
  layout: Layout;
  phase: Phase;
  time: number;
  hitStop: number;
  endDelay: number;
  paddle: Paddle;
  balls: Ball[];
  bricks: Brick[];
  drops: Drop[];
  particles: Particle[];
  floats: FloatText[];
  score: number;
  lives: number;
  combo: number;
  speed: number;
  baseSpeed: number;
  maxSpeed: number;
  boosts: Boosts;
  star2: number;
  star3: number;
  stars: number;
  bonus: number;
  bricksLeft: number;
  bricksTotal: number;
  shake: number;
  flashRed: number;
  aimAngle: number;
  rng: number;
  dropCooldown: number;
  dropChance: number;
  events: number[];
  stats: RunStats;
  hudClock: number;
  skinBall: SkinSpec;
  skinPaddle: SkinSpec;
}

export interface Carry {
  score: number;
  lives: number;
  stats: RunStats;
}

export interface GameConfig {
  mode: GameMode;
  /** 1-based level index (level mode). */
  level: number;
  /** 1-based wave index (endless mode). */
  wave: number;
  /** Playfield size; filled in by GameSession from the measured view. */
  width?: number;
  height?: number;
  seed: number;
  skinBall: SkinSpec;
  skinPaddle: SkinSpec;
  carry: Carry | null;
}

export interface HudSnapshot {
  score: number;
  lives: number;
  wave: number;
  phase: Phase;
  stars: number;
  star2: number;
  star3: number;
  bricksLeft: number;
  bricksTotal: number;
  bonus: number;
  stats: RunStats;
}
