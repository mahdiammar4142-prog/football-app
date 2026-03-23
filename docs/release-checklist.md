# Release Checklist

## Firebase

- Copy `.firebaserc.example` to `.firebaserc` and set your project id.
- Deploy rules and indexes:
  - `firebase deploy --only firestore:rules`
  - `firebase deploy --only firestore:indexes`

## Environment separation

- Use one Firebase project per environment:
  - development
  - staging
  - production
- Copy the right env template:
  - `.env.development.example`
  - `.env.staging.example`
  - `.env.production.example`
- Ensure `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` is present for web and native maps.

## Expo builds

- Development build:
  - `eas build --profile development --platform all`
- Internal preview:
  - `eas build --profile preview --platform all`
- Store-ready production:
  - `eas build --profile production --platform all`

## Smoke test matrix

- Android phone or emulator
- iOS simulator/device
- Windows browser (Chrome + Edge)

## Regression checks

- Sign up / sign in / sign out
- Create game with position slots
- Request to join + cancel pending request
- Host approve/reject request
- Joined player can leave game
- Realtime updates on discover and my hub
- Nearby map and stadium links
