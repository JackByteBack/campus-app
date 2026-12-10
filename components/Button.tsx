import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, Text } from 'react-native';

import { radius } from '@/constants/theme';
import { useAppTheme } from '@/lib/use-app-theme';

export function Button({
  children,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
}: {
  children: ReactNode;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  loading?: boolean;
}) {
  const theme = useAppTheme();
  const palette = {
    primary: { bg: theme.primary, fg: theme.onPrimary },
    secondary: { bg: theme.surfaceMuted, fg: theme.text },
    danger: { bg: theme.redSoft, fg: theme.red },
  }[variant];

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => ({
        minHeight: 48,
        borderRadius: radius.pill,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 16,
        backgroundColor: palette.bg,
        opacity: disabled ? 0.5 : pressed ? 0.82 : 1,
      })}
    >
      {loading ? <ActivityIndicator color={palette.fg} /> : <Text style={{ color: palette.fg, fontWeight: '800', fontSize: 15 }}>{children}</Text>}
    </Pressable>
  );
}
