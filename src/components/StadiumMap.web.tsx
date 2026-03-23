import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { NearbyStadium } from '@/src/services/stadiums';

interface StadiumMapProps {
  stadiums: NearbyStadium[];
}

const buildEmbedUrl = (stadium: NearbyStadium) => {
  const lat = stadium.latitude;
  const lon = stadium.longitude;
  const delta = 0.035;
  const left = lon - delta;
  const right = lon + delta;
  const top = lat + delta;
  const bottom = lat - delta;
  const params = new URLSearchParams({
    bbox: `${left},${bottom},${right},${top}`,
    layer: 'mapnik',
    marker: `${lat},${lon}`,
  });
  return `https://www.openstreetmap.org/export/embed.html?${params.toString()}`;
};

const buildOpenMapsUrl = (stadium: NearbyStadium) => {
  const params = new URLSearchParams({
    q: `${stadium.latitude},${stadium.longitude}`,
  });
  return `https://www.google.com/maps/search/?${params.toString()}`;
};

const iframeStyle: React.CSSProperties = {
  width: '100%',
  height: '100%',
  border: '1px solid #E5E7EB',
  borderRadius: 12,
};

export function StadiumMap({ stadiums }: StadiumMapProps) {
  if (!stadiums.length) {
    return (
      <View style={styles.emptyWrap}>
        <Text style={styles.emptyText}>No nearby stadiums found.</Text>
      </View>
    );
  }

  const focused = stadiums[0];
  const iframe = React.createElement('iframe', {
    src: buildEmbedUrl(focused),
    style: iframeStyle,
    loading: 'lazy',
    referrerPolicy: 'no-referrer-when-downgrade',
    title: 'Nearby football stadium map',
  });

  return (
    <View style={styles.container}>
      <View style={styles.leftPane}>
        <Text style={styles.sectionTitle}>Nearby stadiums</Text>
        <View style={styles.legend}>
          {stadiums.slice(0, 6).map((stadium) => (
            <Pressable
              key={stadium.id}
              onPress={() => window.open(buildOpenMapsUrl(stadium), '_blank', 'noopener,noreferrer')}
              style={styles.legendRow}>
              <Text style={styles.legendTitle}>{stadium.name}</Text>
              <Text style={styles.legendMeta}>
                {stadium.distanceKm ? `${stadium.distanceKm.toFixed(1)} km` : stadium.city}
                {typeof stadium.openGamesCount === 'number' ? ` · ${stadium.openGamesCount} open` : ''}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
      <View style={styles.rightPane}>
        <Text style={styles.sectionTitle}>Map</Text>
        <View style={styles.mapSquare}>{iframe}</View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'stretch',
  },
  leftPane: {
    flex: 1.05,
    gap: 8,
  },
  rightPane: {
    width: 330,
    gap: 8,
  },
  sectionTitle: {
    color: '#111827',
    fontWeight: '700',
  },
  mapSquare: {
    width: '100%',
    aspectRatio: 1,
  },
  legend: {
    gap: 8,
  },
  legendRow: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    padding: 10,
  },
  legendTitle: {
    color: '#111827',
    fontWeight: '700',
  },
  legendMeta: {
    color: '#6B7280',
    marginTop: 2,
    fontSize: 12,
  },
  emptyWrap: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    padding: 12,
  },
  emptyText: {
    color: '#6B7280',
  },
});
