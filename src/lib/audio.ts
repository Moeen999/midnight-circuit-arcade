import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';

export type SfxName =
  | 'brick'
  | 'brickBreak'
  | 'paddle'
  | 'wall'
  | 'power'
  | 'multi'
  | 'life'
  | 'ballLost'
  | 'loseLife'
  | 'levelClear'
  | 'gameOver'
  | 'launch'
  | 'click'
  | 'star';

const SOURCES: Record<SfxName, number> = {
  brick: require('../../assets/sfx/brick.wav'),
  brickBreak: require('../../assets/sfx/brick_break.wav'),
  paddle: require('../../assets/sfx/paddle.wav'),
  wall: require('../../assets/sfx/wall.wav'),
  power: require('../../assets/sfx/powerup.wav'),
  multi: require('../../assets/sfx/multiball.wav'),
  life: require('../../assets/sfx/extra_life.wav'),
  ballLost: require('../../assets/sfx/ball_lost.wav'),
  loseLife: require('../../assets/sfx/lose_life.wav'),
  levelClear: require('../../assets/sfx/level_complete.wav'),
  gameOver: require('../../assets/sfx/game_over.wav'),
  launch: require('../../assets/sfx/launch.wav'),
  click: require('../../assets/sfx/click.wav'),
  star: require('../../assets/sfx/star.wav'),
};

const VOLUME: Record<SfxName, number> = {
  brick: 0.45,
  brickBreak: 0.7,
  paddle: 0.6,
  wall: 0.3,
  power: 0.8,
  multi: 0.8,
  life: 0.8,
  ballLost: 0.55,
  loseLife: 0.8,
  levelClear: 0.9,
  gameOver: 0.9,
  launch: 0.6,
  click: 0.45,
  star: 0.7,
};

/** Minimum milliseconds between repeats of the same sound (busy frames stay clean). */
const MIN_GAP: Partial<Record<SfxName, number>> = { brick: 45, brickBreak: 50, wall: 70, paddle: 70, click: 60 };

const players: Partial<Record<SfxName, AudioPlayer>> = {};
const lastPlayed: Partial<Record<SfxName, number>> = {};
let muted = false;
let initialized = false;

async function init(): Promise<void> {
  if (initialized) return;
  initialized = true;
  try {
    await setAudioModeAsync({
      allowsRecording: false,
      interruptionMode: 'doNotMix',
      playsInSilentMode: true,
      shouldPlayInBackground: false,
      shouldRouteThroughEarpiece: false,
    });
  } catch {
    // Audio mode is best-effort; playback still works with the platform default.
  }
}

function playerFor(name: SfxName): AudioPlayer | null {
  try {
    if (!players[name]) players[name] = createAudioPlayer(SOURCES[name]);
    return players[name] ?? null;
  } catch {
    return null;
  }
}

/** Create every player up front so the first hit never stalls on decoding. */
export function preloadAudio(): void {
  void init();
  for (const name of Object.keys(SOURCES) as SfxName[]) playerFor(name);
}

export function setAudioMuted(value: boolean): void {
  muted = value;
}

export function playSfx(name: SfxName): void {
  if (muted) return;
  const now = Date.now();
  const gap = MIN_GAP[name] ?? 0;
  if (gap && lastPlayed[name] && now - (lastPlayed[name] ?? 0) < gap) return;
  lastPlayed[name] = now;
  void init();
  const p = playerFor(name);
  if (!p) return;
  try {
    p.volume = VOLUME[name];
    p.seekTo(0);
    p.play();
  } catch {
    // Unavailable or still loading: ignore, never crash gameplay for a sound.
  }
}
