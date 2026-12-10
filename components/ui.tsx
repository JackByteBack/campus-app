import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { radius } from '@/constants/theme';
import { useAppTheme } from '@/lib/use-app-theme';

export function Card({ children, style }: { children: ReactNode; style?: object }) {
  const theme = useAppTheme();
  return (
    <View
      style={[
        {
          backgroundColor: theme.surface,
          borderColor: theme.border,
          borderWidth: 1,
          borderRadius: radius.lg,
          padding: 16,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function SectionHeader({ title, action }: { title: string; action?: ReactNode }) {
  const theme = useAppTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 8, marginBottom: 8 }}>
      <Text style={{ fontSize: 20, fontWeight: '700', color: theme.text }}>{title}</Text>
      {action ? <View>{action}</View> : null}
    </View>
  );
}

export function EmptyState({ title, body }: { title: string; body: string }) {
  const theme = useAppTheme();
  return (
    <Card>
      <Text style={{ fontSize: 18, fontWeight: '700', color: theme.text }}>{title}</Text>
      <Text style={{ marginTop: 4, fontSize: 14, lineHeight: 20, color: theme.muted }}>{body}</Text>
    </Card>
  );
}

export function Badge({ label, tone = 'neutral' }: { label: string; tone?: 'neutral' | 'good' | 'warn' | 'bad' | 'info' }) {
  const theme = useAppTheme();
  const palette = {
    neutral: { bg: theme.surfaceMuted, fg: theme.text },
    good: { bg: theme.greenSoft, fg: theme.green },
    warn: { bg: theme.amberSoft, fg: theme.amber },
    bad: { bg: theme.redSoft, fg: theme.red },
    info: { bg: theme.blueSoft, fg: theme.blue },
  }[tone];
  return (
    <View style={{ alignSelf: 'flex-start', borderRadius: radius.pill, backgroundColor: palette.bg, paddingHorizontal: 10, paddingVertical: 4 }}>
      <Text style={{ fontSize: 12, fontWeight: '700', color: palette.fg }}>{label}</Text>
    </View>
  );
}
