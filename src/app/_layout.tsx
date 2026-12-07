import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { colors } from '../game/theme';
import { ProgressProvider, useProgress } from '../hooks/useProgress';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <ErrorBoundary>
          <ProgressProvider>
            <StatusBar style="light" />
            <RootNavigation />
          </ProgressProvider>
        </ErrorBoundary>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

/** Hold the stack until local progress has hydrated so saves cannot be overwritten. */
function RootNavigation() {
  const { ready } = useProgress();
  if (!ready) {
    return (
      <View style={styles.boot} accessibilityLabel="Loading save data">
        <Text style={styles.bootTitle}>Midnight Circuit</Text>
        <ActivityIndicator color={colors.accent} style={{ marginTop: 18 }} />
      </View>
    );
  }
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        gestureEnabled: false,
        contentStyle: { backgroundColor: colors.bg },
      }}
    >
      <Stack.Screen name="index" options={{ animation: 'fade' }} />
      <Stack.Screen name="game" options={{ animation: 'fade' }} />
    </Stack>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  boot: { flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
  bootTitle: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
});
