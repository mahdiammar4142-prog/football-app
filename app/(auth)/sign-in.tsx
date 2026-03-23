import { Link, router } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { signInWithEmail } from '@/src/services/auth';

export default function SignInScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const onSignIn = async () => {
    try {
      setSubmitting(true);
      await signInWithEmail(email.trim(), password);
      router.replace('/(app)/(tabs)/discover');
    } catch (error) {
      Alert.alert('Sign in failed', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>MiniFootball</Text>
      <Text style={styles.subtitle}>Find and join football games in Lebanon.</Text>

      <TextInput
        placeholder="Email"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="off"
        textContentType="none"
        importantForAutofill="no"
        value={email}
        onChangeText={setEmail}
        style={styles.input}
      />
      <TextInput
        placeholder="Password"
        secureTextEntry={!showPassword}
        autoComplete="off"
        textContentType="none"
        importantForAutofill="no"
        value={password}
        onChangeText={setPassword}
        style={styles.input}
      />
      <Pressable onPress={() => setShowPassword((current) => !current)} style={styles.passwordToggle}>
        <Text style={styles.passwordToggleText}>{showPassword ? 'Hide password' : 'Show password'}</Text>
      </Pressable>

      <Pressable style={styles.primaryButton} onPress={onSignIn} disabled={submitting}>
        <Text style={styles.primaryButtonText}>{submitting ? 'Signing in...' : 'Sign In'}</Text>
      </Pressable>

      <Link href="/(auth)/sign-up" style={styles.link}>
        Create a new account
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F6F8FA',
    padding: 24,
    justifyContent: 'center',
    gap: 10,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: '#0F172A',
  },
  subtitle: {
    fontSize: 15,
    color: '#64748B',
    marginBottom: 12,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D0D7DE',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  passwordToggle: {
    alignSelf: 'flex-end',
    marginTop: -4,
  },
  passwordToggleText: {
    color: '#0EA5E9',
    fontWeight: '600',
    fontSize: 12,
  },
  primaryButton: {
    marginTop: 10,
    backgroundColor: '#10B981',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  link: {
    color: '#0EA5E9',
    marginTop: 8,
  },
});
