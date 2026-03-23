import dayjs from 'dayjs';
import { useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Alert, FlatList, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { useAuth } from '@/src/context/AuthContext';
import { sendGameChatMessage, subscribeGameById, subscribeGameChat } from '@/src/services/games';
import { Game, GameChatMessage } from '@/src/types/models';

export default function MatchChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, profile } = useAuth();
  const [game, setGame] = useState<Game | null>(null);
  const [messages, setMessages] = useState<GameChatMessage[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    return subscribeGameById(id, setGame);
  }, [id]);

  useEffect(() => {
    if (!id) return;
    return subscribeGameChat(id, setMessages);
  }, [id]);

  const canChat = useMemo(() => {
    if (!user || !game) return false;
    return game.creatorId === user.uid || game.participantIds.includes(user.uid);
  }, [game, user]);

  const notifyError = (title: string, message: string) => {
    const combined = `${title}: ${message}`;
    if (Platform.OS === 'web') {
      setFeedback(combined);
      return;
    }
    Alert.alert(title, message);
  };

  const onSend = async () => {
    if (!id || !user) return;
    if (!text.trim()) return;
    if (!canChat) {
      notifyError('Chat locked', 'Only host and accepted members can send messages.');
      return;
    }

    try {
      setSending(true);
      setFeedback(null);
      await sendGameChatMessage({
        gameId: id,
        senderId: user.uid,
        senderName: profile?.displayName || user.displayName || user.email?.split('@')[0] || 'Player',
        senderPhotoURL: profile?.photoURL || user.photoURL || undefined,
        text,
      });
      setText('');
    } catch (error) {
      notifyError('Send failed', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setSending(false);
    }
  };

  if (!game) {
    return (
      <View style={styles.centerWrap}>
        <Text style={styles.centerText}>Loading chat...</Text>
      </View>
    );
  }

  if (!canChat) {
    return (
      <View style={styles.centerWrap}>
        <Text style={styles.centerText}>Chat is available only for host and accepted members.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.chatTitle}>{game.stadiumName} · {game.format}</Text>
      {feedback ? <Text style={styles.feedback}>{feedback}</Text> : null}
      <FlatList
        data={messages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
        renderItem={({ item }) => {
          const mine = item.senderId === user?.uid;
          return (
            <View style={[styles.messageRow, mine ? styles.messageMine : styles.messageOther]}>
              <Text style={styles.sender}>{item.senderName}</Text>
              <Text style={styles.messageText}>{item.text}</Text>
              <Text style={styles.time}>{dayjs(item.createdAt).format('HH:mm')}</Text>
            </View>
          );
        }}
        ListEmptyComponent={<Text style={styles.empty}>No messages yet. Start the chat.</Text>}
      />

      <View style={styles.composerRow}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Write a message..."
          style={styles.input}
          maxLength={500}
        />
        <Pressable
          onPress={onSend}
          disabled={sending || !text.trim()}
          style={[styles.sendButton, (sending || !text.trim()) && styles.sendButtonDisabled]}>
          <Text style={styles.sendButtonText}>{sending ? 'Sending...' : 'Send'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F6F8FA',
    padding: 12,
    gap: 8,
  },
  chatTitle: {
    color: '#111827',
    fontSize: 14,
    fontWeight: '700',
  },
  feedback: {
    color: '#991B1B',
    fontSize: 12,
  },
  listContent: {
    paddingVertical: 6,
  },
  messageRow: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 10,
    maxWidth: '90%',
    gap: 2,
  },
  messageMine: {
    marginLeft: 'auto',
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  messageOther: {
    marginRight: 'auto',
    backgroundColor: '#FFFFFF',
    borderColor: '#E5E7EB',
  },
  sender: {
    color: '#111827',
    fontWeight: '700',
    fontSize: 12,
  },
  messageText: {
    color: '#1F2937',
    fontSize: 14,
  },
  time: {
    color: '#6B7280',
    fontSize: 11,
  },
  empty: {
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 24,
  },
  composerRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  input: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  sendButton: {
    borderRadius: 10,
    backgroundColor: '#10B981',
    minHeight: 42,
    minWidth: 84,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  sendButtonDisabled: {
    backgroundColor: '#9CA3AF',
  },
  sendButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  centerWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F6F8FA',
    padding: 20,
  },
  centerText: {
    color: '#6B7280',
    textAlign: 'center',
  },
});
