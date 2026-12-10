import { useRouter } from 'expo-router';
import { ArrowLeft, Megaphone, CalendarClock } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { Field, FormError } from '@/components/FormField';
import { Screen } from '@/components/Screen';
import { Card, SectionHeader } from '@/components/ui';
import { radius } from '@/constants/theme';
import { canPostAnnouncement, canTargetBatch } from '@/lib/permissions';
import { useAppTheme } from '@/lib/use-app-theme';
import { useCampusStore } from '@/store/campus-store';

export default function StaffPostScreen() {
  const theme = useAppTheme();
  const router = useRouter();
  const [mode, setMode] = useState<'announcement' | 'change'>('announcement');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [batchId, setBatchId] = useState<string | null>(null);
  const [slotId, setSlotId] = useState<string | null>(null);
  const [onDate, setOnDate] = useState(() => new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const [newRoom, setNewRoom] = useState('');
  const [newStart, setNewStart] = useState('');
  const [newEnd, setNewEnd] = useState('');
  const [cancelled, setCancelled] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const profile = useCampusStore((state) => state.profile);
  const batches = useCampusStore((state) => state.batches);
  const slots = useCampusStore((state) => state.slots);
  const createAnnouncement = useCampusStore((state) => state.createAnnouncement);
  const createTimetableChange = useCampusStore((state) => state.createTimetableChange);

  const staff = profile ? canPostAnnouncement(profile.role) : false;
  const divisionId = profile?.division_id ?? null;
  const divisionBatches = useMemo(() => batches.filter((batch) => batch.division_id === divisionId), [batches, divisionId]);
  const postableSlots = useMemo(
    () => (profile && divisionId ? slots.filter((slot) => canTargetBatch(profile, slot.division_id, slot.batch_id)) : []),
    [profile, slots, divisionId],
  );

  useEffect(() => {
    if (!slotId && postableSlots.length > 0) setSlotId(postableSlots[0]?.id ?? null);
  }, [postableSlots, slotId]);

  if (!staff || !profile) {
    return (
      <Screen>
        <Pressable accessibilityRole="button" onPress={() => router.back()} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <ArrowLeft size={18} color={theme.text} />
          <Text style={{ color: theme.text, fontWeight: '800' }}>Back</Text>
        </Pressable>
        <Text style={{ color: theme.muted, marginTop: 24 }}>Only lecturers, practical lecturers and admins can post.</Text>
      </Screen>
    );
  }

  async function submit() {
    setError(null);
    if (!profile?.division_id) {
      setError('Your profile is missing a division');
      return;
    }
    setLoading(true);
    try {
      if (mode === 'announcement') {
        if (title.trim().length < 3 || body.trim().length < 3) throw new Error('Title and message are required');
        if (profile.role === 'practical_lecturer' && !batchId) throw new Error('Practical lecturers must choose a batch');
        await createAnnouncement({ title, body, batchId });
        Alert.alert('Posted', 'The matching students will see this in Home and notifications.');
      } else {
        if (!slotId) throw new Error('Choose a slot');
        if (!/^\d{4}-\d{2}-\d{2}$/.test(onDate)) throw new Error('Date must be YYYY-MM-DD');
        await createTimetableChange({ slotId, onDate, newRoom: newRoom.trim() || null, newStart: newStart.trim() || null, newEnd: newEnd.trim() || null, cancelled, note: body.trim() || title.trim() || 'Timetable updated' });
        Alert.alert('Timetable change posted', 'Matching students will be notified.');
      }
      router.back();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not post');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen>
      <Pressable accessibilityRole="button" onPress={() => router.back()} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        <ArrowLeft size={18} color={theme.text} />
        <Text style={{ color: theme.text, fontWeight: '800' }}>Back</Text>
      </Pressable>
      <SectionHeader title="Post update" />

      <View style={{ flexDirection: 'row', backgroundColor: theme.surfaceMuted, borderRadius: radius.pill, padding: 4, marginBottom: 12 }}>
        {(['announcement', 'change'] as const).map((value) => (
          <Pressable key={value} accessibilityRole="tab" accessibilityState={{ selected: mode === value }} onPress={() => setMode(value)} style={{ flex: 1, borderRadius: radius.pill, backgroundColor: mode === value ? theme.surface : 'transparent', paddingVertical: 9, alignItems: 'center' }}>
            <Text style={{ color: theme.text, fontWeight: '800' }}>{value === 'announcement' ? 'Announcement' : 'Timetable change'}</Text>
          </Pressable>
        ))}
      </View>

      <Card style={{ gap: 12 }}>
        {mode === 'announcement' ? (
          <>
            <Field label="Title" value={title} onChangeText={setTitle} placeholder="Placement drive pre-registration" />
            <Field label="Message" value={body} onChangeText={setBody} multiline placeholder="What changed, who it affects, and what to do next." />
            <Text style={{ color: theme.text, fontWeight: '800' }}>Audience</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              <Pressable accessibilityRole="button" accessibilityState={{ selected: batchId === null }} onPress={() => setBatchId(null)} style={{ borderRadius: radius.pill, backgroundColor: batchId === null ? theme.primary : theme.surfaceMuted, paddingVertical: 8, paddingHorizontal: 12 }}>
                <Text style={{ color: batchId === null ? theme.onPrimary : theme.text, fontWeight: '800' }}>Whole division</Text>
              </Pressable>
              {divisionBatches.map((batch) => (
                <Pressable key={batch.id} accessibilityRole="button" accessibilityState={{ selected: batchId === batch.id }} onPress={() => setBatchId(batch.id)} style={{ borderRadius: radius.pill, backgroundColor: batchId === batch.id ? theme.primary : theme.surfaceMuted, paddingVertical: 8, paddingHorizontal: 12 }}>
                  <Text style={{ color: batchId === batch.id ? theme.onPrimary : theme.text, fontWeight: '800' }}>{batch.name}</Text>
                </Pressable>
              ))}
            </View>
            {profile.role === 'practical_lecturer' ? <Text style={{ color: theme.muted, fontSize: 12 }}>Practical lecturers must choose a batch.</Text> : null}
          </>
        ) : (
          <>
            <Text style={{ color: theme.text, fontWeight: '800' }}>Slot</Text>
            <View style={{ gap: 8 }}>
              {postableSlots.map((slot) => (
                <Pressable key={slot.id} accessibilityRole="button" accessibilityState={{ selected: slotId === slot.id }} onPress={() => setSlotId(slot.id)} style={{ borderColor: slotId === slot.id ? theme.primary : theme.border, borderWidth: slotId === slot.id ? 2 : 1, borderRadius: radius.md, padding: 10 }}>
                  <Text style={{ color: theme.text, fontWeight: '800' }}>{slot.subject?.name ?? 'Slot'} · {slot.start_time.slice(0, 5)}–{slot.end_time.slice(0, 5)}</Text>
                  <Text style={{ color: theme.muted, fontSize: 12, marginTop: 2 }}>{slot.room ?? 'Room TBA'} · {slot.batch_id ? 'Practical' : 'Theory'}</Text>
                </Pressable>
              ))}
              {postableSlots.length === 0 ? <Text style={{ color: theme.muted }}>No assigned slots for your role yet.</Text> : null}
            </View>
            <Field label="Date (YYYY-MM-DD)" value={onDate} onChangeText={setOnDate} placeholder="2026-11-10" autoCapitalize="none" />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}><Field label="New room" value={newRoom} onChangeText={setNewRoom} placeholder="Lab 3" /></View>
              <View style={{ width: 96 }}><Field label="Start" value={newStart} onChangeText={setNewStart} placeholder="15:00" autoCapitalize="none" /></View>
              <View style={{ width: 96 }}><Field label="End" value={newEnd} onChangeText={setNewEnd} placeholder="17:00" autoCapitalize="none" /></View>
            </View>
            <Pressable accessibilityRole="switch" accessibilityState={{ checked: cancelled }} onPress={() => setCancelled((value) => !value)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderColor: theme.border, borderWidth: 1, borderRadius: radius.md, padding: 12 }}>
              <View style={{ width: 44, height: 24, borderRadius: 12, backgroundColor: cancelled ? theme.red : theme.border, padding: 3 }}>
                <View style={{ alignSelf: cancelled ? 'flex-end' : 'flex-start', width: 18, height: 18, borderRadius: 9, backgroundColor: theme.surface }} />
              </View>
              <Text style={{ color: theme.text, fontWeight: '800' }}>Mark as cancelled</Text>
            </Pressable>
            <Field label="Note for students" value={body} onChangeText={setBody} multiline placeholder="A1 Web Tech lab moved to Lab 3, 3–5 PM." />
          </>
        )}
        <FormError>{error}</FormError>
        <Button onPress={submit} loading={loading}>Post update</Button>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          {mode === 'announcement' ? <Megaphone size={16} color={theme.muted} /> : <CalendarClock size={16} color={theme.muted} />}
          <Text style={{ color: theme.muted, fontSize: 12, flex: 1 }}>Notifications are generated for the selected audience.</Text>
        </View>
      </Card>
    </Screen>
  );
}
