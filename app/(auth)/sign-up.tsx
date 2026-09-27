import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';


import { POSITION_OPTIONS } from '@/src/constants/football';
import { signUpWithEmail } from '@/src/services/auth';
import { PositionCode } from '@/src/types/models';
import { signUpSchema } from '@/src/types/validators';

export default function SignUpScreen() {
  const [displayName, setDisplayName] = useState('');
  const [city, setCity] = useState('Beirut');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [positions, setPositions] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const selectedPositions = useMemo(() => positions, [positions]);

  
  const onTogglePosition = (position: string) => {
    setPositions((current) =>
      current.includes(position) ? current.filter((item) => item !== position) : [...current, position]
    );
  };

  const onSignUp = async () => {
    const parsed = signUpSchema.safeParse({
      displayName,
      city,
      email,
      password,
    });

    if (!parsed.success) {
      Alert.alert('Invalid fields', parsed.error.issues[0]?.message ?? 'Please verify your input.');
      return;
    }

    try {
      setSubmitting(true);
      await signUpWithEmail({
        ...parsed.data,
        preferredPositions: selectedPositions as PositionCode[],
      });
      router.replace('/(app)/(tabs)/discover');
    } catch (error) {
      Alert.alert('Sign up failed', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Pressable onPress={() => router.back()} style={{ marginBottom: 8 }}>
    <Text style={{ color: '#2563EB', fontWeight: '600' }}>Back</Text>
    </Pressable>
      <Text style={styles.title}>Create Account</Text>
      <TextInput placeholder="Name" value={displayName} onChangeText={setDisplayName} style={styles.input} />
      <TextInput placeholder="City" value={city} onChangeText={setCity} style={styles.input} />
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

      <Text style={styles.sectionLabel}>Preferred Positions</Text>
      <View style={styles.chips}>
        {POSITION_OPTIONS.map((position) => {
          const selected = selectedPositions.includes(position);
          return (
            <Pressable
              key={position}
              onPress={() => onTogglePosition(position)}
              style={[styles.chip, selected && styles.chipSelected]}>
              <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{position}</Text>
            </Pressable>
          );
        })}
      </View>

      <Pressable style={styles.primaryButton} onPress={onSignUp} disabled={submitting}>
        <Text style={styles.primaryButtonText}>{submitting ? 'Creating account...' : 'Sign Up'}</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#F6F8FA',
    padding: 24,
    gap: 10,
    minHeight: '100%',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 8,
    color: '#0F172A',
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D0D7DE',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  sectionLabel: {
    marginTop: 6,
    fontSize: 14,
    fontWeight: '600',
    color: '#334155',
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
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFFFFF',
  },
  chipSelected: {
    backgroundColor: '#DCFCE7',
    borderColor: '#10B981',
  },
  chipText: {
    color: '#1F2937',
    fontWeight: '500',
  },
  chipTextSelected: {
    color: '#065F46',
  },
  primaryButton: {
    marginTop: 14,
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
});
