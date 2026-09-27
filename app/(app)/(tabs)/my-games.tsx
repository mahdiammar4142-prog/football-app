import React, { useEffect, useState } from 'react';
import { Alert, FlatList, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { GameCard } from '@/src/components/GameCard';
import { useAuth } from '@/src/context/AuthContext';
import {
  cancelJoinRequest,
  closeGame,
  deleteGame,
  decideJoinRequest,
  dismissJoinRequest,
  leaveGame,
  subscribeIncomingRequests,
  subscribeJoinedGames,
  subscribeMyGames,
  subscribeMyJoinRequests,
} from '@/src/services/games';
import { Game, JoinRequest } from '@/src/types/models';

type SectionMode = 'hosted' | 'joined' | 'requests';

function RequestRow({
  request,
  onDecision,
  actionLoading,
}: {
  request: JoinRequest;
  onDecision: (requestId: string, decision: 'approved' | 'rejected') => void;
  actionLoading?: 'approved' | 'rejected' | null;
}) {
  return (
    <View style={styles.requestRow}>
      <View style={{ flex: 1 }}>
        <Text style={styles.requestTitle}>
          {request.requesterName} · {request.requestedPosition}
        </Text>
        <Text style={styles.requestMeta}>Status: {request.status}</Text>
      </View>
      {request.status === 'pending' && (
        <View style={styles.actions}>
          <Pressable
            disabled={!!actionLoading}
            onPress={() => onDecision(request.id, 'approved')}
            style={[styles.approveButton, !!actionLoading && styles.actionDisabled]}>
            <Text style={styles.buttonText}>
              {actionLoading === 'approved' ? 'Approving...' : 'Approve'}
            </Text>
          </Pressable>
          <Pressable
            disabled={!!actionLoading}
            onPress={() => onDecision(request.id, 'rejected')}
            style={[styles.rejectButton, !!actionLoading && styles.actionDisabled]}>
            <Text style={styles.buttonText}>{actionLoading === 'rejected' ? 'Rejecting...' : 'Reject'}</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

export default function MyGamesScreen() {
  const { user } = useAuth();
  const [myGames, setMyGames] = useState<Game[]>([]);
  const [joinedGames, setJoinedGames] = useState<Game[]>([]);
  const [myRequests, setMyRequests] = useState<JoinRequest[]>([]);
  const [requests, setRequests] = useState<JoinRequest[]>([]);
  const [mode, setMode] = useState<SectionMode>('hosted');
  const [requestFeedback, setRequestFeedback] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; message: string } | null>(null);
  const [requestActionId, setRequestActionId] = useState<string | null>(null);
  const [requestAction, setRequestAction] = useState<'approved' | 'rejected' | null>(null);
  const [closingGameId, setClosingGameId] = useState<string | null>(null);
  const [deletingGameId, setDeletingGameId] = useState<string | null>(null);

  const notify = (type: 'error' | 'success', title: string, message: string) => {
    const combined = `${title}: ${message}`;
    if (Platform.OS === 'web') {
      setFeedback({ type, message: combined });
      return;
    }
    Alert.alert(title, message);
  };

  useEffect(() => {
    if (!user) return;
    const unsubGames = subscribeMyGames(user.uid, setMyGames);
    const unsubJoined = subscribeJoinedGames(user.uid, (games) =>
      setJoinedGames(games.filter((game) => game.creatorId !== user.uid))
    );
    const unsubMyRequests = subscribeMyJoinRequests(user.uid, (next) => {
      setMyRequests(next);
      if (next.length > 0) setRequestFeedback(null);
    });
    const unsubRequests = subscribeIncomingRequests(user.uid, setRequests);
    return () => {
      unsubGames();
      unsubJoined();
      unsubMyRequests();
      unsubRequests();
    };
  }, [user]);

  const onDecision = async (requestId: string, decision: 'approved' | 'rejected') => {
    if (!user) return;
    try {
      setFeedback(null);
      setRequestActionId(requestId);
      setRequestAction(decision);
      await decideJoinRequest({ requestId, decision, reviewerId: user.uid });
      notify('success', decision === 'approved' ? 'Request approved' : 'Request rejected', 'Action saved.');
    } catch (error) {
      notify('error', 'Decision failed', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setRequestActionId(null);
      setRequestAction(null);
    }
  };

  const onCloseGame = async (gameId: string) => {
    try {
      setFeedback(null);
      setClosingGameId(gameId);
      await closeGame(gameId);
      notify('success', 'Game closed', 'This match is now closed.');
    } catch (error) {
      notify('error', 'Could not close game', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setClosingGameId(null);
    }
  };

  const onDeleteGame = async (gameId: string) => {
    if (!user) return;

    const proceed =
      Platform.OS === 'web'
        ? window.confirm('Delete this closed game permanently? This cannot be undone.')
        : await new Promise<boolean>((resolve) => {
            Alert.alert('Delete game', 'Delete this closed game permanently?', [
              { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
              { text: 'Delete', style: 'destructive', onPress: () => resolve(true) },
            ]);
          });

    if (!proceed) return;

    try {
      setFeedback(null);
      setDeletingGameId(gameId);
      await deleteGame({ gameId, requesterId: user.uid });
      notify('success', 'Game deleted', 'Closed game and related requests were removed.');
    } catch (error) {
      notify('error', 'Delete failed', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setDeletingGameId(null);
    }
  };

  const onCancelMyRequest = async (requestId: string) => {
    if (!user) return;
    try {
      await cancelJoinRequest({ requestId, requesterId: user.uid });
    } catch (error) {
      Alert.alert('Could not cancel request', error instanceof Error ? error.message : 'Please try again.');
    }
  };

  const onDismissMyRequest = async (requestId: string) => {
    if (!user) return;
    try {
      await dismissJoinRequest(requestId);
      notify('success', 'Request dismissed', 'This request notification was removed.');
    } catch (error) {
      notify('error', 'Could not dismiss request', error instanceof Error ? error.message : 'Please try again.');
    }
  };

  const onLeaveGame = async (gameId: string) => {
    if (!user) return;
    try {
      await leaveGame({ gameId, userId: user.uid });
      Alert.alert('Left game', 'You were removed from this match.');
    } catch (error) {
      Alert.alert('Could not leave game', error instanceof Error ? error.message : 'Please try again.');
    }
  };

  const sectionData = mode === 'hosted' ? myGames : mode === 'joined' ? joinedGames : [];

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.content}
      data={sectionData}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={
        <View style={styles.block}>
          <Text style={styles.heading}>My Games Hub</Text>
          {feedback ? (
            <View style={[styles.feedbackBox, feedback.type === 'error' && styles.feedbackError]}>
              <Text style={[styles.feedbackText, feedback.type === 'error' && styles.feedbackTextError]}>
                {feedback.message}
              </Text>
            </View>
          ) : null}
          <View style={styles.modeRow}>
            <Pressable
              onPress={() => setMode('hosted')}
              style={[styles.modeChip, mode === 'hosted' && styles.modeChipActive]}>
              <Text style={[styles.modeText, mode === 'hosted' && styles.modeTextActive]}>
                Hosted ({myGames.length})
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setMode('joined')}
              style={[styles.modeChip, mode === 'joined' && styles.modeChipActive]}>
              <Text style={[styles.modeText, mode === 'joined' && styles.modeTextActive]}>
                Joined ({joinedGames.length})
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setMode('requests')}
              style={[styles.modeChip, mode === 'requests' && styles.modeChipActive]}>
              <Text style={[styles.modeText, mode === 'requests' && styles.modeTextActive]}>
                My Requests ({myRequests.length})
              </Text>
            </Pressable>
          </View>

          {mode === 'hosted' && (
            <>
              <Text style={styles.sectionTitle}>Pending Join Requests</Text>
              {requests.length === 0 ? (
                <Text style={styles.emptyText}>No incoming requests yet.</Text>
              ) : (
                requests.map((request) => (
                  <RequestRow
                    key={request.id}
                    request={request}
                    onDecision={onDecision}
                    actionLoading={requestActionId === request.id ? requestAction : null}
                  />
                ))
              )}
              <Text style={styles.sectionTitle}>Hosted Games</Text>
            </>
          )}

          {mode === 'requests' && (
            <>
              <Text style={styles.sectionTitle}>Your Join Requests</Text>
              {requestFeedback ? <Text style={styles.emptyText}>{requestFeedback}</Text> : null}
              {myRequests.length === 0 ? (
                <Text style={styles.emptyText}>No requests yet.</Text>
              ) : (
                myRequests.map((request) => (
                  <View key={request.id} style={styles.requestRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.requestTitle}>{request.gameStadiumName || 'Game'}</Text>
                      <Text style={styles.requestMeta}>
                        {request.requestedPosition} · {request.status}
                      </Text>
                    </View>
                    {request.status === 'pending' ? (
                      <Pressable
                        onPress={() => onCancelMyRequest(request.id)}
                        style={[styles.rejectButton, { marginLeft: 8 }]}>
                        <Text style={styles.buttonText}>Cancel</Text>
                      </Pressable>
                    ) : (
                      <Pressable
                        onPress={() => onDismissMyRequest(request.id)}
                        style={[styles.modeChip, { marginLeft: 8 }]}>
                        <Text style={styles.modeText}>Dismiss</Text>
                      </Pressable>
                    )}
                  </View>
                ))
              )}
            </>
          )}

          {mode === 'joined' && <Text style={styles.sectionTitle}>Games You Joined</Text>}
        </View>
      }
      renderItem={({ item }) => (
        <GameCard
          game={item}
          chatHref={`/(app)/game/${item.id}/chat`}
          ctaLabel={
            mode === 'hosted'
              ? item.status === 'closed'
                ? deletingGameId === item.id
                  ? 'Deleting...'
                  : 'Delete Game'
                : closingGameId === item.id
                  ? 'Closing...'
                  : 'Close Game'
              : 'Leave Game'
          }
          ctaDisabled={
            mode === 'hosted'
              ? closingGameId === item.id || deletingGameId === item.id
              : item.creatorId === user?.uid
          }
          onPressCta={() =>
            mode === 'hosted'
              ? item.status === 'closed'
                ? onDeleteGame(item.id)
                : onCloseGame(item.id)
              : onLeaveGame(item.id)
          }
        />
      )}
      ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
      ListEmptyComponent={
        <Text style={styles.emptyText}>
          {mode === 'hosted'
            ? 'You have not created any games yet.'
            : mode === 'joined'
              ? 'You have not joined any games yet.'
              : 'No requests in this section.'}
        </Text>
      }
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F6F8FA',
  },
  content: {
    padding: 14,
    paddingBottom: 26,
  },
  block: {
    marginBottom: 12,
    gap: 8,
  },
  heading: {
    fontSize: 19,
    fontWeight: '700',
    color: '#111827',
  },
  sectionTitle: {
    marginTop: 8,
    marginBottom: 2,
    fontSize: 15,
    fontWeight: '700',
    color: '#374151',
  },
  modeRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  modeChip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  modeChipActive: {
    borderColor: '#10B981',
    backgroundColor: '#ECFDF5',
  },
  modeText: {
    color: '#374151',
    fontWeight: '600',
    fontSize: 12,
  },
  modeTextActive: {
    color: '#047857',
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
  emptyText: {
    color: '#6B7280',
  },
  requestRow: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  requestTitle: {
    fontWeight: '700',
    color: '#111827',
  },
  requestMeta: {
    color: '#6B7280',
    fontSize: 12,
  },
  actions: {
    flexDirection: 'row',
    gap: 6,
  },
  approveButton: {
    backgroundColor: '#10B981',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  rejectButton: {
    backgroundColor: '#EF4444',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  actionDisabled: {
    opacity: 0.55,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
});
