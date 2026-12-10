import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, CheckCircle2, ExternalLink, Store } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Linking, Pressable, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { Field, FormError } from '@/components/FormField';
import { Screen } from '@/components/Screen';
import { Badge, Card, SectionHeader } from '@/components/ui';
import { radius } from '@/constants/theme';
import { formatINR } from '@/lib/format';
import { buildUpiLink, isLikelyUpiVpa } from '@/lib/upi';
import { supabase } from '@/lib/supabase';
import { useAppTheme } from '@/lib/use-app-theme';
import { useCampusStore } from '@/store/campus-store';
import type { PrintStatus } from '@/lib/types';

const nextStatus: Partial<Record<PrintStatus, PrintStatus>> = {
  draft: 'sent_to_shop',
  sent_to_shop: 'confirmed',
  confirmed: 'ready',
  ready: 'collected',
  collected: 'closed',
};
const statusCopy: Record<PrintStatus, string> = {
  draft: 'Draft',
  sent_to_shop: 'Sent to shop',
  confirmed: 'Price confirmed',
  ready: 'Ready for pickup',
  collected: 'Collected',
  closed: 'Closed',
};

export default function PrintJobScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useAppTheme();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [upiBusy, setUpiBusy] = useState(false);
  const [collectorUpi, setCollectorUpi] = useState<string | null>(null);
  const [txnId, setTxnId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const profile = useCampusStore((state) => state.profile);
  const printJobs = useCampusStore((state) => state.printJobs);
  const printMembers = useCampusStore((state) => state.printMembers);
  const payments = useCampusStore((state) => state.payments);
  const setPrintJobStatus = useCampusStore((state) => state.setPrintJobStatus);
  const submitPayment = useCampusStore((state) => state.submitPayment);
  const job = printJobs.find((item) => item.id === id);
  const members = printMembers.filter((member) => member.job_id === id);
  const jobPayments = payments.filter((payment) => members.some((member) => member.id === payment.member_id));
  const myMember = profile ? members.find((member) => member.student_id === profile.id) : undefined;
  const myPayments = myMember ? jobPayments.filter((payment) => payment.member_id === myMember.id) : [];
  const myPaid = myPayments.filter((payment) => payment.status === 'confirmed').reduce((sum, payment) => sum + payment.amount_paid, 0);
  const myPending = myPayments.filter((payment) => ['pending', 'awaiting_check', 'cash_promised'].includes(payment.status)).reduce((sum, payment) => sum + payment.amount_paid, 0);
  const myRemaining = myMember ? Math.max(0, myMember.amount - myPaid - myPending) : 0;
  const canManage = profile ? profile.id === job?.leader_id || profile.id === job?.collector_id || profile.role === 'admin' : false;
  const isLeader = profile?.id === job?.leader_id || profile?.role === 'admin';
  const collectorLabel = job?.collector?.full_name ?? 'Collector';
  const totalConfirmed = jobPayments.filter((payment) => payment.status === 'confirmed').reduce((sum, payment) => sum + payment.amount_paid, 0);

  useEffect(() => {
    if (!supabase || !id) return;
    supabase.rpc('job_collector_upi', { p_job_id: id }).then(({ data, error: rpcError }) => {
      if (!rpcError && typeof data === 'string') setCollectorUpi(data);
    });
  }, [id]);

  const collectedByMember = useMemo(() => {
    const map = new Map<string, number>();
    for (const payment of jobPayments) {
      if (payment.status === 'confirmed') map.set(payment.member_id, (map.get(payment.member_id) ?? 0) + payment.amount_paid);
    }
    return map;
  }, [jobPayments]);

  async function advance() {
    if (!job) return;
    const next = nextStatus[job.status];
    if (!next) return;
    setBusy(true);
    try {
      await setPrintJobStatus(job.id, next);
    } catch (caught) {
      Alert.alert('Could not update job', caught instanceof Error ? caught.message : 'Unknown error');
    } finally {
      setBusy(false);
    }
  }

  async function openFile() {
    if (!job) return;
    setBusy(true);
    try {
      if (supabase) {
        const { data, error: signError } = await supabase.storage.from('print-files').createSignedUrl(job.file_path, 300);
        if (signError) throw signError;
        if (data?.signedUrl) await Linking.openURL(data.signedUrl);
      } else {
        Alert.alert('Demo file', `No binary is attached in demo mode. Stored path: ${job.file_path}`);
      }
    } catch (caught) {
      Alert.alert('Could not open file', caught instanceof Error ? caught.message : 'Unknown error');
    } finally {
      setBusy(false);
    }
  }

  async function payWithUpi() {
    if (!myMember || myRemaining <= 0) return;
    const vpa = collectorUpi ?? job?.collector?.upi_id ?? null;
    if (!vpa || !isLikelyUpiVpa(vpa)) {
      setError('Collector has not added a valid UPI ID yet');
      return;
    }
    setUpiBusy(true);
    try {
      const link = buildUpiLink({ payeeVpa: vpa, payeeName: collectorLabel, amount: myRemaining, note: `Campus print ${job?.id.slice(0, 8)}` });
      await Linking.openURL(link);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not open UPI app');
    } finally {
      setUpiBusy(false);
    }
  }

  async function submitUpi() {
    setError(null);
    if (!myMember || myRemaining <= 0) return;
    if (myRemaining <= 0) return;
    setBusy(true);
    try {
      await submitPayment(myMember.id, 'upi', myRemaining, txnId);
      setTxnId('');
      Alert.alert('Payment submitted', 'The collector or CR will confirm it.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not submit payment');
    } finally {
      setBusy(false);
    }
  }

  async function submitCash() {
    setError(null);
    if (!myMember || myRemaining <= 0) return;
    setBusy(true);
    try {
      await submitPayment(myMember.id, 'cash', myRemaining, '');
      Alert.alert('Cash promised', 'Pay the collector; they will mark it received.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not submit cash promise');
    } finally {
      setBusy(false);
    }
  }

  if (!job) {
    return (
      <Screen>
        <Pressable accessibilityRole="button" onPress={() => router.back()} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <ArrowLeft size={18} color={theme.text} />
          <Text style={{ color: theme.text, fontWeight: '800' }}>Print</Text>
        </Pressable>
        <Text style={{ color: theme.muted, marginTop: 24 }}>This print job is not visible to you.</Text>
      </Screen>
    );
  }

  const availableNext = nextStatus[job.status];

  return (
    <Screen>
      <Pressable accessibilityRole="button" onPress={() => router.back()} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        <ArrowLeft size={18} color={theme.text} />
        <Text style={{ color: theme.text, fontWeight: '800' }}>Print</Text>
      </Pressable>

      <Card style={{ backgroundColor: theme.primary, borderWidth: 0 }}>
        <Text style={{ color: theme.accent, fontSize: 12, fontWeight: '900', letterSpacing: 1.4, textTransform: 'uppercase' }}>Status</Text>
        <Text style={{ color: theme.onPrimary, fontSize: 32, fontWeight: '800', marginTop: 2 }}>{statusCopy[job.status]}</Text>
        <Text style={{ color: theme.onPrimary, opacity: 0.82, marginTop: 6 }}>{job.copies} copies · {job.color ? 'Colour' : 'B/W'} · {formatINR(job.total_amount)} total · {totalConfirmed} confirmed</Text>
        <View style={{ flexDirection: 'row', gap: 6, marginTop: 12, flexWrap: 'wrap' }}>
          {Object.keys(statusCopy).map((value) => (
            <Badge key={value} label={statusCopy[value as PrintStatus]} tone={value === job.status ? 'info' : 'neutral'} />
          ))}
        </View>
      </Card>

      <SectionHeader title="Pickup file" action={<Button variant="secondary" onPress={openFile} loading={busy}>Open</Button>} />
      <Card>
        <Text style={{ color: theme.text, fontWeight: '800' }}>{job.file_path.split('/').pop()}</Text>
        <Text style={{ color: theme.muted, marginTop: 4 }}>Collector: {collectorLabel}. Uploads are private and deleted after the job closes.</Text>
        <Pressable accessibilityRole="button" onPress={() => Linking.openURL('https://snap2doc.vercel.app')} style={{ marginTop: 10, flexDirection: 'row', gap: 6, alignItems: 'center' }}>
          <ExternalLink size={15} color={theme.blue} />
          <Text style={{ color: theme.blue, fontWeight: '800' }}>Open Snap2Doc fallback</Text>
        </Pressable>
      </Card>

      {myMember ? (
        <>
          <SectionHeader title="Your share" />
          <Card style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
              <View>
                <Text style={{ color: theme.muted, fontSize: 12, fontWeight: '800', textTransform: 'uppercase' }}>Due</Text>
                <Text style={{ color: theme.text, fontSize: 28, fontWeight: '800' }}>{formatINR(myRemaining)}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={{ color: theme.muted, fontSize: 12, fontWeight: '800', textTransform: 'uppercase' }}>Paid</Text>
                <Text style={{ color: theme.green, fontSize: 28, fontWeight: '800' }}>{formatINR(myPaid)}</Text>
              </View>
            </View>
            {myPending > 0 ? <Badge label={`${formatINR(myPending)} awaiting check/cash`} tone="warn" /> : null}
            {myRemaining > 0 ? (
              <>
                <Button onPress={payWithUpi} loading={upiBusy}>Pay remaining with UPI</Button>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <View style={{ flex: 1 }}>
                    <Field label="UPI transaction ID" value={txnId} onChangeText={setTxnId} placeholder="UPI123456789" autoCapitalize="none" />
                  </View>
                  <View style={{ alignSelf: 'flex-end', width: 92 }}>
                    <Button variant="secondary" onPress={submitUpi} loading={busy}>Submit</Button>
                  </View>
                </View>
                <Button variant="secondary" onPress={submitCash} loading={busy}>I will pay cash</Button>
              </>
            ) : (
              <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                <CheckCircle2 size={20} color={theme.green} />
                <Text style={{ color: theme.green, fontWeight: '800' }}>Your share is settled or awaiting confirmation.</Text>
              </View>
            )}
            <FormError>{error}</FormError>
          </Card>
        </>
      ) : null}

      <SectionHeader title="Members" action={canManage ? <Button variant="secondary" onPress={() => router.push(`/payments/${job.id}` as never)}>Payments</Button> : undefined} />
      <View style={{ gap: 8 }}>
        {members.map((member) => {
          const paid = collectedByMember.get(member.id) ?? 0;
          const outstanding = Math.max(0, member.amount - paid);
          return (
            <Card key={member.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: theme.text, fontWeight: '800' }}>{member.student?.full_name ?? 'Student'}</Text>
                <Text style={{ color: theme.muted, fontSize: 12 }}>{paid > 0 ? `${formatINR(paid)} confirmed` : 'Nothing confirmed yet'} · {member.pages ?? '?'} pages</Text>
              </View>
              <Badge label={outstanding === 0 ? 'settled' : formatINR(outstanding)} tone={outstanding === 0 ? 'good' : 'warn'} />
            </Card>
          );
        })}
      </View>

      {isLeader && availableNext ? (
        <Card style={{ marginTop: 12 }}>
          <Text style={{ color: theme.text, fontWeight: '800' }}>Move this job forward</Text>
          <Text style={{ color: theme.muted, fontSize: 13, lineHeight: 19, marginTop: 4 }}>Do this only after the shop has given you the next step in writing. Snap2Doc API is not configured; use the manual fallback if the order fails.</Text>
          <View style={{ marginTop: 10 }}>
            <Button onPress={advance} loading={busy}>{job.status === 'draft' ? 'Mark sent to shop' : job.status === 'sent_to_shop' ? 'Confirm shop price' : job.status === 'confirmed' ? 'Mark ready' : job.status === 'ready' ? 'Mark collected' : 'Close job and schedule deletion'}</Button>
          </View>
        </Card>
      ) : null}

      {!isLeader && canManage && job.status === 'ready' ? (
        <Card style={{ marginTop: 12 }}>
          <Text style={{ color: theme.text, fontWeight: '800' }}>Collector step</Text>
          <Text style={{ color: theme.muted, fontSize: 13, lineHeight: 19, marginTop: 4 }}>You can mark this collected from your phone once you pick the prints up.</Text>
          <View style={{ marginTop: 10 }}>
            <Button onPress={advance} loading={busy}>Mark collected</Button>
          </View>
        </Card>
      ) : null}

      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', marginTop: 14 }}>
        <Store size={15} color={theme.muted} />
        <Text style={{ color: theme.muted, fontSize: 12, lineHeight: 18, flex: 1 }}>Partial payments are allowed. Confirmations are audit-logged; rejected proofs stay visible to the leader and CR for review.</Text>
      </View>
    </Screen>
  );
}
