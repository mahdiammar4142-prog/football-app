const read = (key: string, fallback = '') => process.env[key] ?? fallback;

export const env = {
  firebaseApiKey: read('EXPO_PUBLIC_FIREBASE_API_KEY', 'AIzaSyDemoDemoDemoDemoDemoDemoDemo'),
  firebaseAuthDomain: read('EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN', 'demo-project.firebaseapp.com'),
  firebaseProjectId: read('EXPO_PUBLIC_FIREBASE_PROJECT_ID', 'demo-project'),
  firebaseStorageBucket: read('EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET', 'demo-project.appspot.com'),
  firebaseMessagingSenderId: read('EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID', '1234567890'),
  firebaseAppId: read('EXPO_PUBLIC_FIREBASE_APP_ID', '1:1234567890:web:demo1234567890'),
  firebaseMeasurementId: read('EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID'),
  googleMapsApiKey: read('EXPO_PUBLIC_GOOGLE_MAPS_API_KEY'),
} as const;

export const hasFirebaseEnv = !!process.env.EXPO_PUBLIC_FIREBASE_API_KEY;
export const hasGoogleMapsApiKey = !!env.googleMapsApiKey.trim();
