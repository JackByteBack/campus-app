import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, Check, X, Receipt } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';

import { Screen } from '@/components/Screen';
import { Badge, Card, SectionHeader } from '@/components/ui';
import { radius } from '@/constants/theme';
import { formatINR } from '@/lib/format';
import { canManagePrintJob } from '@/lib/permissions';
import { useAppTheme } from '@/lib/use-app-theme';
import { useCampusStore } from '@/store/campus-store';

export default function PaymentsDashboardScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useAppTheme();
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [pendingOnly, setPendingOnly] = useState(true);
  const profile = useCampusStore((state) => state.profile);
  const printJobs = useCampusStore((state) => state.printJobs);
  const printMembers = useCampusStore((state) => state.printMembers);
  const payments = useCampusStore((state) => state.payments);
  const paymentLog = useCampusStore((state) => state.paymentLog);
  const confirmPayment = useCampusStore((state) => state.confirmPayment);

  const job = printJobs.find((item) => item.id === id);
  const members = printMembers.filter((member) => member.job_id === id);
  const memberIds = members.map((member) => member.id);
  const visiblePayments = payments.filter((payment) => memberIds.includes(payment.member_id));
  const confirmedTotal = visiblePayments.filter((payment) => payment.status === 'confirmed').reduce((sum, payment) => sum + payment.amount_paid, 0);
  const total = job?.total_amount ?? members.reduce((sum, member) => sum + member.amount, 0);
  const paidCount = visiblePayments.filter((payment) => payment.status === 'confirmed').length;
  const canManage = profile && job ? canManagePrintJob(profile, job) || profile.role === 'cr' || profile.role === 'admin' : false;
  // In ponytail full mode this stays local-first; CR authority is enforced by Supabase RLS in the database too.
  const shown = pendingOnly ? visiblePayments.filter((payment) => ['pending', 'awaiting_check', 'cash_promised'].includes(payment.status)) : visiblePayments;
  const recentLog = paymentLog.filter((entry) => visiblePayments.some((payment) => payment.id === entry.payment_id)).slice(0, 8);

  const memberById = useMemo(() => new Map(members.map((member) => [member.id, member])), [members]);

  async function decide(paymentId: string, approved: boolean) {
    setBusy(paymentId);
    try {
      await confirmPayment(paymentId, approved, approved ? 'Confirmed from dashboard' : 'Rejected from dashboard');
    } catch (error) {
      Alert.alert('Payment not updated', error instanceof Error ? error.message : 'Unknown error');
    } finally {
      setBusy(null);
    }
  }

  if (!job) {
    return (
      <Screen>
        <Pressable accessibilityRole="button" onPress={() => router.back()} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <ArrowLeft size={18} color={theme.text} />
          <Text style={{ color: theme.text, fontWeight: '800' }}>Back</Text>
        </Pressable>
        <Text style={{ color: theme.muted, marginTop: 24 }}>This job is not visible to you.</Text>
      </Screen>
    );
  }

  return (
    <Screen>
      <Pressable accessibilityRole="button" onPress={() => router.push(`/print/${job.id}` as never)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        <ArrowLeft size={18} color={theme.text} />
        <Text style={{ color: theme.text, fontWeight: '800' }}>Back to job</Text>
      </Pressable>

      <Card style={{ backgroundColor: theme.primary, borderWidth: 0 }}>
        <Text style={{ color: theme.accent, fontSize: 12, fontWeight: '900', letterSpacing: 1.4, textTransform: 'uppercase' }}>Collection</Text>
        <Text style={{ color: theme.onPrimary, fontSize: 30, fontWeight: '800', lineHeight: 36, marginTop: 2 }}>{formatINR(confirmedTotal)} of {formatINR(total)} collected</Text>
        <Text style={{ color: theme.onPrimary, opacity: 0.82, marginTop: 6 }}>{paidCount} payment{paidCount === 1 ? '' : 's'} confirmed · {members.length} member{members.length === 1 ? '' : 's'}</Text>
      </Card>

      {!canManage ? (
        <Card style={{ marginTop: 12 }}>
          <Text style={{ color: theme.text, fontWeight: '800' }}>View only</Text>
          <Text style={{ color: theme.muted, lineHeight: 21, marginTop: 4 }}>Only the leader, assigned collector, same-division CR or admin can confirm, reject or mark cash received.</Text>
        </Card>
      ) : null}

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, marginBottom: 8 }}>
        <SectionHeader title="Payments" />
        <Pressable accessibilityRole="switch" accessibilityState={{ checked: pendingOnly }} onPress={() => setPendingOnly((value) => !value)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: radius.pill, backgroundColor: theme.surfaceMuted, paddingVertical: 7, paddingHorizontal: 12 }}>
          <View style={{ width: 34, height: 20, borderRadius: 10, backgroundColor: pendingOnly ? theme.primary : theme.border, justifyContent: 'center', paddingHorizontal: 2 }}>
            <View style={{ alignSelf: pendingOnly ? 'flex-end' : 'flex-start', width: 16, height: 16, borderRadius: 8, backgroundColor: theme.surface }} />
          </View>
          <Text style={{ color: theme.text, fontWeight: '800' }}>Pending only</Text>
        </Pressable>
      </View>

      <View style={{ gap: 8 }}>
        {shown.map((payment) => {
          const member = memberById.get(payment.member_id);
          const tone = payment.status === 'confirmed' ? 'good' : payment.status === 'rejected' ? 'bad' : payment.status === 'cash_promised' ? 'info' : 'warn';
          const pending = ['pending', 'awaiting_check', 'cash_promised'].includes(payment.status);
          return (
            <Card key={payment.id}>
              <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
                <View style={{ width: 38, height: 38, borderRadius: radius.md, backgroundColor: theme.surfaceMuted, alignItems: 'center', justifyContent: 'center' }}>
                  <Receipt size={19} color={theme.text} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: theme.text, fontWeight: '800' }}>{member?.student?.full_name ?? 'Student'} · {formatINR(payment.amount_paid)}</Text>
                  <Text style={{ color: theme.muted, fontSize: 12, marginTop: 2 }}>{payment.method?.toUpperCase() ?? 'PAYMENT'}{payment.txn_id ? ` · ${payment.txn_id}` : ''} · {new Date(payment.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</Text>
                </View>
                <Badge label={payment.status.replace(/_/g, ' ')} tone={tone} />
              </View>
              {canManage && pending ? (
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                  <Pressable accessibilityRole="button" onPress={() => decide(payment.id, true)} disabled={busy !== null} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: theme.greenSoft, borderRadius: radius.md, padding: 11 }}>
                    <Check size={17} color={theme.green} />
                    <Text style={{ color: theme.green, fontWeight: '800' }}>Confirm</Text>
                  </Pressable>
                  <Pressable accessibilityRole="button" onPress={() => decide(payment.id, false)} disabled={busy !== null} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: theme.redSoft, borderRadius: radius.md, padding: 11 }}>
                    <X size={17} color={theme.red} />
                    <Text style={{ color: theme.red, fontWeight: '800' }}>Reject</Text>
                  </Pressable>
                </View>
              ) : null}
            </Card>
          );
        })}
        {shown.length === 0 ? (
          <Card><Text style={{ color: theme.muted }}>{pendingOnly ? 'No pending payments. Nice.' : 'No payments recorded yet.'}</Text></Card>
        ) : null}
      </View>

      <SectionHeader title="Audit trail" />
      <View style={{ gap: 6 }}>
        {recentLog.map((entry) => (
          <View key={entry.id} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, borderBottomColor: theme.border, borderBottomWidth: 1, paddingVertical: 8 }}>
            <Text style={{ color: theme.text, flex: 1 }}>{entry.action.replace(/_/g, ' ')} · {entry.amount ? formatINR(entry.amount) : '—'}</Text>
            <Text style={{ color: theme.muted, fontSize: 12 }}>{new Date(entry.at).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}</Text>
          </View>
        ))}
        {recentLog.length === 0 ? <Text style={{ color: theme.muted }}>No audit entries yet.</Text> : null}
      </View>
    </Screen>
  );
}
