import { useRouter } from 'expo-router';
import { ArrowLeft, Search, ShieldCheck, Users, Building2, BookOpenCheck, Layers3 } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Alert, Pressable, Text, TextInput, View } from 'react-native';

import { Button } from '@/components/Button';
import { Field, FormError } from '@/components/FormField';
import { NotificationBell } from '@/components/NotificationBell';
import { Screen } from '@/components/Screen';
import { Badge, Card, SectionHeader } from '@/components/ui';
import { radius } from '@/constants/theme';
import { useAppTheme } from '@/lib/use-app-theme';
import { useCampusStore } from '@/store/campus-store';
import type { UserRole } from '@/lib/types';

const roles: UserRole[] = ['student', 'cr', 'lecturer', 'practical_lecturer', 'admin'];

export default function AdminScreen() {
  const theme = useAppTheme();
  const router = useRouter();
  const [tab, setTab] = useState<'users' | 'divisions' | 'batches' | 'subjects'>('users');
  const [query, setQuery] = useState('');
  const [divisionForm, setDivisionForm] = useState({ id: '', department: 'BCA', year: '3', name: '' });
  const [batchForm, setBatchForm] = useState({ id: '', divisionId: '', name: '' });
  const [subjectForm, setSubjectForm] = useState({ id: '', divisionId: '', name: '', code: '' });
  const [selectedProfile, setSelectedProfile] = useState<string | null>(null);
  const [role, setRole] = useState<UserRole>('student');
  const [divisionId, setDivisionId] = useState<string | null>(null);
  const [batchId, setBatchId] = useState<string | null>(null);
  const [upiId, setUpiId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const profile = useCampusStore((state) => state.profile);
  const profiles = useCampusStore((state) => state.profiles);
  const divisions = useCampusStore((state) => state.divisions);
  const batches = useCampusStore((state) => state.batches);
  const subjects = useCampusStore((state) => state.subjects);
  const feedbackCount = useCampusStore((state) => state.feedbackCount);
  const upsertDivision = useCampusStore((state) => state.upsertDivision);
  const upsertBatch = useCampusStore((state) => state.upsertBatch);
  const upsertSubject = useCampusStore((state) => state.upsertSubject);
  const adminSetProfile = useCampusStore((state) => state.adminSetProfile);

  const filteredProfiles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return profiles.filter((item) => !q || [item.full_name, item.role, item.upi_id ?? ''].join(' ').toLowerCase().includes(q));
  }, [profiles, query]);
  const visibleBatches = useMemo(() => batches.filter((batch) => !divisionId || batch.division_id === divisionId), [batches, divisionId]);
  const selected = profiles.find((item) => item.id === selectedProfile);

  if (profile?.role !== 'admin') {
    return (
      <Screen>
        <Pressable accessibilityRole="button" onPress={() => router.back()} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <ArrowLeft size={18} color={theme.text} />
          <Text style={{ color: theme.text, fontWeight: '800' }}>Back</Text>
        </Pressable>
        <Text style={{ color: theme.muted, marginTop: 24 }}>Administrator access only.</Text>
      </Screen>
    );
  }

  function startEditProfile(id: string) {
    const item = profiles.find((entry) => entry.id === id);
    if (!item) return;
    setSelectedProfile(id);
    setRole(item.role);
    setDivisionId(item.division_id);
    setBatchId(item.batch_id);
    setUpiId(item.upi_id ?? '');
  }

  async function saveProfile() {
    if (!selectedProfile) return;
    setLoading(true);
    setError(null);
    try {
      await adminSetProfile(selectedProfile, role, divisionId, batchId, upiId.trim() || null);
      Alert.alert('Saved', 'Profile updated. The user will see the new role on their next refresh.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save profile');
    } finally {
      setLoading(false);
    }
  }

  async function saveDivision() {
    setError(null);
    const year = Number(divisionForm.year);
    if (!divisionForm.department.trim() || !divisionForm.name.trim() || !Number.isFinite(year)) {
      setError('Department, year and division name are required');
      return;
    }
    try {
      await upsertDivision({ id: divisionForm.id || undefined, department: divisionForm.department.trim(), year, name: divisionForm.name.trim() });
      setDivisionForm({ id: '', department: 'BCA', year: '3', name: '' });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save division');
    }
  }

  async function saveBatch() {
    setError(null);
    if (!batchForm.divisionId || !batchForm.name.trim()) {
      setError('Choose a division and enter a batch name');
      return;
    }
    try {
      await upsertBatch({ id: batchForm.id || undefined, division_id: batchForm.divisionId, name: batchForm.name.trim() });
      setBatchForm({ id: '', divisionId: batchForm.divisionId, name: '' });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save batch');
    }
  }

  async function saveSubject() {
    setError(null);
    if (!subjectForm.name.trim()) {
      setError('Subject name is required');
      return;
    }
    try {
      await upsertSubject({ id: subjectForm.id || undefined, name: subjectForm.name.trim(), code: subjectForm.code.trim() || null, division_id: subjectForm.divisionId || null });
      setSubjectForm({ id: '', divisionId: subjectForm.divisionId, name: '', code: '' });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save subject');
    }
  }

  const tabs = [
    { id: 'users', label: 'Users', icon: Users },
    { id: 'divisions', label: 'Divisions', icon: Building2 },
    { id: 'batches', label: 'Batches', icon: Layers3 },
    { id: 'subjects', label: 'Subjects', icon: BookOpenCheck },
  ] as const;

  return (
    <Screen>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={{ color: theme.muted, fontSize: 12, fontWeight: '800', letterSpacing: 1.4, textTransform: 'uppercase' }}>Administration</Text>
          <Text style={{ color: theme.text, fontSize: 30, fontWeight: '800', letterSpacing: -0.8 }}>One setup, fewer fires.</Text>
        </View>
        <NotificationBell />
      </View>

      <Card style={{ marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: theme.surface }}>
        <ShieldCheck size={22} color={theme.green} />
        <Text style={{ color: theme.muted, flex: 1, lineHeight: 20 }}><Text style={{ color: theme.text, fontWeight: '800' }}>{feedbackCount} anonymous feedback entries</Text> received. Names are never attached; bodies are visible only to admins.</Text>
      </Card>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 12 }}>
        {tabs.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <Pressable key={item.id} accessibilityRole="tab" accessibilityState={{ selected: active }} onPress={() => setTab(item.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: radius.pill, backgroundColor: active ? theme.primary : theme.surfaceMuted, paddingVertical: 8, paddingHorizontal: 12 }}>
              <Icon size={15} color={active ? theme.onPrimary : theme.text} />
              <Text style={{ color: active ? theme.onPrimary : theme.text, fontWeight: '800' }}>{item.label}</Text>
            </Pressable>
          );
        })}
      </View>

      <FormError>{error}</FormError>

      {tab === 'users' ? (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: theme.surface, borderColor: theme.border, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: 10, marginBottom: 10 }}>
            <Search size={17} color={theme.muted} />
            <TextInputLike value={query} onChangeText={setQuery} placeholder="Search name or role" />
          </View>
          <View style={{ gap: 8 }}>
            {filteredProfiles.map((item) => (
              <Pressable key={item.id} accessibilityRole="button" onPress={() => startEditProfile(item.id)} style={({ pressed }) => [{
                backgroundColor: selectedProfile === item.id ? theme.blueSoft : pressed ? theme.surfaceMuted : theme.surface,
                borderColor: selectedProfile === item.id ? theme.blue : theme.border,
                borderWidth: 1,
                borderRadius: radius.lg,
                padding: 12,
              }]}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
                  <Text style={{ color: theme.text, fontWeight: '800', flex: 1 }}>{item.full_name}</Text>
                  <Badge label={item.role.replace(/_/g, ' ')} tone={item.role === 'admin' ? 'info' : item.role === 'cr' ? 'warn' : 'neutral'} />
                </View>
                <Text style={{ color: theme.muted, fontSize: 12, marginTop: 4 }}>{divisions.find((d) => d.id === item.division_id)?.name ?? 'No division'}{item.batch_id ? ` · ${batches.find((b) => b.id === item.batch_id)?.name ?? 'batch'}` : ''}{item.upi_id ? ` · ${item.upi_id}` : ''}</Text>
              </Pressable>
            ))}
          </View>

          {selected ? (
            <Card style={{ marginTop: 12, gap: 10 }}>
              <Text style={{ color: theme.text, fontSize: 18, fontWeight: '800' }}>Edit {selected.full_name}</Text>
              <Text style={{ color: theme.muted, fontSize: 12 }}>Role and audience controls are audited. Users cannot change their own role.</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {roles.map((value) => (
                  <Pressable key={value} accessibilityRole="button" accessibilityState={{ selected: role === value }} onPress={() => setRole(value)} style={{ borderRadius: radius.pill, backgroundColor: role === value ? theme.primary : theme.surfaceMuted, paddingVertical: 7, paddingHorizontal: 10 }}>
                    <Text style={{ color: role === value ? theme.onPrimary : theme.text, fontWeight: '800' }}>{value.replace(/_/g, ' ')}</Text>
                  </Pressable>
                ))}
              </View>
              <Text style={{ color: theme.text, fontWeight: '800' }}>Division</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {divisions.map((division) => (
                  <Pressable key={division.id} accessibilityRole="button" accessibilityState={{ selected: divisionId === division.id }} onPress={() => { setDivisionId(division.id); setBatchId(null); }} style={{ borderRadius: radius.pill, backgroundColor: divisionId === division.id ? theme.primary : theme.surfaceMuted, paddingVertical: 7, paddingHorizontal: 10 }}>
                    <Text style={{ color: divisionId === division.id ? theme.onPrimary : theme.text, fontWeight: '800' }}>{division.department} {division.year}{division.name}</Text>
                  </Pressable>
                ))}
              </View>
              <Text style={{ color: theme.text, fontWeight: '800' }}>Batch</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {visibleBatches.map((batch) => (
                  <Pressable key={batch.id} accessibilityRole="button" accessibilityState={{ selected: batchId === batch.id }} onPress={() => setBatchId(batch.id)} style={{ borderRadius: radius.pill, backgroundColor: batchId === batch.id ? theme.primary : theme.surfaceMuted, paddingVertical: 7, paddingHorizontal: 10 }}>
                    <Text style={{ color: batchId === batch.id ? theme.onPrimary : theme.text, fontWeight: '800' }}>{batch.name}</Text>
                  </Pressable>
                ))}
                {divisionId && visibleBatches.length === 0 ? <Text style={{ color: theme.muted }}>No batches yet.</Text> : null}
              </View>
              <Field label="UPI ID (optional)" value={upiId} onChangeText={setUpiId} placeholder="name@okaxis" autoCapitalize="none" />
              <Button onPress={saveProfile} loading={loading}>Save user</Button>
            </Card>
          ) : null}
        </>
      ) : null}

      {tab === 'divisions' ? (
        <>
          <Card style={{ gap: 10 }}>
            <Text style={{ color: theme.text, fontSize: 18, fontWeight: '800' }}>{divisionForm.id ? 'Edit division' : 'Add division'}</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1 }}><Field label="Department" value={divisionForm.department} onChangeText={(value) => setDivisionForm((form) => ({ ...form, department: value }))} autoCapitalize="characters" /></View>
              <View style={{ width: 86 }}><Field label="Year" value={divisionForm.year} onChangeText={(value) => setDivisionForm((form) => ({ ...form, year: value }))} keyboardType="numeric" autoCapitalize="none" /></View>
            </View>
            <Field label="Division name" value={divisionForm.name} onChangeText={(value) => setDivisionForm((form) => ({ ...form, name: value }))} placeholder="A" autoCapitalize="characters" />
            <Button onPress={saveDivision}>{divisionForm.id ? 'Update division' : 'Add division'}</Button>
            {divisionForm.id ? <Button variant="secondary" onPress={() => setDivisionForm({ id: '', department: 'BCA', year: '3', name: '' })}>Cancel edit</Button> : null}
          </Card>
          <View style={{ gap: 8, marginTop: 10 }}>
            {divisions.map((division) => (
              <Pressable key={division.id} accessibilityRole="button" onPress={() => setDivisionForm({ id: division.id, department: division.department, year: String(division.year), name: division.name })}>
                <Card><Text style={{ color: theme.text, fontWeight: '800' }}>{division.department} {division.year} · {division.name}</Text></Card>
              </Pressable>
            ))}
          </View>
        </>
      ) : null}

      {tab === 'batches' ? (
        <>
          <Card style={{ gap: 10 }}>
            <Text style={{ color: theme.text, fontSize: 18, fontWeight: '800' }}>{batchForm.id ? 'Edit batch' : 'Add batch'}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {divisions.map((division) => (
                <Pressable key={division.id} accessibilityRole="button" accessibilityState={{ selected: batchForm.divisionId === division.id }} onPress={() => setBatchForm((form) => ({ ...form, divisionId: division.id }))} style={{ borderRadius: radius.pill, backgroundColor: batchForm.divisionId === division.id ? theme.primary : theme.surfaceMuted, paddingVertical: 8, paddingHorizontal: 12 }}>
                  <Text style={{ color: batchForm.divisionId === division.id ? theme.onPrimary : theme.text, fontWeight: '800' }}>{division.department} {division.year}{division.name}</Text>
                </Pressable>
              ))}
            </View>
            <Field label="Batch name" value={batchForm.name} onChangeText={(value) => setBatchForm((form) => ({ ...form, name: value }))} placeholder="A1" autoCapitalize="characters" />
            <Button onPress={saveBatch}>{batchForm.id ? 'Update batch' : 'Add batch'}</Button>
            {batchForm.id ? <Button variant="secondary" onPress={() => setBatchForm({ id: '', divisionId: batchForm.divisionId, name: '' })}>Cancel edit</Button> : null}
          </Card>
          <View style={{ gap: 8, marginTop: 10 }}>
            {batches.map((batch) => (
              <Pressable key={batch.id} accessibilityRole="button" onPress={() => setBatchForm({ id: batch.id, divisionId: batch.division_id, name: batch.name })}>
                <Card><Text style={{ color: theme.text, fontWeight: '800' }}>{divisions.find((d) => d.id === batch.division_id)?.department} {divisions.find((d) => d.id === batch.division_id)?.year}{divisions.find((d) => d.id === batch.division_id)?.name} · {batch.name}</Text></Card>
              </Pressable>
            ))}
          </View>
        </>
      ) : null}

      {tab === 'subjects' ? (
        <>
          <Card style={{ gap: 10 }}>
            <Text style={{ color: theme.text, fontSize: 18, fontWeight: '800' }}>{subjectForm.id ? 'Edit subject' : 'Add subject'}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              <Pressable accessibilityRole="button" accessibilityState={{ selected: subjectForm.divisionId === '' }} onPress={() => setSubjectForm((form) => ({ ...form, divisionId: '' }))} style={{ borderRadius: radius.pill, backgroundColor: subjectForm.divisionId === '' ? theme.primary : theme.surfaceMuted, paddingVertical: 8, paddingHorizontal: 12 }}>
                <Text style={{ color: subjectForm.divisionId === '' ? theme.onPrimary : theme.text, fontWeight: '800' }}>Global</Text>
              </Pressable>
              {divisions.map((division) => (
                <Pressable key={division.id} accessibilityRole="button" accessibilityState={{ selected: subjectForm.divisionId === division.id }} onPress={() => setSubjectForm((form) => ({ ...form, divisionId: division.id }))} style={{ borderRadius: radius.pill, backgroundColor: subjectForm.divisionId === division.id ? theme.primary : theme.surfaceMuted, paddingVertical: 8, paddingHorizontal: 12 }}>
                  <Text style={{ color: subjectForm.divisionId === division.id ? theme.onPrimary : theme.text, fontWeight: '800' }}>{division.department} {division.year}{division.name}</Text>
                </Pressable>
              ))}
            </View>
            <Field label="Subject name" value={subjectForm.name} onChangeText={(value) => setSubjectForm((form) => ({ ...form, name: value }))} placeholder="Database Systems" />
            <Field label="Code (optional)" value={subjectForm.code} onChangeText={(value) => setSubjectForm((form) => ({ ...form, code: value }))} placeholder="BCA302" autoCapitalize="characters" />
            <Button onPress={saveSubject}>{subjectForm.id ? 'Update subject' : 'Add subject'}</Button>
            {subjectForm.id ? <Button variant="secondary" onPress={() => setSubjectForm({ id: '', divisionId: subjectForm.divisionId, name: '', code: '' })}>Cancel edit</Button> : null}
          </Card>
          <View style={{ gap: 8, marginTop: 10 }}>
            {subjects.map((subject) => (
              <Pressable key={subject.id} accessibilityRole="button" onPress={() => setSubjectForm({ id: subject.id, divisionId: subject.division_id ?? '', name: subject.name, code: subject.code ?? '' })}>
                <Card><Text style={{ color: theme.text, fontWeight: '800' }}>{subject.name}{subject.code ? ` · ${subject.code}` : ''}</Text><Text style={{ color: theme.muted, fontSize: 12, marginTop: 2 }}>{divisions.find((d) => d.id === subject.division_id)?.name ?? 'Global / all divisions'}</Text></Card>
              </Pressable>
            ))}
          </View>
        </>
      ) : null}
    </Screen>
  );
}

function TextInputLike({ value, onChangeText, placeholder }: { value: string; onChangeText: (value: string) => void; placeholder: string }) {
  const theme = useAppTheme();
  return (
    <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={theme.muted} style={{ flex: 1, minHeight: 44, color: theme.text }} />
  );
}

