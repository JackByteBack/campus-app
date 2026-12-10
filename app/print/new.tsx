import * as DocumentPicker from 'expo-document-picker';
import { useRouter } from 'expo-router';
import { ArrowLeft, FileUp, ShieldCheck } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { Field, FormError } from '@/components/FormField';
import { Screen } from '@/components/Screen';
import { Badge, Card, SectionHeader } from '@/components/ui';
import { radius } from '@/constants/theme';
import { formatINR } from '@/lib/format';
import { splitCost } from '@/lib/split';
import { supabase } from '@/lib/supabase';
import { useAppTheme } from '@/lib/use-app-theme';
import { useCampusStore } from '@/store/campus-store';
import type { SplitMode } from '@/lib/types';

const allowedMime = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'image/png',
  'image/jpeg',
]);

export default function NewPrintJobScreen() {
  const theme = useAppTheme();
  const router = useRouter();
  const profile = useCampusStore((state) => state.profile);
  const profiles = useCampusStore((state) => state.profiles);
  const createPrintJob = useCampusStore((state) => state.createPrintJob);
  const [fileName, setFileName] = useState('');
  const [filePath, setFilePath] = useState<string | null>(null);
  const [fileSize, setFileSize] = useState<number | null>(null);
  const [copies, setCopies] = useState('30');
  const [color, setColor] = useState(false);
  const [split, setSplit] = useState<SplitMode>('equal');
  const [ratePerPage, setRatePerPage] = useState('1');
  const [totalAmount, setTotalAmount] = useState('1200');
  const [totalTouched, setTotalTouched] = useState(false);
  const [collectorId, setCollectorId] = useState<string | null>(null);
  const [deadline, setDeadline] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [pages, setPages] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const divisionId = profile?.division_id ?? null;
  const candidates = useMemo(
    () => profiles.filter((item) => item.division_id === divisionId && (item.role === 'student' || item.role === 'cr')),
    [profiles, divisionId],
  );
  const classmates = useMemo(
    () => profiles.filter((item) => item.division_id === divisionId && (!item.batch_id || item.batch_id === profile?.batch_id) && (item.role === 'student' || item.role === 'cr')),
    [profiles, divisionId, profile?.batch_id],
  );

  useEffect(() => {
    if (split === 'per_student' && !totalTouched) {
      const suggested = selected.reduce((sum, id) => sum + Number(pages[id] || '0') * (Number(ratePerPage) || 0), 0) * Math.max(1, Number(copies) || 1);
      if (suggested > 0) setTotalAmount(suggested.toFixed(2));
    }
  }, [split, selected, pages, ratePerPage, copies, totalTouched]);

  const splitPreview = useMemo(() => {
    const total = Number(totalAmount) || 0;
    return splitCost({
      total,
      members: selected.map((id) => ({ id, pages: Number(pages[id] || '0') || 0 })),
      ratePerPage: Number(ratePerPage) || 0,
      mode: split,
    });
  }, [totalAmount, selected, pages, ratePerPage, split]);
  const splitById = new Map(splitPreview.map((item) => [item.id, item.amount]));

  async function pickFile() {
    setError(null);
    const result = await DocumentPicker.getDocumentAsync({ multiple: false, copyToCacheDirectory: true, type: Array.from(allowedMime) });
    if (result.canceled) return;
    const file = result.assets[0];
    if (file.size && file.size > 10 * 1024 * 1024) {
      setError('File is larger than 10 MB');
      return;
    }
    if (file.mimeType && !allowedMime.has(file.mimeType)) {
      setError('Only PDF, DOCX, PPTX, PNG and JPG are allowed');
      return;
    }
    setFileName(file.name);
    setFileSize(file.size ?? null);

    if (supabase && divisionId) {
      setLoading(true);
      try {
        const response = await fetch(file.uri);
        const body = await response.arrayBuffer();
        const path = `${divisionId}/pending-job/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
        const { error: uploadError } = await supabase.storage.from('print-files').upload(path, body, { contentType: file.mimeType ?? undefined });
        if (uploadError) throw uploadError;
        setFilePath(path);
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : 'Upload failed');
      } finally {
        setLoading(false);
      }
    } else if (!supabase) {
      setFilePath(`demo/${Date.now()}-${file.name}`);
    }
  }

  function toggleMember(id: string) {
    setSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  }

  async function submit() {
    setError(null);
    const total = Number(totalAmount);
    const copyCount = Number(copies);
    if (!filePath || !fileName) {
      setError('Choose the file to print');
      return;
    }
    if (!Number.isFinite(copyCount) || copyCount < 1) {
      setError('Copies must be at least 1');
      return;
    }
    if (!Number.isFinite(total) || total <= 0) {
      setError('Total amount must be greater than ₹0');
      return;
    }
    if (!collectorId) {
      setError('Choose the collector');
      return;
    }
    if (selected.length === 0) {
      setError('Choose at least one member');
      return;
    }
    setLoading(true);
    try {
      const id = await createPrintJob({
        filePath,
        fileName,
        copies: copyCount,
        color,
        split,
        collectorId,
        deadline: deadline ? new Date(deadline).toISOString() : null,
        members: selected.map((id) => ({ studentId: id, pages: Number(pages[id] || '0') || null })),
        ratePerPage: Number(ratePerPage) || 0,
        totalAmount: total,
      });
      Alert.alert('Draft saved', 'Confirm the shop price, then mark it sent, ready and collected as the job moves.');
      router.replace(id ? `/print/${id}` : '/print');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not create print job');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen>
      <Pressable accessibilityRole="button" onPress={() => router.back()} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        <ArrowLeft size={18} color={theme.text} />
        <Text style={{ color: theme.text, fontWeight: '800' }}>Print</Text>
      </Pressable>
      <SectionHeader title="New print request" />

      <Card style={{ gap: 12 }}>
        <Pressable accessibilityRole="button" onPress={pickFile} style={({ pressed }) => ({ borderColor: theme.border, borderWidth: 1, borderStyle: 'dashed', borderRadius: radius.lg, padding: 18, alignItems: 'center', gap: 8, backgroundColor: pressed ? theme.surfaceMuted : theme.surface })}>
          <FileUp size={24} color={theme.text} />
          <Text style={{ color: theme.text, fontWeight: '800' }}>{fileName || 'Choose the file to print'}</Text>
          <Text style={{ color: theme.muted, fontSize: 12 }}>{fileSize ? `${Math.round(fileSize / 1024)} KB` : 'PDF, DOCX, PPTX, PNG or JPG · max 10 MB'}</Text>
        </Pressable>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Field label="Copies" value={copies} onChangeText={setCopies} keyboardType="numeric" autoCapitalize="none" />
          </View>
          <Pressable accessibilityRole="button" accessibilityState={{ checked: color }} onPress={() => setColor((value) => !value)} style={{ alignSelf: 'flex-end', minHeight: 44, justifyContent: 'center', borderRadius: radius.md, borderColor: theme.border, borderWidth: 1, paddingHorizontal: 12, backgroundColor: color ? theme.primary : theme.surface }}>
            <Text style={{ color: color ? theme.onPrimary : theme.text, fontWeight: '800' }}>{color ? 'Colour' : 'Black & white'}</Text>
          </Pressable>
        </View>

        <Text style={{ color: theme.text, fontWeight: '800' }}>Split mode</Text>
        <View style={{ flexDirection: 'row', backgroundColor: theme.surfaceMuted, borderRadius: radius.pill, padding: 4 }}>
          {(['equal', 'per_student'] as SplitMode[]).map((mode) => (
            <Pressable key={mode} accessibilityRole="tab" accessibilityState={{ selected: split === mode }} onPress={() => setSplit(mode)} style={{ flex: 1, borderRadius: radius.pill, backgroundColor: split === mode ? theme.surface : 'transparent', paddingVertical: 8, alignItems: 'center' }}>
              <Text style={{ color: theme.text, fontWeight: '800' }}>{mode === 'equal' ? 'Equal split' : 'Per student'}</Text>
            </Pressable>
          ))}
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Field label={split === 'equal' ? 'Shop total (₹)' : 'Rate / page (₹)'} value={split === 'equal' ? totalAmount : ratePerPage} onChangeText={(value) => split === 'equal' ? (setTotalTouched(true), setTotalAmount(value)) : setRatePerPage(value)} keyboardType="numeric" autoCapitalize="none" />
          </View>
          {split === 'per_student' ? (
            <View style={{ flex: 1 }}>
              <Field label="Auto total (₹)" value={totalAmount} onChangeText={(value) => { setTotalTouched(true); setTotalAmount(value); }} keyboardType="numeric" autoCapitalize="none" />
            </View>
          ) : null}
        </View>
        <Field label="Deadline (YYYY-MM-DD, optional)" value={deadline} onChangeText={setDeadline} placeholder="2026-11-12" autoCapitalize="none" />

        <Text style={{ color: theme.text, fontWeight: '800' }}>Collector</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {candidates.map((person) => (
            <Pressable key={person.id} accessibilityRole="button" accessibilityState={{ selected: collectorId === person.id }} onPress={() => setCollectorId(person.id)} style={{ borderRadius: radius.pill, backgroundColor: collectorId === person.id ? theme.primary : theme.surfaceMuted, paddingVertical: 8, paddingHorizontal: 12 }}>
              <Text style={{ color: collectorId === person.id ? theme.onPrimary : theme.text, fontWeight: '800' }}>{person.full_name}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={{ color: theme.text, fontWeight: '800' }}>Members</Text>
        <View style={{ gap: 6 }}>
          {classmates.map((person) => {
            const checked = selected.includes(person.id);
            return (
              <View key={person.id} style={{ borderColor: theme.border, borderWidth: 1, borderRadius: radius.md, padding: 10, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Pressable accessibilityRole="checkbox" accessibilityState={{ checked }} onPress={() => toggleMember(person.id)} style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 1, borderColor: theme.border, backgroundColor: checked ? theme.primary : theme.surface, alignItems: 'center', justifyContent: 'center' }}>
                  {checked ? <Text style={{ color: theme.onPrimary, fontWeight: '900' }}>✓</Text> : null}
                </Pressable>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: theme.text, fontWeight: '800' }}>{person.full_name}</Text>
                  <Text style={{ color: theme.muted, fontSize: 12 }}>Share: {formatINR(splitById.get(person.id) ?? 0)}</Text>
                </View>
                {split === 'per_student' ? (
                  <View style={{ width: 78 }}>
                    <Field label="Pages" value={pages[person.id] ?? ''} onChangeText={(value) => setPages((current) => ({ ...current, [person.id]: value }))} keyboardType="numeric" autoCapitalize="none" />
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: theme.surfaceMuted, borderRadius: radius.md, padding: 12 }}>
          <Text style={{ color: theme.text, fontWeight: '800' }}>Total</Text>
          <Text style={{ color: theme.text, fontWeight: '900', fontSize: 18 }}>{formatINR(Number(totalAmount) || 0)}</Text>
        </View>
        <FormError>{error}</FormError>
        <Button onPress={submit} loading={loading}>Save draft</Button>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <ShieldCheck size={16} color={theme.green} />
          <Text style={{ color: theme.muted, fontSize: 12, lineHeight: 18, flex: 1 }}>Only you or an admin can move this job forward. The collector confirms cash; members never confirm themselves.</Text>
        </View>
      </Card>
    </Screen>
  );
}
