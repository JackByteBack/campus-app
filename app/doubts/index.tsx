import { useRouter } from 'expo-router';
import { ArrowLeft, CheckCircle2, MessageSquareText, Send } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';

import { NotificationBell } from '@/components/NotificationBell';
import { Screen } from '@/components/Screen';
import { Button } from '@/components/Button';
import { Field, FormError } from '@/components/FormField';
import { Badge, Card, EmptyState, SectionHeader } from '@/components/ui';
import { radius } from '@/constants/theme';
import { canApprove } from '@/lib/permissions';
import { useAppTheme } from '@/lib/use-app-theme';
import { useCampusStore } from '@/store/campus-store';

export default function DoubtsScreen() {
  const theme = useAppTheme();
  const router = useRouter();
  const [body, setBody] = useState('');
  const [subjectId, setSubjectId] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const profile = useCampusStore((state) => state.profile);
  const subjects = useCampusStore((state) => state.subjects);
  const doubts = useCampusStore((state) => state.doubts);
  const askDoubt = useCampusStore((state) => state.askDoubt);
  const answerDoubt = useCampusStore((state) => state.answerDoubt);
  const userCanAnswer = profile ? canApprove(profile.role) || profile.role === 'lecturer' || profile.role === 'practical_lecturer' : false;

  async function submit() {
    setError(null);
    if (body.trim().length < 3) {
      setError('Write a little more so it can be answered well.');
      return;
    }
    setLoading(true);
    try {
      await askDoubt(subjectId, body);
      setBody('');
      setSubjectId(null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not post doubt');
    } finally {
      setLoading(false);
    }
  }

  async function submitAnswer(doubtId: string) {
    const value = answers[doubtId] ?? '';
    if (value.trim().length < 2) {
      Alert.alert('Answer is too short');
      return;
    }
    try {
      await answerDoubt(doubtId, value);
      setAnswers((current) => ({ ...current, [doubtId]: '' }));
    } catch (caught) {
      Alert.alert('Could not answer', caught instanceof Error ? caught.message : 'Unknown error');
    }
  }

  return (
    <Screen>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Pressable accessibilityRole="button" onPress={() => router.back()} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 }}>
            <ArrowLeft size={17} color={theme.muted} />
            <Text style={{ color: theme.muted, fontWeight: '800' }}>Back</Text>
          </Pressable>
          <Text style={{ color: theme.muted, fontSize: 12, fontWeight: '800', letterSpacing: 1.4, textTransform: 'uppercase' }}>Doubts</Text>
          <Text style={{ color: theme.text, fontSize: 30, fontWeight: '800', letterSpacing: -0.8 }}>Ask here, not in the group.</Text>
        </View>
        <NotificationBell />
      </View>

      <Card style={{ marginTop: 12, gap: 10 }}>
        <Text style={{ color: theme.text, fontWeight: '800' }}>New doubt</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {subjects.map((subject) => (
            <Pressable key={subject.id} accessibilityRole="button" accessibilityState={{ selected: subjectId === subject.id }} onPress={() => setSubjectId(subject.id === subjectId ? null : subject.id)} style={{ borderRadius: radius.pill, backgroundColor: subjectId === subject.id ? theme.primary : theme.surfaceMuted, paddingVertical: 7, paddingHorizontal: 10 }}>
              <Text style={{ color: subjectId === subject.id ? theme.onPrimary : theme.text, fontWeight: '800' }}>{subject.code ?? subject.name}</Text>
            </Pressable>
          ))}
        </View>
        <Field label="Question" value={body} onChangeText={setBody} multiline placeholder="Why does normalization to 3NF remove transitive dependency but not all redundancy?" />
        <FormError>{error}</FormError>
        <Button onPress={submit} loading={loading}>Post doubt</Button>
      </Card>

      <SectionHeader title="Recent questions" />
      <View style={{ gap: 10 }}>
        {doubts.map((doubt) => (
          <Card key={doubt.id}>
            <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
              <MessageSquareText size={20} color={theme.text} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: theme.text, lineHeight: 21, fontWeight: '700' }}>{doubt.body}</Text>
                <Text style={{ color: theme.muted, fontSize: 12, marginTop: 5 }}>{doubt.subject?.name ?? 'General'} · {doubt.asker?.full_name ?? 'Student'} · {new Date(doubt.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</Text>
                {doubt.answer ? (
                  <View style={{ backgroundColor: theme.greenSoft, borderRadius: radius.md, padding: 10, marginTop: 10 }}>
                    <View style={{ flexDirection: 'row', gap: 7, alignItems: 'center', marginBottom: 5 }}>
                      <CheckCircle2 size={16} color={theme.green} />
                      <Text style={{ color: theme.green, fontWeight: '900' }}>Answered{doubt.answerer ? ` by ${doubt.answerer.full_name}` : ''}</Text>
                    </View>
                    <Text style={{ color: theme.text, lineHeight: 20 }}>{doubt.answer}</Text>
                  </View>
                ) : userCanAnswer ? (
                  <View style={{ gap: 8, marginTop: 10 }}>
                    <Field label="Your answer" value={answers[doubt.id] ?? ''} onChangeText={(value) => setAnswers((current) => ({ ...current, [doubt.id]: value }))} multiline placeholder="Answer clearly and briefly." />
                    <Button variant="secondary" onPress={() => submitAnswer(doubt.id)}>Post answer</Button>
                  </View>
                ) : (
                  <Badge label="awaiting lecturer" tone="warn" />
                )}
              </View>
            </View>
          </Card>
        ))}
        {doubts.length === 0 ? <EmptyState title="No doubts yet" body="Be the first. The only dumb question is the one nobody can search afterwards." /> : null}
      </View>

      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', marginTop: 16 }}>
        <Send size={14} color={theme.muted} />
        <Text style={{ color: theme.muted, fontSize: 12, lineHeight: 18 }}>Doubts are visible to your division so repeated questions stop repeating.</Text>
      </View>
    </Screen>
  );
}
