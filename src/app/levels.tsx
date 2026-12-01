import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CircuitBackdrop } from '../components/CircuitBackdrop';
import { Icon } from '../components/Icon';
import { Pill, ScreenHeader } from '../components/ui';
import { LEVELS } from '../game/levels';
import { colors, pad2, tabular } from '../game/theme';
import { useProgress } from '../hooks/useProgress';

export default function LevelsScreen() {
  const router = useRouter();
  const { progress, totalStars } = useProgress();
  const { width } = useWindowDimensions();
  const cols = width >= 600 ? 6 : 5;
  const tile = Math.floor((Math.min(width, 560) - 32 - (cols - 1) * 10) / cols);

  return (
    <View style={styles.root}>
      <CircuitBackdrop />
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <View style={styles.headerWrap}>
          <ScreenHeader
            title="Rounds"
            onBack={() => router.back()}
            right={
              <Pill icon="star" color={colors.amber}>
                {totalStars} / {LEVELS.length * 3}
              </Pill>
            }
          />
          <Text style={styles.intro}>Clear a round to unlock the next. Earn up to three stars per round by chaining combos and grabbing boosts.</Text>
        </View>
        <ScrollView contentContainerStyle={styles.grid} showsVerticalScrollIndicator={false}>
          {LEVELS.map((lvl, i) => {
            const n = i + 1;
            const unlocked = n <= progress.unlockedLevel;
            const stars = progress.stars[n] ?? 0;
            return (
              <Pressable
                key={n}
                accessibilityRole="button"
                accessibilityLabel={unlocked ? `Round ${n}, ${lvl.name}, ${stars} stars` : `Round ${n}, locked`}
                disabled={!unlocked}
                onPress={() => router.push({ pathname: '/game', params: { level: String(n) } })}
                style={({ pressed }) => [styles.tile, { width: tile, height: tile + 30, opacity: unlocked ? (pressed ? 0.7 : 1) : 0.45 }, stars === 3 && styles.tilePerfect]}
              >
                {unlocked ? <Text style={[styles.tileNum, tabular]}>{pad2(n)}</Text> : <Icon name="lock" size={22} color={colors.textDim} />}
                <Text style={styles.tileName} numberOfLines={1}>
                  {unlocked ? lvl.name : 'Locked'}
                </Text>
                <View style={styles.tileStars}>
                  {[0, 1, 2].map((k) => (
                    <Icon key={k} name="star" size={12} color={k < stars ? colors.amber : '#1E2A4A'} />
                  ))}
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  safe: { flex: 1 },
  headerWrap: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 16 },
  intro: { color: colors.textDim, fontSize: 13, lineHeight: 18, marginTop: 4, marginBottom: 8 },
  grid: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 32, flexDirection: 'row', flexWrap: 'wrap', gap: 10, width: '100%', maxWidth: 560, alignSelf: 'center' },
  tile: { alignItems: 'center', justifyContent: 'center', gap: 4, backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1, borderColor: colors.border, paddingVertical: 8 },
  tilePerfect: { borderColor: colors.amber },
  tileNum: { color: colors.accent, fontSize: 24, fontWeight: '900', lineHeight: 28 },
  tileName: { color: colors.text, fontSize: 10, fontWeight: '700', letterSpacing: 0.3, maxWidth: '100%' },
  tileStars: { flexDirection: 'row', gap: 1, marginTop: 2 },
});
