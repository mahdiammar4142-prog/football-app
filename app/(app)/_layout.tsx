import { Redirect, Stack } from 'expo-router';

import { useAuth } from '@/src/context/AuthContext';

export default function AppLayout() {
  const { user, loading } = useAuth();

  if (loading) return null;
  if (!user) return <Redirect href="/(auth)/sign-in" />;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen
        name="game/[id]"
        options={{
          headerShown: true,
          title: 'Game Details',
        }}
      />
      <Stack.Screen
        name="game/[id]/chat"
        options={{
          headerShown: true,
          title: 'Match Chat',
        }}
      />
    </Stack>
  );
}
