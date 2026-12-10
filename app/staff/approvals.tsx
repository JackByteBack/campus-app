import { useRouter } from 'expo-router';
import { ArrowLeft, Check, FileText, X } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { Alert } from 'react-native';
import { useState } from 'react';

import { NotificationBell } from '@/components/NotificationBell';
import { Screen } from '@/components/Screen';
import { Badge, Card, EmptyState, SectionHeader } from '@/components/ui';
import { radius } from '@/constants/theme';
import { canApprove } from '@/lib/permissions';
import { useAppTheme } from '@/lib/use-app-theme';
import { useCampusStore } from '@/store/campus-store';

export default function ApprovalsScreen() {
  const theme = useAppTheme();
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const profile = useCampusStore((state) => state.profile);
  const documents = useCampusStore((state) => state.documents);
  const reviewDocument = useCampusStore((state) => state.reviewDocument);
  const userCanApprove = profile ? canApprove(profile.role) : false;
  const pending = documents.filter((document) => document.status === 'pending');

  async function review(id: string, status: 'approved' | 'rejected') {
    setBusy(id);
    try {
      await reviewDocument(id, status);
    } catch (error) {
      Alert.alert('Review failed', error instanceof Error ? error.message : 'Unknown error');
    } finally {
      setBusy(null);
    }
  }

  if (!userCanApprove) {
    return (
      <Screen>
        <Pressable accessibilityRole="button" onPress={() => router.back()} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <ArrowLeft size={18} color={theme.text} />
          <Text style={{ color: theme.text, fontWeight: '800' }}>Back</Text>
        </Pressable>
        <Text style={{ color: theme.muted, marginTop: 24 }}>Only CR, lecturers, practical lecturers and admins can review uploads.</Text>
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={{ color: theme.muted, fontSize: 12, fontWeight: '800', letterSpacing: 1.4, textTransform: 'uppercase' }}>Approvals</Text>
          <Text style={{ color: theme.text, fontSize: 30, fontWeight: '800', letterSpacing: -0.8 }}>Keep the board clean.</Text>
        </View>
        <NotificationBell />
      </View>

      <SectionHeader title={`${pending.length} waiting`} />
      <View style={{ gap: 10 }}>
        {pending.map((document) => (
          <Card key={document.id}>
            <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
              <View style={{ width: 44, height: 44, borderRadius: radius.md, backgroundColor: theme.surfaceMuted, alignItems: 'center', justifyContent: 'center' }}>
                <FileText size={22} color={theme.text} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: theme.text, fontSize: 17, lineHeight: 22, fontWeight: '800' }}>{document.title}</Text>
                <Text style={{ color: theme.muted, fontSize: 12, marginTop: 4 }}>{document.subject?.name ?? 'General'} · {document.board?.name ?? 'No board'} · {document.uploader?.full_name ?? 'Student'}</Text>
                <Text style={{ color: theme.muted, fontSize: 11, marginTop: 2 }}>{new Date(document.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</Text>
                <View style={{ flexDirection: 'row', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                  <Badge label={document.type.replace(/_/g, ' ')} tone="info" />
                  <Badge label="pending" tone="warn" />
                  {document.tags?.map((tag) => <Badge key={tag} label={`#${tag}`} />)}
                </View>
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
                  <Pressable accessibilityRole="button" onPress={() => review(document.id, 'approved')} disabled={busy !== null} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: theme.greenSoft, borderRadius: radius.md, padding: 11 }}>
                    <Check size={17} color={theme.green} />
                    <Text style={{ color: theme.green, fontWeight: '800' }}>Approve</Text>
                  </Pressable>
                  <Pressable accessibilityRole="button" onPress={() => review(document.id, 'rejected')} disabled={busy !== null} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: theme.redSoft, borderRadius: radius.md, padding: 11 }}>
                    <X size={17} color={theme.red} />
                    <Text style={{ color: theme.red, fontWeight: '800' }}>Reject</Text>
                  </Pressable>
                </View>
                <Pressable accessibilityRole="link" onPress={() => router.push(`/notes/${document.id}` as never)} style={{ marginTop: 10 }}>
                  <Text style={{ color: theme.blue, fontWeight: '800' }}>Open file and check →</Text>
                </Pressable>
              </View>
            </View>
          </Card>
        ))}
        {pending.length === 0 ? <EmptyState title="Nothing pending" body="Your queue is clear. The next upload will ping you here and in notifications." /> : null}
      </View>
    </Screen>
  );
}
