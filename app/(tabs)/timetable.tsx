import { useRouter } from 'expo-router';
import { CalendarDays, CircleAlert, Megaphone } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { useState } from 'react';

import { NotificationBell } from '@/components/NotificationBell';
import { Screen } from '@/components/Screen';
import { Badge, Card, EmptyState, SectionHeader } from '@/components/ui';
import { radius } from '@/constants/theme';
import { canSeeSlot, canPostAnnouncement } from '@/lib/permissions';
import { useAppTheme } from '@/lib/use-app-theme';
import { useCampusStore } from '@/store/campus-store';

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function toDateKey(offset = 0) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return date.toISOString().slice(0, 10);
}

export default function TimetableScreen() {
  const theme = useAppTheme();
  const router = useRouter();
  const [mode, setMode] = useState<'today' | 'week'>('today');
  const profile = useCampusStore((state) => state.profile);
  const slots = useCampusStore((state) => state.slots);
  const changes = useCampusStore((state) => state.changes);
  const batches = useCampusStore((state) => state.batches);

  const visibleSlots = profile
    ? slots.filter((slot) => canSeeSlot(profile, slot))
    : [];
  const today = new Date().getDay() || 7;
  const todaySlots = visibleSlots.filter((slot) => slot.weekday === today).sort((a, b) => a.start_time.localeCompare(b.start_time));
  const weekDays = WEEKDAYS.map((label, index) => ({ label, day: index + 1, slots: visibleSlots.filter((slot) => slot.weekday === index + 1).sort((a, b) => a.start_time.localeCompare(b.start_time)) }));
  const recentChanges = changes.filter((change) => change.on_date >= toDateKey(-1) && change.on_date <= toDateKey(14)).slice(0, 5);
  const staff = profile ? canPostAnnouncement(profile.role) : false;

  function slotCard(slot: (typeof visibleSlots)[number]) {
    const batch = batches.find((item) => item.id === slot.batch_id);
    const relevantChange = changes.find((change) => change.slot_id === slot.id);
    return (
      <Card key={slot.id} style={{ borderLeftWidth: 4, borderLeftColor: relevantChange ? theme.amber : theme.primary }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: theme.text, fontSize: 18, fontWeight: '800' }}>{slot.subject?.name ?? 'Untitled slot'}</Text>
            <Text style={{ color: theme.muted, fontSize: 13, marginTop: 3 }}>{slot.start_time.slice(0, 5)}–{slot.end_time.slice(0, 5)} · {slot.room ? (slot.room.startsWith('Room') ? slot.room : `Room ${slot.room}`) : 'Room TBA'} · {slot.lecturer?.full_name ?? 'Lecturer TBA'}</Text>
            <View style={{ flexDirection: 'row', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
              <Badge label={batch ? `Practical · ${batch.name}` : 'Theory · full division'} tone={batch ? 'info' : 'neutral'} />
              {relevantChange ? <Badge label={relevantChange.cancelled ? 'Cancelled' : 'Changed'} tone="warn" /> : null}
            </View>
            {relevantChange?.note ? <Text style={{ color: theme.amber, fontSize: 13, lineHeight: 19, marginTop: 8, fontWeight: '700' }}>{relevantChange.note}</Text> : null}
          </View>
        </View>
      </Card>
    );
  }

  return (
    <Screen>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={{ color: theme.muted, fontSize: 12, fontWeight: '800', letterSpacing: 1.4, textTransform: 'uppercase' }}>Timetable</Text>
          <Text style={{ color: theme.text, fontSize: 30, fontWeight: '800', letterSpacing: -0.8 }}>Today, not WhatsApp.</Text>
        </View>
        <NotificationBell />
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 14 }}>
        <View style={{ flexDirection: 'row', backgroundColor: theme.surfaceMuted, borderRadius: radius.pill, padding: 4 }}>
          {(['today', 'week'] as const).map((value) => (
            <Pressable
              key={value}
              accessibilityRole="tab"
              accessibilityState={{ selected: mode === value }}
              onPress={() => setMode(value)}
              style={{ borderRadius: radius.pill, backgroundColor: mode === value ? theme.surface : 'transparent', paddingVertical: 8, paddingHorizontal: 18 }}
            >
              <Text style={{ color: theme.text, fontWeight: '800' }}>{value === 'today' ? 'Today' : 'Week'}</Text>
            </Pressable>
          ))}
        </View>
        {staff ? (
          <Pressable accessibilityRole="button" onPress={() => router.push('/staff/post' as never)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: theme.primary, borderRadius: radius.md, paddingVertical: 10, paddingHorizontal: 12 }}>
            <Megaphone size={16} color={theme.onPrimary} />
            <Text style={{ color: theme.onPrimary, fontWeight: '800' }}>Post</Text>
          </Pressable>
        ) : null}
      </View>

      {recentChanges.length > 0 ? (
        <Card style={{ marginTop: 12, backgroundColor: theme.amberSoft, borderColor: theme.amber }}>
          <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
            <CircleAlert size={20} color={theme.amber} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: theme.amber, fontWeight: '900' }}>Changes in the next two weeks</Text>
              {recentChanges.map((change) => (
                <Text key={change.id} style={{ color: theme.text, fontSize: 13, lineHeight: 19, marginTop: 6 }}>
                  <Text style={{ fontWeight: '800' }}>{change.on_date}</Text> — {change.cancelled ? 'Cancelled. ' : change.new_room ? `Room ${change.new_room}. ` : 'Updated. '}{change.note}
                </Text>
              ))}
            </View>
          </View>
        </Card>
      ) : null}

      {mode === 'today' ? (
        <>
          <SectionHeader title={`Today · ${WEEKDAYS[(new Date().getDay() || 7) - 1]}`} />
          <View style={{ gap: 10 }}>
            {todaySlots.map(slotCard)}
            {todaySlots.length === 0 ? <EmptyState title="No sessions today" body="Enjoy the free run — or finish your practicals before the lab opens." /> : null}
          </View>
        </>
      ) : (
        <>
          {weekDays.filter((day) => day.slots.length > 0).map((day) => (
            <View key={day.day}>
              <SectionHeader title={day.label} />
              <View style={{ gap: 10 }}>{day.slots.map(slotCard)}</View>
            </View>
          ))}
          {visibleSlots.length === 0 ? <EmptyState title="No timetable configured" body="An administrator needs to add slots before students can see them here." /> : null}
        </>
      )}

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 18 }}>
        <CalendarDays size={14} color={theme.muted} />
        <Text style={{ color: theme.muted, fontSize: 12 }}>Cached locally for weak networks. Always confirm lab rooms with your practical lecturer.</Text>
      </View>
    </Screen>
  );
}
