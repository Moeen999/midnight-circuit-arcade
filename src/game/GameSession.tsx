import { Canvas, Picture } from '@shopify/react-native-skia';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useFrameCallback,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { Icon } from '../components/Icon';
import { IconButton } from '../components/ui';
import {
  MAX_LIVES,
  MULT_DURATION,
  POWER_DURATION,
  START_LIVES,
  WIDE_DURATION,
  createGame,
  emptyHud,
  launch,
  setPaddleX,
  step,
  type HudSnapshot,
} from './engine';
import { buildScene } from './render';
import { colors, formatScore, pad2, tabular } from './theme';
import type { GameConfig, GameState } from './types';

interface Props {
  /** Round configuration; width/height are filled in from the measured playfield. */
  config: GameConfig;
  paused: boolean;
  highScore: number;
  soundOn: boolean;
  onPause: () => void;
  onToggleSound: () => void;
  /** Open settings (same as pause menu: sound + haptics). */
  onSettings?: () => void;
  /** Leave the round and return home. */
  onHome?: () => void;
  /** Stable callback: event codes for audio/haptics and round outcomes. */
  onEvents: (codes: number[]) => void;
  /** Stable callback: ~10 Hz snapshot of score, lives, phase, etc. */
  onHud: (hud: HudSnapshot) => void;
}

/**
 * Owns a round: physics runs in a frame callback on the UI thread, the whole
 * playfield is recorded into one Skia picture per frame, and React only
 * re-renders the HUD at ~10 Hz. Remount (via key) to start a new round.
 */
export function GameSession({
  config,
  paused,
  highScore,
  soundOn,
  onPause,
  onToggleSound,
  onSettings,
  onHome,
  onEvents,
  onHud,
}: Props) {
  const initialHud = useMemo<HudSnapshot>(
    () => ({ ...emptyHud(), wave: config.wave, score: config.carry?.score ?? 0, lives: config.carry?.lives ?? START_LIVES }),
    [config],
  );
  const [hud, setHud] = useState<HudSnapshot>(initialHud);
  const [balls, setBalls] = useState(1);

  const state = useSharedValue<GameState>(() => createGame({ ...config, width: 1, height: 1 }));
  const tick = useSharedValue(0);
  const ready = useSharedValue(false);
  const running = useSharedValue(false);
  const grabDX = useSharedValue(0);
  const starProgress = useSharedValue(0);
  const wideFrac = useSharedValue(0);
  const powerFrac = useSharedValue(0);
  const multFrac = useSharedValue(0);
  const ballCount = useSharedValue(1);

  const handleHud = useCallback(
    (h: HudSnapshot) => {
      setHud(h);
      onHud(h);
    },
    [onHud],
  );

  const { setActive } = useFrameCallback(
    (frame) => {
      'worklet';
      if (!running.value || !ready.value) return;
      const s = state.value;
      const dtMs = frame.timeSincePreviousFrame === null ? 16.7 : frame.timeSincePreviousFrame;
      const dt = Math.min(dtMs, 34) / 1000;
      step(s, dt);
      if (s.events.length > 0) {
        const ev = s.events.slice();
        s.events.length = 0;
        runOnJS(onEvents)(ev);
      }
      s.hudClock += dt;
      if (s.hudClock >= 0.1) {
        s.hudClock = 0;
        runOnJS(handleHud)({
          score: s.score,
          lives: s.lives,
          wave: s.wave,
          phase: s.phase,
          stars: s.stars,
          star2: s.star2,
          star3: s.star3,
          bricksLeft: s.bricksLeft,
          bricksTotal: s.bricksTotal,
          bonus: s.bonus,
          stats: { bricks: s.stats.bricks, powerups: s.stats.powerups, maxCombo: s.stats.maxCombo, livesLost: s.stats.livesLost },
        });
      }
      starProgress.value = s.endless
        ? s.bricksTotal > 0
          ? 1 - s.bricksLeft / s.bricksTotal
          : 0
        : s.star3 > 0
          ? Math.min(1, s.score / s.star3)
          : 0;
      wideFrac.value = Math.min(1, s.boosts.wide / WIDE_DURATION);
      powerFrac.value = Math.min(1, s.boosts.power / POWER_DURATION);
      multFrac.value = Math.min(1, s.boosts.mult / MULT_DURATION);
      let n = 0;
      for (const b of s.balls) if (b.alive) n++;
      ballCount.value = n;
      tick.value += 1;
    },
    false,
  );

  const scene = useDerivedValue(() => {
    tick.value;
    return buildScene(state.value);
  });

  useAnimatedReaction(
    () => ballCount.value,
    (n) => runOnJS(setBalls)(n),
  );

  // The playfield is sized from layout, then the real round state is swapped in.
  const [field, setField] = useState({ w: 0, h: 0 });
  useEffect(() => {
    if (field.w < 10 || field.h < 10) return;
    state.value = createGame({ ...config, width: field.w, height: field.h });
    ready.value = true;
    tick.value += 1;
  }, [field, config, state, ready, tick]);

  useEffect(() => {
    running.value = !paused;
    setActive(!paused);
  }, [paused, running, setActive]);

  // Clean frame/timer cleanup: unregister the callback when the round unmounts.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => () => setActive(false), []);

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .minDistance(0)
        .shouldCancelWhenOutside(false)
        .onBegin((e) => {
          'worklet';
          const s = state.value;
          if (s) grabDX.value = s.paddle.x - e.x;
        })
        .onUpdate((e) => {
          'worklet';
          if (!running.value) return;
          setPaddleX(state.value, e.x + grabDX.value);
        })
        .onFinalize(() => {
          'worklet';
          const s = state.value;
          if (!running.value || !s) return;
          if (s.phase === 'aim') launch(s);
        }),
    [state, grabDX, running],
  );

  const onFieldLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setField((f) => (f.w === width && f.h === height ? f : { w: width, h: height }));
  };

  const fillStyle = useAnimatedStyle(() => ({ width: `${Math.round(Math.min(1, Math.max(0, starProgress.value)) * 100)}%` }));
  const star2Pct = hud.star3 > 0 ? Math.round((hud.star2 / hud.star3) * 100) : 70;
  const beatingHigh = highScore > 0 && hud.score > highScore;
  const showHint = hud.phase === 'aim' && !paused && hud.wave > 0;

  return (
    <View style={styles.root}>
      <View style={styles.hud}>
        <IconButton icon="pause" label="Pause" onPress={onPause} size={38} />
        <View style={styles.hudBlock}>
          <Text style={styles.hudLabel}>{config.mode === 'endless' ? 'Wave' : 'Round'}</Text>
          <Text style={[styles.hudValue, tabular]}>{pad2(Math.max(1, hud.wave))}</Text>
        </View>
        <View style={[styles.hudBlock, styles.hudGrow]}>
          <Text style={styles.hudLabel}>Score</Text>
          <Text style={[styles.hudValue, styles.hudScore, beatingHigh && styles.amber, tabular]} numberOfLines={1} adjustsFontSizeToFit>
            {formatScore(hud.score)}
          </Text>
        </View>
        <View style={styles.hudBlock}>
          <Text style={styles.hudLabel}>Best</Text>
          <Text style={[styles.hudValue, styles.hudSmall, tabular]}>{formatScore(Math.max(highScore, hud.score))}</Text>
        </View>
        {onHome ? <IconButton icon="home" label="Home" onPress={onHome} size={38} /> : null}
        {onSettings ? <IconButton icon="settings" label="Settings" onPress={onSettings} size={38} /> : null}
        <IconButton
          icon={soundOn ? 'sound' : 'soundOff'}
          label={soundOn ? 'Mute sound' : 'Enable sound'}
          onPress={onToggleSound}
          size={38}
          color={soundOn ? colors.text : colors.textDim}
        />
      </View>

      <View style={styles.hudRow2}>
        <View style={styles.hearts}>
          {Array.from({ length: MAX_LIVES }, (_, i) => (
            <Icon key={i} name="heart" size={14} color={i < hud.lives ? '#F43F5E' : '#1E2A4A'} />
          ))}
        </View>
        <View style={styles.starBar}>
          <View style={styles.starTrack}>
            <Animated.View style={[styles.starFill, fillStyle]} />
            <View style={[styles.starMark, { left: `${star2Pct}%` }]} />
          </View>
          <Icon name="star" size={14} color={hud.star3 > 0 && hud.score >= hud.star3 ? '#F59E0B' : '#94A3B8'} />
        </View>
      </View>

      <View style={styles.field} onLayout={onFieldLayout}>
        <GestureDetector gesture={pan}>
          <Canvas style={StyleSheet.absoluteFill} opaque>
            <Picture picture={scene} />
          </Canvas>
        </GestureDetector>
        <View style={styles.chips} pointerEvents="none">
          <BoostChip frac={wideFrac} label="Wide" color={colors.accent} />
          <BoostChip frac={powerFrac} label="Strike" color={colors.hp3} />
          <BoostChip frac={multFrac} label="×2 Score" color={colors.hp2} />
          {balls > 1 ? (
            <View style={[styles.chip, styles.chipOn, { borderColor: colors.amber }]}>
              <Text style={[styles.chipText, { color: colors.amber }]}>{balls} balls</Text>
            </View>
          ) : null}
        </View>
        {showHint ? (
          <View style={styles.hint} pointerEvents="none">
            <Text style={styles.hintText}>Drag to aim · Release to launch</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

function BoostChip({ frac, label, color }: { frac: SharedValue<number>; label: string; color: string }) {
  const chip = useAnimatedStyle(() => ({
    opacity: frac.value > 0 ? 1 : 0,
    transform: [{ scale: frac.value > 0 ? 1 : 0.7 }],
  }));
  const bar = useAnimatedStyle(() => ({ width: `${Math.round(Math.min(1, Math.max(0, frac.value)) * 100)}%` }));
  return (
    <Animated.View style={[styles.chip, { borderColor: color }, chip]}>
      <Text style={[styles.chipText, { color }]}>{label}</Text>
      <View style={styles.chipTrack}>
        <Animated.View style={[styles.chipFill, bar, { backgroundColor: color }]} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  hud: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 8, paddingTop: 6 },
  hudBlock: { minWidth: 44 },
  hudGrow: { flex: 1, alignItems: 'center' },
  hudLabel: { color: colors.textDim, fontSize: 10, fontWeight: '800', letterSpacing: 2, textTransform: 'uppercase' },
  hudValue: { color: colors.text, fontSize: 18, fontWeight: '900', lineHeight: 22 },
  hudScore: { fontSize: 24, lineHeight: 28, maxWidth: '100%' },
  hudSmall: { fontSize: 15, lineHeight: 20 },
  amber: { color: colors.amber },
  hudRow2: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 6 },
  hearts: { flexDirection: 'row', gap: 3 },
  starBar: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  starTrack: { flex: 1, height: 6, borderRadius: 3, backgroundColor: colors.border, overflow: 'hidden' },
  starFill: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: 3, backgroundColor: colors.amber },
  starMark: { position: 'absolute', top: -2, bottom: -2, width: 2, backgroundColor: colors.bg },
  field: { flex: 1, overflow: 'hidden' },
  chips: { position: 'absolute', top: 10, left: 14, right: 14, flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, borderWidth: 1, backgroundColor: colors.surface, opacity: 0 },
  chipOn: { opacity: 1 },
  chipText: { fontSize: 11, fontWeight: '900', letterSpacing: 1.2, textTransform: 'uppercase', fontVariant: ['tabular-nums'] },
  chipTrack: { width: 34, height: 4, borderRadius: 2, backgroundColor: colors.border, overflow: 'hidden' },
  chipFill: { height: '100%', borderRadius: 2 },
  hint: { position: 'absolute', left: 0, right: 0, bottom: 96, alignItems: 'center' },
  hintText: { color: colors.accent, fontSize: 13, fontWeight: '800', letterSpacing: 2, textTransform: 'uppercase', opacity: 0.85 },
});
