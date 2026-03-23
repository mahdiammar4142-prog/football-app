import React from 'react';
import { StyleSheet } from 'react-native';
import MapView, { Marker } from 'react-native-maps';

import { NearbyStadium } from '@/src/services/stadiums';

interface StadiumMapProps {
  stadiums: NearbyStadium[];
}

export function StadiumMap({ stadiums }: StadiumMapProps) {
  const initial = stadiums[0];
  if (!initial) return null;

  return (
    <MapView
      style={styles.map}
      initialRegion={{
        latitude: initial.latitude,
        longitude: initial.longitude,
        latitudeDelta: 0.4,
        longitudeDelta: 0.4,
      }}>
      {stadiums.map((stadium) => (
        <Marker
          key={stadium.id}
          coordinate={{ latitude: stadium.latitude, longitude: stadium.longitude }}
          title={stadium.name}
          description={
            stadium.openGamesCount
              ? `${stadium.address} · ${stadium.openGamesCount} open games`
              : stadium.address
          }
        />
      ))}
    </MapView>
  );
}

const styles = StyleSheet.create({
  map: {
    height: 190,
    borderRadius: 12,
    overflow: 'hidden',
  },
});
