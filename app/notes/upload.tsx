import * as DocumentPicker from 'expo-document-picker';
import { useRouter } from 'expo-router';
import { ArrowLeft, FileUp, ShieldCheck } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { Field, FormError } from '@/components/FormField';
import { Screen } from '@/components/Screen';
import { Badge, Card, SectionHeader } from '@/components/ui';
import { radius } from '@/constants/theme';
import { supabase } from '@/lib/supabase';
import { useAppTheme } from '@/lib/use-app-theme';
import { useCampusStore } from '@/store/campus-store';
import type { DocumentType } from '@/lib/types';

const allowedTypes: Record<string, DocumentType> = {
  notes: 'notes',
  assignment: 'assignment',
  pyq: 'pyq',
  practical_manual: 'practical_manual',
  timetable: 'timetable',
};
const typeOptions = Object.keys(allowedTypes) as DocumentType[];
const allowedMime = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'image/png',
  'image/jpeg',
]);
const allowedExtensions = ['pdf', 'docx', 'pptx', 'png', 'jpg', 'jpeg'];

export default function UploadNoteScreen() {
  const theme = useAppTheme();
  const router = useRouter();
  const profile = useCampusStore((state) => state.profile);
  const divisions = useCampusStore((state) => state.divisions);
  const subjects = useCampusStore((state) => state.subjects);
  const boards = useCampusStore((state) => state.boards);
  const batches = useCampusStore((state) => state.batches);
  const uploadDocument = useCampusStore((state) => state.uploadDocument);
  const [title, setTitle] = useState('');
  const [type, setType] = useState<DocumentType>('notes');
  const [subjectId, setSubjectId] = useState<string | null>(null);
  const [boardId, setBoardId] = useState<string | null>(null);
  const [batchId, setBatchId] = useState<string | null>(null);
  const [tags, setTags] = useState('');
  const [fileName, setFileName] = useState('');
  const [filePath, setFilePath] = useState<string | null>(null);
  const [fileSize, setFileSize] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const divisionBatches = useMemo(() => batches.filter((batch) => batch.division_id === profile?.division_id), [batches, profile?.division_id]);
  const divisionSubjects = useMemo(() => subjects.filter((subject) => subject.division_id === profile?.division_id), [subjects, profile?.division_id]);
  const division = divisions.find((item) => item.id === profile?.division_id);

  async function pickFile() {
    setError(null);
    const result = await DocumentPicker.getDocumentAsync({
      multiple: false,
      copyToCacheDirectory: true,
      type: ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.openxmlformats-officedocument.presentationml.presentation', 'image/png', 'image/jpeg'],
    });
    if (result.canceled) return;
    const file = result.assets[0];
    const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (file.size && file.size > 10 * 1024 * 1024) {
      setError('File is larger than 10 MB');
      return;
    }
    if (!allowedMime.has(file.mimeType ?? '') && !allowedExtensions.includes(extension)) {
      setError('Only PDF, DOCX, PPTX, PNG and JPG are allowed');
      return;
    }
    setFileName(file.name);
    setFileSize(file.size ?? null);

    if (supabase && profile?.division_id) {
      setLoading(true);
      try {
        const response = await fetch(file.uri);
        const body = await response.arrayBuffer();
        const path = `${profile.division_id}/${profile.id}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
        const { error: uploadError } = await supabase.storage.from('documents').upload(path, body, { contentType: file.mimeType ?? undefined, upsert: false });
        if (uploadError) throw uploadError;
        setFilePath(path);
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : 'Upload failed');
      } finally {
        setLoading(false);
      }
    }
  }

  async function submit() {
    setError(null);
    if (!profile?.division_id) {
      setError('Finish onboarding before uploading');
      return;
    }
    if (title.trim().length < 3) {
      setError('Give the document a real title');
      return;
    }
    if (!fileName) {
      setError('Choose a file');
      return;
    }
    setLoading(true);
    try {
      await uploadDocument({
        title,
        type,
        subjectId,
        boardId,
        fileName,
        filePath,
        tags: tags.split(',').map((tag) => tag.trim()).filter(Boolean).slice(0, 8),
        batchId,
      });
      Alert.alert('Uploaded for review', 'A CR or lecturer must approve it before your division sees it.');
      router.back();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Upload failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen>
      <Pressable accessibilityRole="button" onPress={() => router.back()} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        <ArrowLeft size={18} color={theme.text} />
        <Text style={{ color: theme.text, fontWeight: '800' }}>Notes</Text>
      </Pressable>
      <SectionHeader title="Upload document" />

      <Card style={{ gap: 12 }}>
        <Field label="Title" value={title} onChangeText={setTitle} placeholder="Web Technology — Unit 2 MVC notes" />

        <Text style={{ color: theme.text, fontWeight: '800' }}>Type</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {typeOptions.map((value) => (
            <Pressable key={value} accessibilityRole="button" accessibilityState={{ selected: type === value }} onPress={() => setType(value)} style={{ borderRadius: radius.pill, backgroundColor: type === value ? theme.primary : theme.surfaceMuted, paddingVertical: 7, paddingHorizontal: 12 }}>
              <Text style={{ color: type === value ? theme.onPrimary : theme.text, fontWeight: '800' }}>{value.replace(/_/g, ' ')}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={{ color: theme.text, fontWeight: '800' }}>Subject</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {divisionSubjects.map((subject) => (
            <Pressable key={subject.id} accessibilityRole="button" accessibilityState={{ selected: subjectId === subject.id }} onPress={() => setSubjectId(subject.id === subjectId ? null : subject.id)} style={{ borderRadius: radius.pill, borderColor: theme.border, borderWidth: 1, backgroundColor: subjectId === subject.id ? theme.primary : theme.surface, paddingVertical: 7, paddingHorizontal: 12 }}>
              <Text style={{ color: subjectId === subject.id ? theme.onPrimary : theme.text }}>{subject.code ?? subject.name}</Text>
            </Pressable>
          ))}
          {divisionSubjects.length === 0 ? <Text style={{ color: theme.muted }}>No subjects for this division yet.</Text> : null}
        </View>

        <Text style={{ color: theme.text, fontWeight: '800' }}>Board</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {boards.map((board) => (
            <Pressable key={board.id} accessibilityRole="button" accessibilityState={{ selected: boardId === board.id }} onPress={() => setBoardId(board.id === boardId ? null : board.id)} style={{ borderRadius: radius.pill, borderColor: theme.border, borderWidth: 1, backgroundColor: boardId === board.id ? theme.primary : theme.surface, paddingVertical: 7, paddingHorizontal: 12 }}>
              <Text style={{ color: boardId === board.id ? theme.onPrimary : theme.text }}>{board.name}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={{ color: theme.text, fontWeight: '800' }}>Audience</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Pressable accessibilityRole="button" accessibilityState={{ selected: batchId === null }} onPress={() => setBatchId(null)} style={{ borderRadius: radius.pill, backgroundColor: batchId === null ? theme.primary : theme.surfaceMuted, paddingVertical: 7, paddingHorizontal: 12 }}>
            <Text style={{ color: batchId === null ? theme.onPrimary : theme.text, fontWeight: '800' }}>{division?.name ?? 'Division'} — all batches</Text>
          </Pressable>
          {divisionBatches.map((batch) => (
            <Pressable key={batch.id} accessibilityRole="button" accessibilityState={{ selected: batchId === batch.id }} onPress={() => setBatchId(batch.id)} style={{ borderRadius: radius.pill, backgroundColor: batchId === batch.id ? theme.primary : theme.surfaceMuted, paddingVertical: 7, paddingHorizontal: 12 }}>
              <Text style={{ color: batchId === batch.id ? theme.onPrimary : theme.text, fontWeight: '800' }}>{batch.name} only</Text>
            </Pressable>
          ))}
        </View>

        <Field label="Tags (comma separated)" value={tags} onChangeText={setTags} placeholder="exam, mvc, unit-2" autoCapitalize="none" />

        <Pressable accessibilityRole="button" onPress={pickFile} style={({ pressed }) => ({ borderColor: theme.border, borderWidth: 1, borderStyle: 'dashed', borderRadius: radius.lg, padding: 18, alignItems: 'center', gap: 8, backgroundColor: pressed ? theme.surfaceMuted : theme.surface })}>
          <FileUp size={24} color={theme.text} />
          <Text style={{ color: theme.text, fontWeight: '800' }}>{fileName || 'Choose PDF, DOCX, PPTX, PNG or JPG'}</Text>
          <Text style={{ color: theme.muted, fontSize: 12 }}>{fileSize ? `${Math.round(fileSize / 1024)} KB` : 'Max 10 MB. Use college-appropriate material only.'}</Text>
        </Pressable>

        <FormError>{error}</FormError>
        <Button onPress={submit} loading={loading}>Upload for approval</Button>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <ShieldCheck size={16} color={theme.green} />
          <Text style={{ color: theme.muted, fontSize: 12, lineHeight: 18, flex: 1 }}>Only CR/lecturers can approve. Rejected files never reach the board.</Text>
        </View>
      </Card>
    </Screen>
  );
}
