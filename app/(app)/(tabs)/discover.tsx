import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  ImageBackground,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { GAME_FORMATS, getFormationTemplate } from '@/src/constants/football';
import { FIELD_IMAGE_SOURCE } from '@/src/constants/fieldImage';
import { useAuth } from '@/src/context/AuthContext';
import { GameCard } from '@/src/components/GameCard';
import { StadiumMap } from '@/src/components/StadiumMap';
import { getPositionCapacity, getPositionFillCount } from '@/src/services/gameLogic';
import { requestToJoinGame, subscribeMyJoinRequests, subscribeOpenGames } from '@/src/services/games';
import { getNearbyStadiums, requestUserLocation, withOpenGamesCount } from '@/src/services/stadiums';
import { Game, GameFormat, JoinRequest, MatchStatus, PositionCode } from '@/src/types/models';

const DAY_FILTERS = [
  { label: 'All', value: 'all' },
  { label: 'Today', value: new Date().toISOString().slice(0, 10) },
  {
    label: 'Tomorrow',
    value: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
  },
];

const STATUS_FILTERS: { label: string; value: MatchStatus | 'all' }[] = [
  { label: 'All', value: 'all' },
  { label: 'Open', value: 'open' },
  { label: 'Full', value: 'full' },
  { label: 'Closed', value: 'closed' },
];

export default function DiscoverScreen() {
  const isWeb = Platform.OS === 'web';
  const { user, profile } = useAuth();
  const [games, setGames] = useState<Game[]>([]);
  const [myRequests, setMyRequests] = useState<JoinRequest[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedFormat, setSelectedFormat] = useState<GameFormat | undefined>();
  const [selectedDay, setSelectedDay] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState<MatchStatus | 'all'>('open');
  const [queryText, setQueryText] = useState('');
  const [nearbyStadiums, setNearbyStadiums] = useState(getNearbyStadiums(null));
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; message: string } | null>(null);
  const [requestingGameId, setRequestingGameId] = useState<string | null>(null);
  const [requestModalGame, setRequestModalGame] = useState<Game | null>(null);
  const [selectedTeam, setSelectedTeam] = useState<1 | 2>(1);
  const [requestedPosition, setRequestedPosition] = useState<PositionCode | null>(null);
  const [requestedSlotId, setRequestedSlotId] = useState<string | null>(null);

  const notify = (type: 'error' | 'success', title: string, message: string) => {
    const combined = `${title}: ${message}`;
    if (isWeb) {
      setFeedback({ type, message: combined });
      return;
    }
    Alert.alert(title, message);
  };

  useEffect(() => {
    const unsubscribe = subscribeOpenGames(setGames, {
      format: selectedFormat,
      day: selectedDay,
      status: selectedStatus === 'all' ? undefined : selectedStatus,
    });
    return unsubscribe;
  }, [selectedDay, selectedFormat, selectedStatus]);

  useEffect(() => {
    if (!user) return;
    return subscribeMyJoinRequests(user.uid, setMyRequests);
  }, [user]);

  useEffect(() => {
    requestUserLocation()
      .then((coords) => setNearbyStadiums(getNearbyStadiums(coords)))
      .catch(() => setNearbyStadiums(getNearbyStadiums(null)));
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    const coords = await requestUserLocation().catch(() => null);
    setNearbyStadiums(getNearbyStadiums(coords));
    setRefreshing(false);
  };

  const onOpenRequestModal = (game: Game) => {
    setRequestModalGame(game);
    setSelectedTeam(1);
    setRequestedPosition(null);
    setRequestedSlotId(null);
    setFeedback(null);
  };

  const onRequestJoin = async () => {
    if (!requestModalGame || !requestedPosition || !requestedSlotId) {
      notify('error', 'Pick position', 'Select an available position before confirming.');
      return;
    }
    setFeedback(null);
    setRequestingGameId(requestModalGame.id);
    if (!user) {
      notify('error', 'Sign in required', 'Please sign in before requesting to join.');
      setRequestingGameId(null);
      return;
    }
    try {
      await requestToJoinGame({
        gameId: requestModalGame.id,
        requesterId: user.uid,
        requesterName: profile?.displayName || user.displayName || user.email?.split('@')[0] || 'Player',
        requesterPhotoURL: profile?.photoURL || user.photoURL || undefined,
        requesterCity: profile?.city,
        requestedTeam: selectedTeam,
        requestedSlotId,
        requestedPosition,
      });
      notify('success', 'Request sent', 'The game creator can now approve or reject your request.');
      setRequestModalGame(null);
      setRequestedPosition(null);
      setRequestedSlotId(null);
    } catch (error) {
      notify('error', 'Request failed', error instanceof Error ? error.message : 'Try again.');
    } finally {
      setRequestingGameId(null);
    }
  };

  const requestByGameId = useMemo(
    () =>
      myRequests.reduce<Record<string, JoinRequest>>((acc, request) => {
        acc[request.gameId] = request;
        return acc;
      }, {}),
    [myRequests]
  );

  const gameList = useMemo(() => {
    const text = queryText.trim().toLowerCase();
    if (!text) return games;
    return games.filter((game) =>
      `${game.stadiumName} ${game.stadiumCity} ${game.creatorName}`.toLowerCase().includes(text)
    );
  }, [games, queryText]);

  const stadiumsWithOpenGames = useMemo(() => {
    const byStadium = games.reduce<Record<string, number>>((acc, game) => {
      if (game.status === 'open') acc[game.stadiumId] = (acc[game.stadiumId] ?? 0) + 1;
      return acc;
    }, {});
    return withOpenGamesCount(nearbyStadiums, byStadium);
  }, [games, nearbyStadiums]);

  const requestSlots = useMemo(() => {
    if (!requestModalGame) return [];
    const template = getFormationTemplate(requestModalGame.format, requestModalGame.formation);
    const indexByPosition: Partial<Record<PositionCode, number>> = {};
    const occupiedSlotIds = new Set(
      requestModalGame.participants.map((participant) => participant.slotId).filter(Boolean)
    );
    const slots: {
      id: string;
      position: PositionCode;
      team: 1 | 2;
      x: number;
      y: number;
      filled: boolean;
      selectable: boolean;
    }[] = [];

    for (const slot of template.slots) {
      const index = indexByPosition[slot.position] ?? 0;
      const capacity = getPositionCapacity(requestModalGame.requiredPositions, slot.position);
      if (index >= capacity) continue;
      indexByPosition[slot.position] = index + 1;

      const filledBySlot = occupiedSlotIds.has(slot.id);
      const filledCount = getPositionFillCount(requestModalGame.filledPositions, slot.position);
      const filled = filledBySlot || index < filledCount;

      slots.push({
        id: slot.id,
        position: slot.position,
        team: slot.team,
        x: slot.x,
        y: slot.y,
        filled,
        selectable: requestModalGame.status === 'open' && !filled,
      });
    }

    return slots;
  }, [requestModalGame]);

  const requestSlotsForTeam = useMemo(
    () => requestSlots.filter((slot) => slot.team === selectedTeam),
    [requestSlots, selectedTeam]
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={gameList}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListHeaderComponent={
          <View style={styles.header}>
            <TextInput
              value={queryText}
              onChangeText={setQueryText}
              style={styles.searchInput}
              placeholder="Search by stadium, host, or city..."
            />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filtersWrap}>
              <Pressable
                onPress={() => setSelectedFormat(undefined)}
                style={[styles.filterChip, !selectedFormat && styles.filterChipActive]}>
                <Text style={[styles.filterText, !selectedFormat && styles.filterTextActive]}>
                  All formats
                </Text>
              </Pressable>
              {GAME_FORMATS.map((format) => {
                const active = format.value === selectedFormat;
                return (
                  <Pressable
                    key={format.value}
                    onPress={() => setSelectedFormat(format.value)}
                    style={[styles.filterChip, active && styles.filterChipActive]}>
                    <Text style={[styles.filterText, active && styles.filterTextActive]}>
                      {format.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filtersWrap}>
              {STATUS_FILTERS.map((filter) => {
                const active = filter.value === selectedStatus;
                return (
                  <Pressable
                    key={filter.label}
                    onPress={() => setSelectedStatus(filter.value)}
                    style={[styles.filterChip, active && styles.filterChipActive]}>
                    <Text style={[styles.filterText, active && styles.filterTextActive]}>
                      {filter.label}
                    </Text>
                  </Pressable>
                );
              })}
              {DAY_FILTERS.map((filter) => {
                const active = filter.value === selectedDay;
                return (
                  <Pressable
                    key={filter.label}
                    onPress={() => setSelectedDay(filter.value)}
                    style={[styles.filterChip, active && styles.filterChipActive]}>
                    <Text style={[styles.filterText, active && styles.filterTextActive]}>
                      {filter.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {isWeb ? (
              <View style={styles.webStadiumSection}>
                <StadiumMap stadiums={stadiumsWithOpenGames} />
                <Text style={styles.publishedTitle}>Available published games</Text>
                {feedback ? (
                  <View style={[styles.feedbackBox, feedback.type === 'error' && styles.feedbackError]}>
                    <Text style={[styles.feedbackText, feedback.type === 'error' && styles.feedbackTextError]}>
                      {feedback.message}
                    </Text>
                  </View>
                ) : null}
              </View>
            ) : null}
          </View>
        }
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        renderItem={({ item }) => {
          const myRequest = requestByGameId[item.id];
          const joined = !!user && item.participantIds.includes(user.uid);
          const isHost = item.creatorId === user?.uid;
          const requestPending = myRequest?.status === 'pending';
          const isRequesting = requestingGameId === item.id;
          const unavailable = item.status !== 'open' || joined || requestPending || isHost || isRequesting;

          const ctaLabel = isRequesting
            ? 'Sending...'
            : isHost
            ? 'You are host'
            : joined
              ? 'Joined'
              : requestPending
                ? 'Request Pending'
                : item.status === 'open'
                  ? 'Request to Join'
                  : item.status === 'full'
                    ? 'Game Full'
                    : 'Closed';

          return (
            <GameCard
              game={item}
              chatHref={isHost || joined ? `/(app)/game/${item.id}/chat` : undefined}
              ctaLabel={ctaLabel}
              ctaDisabled={unavailable}
              onPressCta={() => onOpenRequestModal(item)}
            />
          );
        }}
        ListEmptyComponent={<Text style={styles.emptyText}>No matches found for selected filters.</Text>}
      />

      {!isWeb ? (
        <View style={styles.bottomCard}>
          <Text style={styles.bottomTitle}>Nearby stadiums</Text>
          <StadiumMap stadiums={stadiumsWithOpenGames} />
        </View>
      ) : null}

      <Modal
        visible={!!requestModalGame}
        animationType="fade"
        transparent
        onRequestClose={() => setRequestModalGame(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Pick your position</Text>
            <Text style={styles.modalSubTitle}>
              {requestModalGame?.formation} formation • Tap an open slot to request
            </Text>
            <View style={styles.teamPickerRow}>
              <Pressable
                onPress={() => {
                  setSelectedTeam(1);
                  setRequestedPosition(null);
                  setRequestedSlotId(null);
                }}
                style={[styles.teamChip, selectedTeam === 1 && styles.teamChipActive]}>
                <Text style={[styles.teamChipText, selectedTeam === 1 && styles.teamChipTextActive]}>Team 1</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setSelectedTeam(2);
                  setRequestedPosition(null);
                  setRequestedSlotId(null);
                }}
                style={[styles.teamChip, selectedTeam === 2 && styles.teamChipActive]}>
                <Text style={[styles.teamChipText, selectedTeam === 2 && styles.teamChipTextActive]}>Team 2</Text>
              </Pressable>
            </View>

            <ImageBackground
              source={FIELD_IMAGE_SOURCE}
              style={styles.fieldBackground}
              imageStyle={styles.fieldImage}
              resizeMode="contain">
              {requestSlotsForTeam.map((slot) => {
                const selected = requestedSlotId === slot.id;
                return (
                  <Pressable
                    key={`${slot.id}-${slot.position}`}
                    disabled={!slot.selectable}
                    onPress={() => {
                      setRequestedPosition(slot.position);
                      setRequestedSlotId(slot.id);
                    }}
                    style={[
                      styles.fieldSlot,
                      { left: `${slot.x}%`, top: `${slot.y}%` },
                      slot.filled && styles.fieldSlotFilled,
                      selected && styles.fieldSlotSelected,
                    ]}>
                    <Text style={styles.fieldSlotText}>{slot.position}</Text>
                  </Pressable>
                );
              })}
            </ImageBackground>

            <View style={styles.modalActions}>
              <Pressable onPress={() => setRequestModalGame(null)} style={styles.cancelButton}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={onRequestJoin}
                disabled={!requestedPosition || requestingGameId === requestModalGame?.id}
                style={[
                  styles.confirmButton,
                  (!requestedPosition || requestingGameId === requestModalGame?.id) && styles.confirmButtonDisabled,
                ]}>
                <Text style={styles.confirmButtonText}>
                  {requestingGameId === requestModalGame?.id ? 'Sending...' : 'Confirm Request'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F6F8FA',
  },
  listContent: {
    padding: 14,
    paddingBottom: Platform.OS === 'web' ? 20 : 280,
  },
  header: {
    gap: 10,
    marginBottom: 8,
  },
  webStadiumSection: {
    marginTop: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    padding: 12,
    gap: 10,
  },
  publishedTitle: {
    marginTop: 2,
    color: '#111827',
    fontWeight: '700',
    fontSize: 14,
  },
  feedbackBox: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#A7F3D0',
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  feedbackError: {
    borderColor: '#FECACA',
    backgroundColor: '#FEF2F2',
  },
  feedbackText: {
    color: '#065F46',
    fontWeight: '600',
    fontSize: 12,
  },
  feedbackTextError: {
    color: '#991B1B',
  },
  searchInput: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#111827',
  },
  filtersWrap: {
    gap: 8,
  },
  filterChip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: '#FFFFFF',
  },
  filterChipActive: {
    backgroundColor: '#10B981',
    borderColor: '#10B981',
  },
  filterText: {
    color: '#374151',
    fontWeight: '600',
    fontSize: 12,
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  emptyText: {
    textAlign: 'center',
    color: '#6B7280',
    marginTop: 32,
  },
  bottomCard: {
    position: Platform.OS === 'web' ? 'relative' : 'absolute',
    left: Platform.OS === 'web' ? undefined : 12,
    right: Platform.OS === 'web' ? undefined : 12,
    bottom: Platform.OS === 'web' ? undefined : 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    padding: 10,
    gap: 8,
    margin: Platform.OS === 'web' ? 12 : 0,
  },
  bottomTitle: {
    fontSize: 13,
    color: '#111827',
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(17, 24, 39, 0.45)',
    justifyContent: 'center',
    padding: 16,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    gap: 8,
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
  },
  modalTitle: {
    color: '#111827',
    fontWeight: '700',
    fontSize: 18,
  },
  modalSubTitle: {
    color: '#6B7280',
    fontSize: 12,
  },
  teamPickerRow: {
    flexDirection: 'row',
    gap: 8,
  },
  teamChip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: '#FFFFFF',
  },
  teamChipActive: {
    borderColor: '#10B981',
    backgroundColor: '#ECFDF5',
  },
  teamChipText: {
    color: '#374151',
    fontWeight: '600',
    fontSize: 12,
  },
  teamChipTextActive: {
    color: '#047857',
  },
  fieldBackground: {
    width: '100%',
    aspectRatio: 0.62,
    backgroundColor: '#129f1f',
    borderRadius: 12,
    overflow: 'hidden',
    marginTop: -2,
    alignSelf: 'center',
  },
  fieldImage: {
    opacity: 0.98,
  },
  fieldSlot: {
    position: 'absolute',
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#10B981',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    transform: [{ translateX: -23 }, { translateY: -23 }],
    alignItems: 'center',
    justifyContent: 'center',
  },
  fieldSlotFilled: {
    backgroundColor: '#9CA3AF',
    opacity: 0.8,
  },
  fieldSlotSelected: {
    backgroundColor: '#2563EB',
    borderColor: '#DBEAFE',
  },
  fieldSlotText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 10,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  cancelButton: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    minHeight: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    color: '#374151',
    fontWeight: '700',
  },
  confirmButton: {
    flex: 1.4,
    borderRadius: 10,
    minHeight: 42,
    backgroundColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmButtonDisabled: {
    backgroundColor: '#9CA3AF',
  },
  confirmButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
