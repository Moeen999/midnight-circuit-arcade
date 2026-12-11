import { Pressable, ScrollView, StyleSheet, Switch, Text, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';
import type { ReactNode } from 'react';
import Animated, { FadeIn } from 'react-native-reanimated';
import { colors, radius, space } from '../game/theme';
import { playSfx } from '../lib/audio';
import { Icon, type IconName } from './Icon';

type Variant = 'primary' | 'secondary' | 'ghost' | 'amber' | 'danger';

const VARIANTS: Record<Variant, { bg: string; fg: string; border: string }> = {
  primary: { bg: colors.accent, fg: colors.bg, border: colors.accent },
  secondary: { bg: colors.surface, fg: colors.text, border: colors.border },
  ghost: { bg: 'transparent', fg: colors.accent, border: 'transparent' },
  amber: { bg: colors.amber, fg: colors.bg, border: colors.amber },
  danger: { bg: 'transparent', fg: colors.danger, border: colors.danger },
};

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: Variant;
  icon?: IconName;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  compact?: boolean;
}

export function Button({ title, onPress, variant = 'primary', icon, disabled, style, compact }: ButtonProps) {
  const v = VARIANTS[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      disabled={disabled}
      onPress={() => {
        playSfx('click');
        onPress();
      }}
      style={({ pressed }) => [
        styles.button,
        compact && styles.buttonCompact,
        { backgroundColor: v.bg, borderColor: v.border, opacity: disabled ? 0.4 : pressed ? 0.78 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] },
        style,
      ]}
    >
      {icon ? <Icon name={icon} size={18} color={v.fg} /> : null}
      <Text style={[styles.buttonText, { color: v.fg }]}>{title}</Text>
    </Pressable>
  );
}

/** Square icon button used in headers and the HUD. */
export function IconButton({ icon, onPress, label, color = colors.text, size = 40, disabled }: { icon: IconName; onPress: () => void; label: string; color?: string; size?: number; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={() => {
        playSfx('click');
        onPress();
      }}
      style={({ pressed }) => [
        styles.iconButton,
        { width: size, height: size, opacity: disabled ? 0.4 : pressed ? 0.7 : 1, transform: [{ scale: pressed ? 0.94 : 1 }] },
      ]}
    >
      <Icon name={icon} size={Math.round(size * 0.5)} color={color} />
    </Pressable>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Eyebrow({ children, color = colors.accent, style }: { children: string; color?: string; style?: StyleProp<ViewStyle> }) {
  return <Text style={[styles.eyebrow, { color }, style]}>{children}</Text>;
}

interface ToggleProps {
  label: string;
  description?: string;
  value: boolean;
  onChange: (v: boolean) => void;
  icon?: IconName;
}

export function Toggle({ label, description, value, onChange, icon }: ToggleProps) {
  return (
    <Pressable accessibilityRole="switch" accessibilityState={{ checked: value }} onPress={() => onChange(!value)} style={styles.toggleRow}>
      {icon ? <Icon name={icon} size={20} color={value ? colors.accent : colors.textDim} /> : null}
      <View style={{ flex: 1 }}>
        <Text style={styles.toggleLabel}>{label}</Text>
        {description ? <Text style={styles.toggleDesc}>{description}</Text> : null}
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: colors.border, true: colors.accent }}
        thumbColor={value ? colors.bg : colors.text}
        ios_backgroundColor={colors.border}
      />
    </Pressable>
  );
}

interface ModalShellProps {
  children: ReactNode;
  maxWidth?: number;
}

/** Dark overlay + scrollable card. Fade only — ZoomIn+Skia nested springs can blank the body on some devices. */
export function ModalShell({ children, maxWidth = 420 }: ModalShellProps) {
  const { height } = useWindowDimensions();
  return (
    <Animated.View entering={FadeIn.duration(160)} style={StyleSheet.absoluteFill}>
      <View style={styles.overlay} />
      <View style={styles.modalWrap} pointerEvents="box-none">
        <View style={[styles.modalCard, { maxWidth, maxHeight: height * 0.88 }]}>
          <ScrollView
            bounces={false}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.modalScroll}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
        </View>
      </View>
    </Animated.View>
  );
}

export function ScreenHeader({ title, onBack, right }: { title: string; onBack?: () => void; right?: ReactNode }) {
  return (
    <View style={styles.header}>
      <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
        {onBack ? <IconButton icon="back" label="Back" onPress={onBack} /> : <View style={{ width: 8 }} />}
        <Text style={styles.headerTitle}>{title}</Text>
      </View>
      {right}
    </View>
  );
}

export function Pill({ children, color = colors.accent, icon }: { children: ReactNode; color?: string; icon?: IconName }) {
  return (
    <View style={[styles.pill, { borderColor: color }]}>
      {icon ? <Icon name={icon} size={14} color={color} /> : null}
      <Text style={[styles.pillText, { color }]}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    height: 56,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: space.lg,
  },
  buttonCompact: { height: 44, paddingHorizontal: space.md },
  buttonText: { fontSize: 15, fontWeight: '800', letterSpacing: 1.4, textTransform: 'uppercase' },
  iconButton: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.lg,
  },
  eyebrow: { fontSize: 12, fontWeight: '800', letterSpacing: 3, textTransform: 'uppercase' },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  toggleLabel: { color: colors.text, fontSize: 15, fontWeight: '700' },
  toggleDesc: { color: colors.textDim, fontSize: 12, marginTop: 2 },
  overlay: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(2,6,23,0.82)' },
  modalWrap: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', padding: 20 },
  modalCard: {
    width: '100%',
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    elevation: 14,
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    overflow: 'hidden',
  },
  modalScroll: {
    padding: 24,
    paddingBottom: 28,
  },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.md, paddingVertical: space.sm },
  headerTitle: { color: colors.text, fontSize: 22, fontWeight: '900', letterSpacing: 2, textTransform: 'uppercase', marginLeft: 10 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, borderWidth: 1, backgroundColor: colors.surface },
  pillText: { fontSize: 12, fontWeight: '800', letterSpacing: 1, fontVariant: ['tabular-nums'] },
});
