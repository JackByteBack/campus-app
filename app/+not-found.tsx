import { Stack, useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { useAppTheme } from '@/lib/use-app-theme';

export default function NotFoundScreen() {
  const theme = useAppTheme();
  const router = useRouter();
  return (
    <>
      <Stack.Screen options={{ title: 'Not found' }} />
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: theme.background }}>
        <Text style={{ color: theme.text, fontSize: 24, fontWeight: '800' }}>That screen isn’t here.</Text>
        <Text style={{ color: theme.muted, marginTop: 8, textAlign: 'center' }}>It may be unavailable for your role, or the link is stale.</Text>
        <Pressable accessibilityRole="button" onPress={() => router.replace('/')} style={{ marginTop: 18, backgroundColor: theme.primary, borderRadius: 12, paddingHorizontal: 18, paddingVertical: 12 }}>
          <Text style={{ color: theme.onPrimary, fontWeight: '800' }}>Go home</Text>
        </Pressable>
      </View>
    </>
  );
}
