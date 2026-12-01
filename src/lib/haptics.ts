import * as Haptics from 'expo-haptics';

let enabled = true;
let lastAt = 0;

export type ImpactStyle = 'light' | 'medium' | 'heavy';
export type NotifyType = 'success' | 'warning' | 'error';

const IMPACT: Record<ImpactStyle, Haptics.ImpactFeedbackStyle> = {
  light: Haptics.ImpactFeedbackStyle.Light,
  medium: Haptics.ImpactFeedbackStyle.Medium,
  heavy: Haptics.ImpactFeedbackStyle.Heavy,
};

const NOTIFY: Record<NotifyType, Haptics.NotificationFeedbackType> = {
  success: Haptics.NotificationFeedbackType.Success,
  warning: Haptics.NotificationFeedbackType.Warning,
  error: Haptics.NotificationFeedbackType.Error,
};

export function setHapticsEnabled(value: boolean): void {
  enabled = value;
}

/** Subtle vibration; a no-op when disabled, unsupported, or fired too rapidly. */
export function impact(style: ImpactStyle = 'light'): void {
  if (!enabled) return;
  const now = Date.now();
  if (now - lastAt < 35) return;
  lastAt = now;
  try {
    Haptics.impactAsync(IMPACT[style]).catch(() => undefined);
  } catch {
    // Haptics unavailable on this device.
  }
}

export function notify(type: NotifyType): void {
  if (!enabled) return;
  lastAt = Date.now();
  try {
    Haptics.notificationAsync(NOTIFY[type]).catch(() => undefined);
  } catch {
    // Haptics unavailable on this device.
  }
}

export function selection(): void {
  if (!enabled) return;
  const now = Date.now();
  if (now - lastAt < 35) return;
  lastAt = now;
  try {
    Haptics.selectionAsync().catch(() => undefined);
  } catch {
    // Haptics unavailable on this device.
  }
}
