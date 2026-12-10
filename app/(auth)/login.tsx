import { Link, useRouter } from 'expo-router';
import { GraduationCap, KeyRound, Mail, ShieldCheck } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { z } from 'zod';
import * as Linking from 'expo-linking';

import { Button } from '@/components/Button';
import { Field, FormError } from '@/components/FormField';
import { radius } from '@/constants/theme';
import { useAppTheme } from '@/lib/use-app-theme';
import { isDemoMode, supabase } from '@/lib/supabase';
import { useCampusStore } from '@/store/campus-store';
import type { UserRole } from '@/lib/types';

const emailSchema = z.string().trim().email('Enter a valid college email address');
const codeSchema = z.string().trim().min(6, 'Enter the 6-digit code');

const demoAccounts: Array<{ role: UserRole; label: string; detail: string }> = [
  { role: 'student', label: 'Continue as Aarav', detail: 'BCA 3A1 student' },
  { role: 'cr', label: 'Continue as Neha', detail: 'Class representative' },
  { role: 'lecturer', label: 'Continue as Dr. Arjun', detail: 'Theory lecturer' },
  { role: 'practical_lecturer', label: 'Continue as Kavita', detail: 'Practical lecturer' },
  { role: 'admin', label: 'Continue as Priya', detail: 'Administrator' },
];

export default function LoginScreen() {
  const theme = useAppTheme();
  const router = useRouter();
  const signInDemo = useCampusStore((state) => state.signInDemo);
  const refreshRemote = useCampusStore((state) => state.refreshRemote);
  const profile = useCampusStore((state) => state.profile);
  const error = useCampusStore((state) => state.error);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const { width } = useWindowDimensions();
  const isWide = width >= 900;

  useEffect(() => {
    if (profile?.division_id) {
      router.replace('/');
    }
  }, [profile?.division_id, router]);

  async function sendCode() {
    setLocalError(null);
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) {
      setLocalError(parsed.error.issues[0]?.message ?? 'Enter a valid email address');
      return;
    }
    if (!supabase) {
      setLocalError('Supabase is not configured. Use a demo account or set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY.');
      return;
    }

    setLoading(true);
    const redirectTo = Linking.createURL('/');
    const { error: authError } = await supabase.auth.signInWithOtp({
      email: parsed.data,
      options: {
        emailRedirectTo: redirectTo,
        shouldCreateUser: true,
        data: { full_name: name.trim() || undefined },
      },
    });
    setLoading(false);

    if (authError) {
      setLocalError(authError.message);
      return;
    }
    setSent(true);
  }

  async function verifyCode() {
    setLocalError(null);
    const parsedEmail = emailSchema.safeParse(email);
    const parsedCode = codeSchema.safeParse(code);
    if (!parsedEmail.success) {
      setLocalError(parsedEmail.error.issues[0]?.message ?? 'Enter a valid email address');
      return;
    }
    if (!parsedCode.success) {
      setLocalError(parsedCode.error.issues[0]?.message ?? 'Enter the 6-digit code');
      return;
    }
    if (!supabase) return;

    setLoading(true);
    const { error: authError } = await supabase.auth.verifyOtp({
      email: parsedEmail.data,
      token: parsedCode.data,
      type: 'email',
    });
    setLoading(false);

    if (authError) {
      setLocalError(authError.message);
      return;
    }
    await refreshRemote();
    router.replace('/');
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <View
          style={{
            flex: 1,
            width: '100%',
            maxWidth: 1120,
            alignSelf: 'center',
            paddingHorizontal: 20,
            paddingVertical: 20,
            flexDirection: isWide ? 'row' : 'column',
            gap: 24,
          }}
        >
          <View style={{ flex: 1.15, justifyContent: 'center', gap: 22 }}>
            <View
              style={{
                width: 56,
                height: 56,
                borderRadius: 17,
                backgroundColor: theme.primary,
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'row',
              }}
            >
              <GraduationCap size={28} color={theme.onPrimary} />
            </View>
            <View style={{ gap: 12 }}>
              <Text style={{ color: theme.muted, fontSize: 13, fontWeight: '900', letterSpacing: 1.6, textTransform: 'uppercase' }}>
                TCET / BCA pilot
              </Text>
              <Text style={{ color: theme.text, fontSize: isWide ? 56 : 38, lineHeight: isWide ? 60 : 42, fontWeight: '800', letterSpacing: -1.4 }}>
                One honest app for campus chaos.
              </Text>
              <Text style={{ color: theme.muted, fontSize: 17, lineHeight: 26, maxWidth: 560 }}>
                Timetable changes that reach the right batch, notes that are approved before they spread, and shared printing without WhatsApp math.
              </Text>
            </View>
            <View style={{ gap: 10, maxWidth: 520 }}>
              {[
                { icon: ShieldCheck, text: 'Anonymous feedback — no name, IP or cookie is stored.' },
                { icon: KeyRound, text: 'College-email OTP. No password to leak or reset.' },
                { icon: Mail, text: 'Notifications stay in-app until native push is configured.' },
              ].map((item, index) => {
                const Icon = item.icon;
                return (
                  <View key={index} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <View style={{ width: 30, height: 30, borderRadius: radius.pill, backgroundColor: theme.surfaceMuted, alignItems: 'center', justifyContent: 'center' }}>
                      <Icon size={16} color={theme.text} />
                    </View>
                    <Text style={{ flex: 1, color: theme.muted, fontSize: 13, lineHeight: 19 }}>{item.text}</Text>
                  </View>
                );
              })}
            </View>
          </View>

          <View
            style={{
              flex: 1,
              alignSelf: 'center',
              width: '100%',
              maxWidth: 440,
              backgroundColor: theme.surface,
              borderColor: theme.border,
              borderWidth: 1,
              borderRadius: 24,
              padding: 18,
              gap: 14,
            }}
          >
            <View>
              <Text style={{ color: theme.text, fontSize: 24, fontWeight: '800' }}>Sign in</Text>
              <Text style={{ color: theme.muted, fontSize: 13, lineHeight: 19, marginTop: 4 }}>
                Use your college email. Unapproved domains are rejected before an account is created.
              </Text>
            </View>

            {isDemoMode ? (
              <View style={{ gap: 8 }}>
                <Text style={{ color: theme.muted, fontSize: 12, fontWeight: '800', letterSpacing: 0.6, textTransform: 'uppercase' }}>
                  Demo accounts
                </Text>
                {demoAccounts.map((account) => (
                  <Pressable
                    key={account.role}
                    accessibilityRole="button"
                    onPress={() => {
                      signInDemo(account.role);
                      router.replace('/');
                    }}
                    style={({ pressed }) => ({
                      borderColor: theme.border,
                      backgroundColor: pressed ? theme.surfaceMuted : theme.surface,
                      borderWidth: 1,
                      borderRadius: radius.pill,
                      paddingVertical: 12,
                      paddingHorizontal: 16,
                    })}
                  >
                    <Text style={{ color: theme.text, fontSize: 15, fontWeight: '800' }}>{account.label}</Text>
                    <Text style={{ color: theme.muted, fontSize: 12, marginTop: 2 }}>{account.detail}</Text>
                  </Pressable>
                ))}
              </View>
            ) : (
              <View style={{ gap: 12 }}>
                <Field label="Full name (first sign-in)" value={name} onChangeText={setName} placeholder="Aarav Shah" autoCapitalize="words" />
                <Field label="College email" value={email} onChangeText={setEmail} placeholder="aarav@college.edu" keyboardType="email-address" autoCapitalize="none" />
                {sent ? (
                  <Field label="6-digit code" value={code} onChangeText={setCode} placeholder="123456" keyboardType="numeric" autoCapitalize="none" />
                ) : null}
                <FormError>{localError ?? error}</FormError>
                {sent ? (
                  <Button onPress={verifyCode} loading={loading}>Verify and sign in</Button>
                ) : (
                  <Button onPress={sendCode} loading={loading}>Send sign-in code</Button>
                )}
                {sent ? (
                  <Button variant="secondary" onPress={sendCode} loading={loading}>Resend code</Button>
                ) : null}
              </View>
            )}

            <View style={{ borderTopColor: theme.border, borderTopWidth: 1, paddingTop: 12, gap: 8 }}>
              <Text style={{ color: theme.muted, fontSize: 12, lineHeight: 18 }}>
                By signing in you agree to the pilot privacy notice. Your college can request deletion of your records through the administrator.
              </Text>
              <Link href="/privacy" asChild>
                <Text style={{ color: theme.blue, fontSize: 12, fontWeight: '700' }}>Read the pilot privacy notice</Text>
              </Link>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
