import { useRouter } from 'expo-router';
import { ArrowLeft, ShieldCheck, Send } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { Field, FormError } from '@/components/FormField';
import { Screen } from '@/components/Screen';
import { Card, SectionHeader } from '@/components/ui';
import { useAppTheme } from '@/lib/use-app-theme';
import { useCampusStore } from '@/store/campus-store';

export default function FeedbackScreen() {
  const theme = useAppTheme();
  const router = useRouter();
  const [body, setBody] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const submitFeedback = useCampusStore((state) => state.submitFeedback);

  async function submit() {
    setError(null);
    if (body.trim().length < 10) {
      setError('Write at least one honest sentence (10 characters).');
      return;
    }
    setLoading(true);
    try {
      await submitFeedback(body);
      Alert.alert('Sent anonymously', 'Only administrators can read this. Your name, email, IP address and cookies are not stored.');
      router.back();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not send feedback');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen scroll={false}>
      <Pressable accessibilityRole="button" onPress={() => router.back()} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        <ArrowLeft size={18} color={theme.text} />
        <Text style={{ color: theme.text, fontWeight: '800' }}>Back</Text>
      </Pressable>
      <SectionHeader title="Anonymous feedback" />
      <Card style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start', backgroundColor: theme.greenSoft, borderRadius: 12, padding: 12 }}>
          <ShieldCheck size={22} color={theme.green} />
          <Text style={{ color: theme.text, flex: 1, lineHeight: 20 }}>This form stores no name, email, IP address, cookie or device identifier. We record only your division so the message has context.</Text>
        </View>
        <Field label="What should leadership hear?" value={body} onChangeText={setBody} multiline placeholder="The projector in Lab 2 keeps failing before deadline days…" />
        <FormError>{error}</FormError>
        <Button onPress={submit} loading={loading}>Send anonymously</Button>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <Send size={14} color={theme.muted} />
          <Text style={{ color: theme.muted, fontSize: 12 }}>Be direct. Be specific. Don’t make anyone guess who you mean.</Text>
        </View>
      </Card>
    </Screen>
  );
}
