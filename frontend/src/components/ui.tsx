/**
 * Shared UI primitives for UTrain. Every screen builds from these so the
 * 60-30-10 palette and touch targets stay consistent (see src/theme/palette.ts).
 */
import React, { useEffect, useState } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TextProps,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { palette, radius, raised, space, type } from '../theme/palette';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];

/* ------------------------------------------------------------------ Text */

type Role = keyof typeof type;

export function AppText({
  kind = 'body',
  color = palette.ink,
  style,
  ...rest
}: TextProps & { kind?: Role; color?: string; style?: StyleProp<TextStyle> }) {
  return <Text {...rest} style={[type[kind], { color }, style]} />;
}

/* ---------------------------------------------------------------- Button */

type ButtonVariant = 'primary' | 'secondary' | 'ghost';

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  loading = false,
  disabled = false,
  style,
  accessibilityLabel,
  tone = 'ink',
}: {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  /** 'danger' colors the label for destructive actions (never the fill). */
  tone?: 'ink' | 'danger';
}) {
  const inactive = disabled || loading;
  const fg = tone === 'danger' ? palette.danger : palette.ink;
  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: inactive, busy: loading }}
      style={({ pressed }) => [
        styles.buttonBase,
        variant === 'primary' && styles.buttonPrimary,
        variant === 'secondary' && styles.buttonSecondary,
        variant === 'ghost' && styles.buttonGhost,
        pressed && !inactive && { transform: [{ scale: 0.98 }], opacity: 0.9 },
        disabled && !loading && { opacity: 0.45 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={palette.ink} />
      ) : (
        <View style={styles.buttonInner}>
          {icon ? <Ionicons name={icon} size={20} color={fg} /> : null}
          <AppText kind="label" color={fg} numberOfLines={1}>
            {label}
          </AppText>
        </View>
      )}
    </Pressable>
  );
}

/** Square icon-only button with a 48pt target. Always pass a label for screen readers. */
export function IconButton({
  icon,
  label,
  onPress,
  color = palette.ink,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  color?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={4}
      style={({ pressed }) => [styles.iconButton, pressed && { backgroundColor: palette.pressed }]}
    >
      <Ionicons name={icon} size={24} color={color} />
    </Pressable>
  );
}

/* ------------------------------------------------------------------ Card */

/** The 30% surface. Pressable when given onPress. */
export function Card({
  children,
  onPress,
  style,
  accessibilityLabel,
  accessibilityHint,
  selected,
}: {
  children: React.ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  selected?: boolean;
}) {
  if (!onPress) {
    return <View style={[styles.card, style]}>{children}</View>;
  }
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={selected != null ? { selected } : undefined}
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }, style]}
    >
      {children}
    </Pressable>
  );
}

/* ------------------------------------------------------------------ Chip */

/** Selection chip: surface when off, accent (white) with a check when on. */
export function Chip({
  label,
  selected,
  onPress,
  disabled = false,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked: selected, disabled }}
      hitSlop={4}
      style={({ pressed }) => [
        styles.chip,
        selected && styles.chipSelected,
        pressed && { opacity: 0.85 },
        disabled && { opacity: 0.45 },
      ]}
    >
      {selected ? <Ionicons name="checkmark" size={16} color={palette.ink} /> : null}
      <AppText kind="label">
        {label}
      </AppText>
    </Pressable>
  );
}

/* ----------------------------------------------------------------- Field */

export function Field({
  label,
  hint,
  error,
  locked,
  style,
  ...input
}: TextInputProps & { label: string; hint?: string; error?: string | null; locked?: boolean }) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: space.xs }}>
      <AppText kind="label">{label}</AppText>
      {hint ? (
        <AppText kind="caption" color={palette.inkMuted}>
          {hint}
        </AppText>
      ) : null}
      <TextInput
        {...input}
        editable={!locked && input.editable !== false}
        accessibilityLabel={label}
        placeholderTextColor={palette.inkMuted}
        selectionColor={palette.ink}
        onFocus={(e) => {
          setFocused(true);
          input.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          input.onBlur?.(e);
        }}
        style={[
          styles.input,
          input.multiline && { minHeight: 96, textAlignVertical: 'top', paddingTop: 12 },
          focused && { borderColor: palette.ink, borderWidth: 2 },
          !!error && { borderColor: palette.danger, borderWidth: 2 },
          locked && styles.inputLocked,
          style,
        ]}
      />
      {error ? (
        <AppText kind="caption" color={palette.danger}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

/* --------------------------------------------------------------- Stepper */

export function Stepper({
  label,
  value,
  onChange,
  min = 1,
  max = 99,
  compact = false,
}: {
  label: string;
  value: number;
  onChange: (next: number) => void;
  min?: number;
  max?: number;
  compact?: boolean;
}) {
  const btn = (icon: IconName, next: number, a11y: string, disabled: boolean) => (
    <Pressable
      onPress={() => onChange(next)}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      accessibilityState={{ disabled }}
      hitSlop={6}
      style={({ pressed }) => [styles.stepBtn, pressed && { backgroundColor: palette.pressed }, disabled && { opacity: 0.35 }]}
    >
      <Ionicons name={icon} size={18} color={palette.ink} />
    </Pressable>
  );
  return (
    <View style={{ gap: 2, alignItems: compact ? 'center' : 'flex-start' }}>
      <AppText kind="caption" color={palette.inkOnSurface}>
        {label}
      </AppText>
      <View
        style={styles.stepper}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityValue={{ min, max, now: value }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => {
          if (e.nativeEvent.actionName === 'increment') onChange(Math.min(max, value + 1));
          if (e.nativeEvent.actionName === 'decrement') onChange(Math.max(min, value - 1));
        }}
      >
        {btn('remove', Math.max(min, value - 1), `Decrease ${label}`, value <= min)}
        <AppText kind="metric" style={{ minWidth: 28, textAlign: 'center' }}>
          {value}
        </AppText>
        {btn('add', Math.min(max, value + 1), `Increase ${label}`, value >= max)}
      </View>
    </View>
  );
}

/* ---------------------------------------------------------------- Banner */

export function Banner({
  tone,
  message,
  actionLabel,
  onAction,
}: {
  tone: 'error' | 'success';
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const color = tone === 'error' ? palette.danger : palette.ink;
  return (
    <View
      style={styles.banner}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      <Ionicons
        name={tone === 'error' ? 'alert-circle' : 'checkmark-circle'}
        size={22}
        color={color}
        style={{ marginTop: 1 }}
      />
      <AppText kind="body" color={color} style={{ flex: 1 }}>
        {message}
      </AppText>
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} accessibilityRole="button" hitSlop={10} style={styles.bannerAction}>
          <AppText kind="label" style={{ textDecorationLine: 'underline' }}>
            {actionLabel}
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

/* ------------------------------------------------------------- SoonBadge */

export function SoonBadge() {
  return (
    <View style={styles.soon}>
      <AppText kind="caption" color={palette.inkMuted} style={{ fontSize: 11, lineHeight: 14 }}>
        Soon
      </AppText>
    </View>
  );
}

/* ----------------------------------------------------------- Empty state */

export function EmptyState({
  icon,
  title,
  body,
  children,
}: {
  icon: IconName;
  title: string;
  body: string;
  children?: React.ReactNode;
}) {
  return (
    <View style={styles.empty}>
      <Ionicons name={icon} size={36} color={palette.inkMuted} />
      <AppText kind="headline" style={{ textAlign: 'center' }}>
        {title}
      </AppText>
      <AppText kind="body" color={palette.inkMuted} style={{ textAlign: 'center', maxWidth: 320 }}>
        {body}
      </AppText>
      {children ? <View style={{ marginTop: space.sm, alignSelf: 'stretch' }}>{children}</View> : null}
    </View>
  );
}

/* ----------------------------------------------------------------- Sheet */

/**
 * A native modal sheet. iOS: page sheet with swipe-to-dismiss. Android: honours
 * the system Back gesture through onRequestClose. Both avoid the keyboard and
 * respect safe-area insets.
 */
export function Sheet({
  visible,
  onClose,
  title,
  children,
  footer,
  scroll = true,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  scroll?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const isIOS = Platform.OS === 'ios';
  const body = (
    <View
      style={[
        styles.sheet,
        isIOS
          ? { flex: 1 }
          : {
              ...(scroll ? { maxHeight: '92%' } : { height: '92%' }),
              borderTopLeftRadius: radius.lg,
              borderTopRightRadius: radius.lg,
              ...raised,
            },
      ]}
    >
      <View style={styles.sheetHeader}>
        <AppText kind="title" style={{ flex: 1 }} accessibilityRole="header">
          {title}
        </AppText>
        <IconButton icon="close" label="Close" onPress={onClose} />
      </View>
      {scroll ? (
        <ScrollView
          style={{ flexGrow: 0, flexShrink: 1 }}
          contentContainerStyle={{ padding: space.lg, paddingTop: space.sm, gap: space.lg }}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      ) : (
        <View style={{ flex: 1, minHeight: 0 }}>{children}</View>
      )}
      {footer ? (
        <View style={[styles.sheetFooter, { paddingBottom: space.lg + insets.bottom }]}>{footer}</View>
      ) : (
        <View style={{ height: insets.bottom }} />
      )}
    </View>
  );

  return (
    <Modal
      visible={visible}
      onRequestClose={onClose}
      animationType="slide"
      presentationStyle={isIOS ? 'pageSheet' : 'overFullScreen'}
      transparent={!isIOS}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        behavior={isIOS ? 'padding' : undefined}
        style={[{ flex: 1 }, !isIOS && { backgroundColor: palette.scrim, justifyContent: 'flex-end' }]}
      >
        {!isIOS ? (
          <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close" accessibilityRole="button" />
        ) : null}
        <View style={!isIOS ? styles.sheetFrame : { flex: 1 }} pointerEvents="box-none">
          {body}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/* -------------------------------------------------------- Reduced motion */

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then((v) => mounted && setReduced(v)).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => {
      mounted = false;
      sub.remove();
    };
  }, []);
  return reduced;
}

/* ---------------------------------------------------------------- Styles */

const styles = StyleSheet.create({
  buttonBase: {
    minHeight: 52,
    paddingHorizontal: space.lg,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonInner: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  buttonPrimary: { backgroundColor: palette.accent, ...raised },
  buttonSecondary: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: palette.outline },
  buttonGhost: { backgroundColor: 'transparent', minHeight: 48, paddingHorizontal: space.md },
  iconButton: {
    width: 48,
    height: 48,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: palette.surface,
    borderRadius: radius.md,
    padding: space.lg,
  },
  chip: {
    minHeight: 40,
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
    backgroundColor: palette.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
  },
  chipSelected: { backgroundColor: palette.accent },
  input: {
    minHeight: 48,
    borderRadius: radius.sm,
    backgroundColor: palette.accent,
    borderWidth: 1.5,
    borderColor: 'transparent',
    paddingHorizontal: space.md,
    color: palette.ink,
    fontSize: 16,
  },
  inputLocked: { backgroundColor: 'transparent', borderColor: palette.line, color: palette.inkMuted },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.accent,
    borderRadius: radius.pill,
  },
  stepBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.sm,
    backgroundColor: palette.accent,
    borderRadius: radius.md,
    padding: space.md,
  },
  bannerAction: { minHeight: 24, justifyContent: 'center' },
  soon: {
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: radius.pill,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  empty: {
    alignItems: 'center',
    gap: space.sm,
    paddingVertical: space.xxl,
    paddingHorizontal: space.lg,
  },
  sheet: { backgroundColor: palette.canvas, overflow: 'hidden' },
  /** Fills the screen so the sheet's percentage heights resolve; touches outside fall through to the backdrop. */
  sheetFrame: { flex: 1, width: '100%', maxWidth: 640, alignSelf: 'center', justifyContent: 'flex-end' },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: space.lg,
    paddingRight: space.sm,
    paddingTop: space.md,
    paddingBottom: space.xs,
  },
  sheetFooter: {
    flexDirection: 'row',
    gap: space.md,
    paddingHorizontal: space.lg,
    paddingTop: space.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: palette.line,
    backgroundColor: palette.canvas,
  },
});
