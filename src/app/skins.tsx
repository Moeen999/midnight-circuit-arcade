import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CircuitBackdrop, SkinPreview } from '../components/CircuitBackdrop';
import { Icon, type IconName } from '../components/Icon';
import { Button, Card, Eyebrow, Pill, ScreenHeader } from '../components/ui';
import { BALL_SKINS, PADDLE_SKINS } from '../game/skins';
import { colors, formatScore } from '../game/theme';
import type { SkinKind, SkinSpec } from '../game/types';
import { useProgress } from '../hooks/useProgress';

export default function SkinsScreen() {
  const router = useRouter();
  const api = useProgress();
  const { progress, ballSkin, paddleSkin } = api;
  const [kind, setKind] = useState<SkinKind>('ball');
  const [selectedId, setSelectedId] = useState<string>(ballSkin.id);
  const { width } = useWindowDimensions();
  const list = kind === 'ball' ? BALL_SKINS : PADDLE_SKINS;
  const selected = list.find((s) => s.id === selectedId) ?? list[0];
  const previewBall = kind === 'ball' ? selected : ballSkin;
  const previewPaddle = kind === 'paddle' ? selected : paddleSkin;
  const unlocked = progress.unlocked.includes(selected.id);
  const equipped = kind === 'ball' ? progress.equippedBall === selected.id : progress.equippedPaddle === selected.id;
  const canAfford = progress.points >= selected.cost;
  const cols = width >= 600 ? 4 : 2;
  const tileWidth = Math.floor((Math.min(width, 560) - 32 - (cols - 1) * 12) / cols);

  const select = (k: SkinKind, id: string) => {
    setKind(k);
    setSelectedId(id);
  };

  return (
    <View style={styles.root}>
      <CircuitBackdrop />
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <View style={styles.headerWrap}>
          <ScreenHeader
            title="Skins"
            onBack={() => router.back()}
            right={
              <Pill icon="bolt" color={colors.amber}>
                {formatScore(progress.points)} CP
              </Pill>
            }
          />
        </View>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <Card style={styles.previewCard}>
            <SkinPreview key={`${kind}-${selected.id}`} kind={kind} ball={previewBall} paddle={previewPaddle} animated height={190} />
            <View style={styles.previewInfo}>
              <View style={styles.previewHead}>
                <Eyebrow>{kind === 'ball' ? 'Ball skin' : 'Paddle skin'}</Eyebrow>
                <View style={{ flex: 1 }} />
                {equipped ? (
                  <Pill icon="check" color={colors.success}>
                    Equipped
                  </Pill>
                ) : null}
              </View>
              <Text style={styles.skinName}>{selected.name}</Text>
              <Text style={styles.skinTag}>{selected.tagline}</Text>
              <View style={{ marginTop: 14 }}>
                {equipped ? (
                  <Button title="Equipped" variant="secondary" icon="check" disabled onPress={() => undefined} />
                ) : unlocked ? (
                  <Button title="Equip" icon="check" onPress={() => api.equipSkin(kind, selected.id)} />
                ) : (
                  <Button
                    title={`Unlock · ${formatScore(selected.cost)} CP`}
                    icon="bolt"
                    variant="amber"
                    disabled={!canAfford}
                    onPress={() => {
                      if (api.unlockSkin(selected.id)) api.equipSkin(kind, selected.id);
                    }}
                  />
                )}
              </View>
              {!unlocked && !canAfford ? <Text style={styles.needMore}>Earn Circuit Points by clearing rounds and chasing high scores.</Text> : null}
            </View>
          </Card>

          <Text style={styles.section}>Ball skins</Text>
          <View style={styles.grid}>
            {BALL_SKINS.map((s) => (
              <SkinTile
                key={s.id}
                skin={s}
                width={tileWidth}
                selected={kind === 'ball' && selected.id === s.id}
                unlocked={progress.unlocked.includes(s.id)}
                equipped={progress.equippedBall === s.id}
                onPress={() => select('ball', s.id)}
              />
            ))}
          </View>

          <Text style={styles.section}>Paddle skins</Text>
          <View style={styles.grid}>
            {PADDLE_SKINS.map((s) => (
              <SkinTile
                key={s.id}
                skin={s}
                width={tileWidth}
                selected={kind === 'paddle' && selected.id === s.id}
                unlocked={progress.unlocked.includes(s.id)}
                equipped={progress.equippedPaddle === s.id}
                onPress={() => select('paddle', s.id)}
              />
            ))}
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

function SkinTile({ skin, width, selected, unlocked, equipped, onPress }: { skin: SkinSpec; width: number; selected: boolean; unlocked: boolean; equipped: boolean; onPress: () => void }) {
  const status: { icon: IconName; text: string; color: string } = equipped
    ? { icon: 'check', text: 'Equipped', color: colors.success }
    : unlocked
      ? { icon: 'check', text: 'Owned', color: colors.textDim }
      : { icon: 'lock', text: `${formatScore(skin.cost)} CP`, color: colors.amber };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${skin.name}, ${status.text}`}
      onPress={onPress}
      style={({ pressed }) => [styles.tile, { width, borderColor: selected ? colors.accent : colors.border, opacity: pressed ? 0.75 : 1 }]}
    >
      <View style={styles.tilePreview}>
        <SkinPreview kind={skin.kind} ball={skin} paddle={skin} animated={false} height={84} />
      </View>
      <Text style={[styles.tileName, selected && { color: colors.accent }]}>{skin.name}</Text>
      <View style={styles.tileStatus}>
        <Icon name={status.icon} size={12} color={status.color} />
        <Text style={[styles.tileStatusText, { color: status.color }]}>{status.text}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  safe: { flex: 1 },
  headerWrap: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 16 },
  content: { padding: 16, paddingBottom: 40, width: '100%', maxWidth: 560, alignSelf: 'center' },
  previewCard: { padding: 0, overflow: 'hidden', borderRadius: 20 },
  previewInfo: { padding: 16 },
  previewHead: { flexDirection: 'row', alignItems: 'center' },
  skinName: { color: colors.text, fontSize: 26, fontWeight: '900', letterSpacing: 0.5, marginTop: 4 },
  skinTag: { color: colors.textDim, fontSize: 14, marginTop: 4, lineHeight: 19 },
  needMore: { color: colors.textDim, fontSize: 12, marginTop: 10, lineHeight: 16 },
  section: { color: colors.text, fontSize: 14, fontWeight: '900', letterSpacing: 2.5, textTransform: 'uppercase', marginTop: 24, marginBottom: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: { backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1.5, padding: 8 },
  tilePreview: { borderRadius: 12, overflow: 'hidden' },
  tileName: { color: colors.text, fontSize: 14, fontWeight: '800', marginTop: 8 },
  tileStatus: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  tileStatusText: { fontSize: 11, fontWeight: '700', letterSpacing: 0.5, fontVariant: ['tabular-nums'] },
});
