import { Component, type ErrorInfo, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../game/theme';
import { Button } from './ui';

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

/** Catches unexpected React render errors so players see a recovery screen instead of a blank freeze. */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.warn('[ErrorBoundary]', error.message, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <View style={styles.root} accessibilityLabel="Something went wrong">
        <Text style={styles.title}>Signal lost</Text>
        <Text style={styles.body}>Something went wrong in the arcade. Reload to continue from the home screen.</Text>
        <Button title="Reload arcade" icon="replay" onPress={() => this.setState({ error: null })} />
      </View>
    );
  }
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 14,
  },
  title: { color: colors.text, fontSize: 28, fontWeight: '900', letterSpacing: 1 },
  body: { color: colors.textDim, fontSize: 14, lineHeight: 20, textAlign: 'center', maxWidth: 320, marginBottom: 8 },
});
