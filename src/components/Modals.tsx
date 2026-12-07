import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { formatScore, radius, space, tabular } from '../game/theme';
import { playSfx } from '../lib/audio';
import { Icon } from './Icon';
import { Button, Eyebrow, ModalShell, Toggle } from './ui';

/* --------------------------------- stars -------------------------------- */

export function StarRow({ earned, size = 44, animate = false }: { earned: number; size?: number; animate?: boolean }) {
  useEffect(() => {
    if (!animate) return;
    const timers = Array.from({ length: earned }, (_, i) => setTimeout(() => playSfx('star'), 320 + i * 190));
    return () => timers.forEach(clearTimeout);
  }, [earned, animate]);
  return (
    <View style={styles.starRow}>
      {[0, 1, 2].map((i) => {
        const on = i < earned;
        const star = <Icon name="star" size={size} color={on ? '#F59E0B' : '#1E2A4A'} />;
        return (
          <View key={i} style={styles.starSlot}>
            {animate ? (
              <Animated.View entering={on ? ZoomIn.springify().damping(9).delay(260 + i * 190) : ZoomIn.duration(200)}>
                {star}
              </Animated.View>
            ) : (
              star
            )}
          </View>
        );
      })}
    </View>
  );
}

/* --------------------------------- pause -------------------------------- */

interface PauseProps {
  roundLabel: string;
  sound: boolean;
  haptics: boolean;
  onToggleSound: () => void;
  onToggleHaptics: () => void;
  onResume: () => void;
  onRestart: () => void;
  onExit: () => void;
}

export function PauseModal(p: PauseProps) {
  return (
    <ModalShell>
      <View style={{ alignItems: 'center' }}>
        <Icon name="pause" size={36} color="#38BDF8" />
        <Text style={styles.title}>Paused</Text>
        <Text style={styles.subtitle}>{p.roundLabel}</Text>
      </View>
      <View style={{ marginTop: space.lg }}>
        <Toggle icon="sound" label="Sound effects" description="Bounces, breaks and fanfares" value={p.sound} onChange={p.onToggleSound} />
        <Toggle icon="haptic" label="Haptic feedback" description="Subtle vibration on impacts" value={p.haptics} onChange={p.onToggleHaptics} />
      </View>
      <View style={{ gap: 10, marginTop: space.md }}>
        <Button title="Resume" icon="play" onPress={p.onResume} />
        <Button title="Restart round" icon="replay" variant="secondary" onPress={p.onRestart} />
        <Button title="Exit to home" icon="home" variant="ghost" onPress={p.onExit} />
      </View>
    </ModalShell>
  );
}

/* ----------------------------- round complete --------------------------- */

interface CompleteProps {
  eyebrow: string;
  title: string;
  score: number;
  stars: number;
  showStars: boolean;
  newHigh: boolean;
  newBestWave?: boolean;
  pointsEarned: number;
  stats: { bricks: number; powerups: number; maxCombo: number };
  nextLabel: string;
  onNext: () => void;
  onReplay: () => void;
  onHome: () => void;
}

export function RoundCompleteModal(p: CompleteProps) {
  return (
    <ModalShell>
      <View style={{ alignItems: 'center' }}>
        <Eyebrow>{p.eyebrow}</Eyebrow>
        <Text style={styles.title}>{p.title}</Text>
        {p.showStars ? <StarRow earned={p.stars} animate /> : null}
        {p.newHigh ? (
          <View style={styles.badge}>
            <Icon name="trophy" size={14} color="#070B14" />
            <Text style={styles.badgeText}>New high score</Text>
          </View>
        ) : null}
        {p.newBestWave ? (
          <View style={[styles.badge, { backgroundColor: '#38BDF8', marginTop: 8 }]}>
            <Icon name="waves" size={14} color="#070B14" />
            <Text style={styles.badgeText}>Best wave</Text>
          </View>
        ) : null}
        <Text style={[styles.bigScore, tabular]}>{formatScore(p.score)}</Text>
        <Text style={styles.subtitle}>Points</Text>
      </View>
      <View style={styles.statsRow}>
        <Stat label="Bricks" value={p.stats.bricks} />
        <Stat label="Best combo" value={p.stats.maxCombo} />
        <Stat label="Boosts" value={p.stats.powerups} />
      </View>
      <View style={styles.pointsRow}>
        <Icon name="bolt" size={16} color="#F59E0B" />
        <Text style={styles.pointsText}>+{formatScore(p.pointsEarned)} Circuit Points earned</Text>
      </View>
      <View style={{ gap: 10, marginTop: space.md }}>
        <Button title={p.nextLabel} icon="next" onPress={p.onNext} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button title="Replay" icon="replay" variant="secondary" style={{ flex: 1 }} onPress={p.onReplay} />
          <Button title="Home" icon="home" variant="ghost" style={{ flex: 1 }} onPress={p.onHome} />
        </View>
      </View>
    </ModalShell>
  );
}

/* ------------------------------- game over ------------------------------ */

interface OverProps {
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
  onRetry: () => void;
  onHome: () => void;
}

export function GameOverModal(p: OverProps) {
  return (
    <ModalShell>
      <View style={{ alignItems: 'center' }}>
        <Eyebrow color="#FB7185">{p.eyebrow}</Eyebrow>
        <Text style={styles.title}>{p.title}</Text>
        <Text style={styles.reached}>
          {p.reachedLabel} <Text style={[styles.reachedValue, tabular]}>{p.reachedValue}</Text>
        </Text>
        <Text style={[styles.bigScore, tabular]}>{formatScore(p.score)}</Text>
        <Text style={styles.subtitle}>Final score</Text>
        {p.newHigh ? (
          <View style={styles.badge}>
            <Icon name="trophy" size={14} color="#070B14" />
            <Text style={styles.badgeText}>New high score</Text>
          </View>
        ) : null}
        {p.newBestWave ? (
          <View style={[styles.badge, { backgroundColor: '#38BDF8', marginTop: 8 }]}>
            <Icon name="waves" size={14} color="#070B14" />
            <Text style={styles.badgeText}>Best wave</Text>
          </View>
        ) : null}
      </View>
      <View style={styles.statsRow}>
        <Stat label="Best score" value={p.best} />
        {typeof p.bestWave === 'number' ? <Stat label="Best wave" value={p.bestWave} /> : null}
      </View>
      <View style={styles.pointsRow}>
        <Icon name="bolt" size={16} color="#F59E0B" />
        <Text style={styles.pointsText}>+{formatScore(p.pointsEarned)} Circuit Points earned</Text>
      </View>
      <View style={{ gap: 10, marginTop: space.md }}>
        <Button title={p.retryLabel} icon="replay" onPress={p.onRetry} />
        <Button title="Home" icon="home" variant="secondary" onPress={p.onHome} />
      </View>
    </ModalShell>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.stat}>
      <Text style={[styles.statValue, tabular]}>{formatScore(value)}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { color: '#F8FAFC', fontSize: 28, fontWeight: '900', letterSpacing: 2, textTransform: 'uppercase', marginTop: 8, textAlign: 'center' },
  subtitle: { color: '#94A3B8', fontSize: 12, fontWeight: '700', letterSpacing: 2, textTransform: 'uppercase', marginTop: 4 },
  bigScore: { color: '#F8FAFC', fontSize: 44, fontWeight: '900', letterSpacing: 1, marginTop: 14, lineHeight: 52 },
  reached: { color: '#94A3B8', fontSize: 14, fontWeight: '600', marginTop: 6 },
  reachedValue: { color: '#F8FAFC', fontWeight: '800', fontSize: 16 },
  badge: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F59E0B',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  badgeText: { color: '#070B14', fontSize: 12, fontWeight: '900', letterSpacing: 1.5, textTransform: 'uppercase' },
  starRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 14 },
  starSlot: { marginHorizontal: 6 },
  statsRow: { flexDirection: 'row', backgroundColor: '#0B1120', borderRadius: radius.md, borderWidth: 1, borderColor: '#1E2A4A', marginTop: space.lg, paddingVertical: 12 },
  stat: { flex: 1, alignItems: 'center' },
  statValue: { color: '#F8FAFC', fontSize: 20, fontWeight: '800' },
  statLabel: { color: '#94A3B8', fontSize: 11, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase', marginTop: 2 },
  pointsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 12 },
  pointsText: { color: '#F59E0B', fontSize: 13, fontWeight: '700' },
});
