import { useRouter } from 'expo-router';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CircuitBackdrop } from '../components/CircuitBackdrop';
import { Button, Card, Eyebrow, ScreenHeader } from '../components/ui';
import { colors } from '../game/theme';

const PRIVACY_URL = 'https://Moeen999.github.io/midnight-circuit-arcade/privacy.html';

export default function PrivacyScreen() {
  const router = useRouter();

  return (
    <View style={styles.root}>
      <CircuitBackdrop />
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <View style={styles.headerWrap}>
          <ScreenHeader title="Privacy" onBack={() => router.back()} />
        </View>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <Eyebrow>Local · Offline · No account</Eyebrow>
          <Text style={styles.title}>Privacy Policy</Text>
          <Text style={styles.updated}>Last updated · December 7, 2026</Text>

          <Card style={styles.card}>
            <Text style={styles.heading}>What this app does</Text>
            <Text style={styles.body}>
              Midnight Circuit Arcade is a single-player brick-breaker. It does not create accounts, show ads, or send
              your progress to a game server.
            </Text>

            <Text style={styles.heading}>Stored on your device</Text>
            <Text style={styles.body}>
              Unlocked rounds, stars, high score, best endless wave, Circuit Points, skins, and sound / haptic settings
              are saved locally. Uninstalling the app removes this data.
            </Text>

            <Text style={styles.heading}>Permissions</Text>
            <Text style={styles.body}>
              Optional vibration for haptics and local sound-effect playback. The app does not record from the
              microphone and does not use third-party analytics trackers.
            </Text>

            <Text style={styles.heading}>Contact</Text>
            <Text style={styles.body}>
              For privacy questions, open an issue on the project repository. You can also open the hosted policy page
              used for the Play Store listing.
            </Text>
          </Card>

          <Button
            title="Open hosted privacy page"
            variant="secondary"
            icon="orb"
            onPress={() => {
              void Linking.openURL(PRIVACY_URL);
            }}
          />
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  safe: { flex: 1 },
  headerWrap: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 16 },
  content: { padding: 16, paddingBottom: 40, width: '100%', maxWidth: 560, alignSelf: 'center', gap: 12 },
  title: { color: colors.text, fontSize: 28, fontWeight: '900', letterSpacing: 0.5, marginTop: 4 },
  updated: { color: colors.textDim, fontSize: 13, marginBottom: 4 },
  card: { padding: 16, gap: 8 },
  heading: { color: colors.accent, fontSize: 13, fontWeight: '900', letterSpacing: 1.5, textTransform: 'uppercase', marginTop: 8 },
  body: { color: colors.textDim, fontSize: 14, lineHeight: 21 },
});
