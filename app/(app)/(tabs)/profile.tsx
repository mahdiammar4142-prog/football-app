import React, { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { POSITION_OPTIONS } from '@/src/constants/football';
import { useAuth } from '@/src/context/AuthContext';
import { signOutCurrentUser } from '@/src/services/auth';
import { updateProfile } from '@/src/services/profiles';
import { PositionCode } from '@/src/types/models';

export default function ProfileScreen() {
  const { user, profile, refreshProfile } = useAuth();
  const [displayName, setDisplayName] = useState(profile?.displayName ?? '');
  const [city, setCity] = useState(profile?.city ?? '');
  const [positions, setPositions] = useState<PositionCode[]>(profile?.preferredPositions ?? []);
  const [saving, setSaving] = useState(false);

  const canSave = useMemo(
    () => !!user && displayName.trim().length > 1 && city.trim().length > 1,
    [city, displayName, user]
  );

  const onTogglePosition = (position: PositionCode) => {
    setPositions((current) =>
      current.includes(position) ? current.filter((item) => item !== position) : [...current, position]
    );
  };

  const onSave = async () => {
    if (!user || !canSave) return;
    try {
      setSaving(true);
      await updateProfile(user.uid, {
        displayName: displayName.trim(),
        city: city.trim(),
        preferredPositions: positions,
      });
      await refreshProfile();
      Alert.alert('Saved', 'Your profile has been updated.');
    } catch (error) {
      Alert.alert('Update failed', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const onLogout = async () => {
    await signOutCurrentUser();
    await refreshProfile();
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.heading}>Profile</Text>
      <Text style={styles.email}>{profile?.email ?? user?.email}</Text>
      <TextInput value={displayName} onChangeText={setDisplayName} placeholder="Name" style={styles.input} />
      <TextInput value={city} onChangeText={setCity} placeholder="City" style={styles.input} />

      <Text style={styles.sectionLabel}>Preferred positions</Text>
      <View style={styles.wrap}>
        {POSITION_OPTIONS.map((position) => {
          const active = positions.includes(position);
          return (
            <Pressable
              key={position}
              onPress={() => onTogglePosition(position)}
              style={[styles.chip, active && styles.chipActive]}>
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{position}</Text>
            </Pressable>
          );
        })}
      </View>

      <Pressable disabled={!canSave || saving} onPress={onSave} style={styles.primaryButton}>
        <Text style={styles.primaryText}>{saving ? 'Saving...' : 'Save Profile'}</Text>
      </Pressable>
      <Pressable onPress={onLogout} style={styles.logoutButton}>
        <Text style={styles.logoutText}>Logout</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    minHeight: '100%',
    backgroundColor: '#F6F8FA',
    padding: 16,
    gap: 10,
  },
  heading: {
    fontSize: 28,
    fontWeight: '700',
    color: '#0F172A',
  },
  email: {
    color: '#64748B',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  sectionLabel: {
    marginTop: 8,
    color: '#111827',
    fontWeight: '700',
  },
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  chipActive: {
    borderColor: '#10B981',
    backgroundColor: '#ECFDF5',
  },
  chipText: {
    color: '#374151',
    fontWeight: '600',
  },
  chipTextActive: {
    color: '#047857',
  },
  primaryButton: {
    backgroundColor: '#10B981',
    borderRadius: 10,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  primaryText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  logoutButton: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#EF4444',
    minHeight: 42,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoutText: {
    color: '#EF4444',
    fontWeight: '700',
  },
});
