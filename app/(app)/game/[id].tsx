import dayjs from 'dayjs';
import { useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Image, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { getFormationTemplate } from '@/src/constants/football';
import { FIELD_IMAGE_SOURCE } from '@/src/constants/fieldImage';
import { useAuth } from '@/src/context/AuthContext';
import { leaveGame, removeParticipantFromGame, subscribeGameById } from '@/src/services/games';
import { Game, GameParticipant } from '@/src/types/models';

// Calibrate slot coordinates to the visible pitch lines inside the image margins.
const PITCH_BOUNDS = {
  left: 6,
  right: 94,
  top: 1,
  bottom: 99,
} as const;
const PITCH_WIDTH = PITCH_BOUNDS.right - PITCH_BOUNDS.left;
const PITCH_HEIGHT = PITCH_BOUNDS.bottom - PITCH_BOUNDS.top;
const FIELD_SCALE_X = 100 / PITCH_WIDTH;
const FIELD_SCALE_Y = 100 / PITCH_HEIGHT;
const FIELD_LEFT = -PITCH_BOUNDS.left * FIELD_SCALE_X;
const FIELD_TOP = -PITCH_BOUNDS.top * FIELD_SCALE_Y;

export default function GameDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const [game, setGame] = useState<Game | null>(null);
  const [actionUserId, setActionUserId] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const unsub = subscribeGameById(id, setGame);
    return unsub;
  }, [id]);

  if (!game) {
    return (
      <View style={styles.emptyWrap}>
        <Text style={styles.emptyText}>Loading game details...</Text>
      </View>
    );
  }

  const team1Count = game.participants.filter((participant) => participant.team === 1).length;
  const team2Count = game.participants.filter((participant) => participant.team === 2).length;
  const hasTeamAssignments = game.participants.some((participant) => participant.team === 1 || participant.team === 2);
  const isHost = !!user && user.uid === game.creatorId;

  const notify = (title: string, message: string) => {
    if (Platform.OS === 'web') {
      window.alert(`${title}: ${message}`);
      return;
    }
    Alert.alert(title, message);
  };

  const onLeave = async () => {
    if (!user || !id) return;
    try {
      setActionUserId(user.uid);
      await leaveGame({ gameId: id, userId: user.uid });
      notify('Left game', 'You were removed from this match.');
    } catch (error) {
      notify('Could not leave game', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setActionUserId(null);
    }
  };

  const onRemoveParticipant = async (participant: GameParticipant) => {
    if (!user || !id) return;
    try {
      setActionUserId(participant.userId);
      await removeParticipantFromGame({
        gameId: id,
        reviewerId: user.uid,
        participantId: participant.userId,
      });
      notify('Participant removed', `${participant.displayName} was removed from this match.`);
    } catch (error) {
      notify('Could not remove participant', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setActionUserId(null);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>{game.stadiumName}</Text>
      <Text style={styles.meta}>{game.stadiumCity}</Text>
      <Text style={styles.meta}>{dayjs(game.startsAt).format('ddd, MMM D h:mm A')}</Text>
      <Text style={styles.meta}>
        {game.format} · {game.playerCount}/{game.maxPlayers}
      </Text>
      <Text style={styles.meta}>Creator: {game.creatorName}</Text>
      <Pressable
        onPress={() =>
          Linking.openURL(`https://www.google.com/maps/search/?query=${game.latitude},${game.longitude}`)
        }>
        <Text style={styles.link}>Open in Maps</Text>
      </Pressable>

      <Text style={styles.section}>Required positions</Text>
      {game.requiredPositions.map((slot, index) => (
        <Text key={`${slot.position}-${index}`} style={styles.rowText}>
          {slot.position} x{slot.count}
        </Text>
      ))}
      <Text style={styles.section}>Filled positions</Text>
      {game.filledPositions.map((slot, index) => (
        <Text key={`filled-${slot.position}-${index}`} style={styles.rowText}>
          {slot.position} x{slot.count}
        </Text>
      ))}

      <Text style={styles.section}>Team fields</Text>
      {hasTeamAssignments ? (
        <View style={styles.teamFieldsWrap}>
          <TeamField game={game} team={1} playerCount={team1Count} />
          <TeamField game={game} team={2} playerCount={team2Count} />
        </View>
      ) : (
        <Text style={styles.meta}>No team assignment data yet for this match.</Text>
      )}

      <Text style={styles.section}>Participants</Text>
      {game.participants.map((participant, index) => (
        <View key={`${participant.userId}-${index}`} style={styles.participantRow}>
          <Text style={styles.participantText}>
            {participant.displayName} · Team {participant.team ?? '-'} · {participant.position}
          </Text>
          {isHost && participant.userId !== game.creatorId ? (
            <Pressable
              onPress={() => onRemoveParticipant(participant)}
              disabled={actionUserId === participant.userId}
              style={[styles.removeButton, actionUserId === participant.userId && styles.actionDisabled]}>
              <Text style={styles.removeButtonText}>
                {actionUserId === participant.userId ? 'Removing...' : 'Remove'}
              </Text>
            </Pressable>
          ) : null}
          {!isHost && user?.uid === participant.userId ? (
            <Pressable
              onPress={onLeave}
              disabled={actionUserId === participant.userId}
              style={[styles.leaveButton, actionUserId === participant.userId && styles.actionDisabled]}>
              <Text style={styles.leaveButtonText}>
                {actionUserId === participant.userId ? 'Leaving...' : 'Leave'}
              </Text>
            </Pressable>
          ) : null}
        </View>
      ))}
    </ScrollView>
  );
}

function TeamField({ game, team, playerCount }: { game: Game; team: 1 | 2; playerCount: number }) {
  const teamSlots = useMemo(
    () => getFormationTemplate(game.format, game.formation).slots.filter((slot) => slot.team === team),
    [game.format, game.formation, team]
  );

  const occupancyBySlot = useMemo(() => {
    const bySlotId = new Set(
      game.participants
        .filter((participant) => participant.team === team && participant.slotId)
        .map((participant) => participant.slotId as string)
    );

    const pendingByPosition = game.participants
      .filter((participant) => participant.team === team && !participant.slotId)
      .reduce<Record<string, number>>((acc, participant) => {
        acc[participant.position] = (acc[participant.position] ?? 0) + 1;
        return acc;
      }, {});

    return teamSlots.map((slot) => {
      if (bySlotId.has(slot.id)) return true;
      if ((pendingByPosition[slot.position] ?? 0) > 0) {
        pendingByPosition[slot.position] -= 1;
        return true;
      }
      return false;
    });
  }, [game.participants, team, teamSlots]);

  return (
    <View style={styles.teamFieldCard}>
      <Text style={styles.teamLabel}>
        Team {team} ({playerCount} players)
      </Text>
      <View style={styles.fieldBackground}>
        <Image
          source={FIELD_IMAGE_SOURCE}
          resizeMode="cover"
          style={[
            styles.fieldImage,
            {
              width: `${FIELD_SCALE_X * 100}%`,
              height: `${FIELD_SCALE_Y * 100}%`,
              left: `${FIELD_LEFT}%`,
              top: `${FIELD_TOP}%`,
            },
          ]}
        />
        {teamSlots.map((slot, index) => {
          const occupied = occupancyBySlot[index];
          return (
            <View
              key={`${team}-${slot.id}-${index}`}
              style={[
                styles.fieldSlot,
                { left: `${slot.x}%`, top: `${slot.y}%` },
                occupied ? styles.fieldSlotFilled : styles.fieldSlotOpen,
              ]}>
              <Text style={styles.fieldSlotText}>{slot.position}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    minHeight: '100%',
    backgroundColor: '#F6F8FA',
    padding: 16,
    gap: 6,
  },
  title: {
    color: '#111827',
    fontSize: 26,
    fontWeight: '700',
  },
  meta: {
    color: '#4B5563',
    fontSize: 14,
  },
  link: {
    color: '#0EA5E9',
    fontWeight: '600',
    marginTop: 4,
  },
  section: {
    marginTop: 12,
    color: '#111827',
    fontSize: 18,
    fontWeight: '700',
  },
  rowText: {
    color: '#1F2937',
    backgroundColor: '#FFFFFF',
    borderColor: '#E5E7EB',
    borderWidth: 1,
    borderRadius: 8,
    padding: 8,
  },
  participantRow: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E5E7EB',
    borderWidth: 1,
    borderRadius: 8,
    padding: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  participantText: {
    color: '#1F2937',
    flex: 1,
  },
  removeButton: {
    borderRadius: 8,
    backgroundColor: '#EF4444',
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  removeButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 12,
  },
  leaveButton: {
    borderRadius: 8,
    backgroundColor: '#F59E0B',
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  leaveButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 12,
  },
  actionDisabled: {
    opacity: 0.6,
  },
  teamFieldsWrap: {
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  teamLabel: {
    color: '#111827',
    fontWeight: '700',
    marginBottom: 6,
  },
  teamFieldCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    padding: 8,
    flex: 1,
    minWidth: 0,
  },
  fieldBackground: {
    position: 'relative',
    width: '100%',
    aspectRatio: 592 / 884,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: '#0B8F1A',
  },
  fieldImage: {
    position: 'absolute',
    opacity: 1,
  },
  fieldSlot: {
    position: 'absolute',
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    transform: [{ translateX: -13 }, { translateY: -13 }],
    alignItems: 'center',
    justifyContent: 'center',
  },
  fieldSlotFilled: {
    backgroundColor: '#2563EB',
  },
  fieldSlotOpen: {
    backgroundColor: '#9CA3AF',
    opacity: 0.8,
  },
  fieldSlotText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 7,
  },
  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F6F8FA',
  },
  emptyText: {
    color: '#6B7280',
  },
});
