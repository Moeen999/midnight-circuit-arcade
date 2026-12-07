import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { LEVELS } from '../game/levels';
import { ALL_SKINS, BALL_SKINS, PADDLE_SKINS, getSkin } from '../game/skins';
import type { SkinKind, SkinSpec } from '../game/types';
import { preloadAudio, setAudioMuted } from '../lib/audio';
import { setHapticsEnabled } from '../lib/haptics';

const KEY = '@mca/progress/v1';

/** Everything the game persists locally. No account, no network. */
export interface Progress {
  unlockedLevel: number;
  /** Level (1-based) -> best star rating 0–3. */
  stars: Record<number, number>;
  highScore: number;
  bestWave: number;
  /** Circuit Points — the currency skins are bought with. */
  points: number;
  unlocked: string[];
  equippedBall: string;
  equippedPaddle: string;
  sound: boolean;
  haptics: boolean;
}

const STARTER_BALL = BALL_SKINS[0].id;
const STARTER_PADDLE = PADDLE_SKINS[0].id;

const DEFAULTS: Progress = {
  unlockedLevel: 1,
  stars: {},
  highScore: 0,
  bestWave: 0,
  points: 0,
  unlocked: [STARTER_BALL, STARTER_PADDLE],
  equippedBall: STARTER_BALL,
  equippedPaddle: STARTER_PADDLE,
  sound: true,
  haptics: true,
};

function sanitize(raw: unknown): Progress {
  if (!raw || typeof raw !== 'object') return { ...DEFAULTS, unlocked: [...DEFAULTS.unlocked] };
  const r = raw as Record<string, unknown>;
  const num = (v: unknown, fb: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.floor(v)) : fb);
  const str = (v: unknown, fb: string) => (typeof v === 'string' ? v : fb);
  const stars: Record<number, number> = {};
  if (r.stars && typeof r.stars === 'object') {
    for (const [k, v] of Object.entries(r.stars as Record<string, unknown>)) {
      const n = Number(k);
      const s = num(v, 0);
      if (n >= 1 && n <= LEVELS.length && s > 0) stars[n] = Math.min(3, s);
    }
  }
  const unlocked = Array.isArray(r.unlocked) ? r.unlocked.filter((x): x is string => typeof x === 'string') : [...DEFAULTS.unlocked];
  for (const id of DEFAULTS.unlocked) if (!unlocked.includes(id)) unlocked.push(id);
  return {
    unlockedLevel: Math.min(LEVELS.length, Math.max(1, num(r.unlockedLevel, 1))),
    stars,
    highScore: num(r.highScore, 0),
    bestWave: num(r.bestWave, 0),
    points: num(r.points, 0),
    unlocked,
    equippedBall: str(r.equippedBall, STARTER_BALL),
    equippedPaddle: str(r.equippedPaddle, STARTER_PADDLE),
    sound: typeof r.sound === 'boolean' ? r.sound : true,
    haptics: typeof r.haptics === 'boolean' ? r.haptics : true,
  };
}

export interface ClearResult {
  newHigh: boolean;
  pointsEarned: number;
  best: number;
}

export interface OverResult {
  newHigh: boolean;
  best: number;
  bestWave: number;
  newBestWave: boolean;
  pointsEarned: number;
}

interface ProgressApi {
  progress: Progress;
  ready: boolean;
  totalStars: number;
  setSound: (on: boolean) => void;
  setHaptics: (on: boolean) => void;
  recordLevelClear: (level: number, stars: number, score: number) => ClearResult;
  recordWaveClear: (wave: number) => boolean;
  recordGameOver: (score: number, clearedWaves: number, endless: boolean) => OverResult;
  unlockSkin: (id: string) => boolean;
  equipSkin: (kind: SkinKind, id: string) => void;
  ballSkin: SkinSpec;
  paddleSkin: SkinSpec;
}

const ProgressContext = createContext<ProgressApi | null>(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState<Progress>(DEFAULTS);
  const [ready, setReady] = useState(false);
  const ref = useRef<Progress>(DEFAULTS);
  /** True once AsyncStorage hydration finished (success or failure). */
  const hydratedRef = useRef(false);
  /** True if the player mutated progress before hydration completed. */
  const dirtyRef = useRef(false);

  const persist = useCallback((next: Progress) => {
    void AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => undefined);
  }, []);

  const commit = useCallback(
    (next: Progress) => {
      ref.current = next;
      dirtyRef.current = true;
      setProgress(next);
      // Only write to disk after the initial load so we never race a stale getItem.
      if (hydratedRef.current) persist(next);
    },
    [persist],
  );

  useEffect(() => {
    let alive = true;
    preloadAudio();
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (!alive) return;
        if (dirtyRef.current) {
          // Player already progressed in-memory — keep that and flush it.
          persist(ref.current);
        } else if (raw) {
          try {
            ref.current = sanitize(JSON.parse(raw));
          } catch {
            ref.current = { ...DEFAULTS, unlocked: [...DEFAULTS.unlocked] };
          }
          setProgress(ref.current);
        }
        hydratedRef.current = true;
        setReady(true);
      })
      .catch(() => {
        if (!alive) return;
        if (dirtyRef.current) persist(ref.current);
        hydratedRef.current = true;
        setReady(true);
      });
    return () => {
      alive = false;
    };
  }, [persist]);

  useEffect(() => {
    setAudioMuted(!progress.sound);
    setHapticsEnabled(progress.haptics);
  }, [progress.sound, progress.haptics]);

  const totalStars = useMemo(
    () => Object.values(progress.stars).reduce((a, b) => a + b, 0),
    [progress.stars],
  );

  const api = useMemo<ProgressApi>(() => {
    const ballSkin = getSkin('ball', progress.equippedBall);
    const paddleSkin = getSkin('paddle', progress.equippedPaddle);
    return {
      progress,
      ready,
      totalStars,
      ballSkin,
      paddleSkin,
      setSound: (on) => commit({ ...ref.current, sound: on }),
      setHaptics: (on) => commit({ ...ref.current, haptics: on }),
      recordLevelClear: (level, stars, score) => {
        const cur = ref.current;
        const newHigh = score > cur.highScore;
        const pointsEarned = stars * 100 + (newHigh ? 150 : 0);
        commit({
          ...cur,
          stars: { ...cur.stars, [level]: Math.max(cur.stars[level] ?? 0, stars) },
          unlockedLevel: Math.max(cur.unlockedLevel, Math.min(LEVELS.length, level + 1)),
          highScore: Math.max(cur.highScore, score),
          points: cur.points + pointsEarned,
        });
        return { newHigh, pointsEarned, best: Math.max(cur.highScore, score) };
      },
      recordWaveClear: (wave) => {
        const cur = ref.current;
        if (wave <= cur.bestWave) {
          commit({ ...cur, points: cur.points + 120 });
          return false;
        }
        commit({ ...cur, bestWave: wave, points: cur.points + 120 });
        return true;
      },
      recordGameOver: (score, clearedWaves, endless) => {
        const cur = ref.current;
        const newHigh = score > cur.highScore;
        const newBestWave = endless && clearedWaves > cur.bestWave;
        const pointsEarned = Math.floor(score / 40) + (endless ? clearedWaves * 25 : 0);
        commit({
          ...cur,
          highScore: Math.max(cur.highScore, score),
          bestWave: endless ? Math.max(cur.bestWave, clearedWaves) : cur.bestWave,
          points: cur.points + pointsEarned,
        });
        return {
          newHigh,
          best: Math.max(cur.highScore, score),
          bestWave: endless ? Math.max(cur.bestWave, clearedWaves) : cur.bestWave,
          newBestWave,
          pointsEarned,
        };
      },
      unlockSkin: (id) => {
        const cur = ref.current;
        if (cur.unlocked.includes(id)) return true;
        const skin = ALL_SKINS.find((s) => s.id === id);
        if (!skin || cur.points < skin.cost) return false;
        commit({ ...cur, points: cur.points - skin.cost, unlocked: [...cur.unlocked, id] });
        return true;
      },
      equipSkin: (kind, id) => {
        const cur = ref.current;
        if (!cur.unlocked.includes(id)) return;
        commit(kind === 'ball' ? { ...cur, equippedBall: id } : { ...cur, equippedPaddle: id });
      },
    };
  }, [progress, ready, totalStars, commit]);

  return <ProgressContext.Provider value={api}>{children}</ProgressContext.Provider>;
}

export function useProgress(): ProgressApi {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error('useProgress must be used inside <ProgressProvider>');
  return ctx;
}
