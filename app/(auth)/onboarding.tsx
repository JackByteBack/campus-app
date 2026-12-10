import { useRouter } from 'expo-router';
import { Check, GraduationCap } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { Field, FormError } from '@/components/FormField';
import { radius } from '@/constants/theme';
import { useAppTheme } from '@/lib/use-app-theme';
import { useCampusStore } from '@/store/campus-store';

export default function OnboardingScreen() {
  const theme = useAppTheme();
  const router = useRouter();
  const divisions = useCampusStore((state) => state.divisions);
  const batches = useCampusStore((state) => state.batches);
  const completeOnboarding = useCampusStore((state) => state.completeOnboarding);
  const profile = useCampusStore((state) => state.profile);
  const [divisionId, setDivisionId] = useState<string | null>(profile?.division_id ?? null);
  const [batchId, setBatchId] = useState<string | null>(profile?.batch_id ?? null);
  const [upiId, setUpiId] = useState(profile?.upi_id ?? '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const availableBatches = useMemo(() => batches.filter((batch) => batch.division_id === divisionId), [batches, divisionId]);

  useEffect(() => {
    if (divisionId && batchId && !availableBatches.some((batch) => batch.id === batchId)) {
      setBatchId(null);
    }
  }, [availableBatches, batchId, divisionId]);

  async function save() {
    setError(null);
    if (!divisionId) {
      setError('Choose your division');
      return;
    }
    if (!batchId) {
      setError('Choose your lab batch');
      return;
    }
    setLoading(true);
    try {
      await completeOnboarding(divisionId, batchId, upiId);
      router.replace('/');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save onboarding');
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }}>
      <View style={{ flex: 1, width: '100%', maxWidth: 1120, alignSelf: 'center', flexDirection: 'row', gap: 28, paddingHorizontal: 20, paddingVertical: 20 }}>
        <View style={{ flex: 1, justifyContent: 'center', gap: 16 }}>
          <View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: theme.primary, alignItems: 'center', justifyContent: 'center' }}>
            <GraduationCap size={26} color={theme.onPrimary} />
          </View>
          <Text style={{ color: theme.muted, fontSize: 12, fontWeight: '900', letterSpacing: 1.5, textTransform: 'uppercase' }}>Final step</Text>
          <Text style={{ color: theme.text, fontSize: 44, lineHeight: 48, fontWeight: '800', letterSpacing: -1 }}>Which bench is yours?</Text>
          <Text style={{ color: theme.muted, fontSize: 16, lineHeight: 24, maxWidth: 430 }}>
            Your timetable, notes and print requests are scoped to this division and lab batch. You can change them later with an administrator.
          </Text>
        </View>

        <View style={{ flex: 1.2, justifyContent: 'center', gap: 14, backgroundColor: theme.surface, borderColor: theme.border, borderWidth: 1, borderRadius: 24, padding: 18 }}>
          <Text style={{ color: theme.text, fontSize: 22, fontWeight: '800' }}>Division</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {divisions.map((division) => {
              const selected = division.id === divisionId;
              return (
                <Pressable
                  key={division.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => {
                    setDivisionId(division.id);
                    setBatchId(null);
                  }}
                  style={({ pressed }) => ({
                    minWidth: 92,
                    borderRadius: radius.md,
                    borderColor: selected ? theme.primary : theme.border,
                    borderWidth: selected ? 2 : 1,
                    backgroundColor: pressed ? theme.surfaceMuted : theme.surface,
                    paddingVertical: 12,
                    paddingHorizontal: 14,
                  })}
                >
                  <Text style={{ color: theme.muted, fontSize: 11, fontWeight: '800' }}>{division.department} {division.year}</Text>
                  <Text style={{ color: theme.text, fontSize: 24, fontWeight: '800', marginTop: 2 }}>{division.name}</Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={{ color: theme.text, fontSize: 22, fontWeight: '800', marginTop: 4 }}>Lab batch</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {availableBatches.map((batch) => {
              const selected = batch.id === batchId;
              return (
                <Pressable
                  key={batch.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => setBatchId(batch.id)}
                  style={({ pressed }) => ({
                    minWidth: 72,
                    borderRadius: radius.pill,
                    backgroundColor: selected ? theme.primary : pressed ? theme.surfaceMuted : theme.surfaceMuted,
                    paddingVertical: 10,
                    paddingHorizontal: 16,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                  })}
                >
                  {selected ? <Check size={14} color={theme.onPrimary} /> : null}
                  <Text style={{ color: selected ? theme.onPrimary : theme.text, fontWeight: '800' }}>{batch.name}</Text>
                </Pressable>
              );
            })}
            {divisionId && availableBatches.length === 0 ? <Text style={{ color: theme.muted }}>No batches configured for this division yet.</Text> : null}
          </View>

          <Field
            label="UPI ID (optional, only used to receive print money)"
            value={upiId}
            onChangeText={setUpiId}
            placeholder="name@okaxis"
            autoCapitalize="none"
          />
          <FormError>{error}</FormError>
          <Button onPress={save} loading={loading}>Enter Campus App</Button>
        </View>
      </View>
    </SafeAreaView>
  );
}
