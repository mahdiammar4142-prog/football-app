import dayjs from 'dayjs';
import { Link } from 'expo-router';
import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { Game } from '@/src/types/models';

interface GameCardProps {
  game: Game;
  ctaLabel?: string;
  ctaDisabled?: boolean;
  onPressCta?: () => void;
  chatHref?: string;
}

export function GameCard({ game, ctaLabel, ctaDisabled, onPressCta, chatHref }: GameCardProps) {
  const isWeb = Platform.OS === 'web';
  const remaining = Math.max(game.maxPlayers - game.playerCount, 0);
  const completion = game.maxPlayers > 0 ? Math.min(game.playerCount / game.maxPlayers, 1) : 0;

  return (
    <View style={styles.card}>
      {chatHref ? (
        <Link href={chatHref as never} asChild>
          <Pressable style={styles.chatButton}>
            <Text style={styles.chatButtonText}>Chat</Text>
          </Pressable>
        </Link>
      ) : null}
      <View style={styles.row}>
        <Text style={[styles.badge, game.status === 'open' ? styles.badgeOpen : styles.badgeClosed]}>
          {game.status.toUpperCase()}
        </Text>
        <Text style={[styles.time, isWeb && styles.timeWeb]}>
          {dayjs(game.startsAt).format('ddd, MMM D h:mm A')}
        </Text>
      </View>
      <Text style={[styles.title, isWeb && styles.titleWeb]}>{game.stadiumName}</Text>
      <Text style={[styles.meta, isWeb && styles.metaWeb]}>
        {game.format} · {game.playerCount}/{game.maxPlayers} players
      </Text>
      <Text style={[styles.meta, isWeb && styles.metaWeb]}>{game.stadiumCity}</Text>
      <Text style={[styles.meta, isWeb && styles.metaWeb]}>Host: {game.creatorName}</Text>
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${completion * 100}%` }]} />
      </View>
      <Text style={[styles.remaining, isWeb && styles.remainingWeb]}>
        {remaining > 0 ? `${remaining} spots left` : 'No spots available'}
      </Text>
      {game.requiredPositions.length > 0 ? (
        <Text style={[styles.positions, isWeb && styles.positionsWeb]}>
          Positions: {game.requiredPositions.map((slot) => `${slot.position}(${slot.count})`).join(' · ')}
        </Text>
      ) : null}

      <View style={styles.footer}>
        <Link href={`/(app)/game/${game.id}`} asChild>
          <Pressable style={styles.secondaryButton}>
            <Text style={styles.secondaryText}>View Details</Text>
          </Pressable>
        </Link>
        {!!ctaLabel && (
          <Pressable
            onPress={onPressCta}
            disabled={ctaDisabled}
            style={[styles.primaryButton, ctaDisabled && styles.primaryButtonDisabled]}>
            <Text style={styles.primaryText}>{ctaLabel}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: Platform.OS === 'web' ? 18 : 14,
    gap: Platform.OS === 'web' ? 8 : 6,
    minHeight: Platform.OS === 'web' ? 210 : 170,
    position: 'relative',
  },
  chatButton: {
    position: 'absolute',
    right: 12,
    top: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 10,
    paddingVertical: 5,
    zIndex: 1,
  },
  chatButtonText: {
    color: '#1D4ED8',
    fontSize: 12,
    fontWeight: '700',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingRight: 64,
  },
  badge: {
    fontSize: 11,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    overflow: 'hidden',
    fontWeight: '700',
  },
  badgeOpen: {
    color: '#047857',
    backgroundColor: '#D1FAE5',
  },
  badgeClosed: {
    color: '#6B7280',
    backgroundColor: '#E5E7EB',
  },
  time: {
    color: '#6B7280',
    fontSize: 12,
  },
  timeWeb: {
    fontSize: 13,
  },
  title: {
    color: '#111827',
    fontSize: 20,
    fontWeight: '700',
  },
  titleWeb: {
    fontSize: 28,
  },
  meta: {
    color: '#4B5563',
    fontSize: 13,
  },
  metaWeb: {
    fontSize: 15,
  },
  remaining: {
    color: '#059669',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 4,
  },
  remainingWeb: {
    fontSize: 14,
  },
  positions: {
    color: '#6B7280',
    fontSize: 12,
  },
  positionsWeb: {
    fontSize: 13,
  },
  progressTrack: {
    marginTop: 2,
    height: 7,
    borderRadius: 999,
    backgroundColor: '#E5E7EB',
    overflow: 'hidden',
  },
  progressFill: {
    height: 7,
    borderRadius: 999,
    backgroundColor: '#10B981',
  },
  footer: {
    marginTop: 8,
    flexDirection: 'row',
    gap: 8,
  },
  secondaryButton: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 42,
  },
  secondaryText: {
    color: '#374151',
    fontWeight: '600',
  },
  primaryButton: {
    flex: 1,
    borderRadius: 10,
    backgroundColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 42,
  },
  primaryButtonDisabled: {
    backgroundColor: '#9CA3AF',
  },
  primaryText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
