import type { ReactNode } from 'react';
import { ScrollView, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAppTheme } from '@/lib/use-app-theme';
import { WebSidebar } from '@/components/WebSidebar';

export function Screen({ children, scroll = true }: { children: ReactNode; scroll?: boolean }) {
  const theme = useAppTheme();
  const { width } = useWindowDimensions();
  const isWide = width >= 768;

  const content = (
    <View
      style={{
        width: '100%',
        maxWidth: isWide ? 1120 : undefined,
        alignSelf: 'center',
        paddingHorizontal: isWide ? 32 : 16,
        paddingLeft: isWide ? 264 : 16,
        paddingTop: 16,
        paddingBottom: 96,
      }}
    >
      {children}
    </View>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }}>
      <WebSidebar />
      {scroll ? (
        <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
          {content}
        </ScrollView>
      ) : (
        content
      )}
    </SafeAreaView>
  );
}
