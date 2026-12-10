import { usePathname, useRouter } from 'expo-router';
import { BookOpen, CalendarDays, Home, Printer, ShieldCheck, User, ClipboardCheck, Megaphone, Settings } from 'lucide-react-native';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';

import { radius } from '@/constants/theme';
import { useAppTheme } from '@/lib/use-app-theme';
import { useCampusStore } from '@/store/campus-store';

const baseItems = [
  { href: '/', label: 'Home', icon: Home },
  { href: '/timetable', label: 'Timetable', icon: CalendarDays },
  { href: '/notes', label: 'Notes', icon: BookOpen },
  { href: '/print', label: 'Print', icon: Printer },
  { href: '/profile', label: 'Profile', icon: User },
] as const;

export function WebSidebar() {
  const theme = useAppTheme();
  const pathname = usePathname();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const profile = useCampusStore((state) => state.profile);
  const unread = useCampusStore((state) => state.notifications.filter((item) => !item.read).length);

  if (width < 768 || !profile) return null;

  const staff = ['lecturer', 'practical_lecturer', 'cr', 'admin'].includes(profile.role);
  const admin = profile.role === 'admin';
  const items = [
    ...baseItems,
    ...(staff ? [{ href: '/staff/approvals', label: 'Approvals', icon: ClipboardCheck }, { href: '/staff/post', label: 'Post update', icon: Megaphone }] : []),
    ...(admin ? [{ href: '/admin', label: 'Admin', icon: Settings }] : []),
  ];

  return (
    <View
      style={{
        position: 'fixed' as never,
        left: 0,
        top: 0,
        bottom: 0,
        width: 232,
        zIndex: 40,
        backgroundColor: theme.surface,
        borderRightColor: theme.border,
        borderRightWidth: 1,
        padding: 18,
        gap: 4,
      }}
    >
      <View style={{ paddingHorizontal: 8, paddingBottom: 16, borderBottomColor: theme.border, borderBottomWidth: 1, marginBottom: 10 }}>
        <Text style={{ color: theme.text, fontSize: 20, fontWeight: '900', letterSpacing: -0.4 }}>Campus App</Text>
        <Text style={{ color: theme.muted, fontSize: 12, marginTop: 3 }}>BCA pilot · {unread} unread</Text>
      </View>
      {items.map((item) => {
        const Icon = item.icon;
        const active = pathname === item.href;
        return (
          <Pressable
            key={item.href}
            accessibilityRole="link"
            onPress={() => router.push(item.href as never)}
            style={({ pressed }) => ({
              borderRadius: radius.pill,
              backgroundColor: active ? theme.primary : pressed ? theme.surfaceMuted : 'transparent',
              paddingVertical: 11,
              paddingHorizontal: 12,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
            })}
          >
            <Icon size={18} color={active ? theme.onPrimary : theme.text} />
            <Text style={{ color: active ? theme.onPrimary : theme.text, fontWeight: '700' }}>{item.label}</Text>
          </Pressable>
        );
      })}
      <View style={{ marginTop: 'auto', borderTopColor: theme.border, borderTopWidth: 1, paddingTop: 14, paddingHorizontal: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <ShieldCheck size={16} color={theme.green} />
          <Text style={{ color: theme.muted, fontSize: 12, lineHeight: 17, flex: 1 }}>RLS enforced in the database. Demo data is local to this device.</Text>
        </View>
      </View>
    </View>
  );
}
