import { router } from 'expo-router';
import dayjs from 'dayjs';
import { FirebaseError } from 'firebase/app';
import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import {
  GAME_FORMATS,
  formationToRequiredPositions,
  getFormationOptions,
  getFormationTemplate,
} from '@/src/constants/football';
import { StadiumMap } from '@/src/components/StadiumMap';
import { useAuth } from '@/src/context/AuthContext';
import { createGame } from '@/src/services/games';
import { getNearbyStadiums, requestUserLocation } from '@/src/services/stadiums';
import { FormationCode, GameFormat, PositionCode } from '@/src/types/models';

export default function CreateGameScreen() {
  const { user, profile } = useAuth();
  const [stadiums, setStadiums] = useState(() => getNearbyStadiums(null));
  const [stadiumId, setStadiumId] = useState(stadiums[0]?.id ?? '');
  const [format, setFormat] = useState<GameFormat>('5v5');
  const [formation, setFormation] = useState<FormationCode>('5v5-2-1-1');
  const [hostTeam, setHostTeam] = useState<1 | 2>(1);
  const [hostPosition, setHostPosition] = useState<PositionCode>('GK');
  const [startsAt, setStartsAt] = useState(dayjs().add(1, 'hour').format('YYYY-MM-DD HH:mm'));
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(
    null
  );

  const notify = (type: 'success' | 'error' | 'info', title: string, message: string) => {
    const combined = `${title}: ${message}`;
    if (Platform.OS === 'web') {
      setFeedback({ type, message: combined });
      return;
    }
    Alert.alert(title, message);
  };

  useEffect(() => {
    requestUserLocation()
      .then((coords) => {
        const nearby = getNearbyStadiums(coords);
        setStadiums(nearby);
        setStadiumId((current) => current || nearby[0]?.id || '');
      })
      .catch(() => setStadiums(getNearbyStadiums(null)));
  }, []);

  const maxPlayers = useMemo(
    () => GAME_FORMATS.find((item) => item.value === format)?.maxPlayers ?? 10,
    [format]
  );

  const formationOptions = useMemo(() => getFormationOptions(format), [format]);
  const requiredPositions = useMemo(
    () => formationToRequiredPositions(format, formation),
    [format, formation]
  );
  const formationTemplate = useMemo(
    () => getFormationTemplate(format, formation),
    [format, formation]
  );
  const hostPositionOptions = useMemo(() => {
    const unique = new Set<PositionCode>();
    for (const slot of formationTemplate.slots) {
      if (slot.team === hostTeam) unique.add(slot.position);
    }
    return Array.from(unique);
  }, [formationTemplate, hostTeam]);

  const selectedCount = useMemo(
    () => requiredPositions.reduce((total, slot) => total + slot.count, 0),
    [requiredPositions]
  );

  useEffect(() => {
    if (!formationOptions.some((item) => item.code === formation)) {
      setFormation(formationOptions[0].code);
    }
  }, [formation, formationOptions]);

  useEffect(() => {
    if (!hostPositionOptions.includes(hostPosition)) {
      setHostPosition(hostPositionOptions[0] ?? 'GK');
    }
  }, [hostPosition, hostPositionOptions]);

  const onCreate = async () => {
    setFeedback(null);
    if (!user) {
      notify('error', 'Sign in required', 'Please sign in before creating a game.');
      return;
    }
    const selectedStadium = stadiums.find((item) => item.id === stadiumId);
    if (!selectedStadium) {
      notify('error', 'Missing stadium', 'Please choose a stadium.');
      return;
    }

    const timestamp = dayjs(startsAt).valueOf();
    if (!dayjs(timestamp).isValid() || timestamp <= Date.now()) {
      notify('error', 'Invalid date', 'Set a future date/time using format YYYY-MM-DD HH:mm.');
      return;
    }

    if (requiredPositions.length === 0) {
      notify('error', 'Add positions', 'Set at least one requested position.');
      return;
    }

    if (selectedCount > maxPlayers) {
      notify('error', 'Positions exceed capacity', 'Reduce required positions to fit max players.');
      return;
    }
    if (!hostPositionOptions.includes(hostPosition)) {
      notify('error', 'Invalid host position', 'Pick a valid host position for the selected team.');
      return;
    }

    try {
      setSubmitting(true);
      notify('info', 'Publishing', 'Creating your match...');
      await createGame({
        creatorId: user.uid,
        creatorName: profile?.displayName || user.displayName || user.email?.split('@')[0] || 'Host',
        creatorPhotoURL: profile?.photoURL || user.photoURL || undefined,
        stadium: selectedStadium,
        startsAt: timestamp,
        format,
        formation,
        hostTeam,
        hostPosition,
        maxPlayers,
        requiredPositions,
      });
      notify('success', 'Game created', 'Your public match is now visible to all users in Discover.');
      router.replace('/(app)/(tabs)/discover');
      setStartsAt(dayjs().add(1, 'hour').format('YYYY-MM-DD HH:mm'));
      setStadiumId(selectedStadium.id);
    } catch (error) {
      if (error instanceof FirebaseError) {
        if (error.code === 'permission-denied') {
          notify(
            'error',
            'Publish blocked',
            'Firestore rules are blocking game creation. Update Firestore rules in Firebase Console and try again.'
          );
        } else {
          notify('error', 'Failed to create game', `${error.code}: ${error.message}`);
        }
      } else {
        notify('error', 'Failed to create game', error instanceof Error ? error.message : 'Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.heading}>Create a New Game</Text>
      <Text style={styles.subtitle}>Set format, stadium, time, and open positions before publishing.</Text>
      <Text style={styles.label}>Format</Text>
      <View style={styles.wrap}>
        {GAME_FORMATS.map((item) => {
          const active = item.value === format;
          return (
            <Pressable
              key={item.value}
              onPress={() => setFormat(item.value)}
              style={[styles.chip, active && styles.chipActive]}>
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{item.label}</Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.label}>Formation</Text>
      <View style={styles.wrap}>
        {formationOptions.map((item) => {
          const active = formation === item.code;
          return (
            <Pressable
              key={item.code}
              onPress={() => setFormation(item.code)}
              style={[styles.chip, active && styles.chipActive]}>
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{item.label}</Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.label}>Host team</Text>
      <View style={styles.wrap}>
        <Pressable
          onPress={() => setHostTeam(1)}
          style={[styles.chip, hostTeam === 1 && styles.chipActive]}>
          <Text style={[styles.chipText, hostTeam === 1 && styles.chipTextActive]}>Team 1</Text>
        </Pressable>
        <Pressable
          onPress={() => setHostTeam(2)}
          style={[styles.chip, hostTeam === 2 && styles.chipActive]}>
          <Text style={[styles.chipText, hostTeam === 2 && styles.chipTextActive]}>Team 2</Text>
        </Pressable>
      </View>

      <Text style={styles.label}>Host position</Text>
      <View style={styles.wrap}>
        {hostPositionOptions.map((position) => {
          const active = hostPosition === position;
          return (
            <Pressable
              key={`host-position-${position}`}
              onPress={() => setHostPosition(position)}
              style={[styles.chip, active && styles.chipActive]}>
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{position}</Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.label}>Stadium</Text>
      <View style={styles.wrap}>
        {stadiums.map((stadium) => {
          const active = stadium.id === stadiumId;
          return (
            <Pressable
              key={stadium.id}
              onPress={() => setStadiumId(stadium.id)}
              style={[styles.chip, active && styles.chipActive]}>
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {stadium.name}
                {stadium.distanceKm ? ` (${stadium.distanceKm.toFixed(1)} km)` : ''}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <StadiumMap stadiums={stadiums.slice(0, 6)} />

      <Text style={styles.label}>Start date and time (YYYY-MM-DD HH:mm)</Text>
      <TextInput value={startsAt} onChangeText={setStartsAt} style={styles.input} />

      <Text style={styles.label}>Required positions</Text>
      <View style={styles.positionWrap}>
        {requiredPositions.map((slot, index) => {
          return (
            <View key={`${slot.position}-${index}`} style={styles.positionRow}>
              <Text style={styles.positionLabel}>{slot.position}</Text>
              <Text style={styles.positionCount}>{slot.count}</Text>
            </View>
          );
        })}
      </View>

      <Text style={styles.meta}>
        Max players: {maxPlayers} · Requested position slots: {selectedCount}
      </Text>
      {feedback ? (
        <View style={[styles.feedbackBox, feedback.type === 'error' && styles.feedbackError]}>
          <Text style={[styles.feedbackText, feedback.type === 'error' && styles.feedbackTextError]}>
            {feedback.message}
          </Text>
        </View>
      ) : null}
      <Pressable style={styles.primaryButton} onPress={onCreate} disabled={submitting}>
        <Text style={styles.primaryText}>{submitting ? 'Creating...' : 'Publish Match'}</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#F6F8FA',
    padding: 16,
    gap: 10,
    minHeight: '100%',
  },
  heading: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
  },
  subtitle: {
    color: '#6B7280',
    marginBottom: 4,
  },
  label: {
    marginTop: 4,
    color: '#111827',
    fontWeight: '600',
  },
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  positionWrap: {
    gap: 8,
  },
  positionRow: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  positionLabel: {
    color: '#111827',
    fontWeight: '700',
  },
  positionCount: {
    minWidth: 26,
    textAlign: 'center',
    color: '#111827',
    fontWeight: '700',
  },
  chip: {
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    borderColor: '#D1D5DB',
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  chipActive: {
    backgroundColor: '#10B981',
    borderColor: '#10B981',
  },
  chipText: {
    color: '#374151',
    fontWeight: '600',
    fontSize: 12,
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  meta: {
    color: '#6B7280',
    marginTop: 6,
  },
  feedbackBox: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#A7F3D0',
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 6,
  },
  feedbackError: {
    borderColor: '#FECACA',
    backgroundColor: '#FEF2F2',
  },
  feedbackText: {
    color: '#065F46',
    fontWeight: '600',
  },
  feedbackTextError: {
    color: '#991B1B',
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
});
