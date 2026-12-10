import type { ReactNode } from 'react';
import { Text, TextInput, View } from 'react-native';

import { radius } from '@/constants/theme';
import { useAppTheme } from '@/lib/use-app-theme';

export function Field({
  label,
  value,
  onChangeText,
  placeholder,
  multiline = false,
  secureTextEntry = false,
  keyboardType = 'default',
  autoCapitalize = 'sentences',
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  multiline?: boolean;
  secureTextEntry?: boolean;
  keyboardType?: 'default' | 'email-address' | 'numeric';
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
}) {
  const theme = useAppTheme();
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ fontSize: 13, fontWeight: '700', color: theme.text }}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.muted}
        multiline={multiline}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        textContentType={secureTextEntry ? 'oneTimeCode' : 'none'}
        style={{
          minHeight: multiline ? 96 : 48,
          borderColor: theme.border,
          borderWidth: 0,
          borderRadius: radius.sm,
          backgroundColor: theme.field,
          color: theme.text,
          paddingHorizontal: 12,
          paddingVertical: multiline ? 12 : 0,
          textAlignVertical: multiline ? 'top' : 'center',
          fontSize: 15,
        }}
      />
    </View>
  );
}

export function FormError({ children }: { children?: ReactNode }) {
  const theme = useAppTheme();
  if (!children) return null;
  return (
    <Text style={{ color: theme.red, backgroundColor: theme.redSoft, borderRadius: radius.md, padding: 10, fontSize: 13, fontWeight: '600' }}>
      {children}
    </Text>
  );
}
