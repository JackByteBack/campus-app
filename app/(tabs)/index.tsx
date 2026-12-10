import { Link, useRouter } from 'expo-router';
import { ArrowRight, BookOpen, CalendarClock, FileUp, MessageCircleQuestion, Printer, Receipt } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';

import { NotificationBell } from '@/components/NotificationBell';
import { Screen } from '@/components/Screen';
import { Badge, Card, EmptyState, SectionHeader } from '@/components/ui';
import { radius } from '@/constants/theme';
import { formatINR } from '@/lib/format';
import { useAppTheme } from '@/lib/use-app-theme';
import { useCampusStore } from '@/store/campus-store';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function HomeScreen() {
  const theme = useAppTheme();
  const router = useRouter();
  const profile = useCampusStore((state) => state.profile);
  const divisions = useCampusStore((state) => state.divisions);
  const batches = useCampusStore((state) => state.batches);
  const slots = useCampusStore((state) => state.slots);
  const changes = useCampusStore((state) => state.changes);
  const announcements = useCampusStore((state) => state.announcements);
  const documents = useCampusStore((state) => state.documents);
  const printJobs = useCampusStore((state) => state.printJobs);
  const payments = useCampusStore((state) => state.payments);

  const division = divisions.find((item) => item.id === profile?.division_id);
  const batch = batches.find((item) => item.id === profile?.batch_id);
  const today = new Date().getDay() || 7;
  const visibleSlots = slots.filter((slot) => slot.weekday === today).sort((a, b) => a.start_time.localeCompare(b.start_time));
  const upcoming = visibleSlots[0] ?? slots.slice().sort((a, b) => a.weekday - b.weekday)[0];
  const relevantChanges = changes.filter((change) => upcoming?.id === change.slot_id);
  const dueJob = printJobs.find((job) => job.status !== 'closed' && job.status !== 'draft');
  const myPendingPayment = payments.find((payment) => payment.status !== 'confirmed' && payment.status !== 'rejected');
  const pendingDocuments = documents.filter((document) => document.status === 'pending').length;

  const actions = [
    { label: 'Upload notes', detail: 'Pending until approved', icon: FileUp, href: '/notes/upload' },
    { label: 'Ask doubt', detail: 'Lecturers answer assigned subjects', icon: MessageCircleQuestion, href: '/doubts' },
    { label: 'Print request', detail: 'Split equally or per page', icon: Printer, href: '/print/new' },
    { label: 'Feedback', detail: 'Anonymous to admin only', icon: Receipt, href: '/feedback/new' },
  ] as const;

  return (
    <Screen>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 16, marginBottom: 12 }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={{ color: theme.muted, fontSize: 12, fontWeight: '800', letterSpacing: 1.4, textTransform: 'uppercase' }}>{WEEKDAYS[new Date().getDay()]}</Text>
          <Text style={{ color: theme.text, fontSize: 30, fontWeight: '800', letterSpacing: -0.8, marginTop: 2 }}>{division ? `${division.department} ${division.year}${division.name}` : 'Campus App'}{batch ? ` · ${batch.name}` : ''}</Text>
        </View>
        <NotificationBell />
      </View>

      <Card style={{ overflow: 'hidden', padding: 0, borderWidth: 0, backgroundColor: theme.primary }}>
        <View style={{ padding: 18, gap: 10 }}>
          <Text style={{ color: theme.blue, fontSize: 12, fontWeight: '900', letterSpacing: 1.4, textTransform: 'uppercase' }}>Today at a glance</Text>
          <Text style={{ color: theme.onPrimary, fontSize: 25, lineHeight: 31, fontWeight: '800', maxWidth: 760 }}>
            {upcoming ? upcoming.subject?.name ?? 'Timetable' : 'No sessions left today'}
            {upcoming ? ` · ${upcoming.start_time.slice(0, 5)}–${upcoming.end_time.slice(0, 5)}` : ''}
          </Text>
          <Text style={{ color: theme.onPrimary, opacity: 0.82, lineHeight: 22 }}>
            {upcoming?.room ? `Room ${upcoming.room}` : 'No room assigned'}{relevantChanges.length ? ' · Change posted' : ''}{myPendingPayment ? ' · Payment awaiting check' : ''}
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 2 }}>
            {relevantChanges.length > 0 ? <Badge label={`${relevantChanges.length} timetable change`} tone="warn" /> : <Badge label="No changes" tone="good" />}
            {dueJob ? <Badge label={`Print: ${dueJob.status.replace(/_/g, ' ')}`} tone="info" /> : <Badge label="No print dues" tone="neutral" />}
            {pendingDocuments ? <Badge label={`${pendingDocuments} pending approvals`} tone="warn" /> : <Badge label="Queue clear" tone="good" />}
          </View>
        </View>
      </Card>

      <SectionHeader title="Quick actions" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {actions.map((action) => {
          const Icon = action.icon;
          return (
            <Pressable
              key={action.href}
              accessibilityRole="button"
              onPress={() => router.push(action.href as never)}
              style={({ pressed }) => ({
                flexGrow: 1,
                minWidth: 150,
                borderRadius: radius.lg,
                backgroundColor: theme.surface,
                borderColor: theme.border,
                borderWidth: 1,
                padding: 12,
                opacity: pressed ? 0.78 : 1,
              })}
            >
              <Icon size={20} color={theme.text} />
              <Text style={{ color: theme.text, fontWeight: '800', marginTop: 10 }}>{action.label}</Text>
              <Text style={{ color: theme.muted, fontSize: 12, lineHeight: 16, marginTop: 2 }}>{action.detail}</Text>
            </Pressable>
          );
        })}
      </View>

      <SectionHeader
        title="Announcements"
        action={
          <Link href="/staff/post" asChild>
            <Pressable accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Text style={{ color: theme.blue, fontWeight: '800' }}>Post</Text>
              <ArrowRight size={15} color={theme.blue} />
            </Pressable>
          </Link>
        }
      />
      <View style={{ gap: 10 }}>
        {announcements.slice(0, 6).map((announcement) => (
          <Card key={announcement.id}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: theme.text, fontSize: 17, lineHeight: 22, fontWeight: '800' }}>{announcement.title}</Text>
                <Text style={{ color: theme.muted, fontSize: 14, lineHeight: 20, marginTop: 5 }}>{announcement.body}</Text>
                <Text style={{ color: theme.muted, fontSize: 11, marginTop: 8 }}>{announcement.author?.full_name ?? 'Campus team'} · {new Date(announcement.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</Text>
              </View>
              <BookOpen size={20} color={theme.muted} />
            </View>
          </Card>
        ))}
        {announcements.length === 0 ? <EmptyState title="Quiet for now" body="When lecturers or the CR post an update, it will land here and in your notifications." /> : null}
      </View>

      {dueJob ? (
        <>
          <SectionHeader title="Print & payments" />
          <Card>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, alignItems: 'center' }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: theme.text, fontWeight: '800' }}>Shared print request</Text>
                <Text style={{ color: theme.muted, fontSize: 13, marginTop: 3 }}>{dueJob.status.replace(/_/g, ' ')} · total {formatINR(dueJob.total_amount)}</Text>
              </View>
              <Pressable accessibilityRole="button" onPress={() => router.push(`/print/${dueJob.id}` as never)} style={{ backgroundColor: theme.primary, borderRadius: radius.md, paddingVertical: 10, paddingHorizontal: 14 }}>
                <Text style={{ color: theme.onPrimary, fontWeight: '800' }}>Open</Text>
              </Pressable>
            </View>
          </Card>
        </>
      ) : null}
    </Screen>
  );
}
