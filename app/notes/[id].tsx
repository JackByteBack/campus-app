import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, Check, Download, FileText, X } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, Linking, Pressable, Text, View } from 'react-native';

import { Screen } from '@/components/Screen';
import { Badge, Card, SectionHeader } from '@/components/ui';
import { radius } from '@/constants/theme';
import { canApprove } from '@/lib/permissions';
import { supabase } from '@/lib/supabase';
import { useAppTheme } from '@/lib/use-app-theme';
import { useCampusStore } from '@/store/campus-store';

export default function NoteDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useAppTheme();
  const router = useRouter();
  const [busy, setBusy] = useState<'approve' | 'reject' | 'open' | null>(null);
  const profile = useCampusStore((state) => state.profile);
  const documents = useCampusStore((state) => state.documents);
  const boards = useCampusStore((state) => state.boards);
  const divisions = useCampusStore((state) => state.divisions);
  const reviewDocument = useCampusStore((state) => state.reviewDocument);
  const document = documents.find((item) => item.id === id);
  const board = boards.find((item) => item.id === document?.board_id);
  const division = divisions.find((item) => item.id === document?.division_id);
  const userCanReview = profile ? canApprove(profile.role) && document?.uploader_id !== profile.id : false;

  async function openFile() {
    if (!document) return;
    setBusy('open');
    try {
      if (supabase) {
        const bucket = document.file_path.split('/')[0] === 'documents' ? 'documents' : 'documents';
        const path = document.file_path.replace(/^documents\//, '');
        const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, 300);
        if (error) throw error;
        if (data?.signedUrl) await Linking.openURL(data.signedUrl);
        return;
      }
      Alert.alert('Demo file', `This demo build does not ship the binary. Stored path: ${document.file_path}`);
    } catch (error) {
      Alert.alert('Could not open file', error instanceof Error ? error.message : 'Unknown error');
    } finally {
      setBusy(null);
    }
  }

  async function review(status: 'approved' | 'rejected') {
    if (!document) return;
    setBusy(status === 'approved' ? 'approve' : 'reject');
    try {
      await reviewDocument(document.id, status);
      Alert.alert(status === 'approved' ? 'Approved' : 'Rejected', status === 'approved' ? 'The document is now visible to the audience.' : 'The uploader will see the rejection.');
    } catch (error) {
      Alert.alert('Review failed', error instanceof Error ? error.message : 'Unknown error');
    } finally {
      setBusy(null);
    }
  }

  if (!document) {
    return (
      <Screen>
        <Pressable accessibilityRole="button" onPress={() => router.back()} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <ArrowLeft size={18} color={theme.text} />
          <Text style={{ color: theme.text, fontWeight: '800' }}>Back</Text>
        </Pressable>
        <Text style={{ color: theme.muted, marginTop: 24 }}>Document not found or not visible to your audience.</Text>
      </Screen>
    );
  }

  return (
    <Screen>
      <Pressable accessibilityRole="button" accessibilityLabel="Back to notes" onPress={() => router.back()} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        <ArrowLeft size={18} color={theme.text} />
        <Text style={{ color: theme.text, fontWeight: '800' }}>Notes</Text>
      </Pressable>

      <Card style={{ padding: 18 }}>
        <View style={{ flexDirection: 'row', gap: 14, alignItems: 'flex-start' }}>
          <View style={{ width: 54, height: 54, borderRadius: radius.lg, backgroundColor: theme.surfaceMuted, alignItems: 'center', justifyContent: 'center' }}>
            <FileText size={26} color={theme.text} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: theme.text, fontSize: 24, lineHeight: 30, fontWeight: '800' }}>{document.title}</Text>
            <Text style={{ color: theme.muted, marginTop: 6 }}>{document.subject?.name ?? 'General'} · {board?.name ?? 'Unassigned board'} · {division?.name ?? 'Division'}</Text>
            <View style={{ flexDirection: 'row', gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
              <Badge label={document.type.replace(/_/g, ' ')} tone="info" />
              <Badge label={document.status} tone={document.status === 'approved' ? 'good' : document.status === 'pending' ? 'warn' : 'bad'} />
              {document.tags?.map((tag) => <Badge key={tag} label={`#${tag}`} />)}
            </View>
          </View>
        </View>
      </Card>

      <SectionHeader title="File" />
      <Card style={{ gap: 10 }}>
        <Text style={{ color: theme.text, fontWeight: '800' }}>{document.file_path.split('/').pop()}</Text>
        <Text style={{ color: theme.muted, fontSize: 13, lineHeight: 19 }}>Stored privately in the documents bucket. Links are signed and expire after five minutes.</Text>
        <Pressable accessibilityRole="button" onPress={openFile} disabled={busy !== null} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: theme.primary, borderRadius: radius.md, padding: 12, opacity: pressed || busy ? 0.8 : 1 })}>
          <Download size={18} color={theme.onPrimary} />
          <Text style={{ color: theme.onPrimary, fontWeight: '800' }}>{busy === 'open' ? 'Opening…' : 'Open / download'}</Text>
        </Pressable>
      </Card>

      <SectionHeader title="Review" />
      <Card>
        <Text style={{ color: theme.muted, lineHeight: 21 }}>Uploaded by {document.uploader?.full_name ?? 'student'} on {new Date(document.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}. Approved documents become visible to the intended audience; pending files stay private to you and approvers.</Text>
        {userCanReview && document.status === 'pending' ? (
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
            <Pressable accessibilityRole="button" onPress={() => review('approved')} disabled={busy !== null} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: theme.greenSoft, borderRadius: radius.md, padding: 12 }}>
              <Check size={18} color={theme.green} />
              <Text style={{ color: theme.green, fontWeight: '800' }}>{busy === 'approve' ? 'Approving…' : 'Approve'}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => review('rejected')} disabled={busy !== null} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: theme.redSoft, borderRadius: radius.md, padding: 12 }}>
              <X size={18} color={theme.red} />
              <Text style={{ color: theme.red, fontWeight: '800' }}>{busy === 'reject' ? 'Rejecting…' : 'Reject'}</Text>
            </Pressable>
          </View>
        ) : (
          <Text style={{ color: theme.muted, marginTop: 10 }}>You can open the file; approval actions are shown only to CR/lecturers who are not the uploader.</Text>
        )}
      </Card>
    </Screen>
  );
}
