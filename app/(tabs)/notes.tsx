import { useRouter } from 'expo-router';
import { FileText, FileUp, Search } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { NotificationBell } from '@/components/NotificationBell';
import { Screen } from '@/components/Screen';
import { Badge, Card, EmptyState, SectionHeader } from '@/components/ui';
import { radius } from '@/constants/theme';
import { canApprove } from '@/lib/permissions';
import { useAppTheme } from '@/lib/use-app-theme';
import { useCampusStore } from '@/store/campus-store';
import type { DocumentType } from '@/lib/types';

const typeLabels: Record<DocumentType, string> = {
  notes: 'Notes',
  assignment: 'Assignment',
  pyq: 'PYQ',
  practical_manual: 'Manual',
  timetable: 'Timetable',
};

export default function NotesScreen() {
  const theme = useAppTheme();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [boardId, setBoardId] = useState<string>('all');
  const profile = useCampusStore((state) => state.profile);
  const documents = useCampusStore((state) => state.documents);
  const boards = useCampusStore((state) => state.boards);
  const divisions = useCampusStore((state) => state.divisions);
  const userIsApprover = profile ? canApprove(profile.role) : false;

  const visible = useMemo(() => {
    return documents.filter((document) => {
      if (!profile) return false;
      const own = document.uploader_id === profile.id;
      const approved = document.status === 'approved';
      const sameAudience = document.division_id === profile.division_id && (!document.batch_id || document.batch_id === profile.batch_id);
      if (!own && !approved && !userIsApprover) return false;
      if (!own && !userIsApprover && !sameAudience) return false;
      if (boardId !== 'all' && document.board_id !== boardId) return false;
      const haystack = [document.title, document.subject?.name, document.board?.name, ...(document.tags ?? []), document.type].join(' ').toLowerCase();
      return haystack.includes(query.trim().toLowerCase());
    });
  }, [documents, profile, userIsApprover, boardId, query]);

  const pendingCount = documents.filter((document) => document.status === 'pending').length;

  return (
    <Screen>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={{ color: theme.muted, fontSize: 12, fontWeight: '800', letterSpacing: 1.4, textTransform: 'uppercase' }}>Notes board</Text>
          <Text style={{ color: theme.text, fontSize: 30, fontWeight: '800', letterSpacing: -0.8 }}>Approved, not forwarded.</Text>
        </View>
        <NotificationBell />
      </View>

      <View
        style={{
          marginTop: 14,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          backgroundColor: theme.surface,
          borderColor: theme.border,
          borderWidth: 1,
          borderRadius: radius.lg,
          paddingHorizontal: 12,
          minHeight: 48,
        }}
      >
        <Search size={18} color={theme.muted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search title, subject, tag or type"
          placeholderTextColor={theme.muted}
          style={{ flex: 1, color: theme.text, fontSize: 15, minHeight: 48 }}
          accessibilityLabel="Search documents"
        />
        {query ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => setQuery('')}>
            <Text style={{ color: theme.blue, fontWeight: '800' }}>Clear</Text>
          </Pressable>
        ) : null}
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
        <Pressable onPress={() => setBoardId('all')} accessibilityRole="button" style={{ borderRadius: radius.pill, backgroundColor: boardId === 'all' ? theme.primary : theme.surfaceMuted, paddingVertical: 8, paddingHorizontal: 12 }}>
          <Text style={{ color: boardId === 'all' ? theme.onPrimary : theme.text, fontWeight: '800' }}>All boards</Text>
        </Pressable>
        {boards.map((board) => (
          <Pressable key={board.id} onPress={() => setBoardId(board.id)} accessibilityRole="button" style={{ borderRadius: radius.pill, backgroundColor: boardId === board.id ? theme.primary : theme.surfaceMuted, paddingVertical: 8, paddingHorizontal: 12 }}>
            <Text style={{ color: boardId === board.id ? theme.onPrimary : theme.text, fontWeight: '800' }}>{board.name}</Text>
          </Pressable>
        ))}
      </View>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginTop: 14 }}>
        <Text style={{ color: theme.muted, fontSize: 13 }}>{visible.length} document{visible.length === 1 ? '' : 's'}</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {userIsApprover ? (
            <Pressable accessibilityRole="button" onPress={() => router.push('/staff/approvals' as never)} style={{ borderRadius: radius.md, borderColor: theme.border, borderWidth: 1, paddingVertical: 8, paddingHorizontal: 10 }}>
              <Text style={{ color: theme.text, fontWeight: '800' }}>Approvals · {pendingCount}</Text>
            </Pressable>
          ) : null}
          <Pressable accessibilityRole="button" onPress={() => router.push('/notes/upload' as never)} style={{ borderRadius: radius.md, backgroundColor: theme.primary, paddingVertical: 8, paddingHorizontal: 12, flexDirection: 'row', gap: 6, alignItems: 'center' }}>
            <FileUp size={16} color={theme.onPrimary} />
            <Text style={{ color: theme.onPrimary, fontWeight: '800' }}>Upload</Text>
          </Pressable>
        </View>
      </View>

      <SectionHeader title="Documents" />
      <View style={{ gap: 10 }}>
        {visible.map((document) => {
          const division = divisions.find((item) => item.id === document.division_id);
          return (
            <Pressable key={document.id} accessibilityRole="link" onPress={() => router.push(`/notes/${document.id}` as never)}>
              <Card style={{ opacity: document.status === 'rejected' ? 0.7 : 1 }}>
                <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
                  <View style={{ width: 44, height: 44, borderRadius: radius.md, backgroundColor: theme.surfaceMuted, alignItems: 'center', justifyContent: 'center' }}>
                    <FileText size={22} color={theme.text} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: theme.text, fontSize: 16, lineHeight: 21, fontWeight: '800' }}>{document.title}</Text>
                    <Text style={{ color: theme.muted, fontSize: 12, marginTop: 4 }}>{document.subject?.name ?? 'General'} · {document.board?.name ?? 'Unassigned'} · {division?.name ?? 'Division'}</Text>
                    <View style={{ flexDirection: 'row', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                      <Badge label={typeLabels[document.type]} tone="info" />
                      <Badge label={document.status} tone={document.status === 'approved' ? 'good' : document.status === 'pending' ? 'warn' : 'bad'} />
                      {document.tags?.slice(0, 3).map((tag) => <Badge key={tag} label={`#${tag}`} tone="neutral" />)}
                    </View>
                    <Text style={{ color: theme.muted, fontSize: 11, marginTop: 8 }}>Uploaded by {document.uploader?.full_name ?? 'student'} · {new Date(document.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</Text>
                  </View>
                </View>
              </Card>
            </Pressable>
          );
        })}
        {visible.length === 0 ? <EmptyState title="Nothing matched" body="Try a different board, clear the search, or upload the file yourself for approval." /> : null}
      </View>
    </Screen>
  );
}
