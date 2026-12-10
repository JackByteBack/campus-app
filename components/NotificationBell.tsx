import { Bell, CheckCheck, X } from 'lucide-react-native';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { radius } from '@/constants/theme';
import { useAppTheme } from '@/lib/use-app-theme';
import { useCampusStore } from '@/store/campus-store';

export function NotificationBell() {
  const theme = useAppTheme();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const notifications = useCampusStore((state) => state.notifications);
  const markRead = useCampusStore((state) => state.markNotificationRead);
  const unread = notifications.filter((item) => !item.read).length;

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Notifications, ${unread} unread`}
        onPress={() => setOpen(true)}
        style={{ width: 44, height: 44, flexShrink: 0, borderRadius: radius.pill, backgroundColor: theme.surface, borderColor: theme.border, borderWidth: 1, alignItems: 'center', justifyContent: 'center' }}
      >
        <Bell size={20} color={theme.text} />
        {unread > 0 ? (
          <View style={{ position: 'absolute', top: -4, right: -4, minWidth: 22, height: 22, paddingHorizontal: 6, borderRadius: 11, backgroundColor: theme.red, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: '#fff', fontSize: 11, fontWeight: '800' }}>{unread}</Text>
          </View>
        ) : null}
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)' }} onPress={() => setOpen(false)} />
        <View
          style={{
            position: 'absolute',
            top: 72,
            right: 16,
            width: 'min(420px, calc(100% - 32px))' as never,
            maxHeight: 560,
            borderRadius: 20,
            backgroundColor: theme.surface,
            borderColor: theme.border,
            borderWidth: 1,
            padding: 14,
            shadowColor: '#000',
            shadowOpacity: 0.2,
            shadowRadius: 30,
            shadowOffset: { width: 0, height: 12 },
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <View>
              <Text style={{ color: theme.text, fontSize: 18, fontWeight: '800' }}>Notifications</Text>
              <Text style={{ color: theme.muted, fontSize: 12 }}>Updates that actually mattered.</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Close notifications" onPress={() => setOpen(false)} style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.surfaceMuted }}>
              <X size={18} color={theme.text} />
            </Pressable>
          </View>
          {notifications.length === 0 ? (
            <Text style={{ color: theme.muted, paddingVertical: 24, textAlign: 'center' }}>Nothing yet. Enjoy the silence.</Text>
          ) : (
            <ScrollView style={{ flexGrow: 0 }}>
              {notifications.slice(0, 20).map((item) => (
                <Pressable
                  key={item.id}
                  onPress={async () => {
                    await markRead(item.id);
                    if (item.link) router.push(item.link as never);
                    setOpen(false);
                  }}
                  style={{ paddingVertical: 12, borderTopColor: theme.border, borderTopWidth: 1, gap: 2 }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: item.read ? theme.border : theme.accent }} />
                    <Text style={{ flex: 1, color: theme.text, fontWeight: '800' }}>{item.title}</Text>
                    {!item.read ? (
                      <Pressable accessibilityRole="button" accessibilityLabel="Mark as read" onPress={() => markRead(item.id)} hitSlop={10}>
                        <CheckCheck size={18} color={theme.blue} />
                      </Pressable>
                    ) : null}
                  </View>
                  <Text style={{ color: theme.muted, fontSize: 13, lineHeight: 18, marginLeft: 16 }}>{item.body}</Text>
                  <Text style={{ color: theme.muted, fontSize: 11, marginLeft: 16, marginTop: 2 }}>{new Date(item.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</Text>
                </Pressable>
              ))}
            </ScrollView>
          )}
        </View>
      </Modal>
    </>
  );
}
