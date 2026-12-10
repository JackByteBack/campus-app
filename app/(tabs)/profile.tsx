import { useRouter } from 'expo-router';
import { LogOut, Shield, UserRound, FileText, MessageSquareText, ChevronRight, Settings } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';

import { NotificationBell } from '@/components/NotificationBell';
import { Screen } from '@/components/Screen';
import { Badge, Card, SectionHeader } from '@/components/ui';
import { radius } from '@/constants/theme';
import { useAppTheme } from '@/lib/use-app-theme';
import { useCampusStore } from '@/store/campus-store';

export default function ProfileScreen() {
  const theme = useAppTheme();
  const router = useRouter();
  const profile = useCampusStore((state) => state.profile);
  const divisions = useCampusStore((state) => state.divisions);
  const batches = useCampusStore((state) => state.batches);
  const signOut = useCampusStore((state) => state.signOut);
  const division = divisions.find((item) => item.id === profile?.division_id);
  const batch = batches.find((item) => item.id === profile?.batch_id);

  const links = [
    { label: 'Anonymous feedback', hint: 'No name attached', icon: MessageSquareText, href: '/feedback/new' },
    { label: 'My doubts', hint: 'Asked and answered', icon: FileText, href: '/doubts' },
    ...(profile && ['cr', 'lecturer', 'practical_lecturer', 'admin'].includes(profile.role) ? [{ label: 'Approvals', hint: 'Pending documents and edge cases', icon: Shield, href: '/staff/approvals' }] : []),
    ...(profile?.role === 'admin' ? [{ label: 'Administration', hint: 'Divisions, batches, subjects and users', icon: Settings, href: '/admin' }] : []),
  ];

  return (
    <Screen>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={{ color: theme.muted, fontSize: 12, fontWeight: '800', letterSpacing: 1.4, textTransform: 'uppercase' }}>Profile</Text>
          <Text style={{ color: theme.text, fontSize: 30, fontWeight: '800', letterSpacing: -0.8 }}>Your desk.</Text>
        </View>
        <NotificationBell />
      </View>

      <Card style={{ marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View style={{ width: 72, height: 72, borderRadius: 24, backgroundColor: theme.primary, alignItems: 'center', justifyContent: 'center' }}>
          <UserRound size={34} color={theme.onPrimary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: theme.text, fontSize: 23, fontWeight: '800' }}>{profile?.full_name ?? 'Not signed in'}</Text>
          <Text style={{ color: theme.muted, marginTop: 2 }}>{division ? `${division.department} ${division.year}${division.name}` : 'Division not set'}{batch ? ` · ${batch.name}` : ''}</Text>
          <View style={{ flexDirection: 'row', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
            <Badge label={profile?.role?.replace(/_/g, ' ') ?? 'guest'} tone={profile?.role === 'admin' ? 'info' : profile?.role === 'lecturer' ? 'good' : 'neutral'} />
            {profile?.upi_id ? <Badge label="UPI set" tone="good" /> : <Badge label="UPI missing" tone="warn" />}
          </View>
        </View>
      </Card>

      <SectionHeader title="Useful links" />
      <View style={{ gap: 8 }}>
        {links.map((link) => {
          const Icon = link.icon;
          return (
            <Pressable key={link.href} accessibilityRole="link" onPress={() => router.push(link.href as never)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: pressed ? theme.surfaceMuted : theme.surface, borderColor: theme.border, borderWidth: 1, borderRadius: radius.lg, padding: 14 })}>
              <Icon size={20} color={theme.text} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: theme.text, fontWeight: '800' }}>{link.label}</Text>
                <Text style={{ color: theme.muted, fontSize: 12, marginTop: 2 }}>{link.hint}</Text>
              </View>
              <ChevronRight size={18} color={theme.muted} />
            </Pressable>
          );
        })}
      </View>

      <SectionHeader title="Data you control" />
      <Card>
        <Text style={{ color: theme.text, fontWeight: '800' }}>What we store</Text>
        <Text style={{ color: theme.muted, lineHeight: 21, marginTop: 6 }}>Your college email, profile and uploads. Anonymous feedback excludes your identity. Print files are scheduled for deletion after the job closes.</Text>
        <Pressable accessibilityRole="link" onPress={() => router.push('/privacy' as never)} style={{ marginTop: 10 }}>
          <Text style={{ color: theme.blue, fontWeight: '800' }}>Open privacy notice →</Text>
        </Pressable>
      </Card>

      <View style={{ marginTop: 18 }}>
        <Pressable accessibilityRole="button" onPress={signOut} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderColor: theme.red, borderWidth: 1, borderRadius: radius.md, padding: 13, opacity: pressed ? 0.8 : 1 })}>
          <LogOut size={18} color={theme.red} />
          <Text style={{ color: theme.red, fontWeight: '800' }}>Sign out</Text>
        </Pressable>
      </View>
    </Screen>
  );
}
