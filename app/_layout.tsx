import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { Platform, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';

import '../global.css';

import { useAppTheme } from '@/lib/use-app-theme';
import { useCampusStore } from '@/store/campus-store';

export const unstable_settings = {
  anchor: '(tabs)',
};

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const theme = useAppTheme();
  const router = useRouter();
  const segments = useSegments();
  const profile = useCampusStore((state) => state.profile);
  const hydrated = useCampusStore((state) => state.hydrated);
  const isRefreshing = useCampusStore((state) => state.isRefreshing);
  const setHydrated = useCampusStore((state) => state.setHydrated);
  const refreshRemote = useCampusStore((state) => state.refreshRemote);

  useEffect(() => {
    const timeout = setTimeout(() => setHydrated(true), Platform.OS === 'web' ? 750 : 1500);
    return () => clearTimeout(timeout);
  }, [setHydrated]);

  useEffect(() => {
    if (hydrated) {
      void refreshRemote().finally(() => SplashScreen.hideAsync());
    }
  }, [hydrated, refreshRemote]);

  useEffect(() => {
    if (!hydrated || isRefreshing) return;

    const route = segments.join('/');
    const inAuthGroup = segments[0] === '(auth)';
    const isOnboarding = route.includes('onboarding');
    const isLogin = inAuthGroup && !isOnboarding;

    if (!profile && !inAuthGroup) {
      router.replace('/login');
      return;
    }

    if (profile && !profile.division_id && !isOnboarding) {
      router.replace('/onboarding');
      return;
    }

    if (profile?.division_id && isLogin) {
      router.replace('/');
    }
  }, [hydrated, isRefreshing, profile, router, segments]);

  if (!hydrated) {
    return (
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.background, zIndex: 1 }}>
        <View style={{ gap: 8, alignItems: 'center' }}>
          <Text style={{ color: theme.muted, fontSize: 13, fontWeight: '700' }}>Loading Campus App…</Text>
        </View>
      </View>
    );
  }

  return (
    <>
      <StatusBar style={theme.background === '#141414' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.background } }}>
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="notes/upload" options={{ presentation: 'modal' }} />
        <Stack.Screen name="notes/[id]" />
        <Stack.Screen name="print/new" options={{ presentation: 'modal' }} />
        <Stack.Screen name="print/[id]" />
        <Stack.Screen name="payments/[id]" />
        <Stack.Screen name="doubts/index" />
        <Stack.Screen name="feedback/new" options={{ presentation: 'modal' }} />
        <Stack.Screen name="staff/approvals" />
        <Stack.Screen name="staff/post" options={{ presentation: 'modal' }} />
        <Stack.Screen name="admin/index" />
      </Stack>
    </>
  );
}
