import { useRouter } from 'expo-router';
import { Printer, Receipt, ShieldCheck } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';

import { NotificationBell } from '@/components/NotificationBell';
import { Screen } from '@/components/Screen';
import { Badge, Card, EmptyState, SectionHeader } from '@/components/ui';
import { radius } from '@/constants/theme';
import { formatINR } from '@/lib/format';
import { canCreatePrintJob } from '@/lib/permissions';
import { useAppTheme } from '@/lib/use-app-theme';
import { useCampusStore } from '@/store/campus-store';

export default function PrintScreen() {
  const theme = useAppTheme();
  const router = useRouter();
  const profile = useCampusStore((state) => state.profile);
  const printJobs = useCampusStore((state) => state.printJobs);
  const printMembers = useCampusStore((state) => state.printMembers);
  const payments = useCampusStore((state) => state.payments);
  const canCreate = profile ? canCreatePrintJob(profile.role) : false;

  return (
    <Screen>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={{ color: theme.muted, fontSize: 12, fontWeight: '800', letterSpacing: 1.4, textTransform: 'uppercase' }}>Group print</Text>
          <Text style={{ color: theme.text, fontSize: 30, fontWeight: '800', letterSpacing: -0.8 }}>Split it, don’t chase it.</Text>
        </View>
        <NotificationBell />
      </View>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginTop: 14 }}>
        <Text style={{ color: theme.muted, fontSize: 13 }}>Leader sets the price. Collector confirms cash. Nobody self-confirms.</Text>
        {canCreate ? (
          <Pressable accessibilityRole="button" onPress={() => router.push('/print/new' as never)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: theme.primary, borderRadius: radius.md, paddingVertical: 9, paddingHorizontal: 12 }}>
            <Printer size={16} color={theme.onPrimary} />
            <Text style={{ color: theme.onPrimary, fontWeight: '800' }}>New job</Text>
          </Pressable>
        ) : null}
      </View>

      <SectionHeader title="Requests" />
      <View style={{ gap: 10 }}>
        {printJobs.map((job) => {
          const members = printMembers.filter((member) => member.job_id === job.id);
          const memberPaymentIds = members.map((member) => member.id);
          const confirmed = payments.filter((payment) => memberPaymentIds.includes(payment.member_id) && payment.status === 'confirmed');
          const collected = job.collected_amount ?? confirmed.reduce((sum, payment) => sum + payment.amount_paid, 0);
          return (
            <Pressable key={job.id} accessibilityRole="link" onPress={() => router.push(`/print/${job.id}` as never)}>
              <Card>
                <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                  <View style={{ width: 44, height: 44, borderRadius: radius.md, backgroundColor: theme.surfaceMuted, alignItems: 'center', justifyContent: 'center' }}>
                    <Receipt size={22} color={theme.text} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
                      <Text style={{ color: theme.text, fontWeight: '800', fontSize: 16, flex: 1 }}>Print job · {job.copies} {job.copies === 1 ? 'copy' : 'copies'}{job.color ? ' · colour' : ' · B/W'}</Text>
                      <Badge label={job.status.replace(/_/g, ' ')} tone={job.status === 'closed' ? 'good' : job.status === 'draft' ? 'neutral' : 'info'} />
                    </View>
                    <Text style={{ color: theme.muted, fontSize: 12, marginTop: 4 }}>Collector: {job.collector?.full_name ?? 'Unassigned'} · {members.length} members</Text>
                    <Text style={{ color: theme.text, fontWeight: '700', marginTop: 6 }}>{formatINR(collected)} of {formatINR(job.total_amount)} collected</Text>
                  </View>
                </View>
              </Card>
            </Pressable>
          );
        })}
        {printJobs.length === 0 ? <EmptyState title="No print requests" body="Ask your CR to start one when the whole division needs the same file printed." /> : null}
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 16 }}>
        <ShieldCheck size={14} color={theme.muted} />
        <Text style={{ color: theme.muted, fontSize: 12, lineHeight: 17 }}>Only the leader, assigned collector, same-division CR or admin can confirm payments. Files and proofs are queued for deletion after jobs close.</Text>
      </View>
    </Screen>
  );
}
