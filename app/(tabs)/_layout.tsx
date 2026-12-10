import { Tabs } from 'expo-router';
import { BookOpen, CalendarDays, Home, Printer, User } from 'lucide-react-native';
import { Platform, useWindowDimensions } from 'react-native';

import { useAppTheme } from '@/lib/use-app-theme';

export default function TabLayout() {
  const theme = useAppTheme();
  const { width } = useWindowDimensions();
  const hideTabBar = width >= 768;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.primary,
        tabBarInactiveTintColor: theme.muted,
        tabBarStyle: hideTabBar
          ? { display: 'none' }
          : {
              backgroundColor: theme.surface,
              borderTopColor: theme.border,
              borderTopWidth: 1,
              height: Platform.OS === 'ios' ? 82 : 66,
              paddingBottom: Platform.OS === 'ios' ? 18 : 8,
              paddingTop: 8,
            },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarAccessibilityLabel: 'Home feed', tabBarIcon: ({ color, size }) => <Home size={size + 1} color={color} /> }} />
      <Tabs.Screen name="timetable" options={{ title: 'Today', tabBarAccessibilityLabel: 'Today timetable', tabBarIcon: ({ color, size }) => <CalendarDays size={size + 1} color={color} /> }} />
      <Tabs.Screen name="notes" options={{ title: 'Notes', tabBarAccessibilityLabel: 'Notes boards', tabBarIcon: ({ color, size }) => <BookOpen size={size + 1} color={color} /> }} />
      <Tabs.Screen name="print" options={{ title: 'Print', tabBarAccessibilityLabel: 'Group print requests', tabBarIcon: ({ color, size }) => <Printer size={size + 1} color={color} /> }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarAccessibilityLabel: 'Profile and settings', tabBarIcon: ({ color, size }) => <User size={size + 1} color={color} /> }} />
    </Tabs>
  );
}
