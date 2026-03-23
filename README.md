# MiniFootball (Expo + Firebase)

Cross-platform football matchmaking app for Android, iOS, and Web (including Windows browser usage).

## Features (MVP)

- Email/password authentication with Firebase Auth
- User profile with city and preferred positions
- Discover matches and filter by format/date
- Match cards show host, remaining players, location, and time
- Request-to-join flow with position selection
- Creator approval/rejection workflow
- Create game flow with format, stadium, date, and positions
- Nearby stadiums using location permissions

## Stack

- Expo Router + React Native + TypeScript
- Firebase Auth + Firestore
- `expo-location` + `react-native-maps` (native)
- Web fallback map panel for browser/Windows

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create env file:

   - Copy `.env.example` to `.env`
   - Fill all `EXPO_PUBLIC_FIREBASE_*` keys
   - Add `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY`

3. Configure Firestore:

   - Apply rules from `firebase/firestore.rules`
   - Apply indexes from `firebase/firestore.indexes.json`

4. Start app:

   ```bash
   npm run start
   ```

5. Run platform targets:

   ```bash
   npm run android
   npm run ios
   npm run web
   ```

## Notes

- Canonical app root is this `football-app/` directory.
- Data model reference: `docs/firestore-schema.md`.
