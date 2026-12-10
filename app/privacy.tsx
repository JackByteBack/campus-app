import { useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';

import { Screen } from '@/components/Screen';
import { Card, SectionHeader } from '@/components/ui';
import { useAppTheme } from '@/lib/use-app-theme';

export default function PrivacyScreen() {
  const theme = useAppTheme();
  const router = useRouter();
  return (
    <Screen>
      <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        <ArrowLeft size={18} color={theme.text} />
        <Text style={{ color: theme.text, fontWeight: '700' }}>Back</Text>
      </Pressable>
      <SectionHeader title="Privacy notice — pilot" />
      <Card style={{ gap: 12 }}>
        <Text style={{ color: theme.text, fontWeight: '800', fontSize: 18 }}>What we collect</Text>
        {[
          'College email and profile details you provide: name, role, division, batch and optional UPI ID.',
          'Documents you choose to upload, timetable changes, announcements, print jobs and payment confirmations.',
          'Notifications sent inside the app. Native push is not enabled until you install a pilot build and grant permission.',
        ].map((item) => <Text key={item} style={{ color: theme.muted, lineHeight: 21 }}>• {item}</Text>)}

        <Text style={{ color: theme.text, fontWeight: '800', fontSize: 18 }}>What we do not collect</Text>
        {[
          'Anonymous feedback stores no name, email, IP address, cookie or device identifier.',
          'Passwords — sign-in uses time-limited email codes.',
          'Location, contacts, microphone or camera access. File access happens only when you pick a document.',
        ].map((item) => <Text key={item} style={{ color: theme.muted, lineHeight: 21 }}>• {item}</Text>)}

        <Text style={{ color: theme.text, fontWeight: '800', fontSize: 18 }}>Retention and deletion</Text>
        <Text style={{ color: theme.muted, lineHeight: 22 }}>
          Print files and payment proofs are scheduled for deletion after a print job closes. Pilot data exports and deletion requests go through the college administrator. Do not upload documents containing sensitive health, disciplinary or financial records you do not want your division to see.
        </Text>

        <Text style={{ color: theme.text, fontWeight: '800', fontSize: 18 }}>Your controls</Text>
        <Text style={{ color: theme.muted, lineHeight: 22 }}>
          You may ask the administrator to correct or delete your profile. Signing out removes local session access from this device; demo mode data remains on this device until app storage is cleared.
        </Text>
      </Card>
    </Screen>
  );
}
