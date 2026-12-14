import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '../lib/api';
import { AuthResponse } from '../types';
import { palette, space } from '../theme/palette';
import { AppText, Banner, Button, Chip, Field } from './ui';

type AuthMode = 'select' | 'signin' | 'signup';

interface AuthScreenProps {
  onAuthSuccess: (authResponse: AuthResponse) => void;
}

export default function AuthScreen({ onAuthSuccess }: AuthScreenProps) {
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<AuthMode>('select');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<'CLIENT' | 'TRAINER'>('CLIENT');

  const goTo = (next: AuthMode) => {
    setMode(next);
    setError(null);
    setPassword('');
  };

  const handleSignIn = async () => {
    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      onAuthSuccess(await api.login(email.trim(), password));
    } catch (err) {
      console.error('Sign in failed:', err);
      setError("That email and password didn't match. Check them and try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async () => {
    if (!name.trim() || !email.trim() || !password) {
      setError('Enter your name, email and a password.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      onAuthSuccess(await api.register({ name: name.trim(), email: email.trim(), password, role }));
    } catch (err) {
      console.error('Sign up failed:', err);
      setError(
        err instanceof Error && /exist|taken|already/i.test(err.message)
          ? 'An account with that email already exists. Sign in instead.'
          : "We couldn't create your account. Check your details and connection, then try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: palette.canvas }}
    >
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + space.xxl, paddingBottom: insets.bottom + space.xl },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.brand}>
          <AppText kind="display" style={{ fontSize: 48, lineHeight: 52, letterSpacing: -1.5 }} accessibilityRole="header">
            UTrain
          </AppText>
          <AppText kind="body" color={palette.inkMuted}>
            Plan your program. Open the app. Train.
          </AppText>
        </View>

        {mode === 'select' ? (
          <View style={styles.form}>
            <Button label="Create account" onPress={() => goTo('signup')} />
            <Button label="Sign in" variant="secondary" onPress={() => goTo('signin')} />
          </View>
        ) : (
          <View style={styles.form}>
            <AppText kind="title" accessibilityRole="header">
              {mode === 'signin' ? 'Sign in' : 'Create account'}
            </AppText>

            {error ? <Banner tone="error" message={error} /> : null}

            {mode === 'signup' ? (
              <Field
                label="Name"
                value={name}
                onChangeText={setName}
                placeholder="Your full name"
                autoCapitalize="words"
                autoComplete="name"
                textContentType="name"
                editable={!loading}
              />
            ) : null}
            <Field
              label="Email"
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
              editable={!loading}
            />
            <Field
              label="Password"
              value={password}
              onChangeText={setPassword}
              placeholder={mode === 'signin' ? 'Your password' : 'Choose a password'}
              secureTextEntry
              autoCapitalize="none"
              autoComplete={mode === 'signin' ? 'password' : 'new-password'}
              textContentType={mode === 'signin' ? 'password' : 'newPassword'}
              editable={!loading}
              onSubmitEditing={mode === 'signin' ? handleSignIn : undefined}
            />

            {mode === 'signup' ? (
              <View style={{ gap: space.sm }}>
                <AppText kind="label">I'm signing up as</AppText>
                <View style={{ flexDirection: 'row', gap: space.sm }}>
                  <Chip label="Client" selected={role === 'CLIENT'} onPress={() => setRole('CLIENT')} />
                  <Chip label="Trainer" selected={role === 'TRAINER'} onPress={() => setRole('TRAINER')} />
                </View>
              </View>
            ) : null}

            <View style={{ gap: space.sm, marginTop: space.sm }}>
              <Button
                label={mode === 'signin' ? 'Sign in' : 'Create account'}
                onPress={mode === 'signin' ? handleSignIn : handleSignUp}
                loading={loading}
              />
              <Button label="Back" variant="ghost" onPress={() => goTo('select')} disabled={loading} />
            </View>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: space.lg,
    gap: space.xxl,
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
  },
  brand: { gap: space.sm },
  form: { gap: space.md },
});
