import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CircuitBackdrop, StagePreview } from '../components/CircuitBackdrop';
import { Icon, type IconName } from '../components/Icon';
import { Button, Card, Eyebrow, IconButton, Pill } from '../components/ui';
import { LEVELS } from '../game/levels';
import { colors, formatScore, pad2, tabular } from '../game/theme';
import { useProgress } from '../hooks/useProgress';
import { playSfx } from '../lib/audio';

export default function HomeScreen() {
  const router = useRouter();
  const { progress, totalStars, ballSkin, paddleSkin, setSound, setHaptics } = useProgress();
  const { width } = useWindowDimensions();

  const continueLevel = Math.min(progress.unlockedLevel, LEVELS.length);
  const allCleared = continueLevel >= LEVELS.length && (progress.stars[LEVELS.length] ?? 0) > 0;
  const playLabel = allCleared
    ? `Replay · Round ${pad2(LEVELS.length)}`
    : progress.unlockedLevel > 1
      ? `Continue · Round ${pad2(continueLevel)}`
      : 'Play';
  const heroHeight = Math.round(Math.min(220, Math.max(150, width * 0.46)));
  const playLevel = allCleared ? 1 : continueLevel;

  return (
    <View style={styles.root}>
      <CircuitBackdrop />
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.topBar}>
            <Pill icon="bolt" color={colors.amber}>
              {formatScore(progress.points)} CP
            </Pill>
            <View style={{ flex: 1 }} />
            <IconButton
              icon={progress.sound ? 'sound' : 'soundOff'}
              label={progress.sound ? 'Mute sound effects' : 'Enable sound effects'}
              onPress={() => setSound(!progress.sound)}
              color={progress.sound ? colors.text : colors.textDim}
            />
            <IconButton
              icon="haptic"
              label={progress.haptics ? 'Disable haptic feedback' : 'Enable haptic feedback'}
              onPress={() => setHaptics(!progress.haptics)}
              color={progress.haptics ? colors.text : colors.textDim}
            />
          </View>

          <Animated.View entering={FadeInDown.springify()} style={styles.titleBlock}>
            <Eyebrow>Midnight Circuit</Eyebrow>
            <Text style={styles.title}>Brick Breaker</Text>
            <View style={styles.titleTag}>
              <Text style={styles.titleTagText}>Arcade</Text>
            </View>
          </Animated.View>

          <Card style={styles.heroCard}>
            <StagePreview ball={ballSkin} paddle={paddleSkin} height={heroHeight} />
            <Text style={styles.heroCaption}>
              Equipped · {ballSkin.name} · {paddleSkin.name}
            </Text>
          </Card>

          <View style={styles.stats}>
            <Stat icon="trophy" label="High score" value={formatScore(progress.highScore)} />
            <Stat icon="waves" label="Best wave" value={String(progress.bestWave)} />
            <Stat icon="star" label="Stars" value={`${totalStars}/${LEVELS.length * 3}`} color={colors.amber} />
          </View>

          <View style={styles.actions}>
            <Button title={playLabel} icon="play" onPress={() => router.push({ pathname: '/game', params: { level: String(playLevel) } })} />
            <Button title="Endless mode" icon="waves" variant="secondary" onPress={() => router.push({ pathname: '/game', params: { mode: 'endless' } })} />
            <View style={styles.row}>
              <Button title="Levels" icon="grid" variant="secondary" style={styles.grow} onPress={() => router.push('/levels')} />
              <Button title="Skins" icon="orb" variant="secondary" style={styles.grow} onPress={() => router.push('/skins')} />
            </View>
          </View>

          <Text style={styles.footer}>Local save · No account · Works offline</Text>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel="Privacy policy"
            onPress={() => {
              playSfx('click');
              router.push('/privacy');
            }}
            style={({ pressed }) => [styles.privacyLink, { opacity: pressed ? 0.7 : 1 }]}
          >
            <Text style={styles.privacyText}>Privacy policy</Text>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

function Stat({ icon, label, value, color = colors.text }: { icon: IconName; label: string; value: string; color?: string }) {
  return (
    <View style={styles.stat}>
      <Icon name={icon} size={15} color={colors.textDim} />
      <Text style={[styles.statValue, { color }, tabular]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  safe: { flex: 1 },
  content: { padding: 16, paddingBottom: 32, width: '100%', maxWidth: 560, alignSelf: 'center' },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  titleBlock: { alignItems: 'center', marginTop: 18, marginBottom: 18 },
  title: { color: colors.text, fontSize: 40, lineHeight: 44, fontWeight: '900', letterSpacing: 1.5, textTransform: 'uppercase', fontFamily: 'sans-serif-black', marginTop: 6 },
  titleTag: { marginTop: 8, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999, backgroundColor: colors.amber },
  titleTagText: { color: colors.bg, fontSize: 11, fontWeight: '900', letterSpacing: 3, textTransform: 'uppercase' },
  heroCard: { padding: 0, paddingBottom: 10, overflow: 'hidden', borderRadius: 20 },
  heroCaption: { color: colors.textDim, fontSize: 12, fontWeight: '600', letterSpacing: 0.5, textAlign: 'center', marginTop: 10 },
  stats: { flexDirection: 'row', gap: 10, marginTop: 14 },
  stat: { flex: 1, alignItems: 'center', gap: 4, backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1, borderColor: colors.border, paddingVertical: 12 },
  statValue: { color: colors.text, fontSize: 18, fontWeight: '900' },
  statLabel: { color: colors.textDim, fontSize: 10, fontWeight: '800', letterSpacing: 1.5, textTransform: 'uppercase' },
  actions: { gap: 10, marginTop: 18 },
  row: { flexDirection: 'row', gap: 10 },
  grow: { flex: 1 },
  footer: { color: colors.textDim, fontSize: 12, textAlign: 'center', marginTop: 22, letterSpacing: 0.5 },
  privacyLink: { alignSelf: 'center', marginTop: 10, paddingVertical: 6, paddingHorizontal: 10 },
  privacyText: { color: colors.accent, fontSize: 12, fontWeight: '700', letterSpacing: 0.6 },
});
