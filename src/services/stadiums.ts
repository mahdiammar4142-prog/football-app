import * as Location from 'expo-location';

import { LEBANON_STADIUMS } from '@/src/constants/football';
import { Stadium } from '@/src/types/models';

const toRadians = (value: number) => (value * Math.PI) / 180;

const distanceInKm = (
  fromLat: number,
  fromLon: number,
  toLat: number,
  toLon: number
): number => {
  const earthRadius = 6371;
  const dLat = toRadians(toLat - fromLat);
  const dLon = toRadians(toLon - fromLon);
  const lat1 = toRadians(fromLat);
  const lat2 = toRadians(toLat);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.sin(dLon / 2) * Math.sin(dLon / 2) * Math.cos(lat1) * Math.cos(lat2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return earthRadius * c;
};

export interface NearbyStadium extends Stadium {
  distanceKm?: number;
  openGamesCount?: number;
}

export const requestUserLocation = async () => {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (permission.status !== 'granted') return null;

  const position = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });

  return {
    latitude: position.coords.latitude,
    longitude: position.coords.longitude,
  };
};

export const getSeededLebanonStadiums = (): Stadium[] => LEBANON_STADIUMS;

export const getNearbyStadiums = (
  userLocation: { latitude: number; longitude: number } | null
): NearbyStadium[] => {
  if (!userLocation) return LEBANON_STADIUMS;

  return [...LEBANON_STADIUMS]
    .map((stadium) => ({
      ...stadium,
      distanceKm: distanceInKm(
        userLocation.latitude,
        userLocation.longitude,
        stadium.latitude,
        stadium.longitude
      ),
    }))
    .sort((left, right) => (left.distanceKm ?? 0) - (right.distanceKm ?? 0));
};

export const withOpenGamesCount = (
  stadiums: NearbyStadium[],
  gamesByStadium: Record<string, number>
): NearbyStadium[] =>
  stadiums.map((stadium) => ({
    ...stadium,
    openGamesCount: gamesByStadium[stadium.id] ?? 0,
  }));
