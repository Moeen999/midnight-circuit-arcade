import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useKeepAwake } from 'expo-keep-awake';
import { GameSession } from '../game/GameSession';
import { EVT, START_LIVES, emptyHud, type HudSnapshot } from '../game/engine';
import { LEVELS } from '../game/levels';
import { colors } from '../game/theme';
import type { Carry, GameMode, RunStats } from '../game/types';
import { GameOverModal, PauseModal, RoundCompleteModal } from '../components/Modals';
import { useProgress } from '../hooks/useProgress';
import { playSfx } from '../lib/audio';
import { impact, notify } from '../lib/haptics';

interface ClearData {
  kind: 'clear';
  eyebrow: string;
  title: string;
  score: number;
  stars: number;
  showStars: boolean;
  newHigh: boolean;
  newBestWave?: boolean;
  pointsEarned: number;
  stats: RunStats;
  nextLabel: string;
}

interface OverData {
  kind: 'over';
  eyebrow: string;
  title: string;
  reachedLabel: string;
  reachedValue: string;
  score: number;
  best: number;
  bestWave?: number;
  newBestWave?: boolean;
  newHigh: boolean;
  pointsEarned: number;
  retryLabel: string;
}

type ResultData = ClearData | OverData;

export default function GameScreen() {
  useKeepAwake();
  const router = useRouter();
  const params = useLocalSearchParams<{ level?: string; mode?: string }>();
  const api = useProgress();
  const apiRef = useRef(api);
  apiRef.current = api;

  const mode: GameMode = params.mode === 'endless' ? 'endless' : 'level';
  const startLevel = Math.min(LEVELS.length, Math.max(1, Number.parseInt(params.level ?? '1', 10) || 1));
  const [stage, setStage] = useState(mode === 'endless' ? 1 : startLevel);
  const [roundKey, setRoundKey] = useState(0);
  const [carry, setCarry] = useState<Carry | null>(null);
  const [showPause, setShowPause] = useState(false);
  const [result, setResult] = useState<ResultData | null>(null);
  const [soundOn, setSoundOn] = useState(api.progress.sound);

  const hudRef = useRef<HudSnapshot>(emptyHud());
  const highRef = useRef(api.progress.highScore);
  /** Endless carry applied only when advancing to the next wave (avoids mid-modal session reset). */
  const pendingCarryRef = useRef<Carry | null>(null);
  const [roundSeed, setRoundSeed] = useState(() => (Date.now() % 0x7fffffff) + 1);

  const blocked = showPause || result !== null;

  useEffect(() => {
    setSoundOn(api.progress.sound);
  }, [api.progress.sound]);

  const onHud = useCallback((h: HudSnapshot) => {
    hudRef.current = h;
  }, []);

  const onEvents = useCallback((codes: number[]) => {
    for (const c of codes) {
      switch (c) {
        case EVT.launch:
          playSfx('launch');
          break;
        case EVT.paddle:
          playSfx('paddle');
          impact('light');
          break;
        case EVT.wall:
          playSfx('wall');
          break;
        case EVT.brickHit:
          playSfx('brick');
          break;
        case EVT.brickBreak:
          playSfx('brickBreak');
          impact('light');
          break;
        case EVT.multi:
          playSfx('multi');
          impact('medium');
          break;
        case EVT.wide:
        case EVT.power:
        case EVT.mult:
          playSfx('power');
          break;
        case EVT.life:
          playSfx('life');
          notify('success');
          break;
        case EVT.ballLost:
          playSfx('ballLost');
          break;
        case EVT.lifeLost:
          playSfx('loseLife');
          impact('heavy');
          break;
        case EVT.cleared: {
          const h = hudRef.current;
          playSfx('levelClear');
          notify('success');
          if (mode === 'endless') {
            const newBestWave = apiRef.current.recordWaveClear(h.wave);
            pendingCarryRef.current = { score: h.score, lives: h.lives, stats: h.stats };
            setShowPause(false);
            setResult({
              kind: 'clear',
              eyebrow: `Wave ${h.wave} cleared`,
              title: 'Wave Clear',
              score: h.score,
              stars: 0,
              showStars: false,
              newHigh: h.score > highRef.current,
              newBestWave,
              pointsEarned: 120,
              stats: h.stats,
              nextLabel: 'Next wave',
            });
          } else {
            const res = apiRef.current.recordLevelClear(stage, h.stars, h.score);
            pendingCarryRef.current = null;
            setShowPause(false);
            setResult({
              kind: 'clear',
              eyebrow: `Round ${stage} complete`,
              title: 'Round Clear',
              score: h.score,
              stars: h.stars,
              showStars: true,
              newHigh: res.newHigh,
              pointsEarned: res.pointsEarned,
              stats: h.stats,
              nextLabel: stage < LEVELS.length ? 'Next round' : 'Finish',
            });
          }
          break;
        }
        case EVT.gameOver: {
          const h = hudRef.current;
          playSfx('gameOver');
          notify('error');
          pendingCarryRef.current = null;
          const clearedWaves = mode === 'endless' ? Math.max(0, h.wave - 1) : 0;
          const res = apiRef.current.recordGameOver(h.score, clearedWaves, mode === 'endless');
          setShowPause(false);
          setResult({
            kind: 'over',
            eyebrow: mode === 'endless' ? 'Endless run over' : 'Round failed',
            title: mode === 'endless' ? 'Run Over' : 'Round Failed',
            reachedLabel: mode === 'endless' ? 'Reached wave' : 'Round',
            reachedValue: String(h.wave),
            score: h.score,
            best: res.best,
            bestWave: mode === 'endless' ? res.bestWave : undefined,
            newBestWave: res.newBestWave,
            newHigh: res.newHigh,
            pointsEarned: res.pointsEarned,
            retryLabel: mode === 'endless' ? 'New run' : 'Retry round',
          });
          break;
        }
        default:
          break;
      }
    }
  }, [mode, stage]);

  // Stable round configuration; GameSession recreates state when this changes.
  const config = useMemo(
    () => ({
      mode,
      level: stage,
      wave: stage,
      seed: roundSeed,
      skinBall: api.ballSkin,
      skinPaddle: api.paddleSkin,
      carry,
    }),
    [mode, stage, roundSeed, api.ballSkin, api.paddleSkin, carry],
  );

  useEffect(() => {
    highRef.current = apiRef.current.progress.highScore;
  }, [roundKey]);

  // Android back: dismiss outcome → home; otherwise toggle pause (never swallow with no escape).
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (result) {
        router.replace('/');
        return true;
      }
      setShowPause((v) => !v);
      return true;
    });
    return () => sub.remove();
  }, [result, router]);

  const restartRound = useCallback((resetStage: boolean) => {
    setShowPause(false);
    setResult(null);
    hudRef.current = emptyHud();
    pendingCarryRef.current = null;
    if (resetStage) {
      setStage(mode === 'endless' ? 1 : startLevel);
    }
    setCarry(null);
    setRoundSeed((Date.now() % 0x7fffffff) + 1);
    setRoundKey((k) => k + 1);
  }, [mode, startLevel]);

  const nextRound = useCallback(() => {
    setResult(null);
    hudRef.current = emptyHud();
    if (mode === 'endless') {
      setCarry(pendingCarryRef.current);
      pendingCarryRef.current = null;
      setStage((s) => s + 1);
      setRoundKey((k) => k + 1);
    } else if (stage < LEVELS.length) {
      setCarry(null);
      pendingCarryRef.current = null;
      setStage(stage + 1);
      setRoundKey((k) => k + 1);
    } else {
      router.replace('/');
    }
  }, [mode, stage, router]);

  const toggleSound = useCallback(() => {
    setSoundOn((v) => {
      apiRef.current.setSound(!v);
      return !v;
    });
  }, []);

  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <GameSession
          key={roundKey}
          config={config}
          paused={blocked}
          highScore={highRef.current}
          soundOn={soundOn}
          onPause={() => setShowPause(true)}
          onToggleSound={toggleSound}
          onSettings={() => setShowPause(true)}
          onHome={() => router.replace('/')}
          onEvents={onEvents}
          onHud={onHud}
        />
      </SafeAreaView>

      {showPause ? (
        <PauseModal
          roundLabel={mode === 'endless' ? `Endless · Wave ${stage}` : `Round ${stage} · ${LEVELS[stage - 1].name}`}
          sound={api.progress.sound}
          haptics={api.progress.haptics}
          onToggleSound={toggleSound}
          onToggleHaptics={() => apiRef.current.setHaptics(!api.progress.haptics)}
          onResume={() => setShowPause(false)}
          onRestart={() => restartRound(false)}
          onExit={() => router.replace('/')}
        />
      ) : null}

      {result?.kind === 'clear' ? (
        <RoundCompleteModal
          eyebrow={result.eyebrow}
          title={result.title}
          score={result.score}
          stars={result.stars}
          showStars={result.showStars}
          newHigh={result.newHigh}
          newBestWave={result.newBestWave}
          pointsEarned={result.pointsEarned}
          stats={{ bricks: result.stats.bricks, powerups: result.stats.powerups, maxCombo: result.stats.maxCombo }}
          nextLabel={result.nextLabel}
          onNext={nextRound}
          onReplay={() => restartRound(mode === 'endless')}
          onHome={() => router.replace('/')}
        />
      ) : null}

      {result?.kind === 'over' ? (
        <GameOverModal
          eyebrow={result.eyebrow}
          title={result.title}
          reachedLabel={result.reachedLabel}
          reachedValue={result.reachedValue}
          score={result.score}
          best={result.best}
          bestWave={result.bestWave}
          newBestWave={result.newBestWave}
          newHigh={result.newHigh}
          pointsEarned={result.pointsEarned}
          retryLabel={result.retryLabel}
          onRetry={() => restartRound(true)}
          onHome={() => router.replace('/')}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  safe: { flex: 1 },
});
