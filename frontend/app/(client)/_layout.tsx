import { Stack } from 'expo-router';

export default function ClientLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="annonces" />
      <Stack.Screen name="favorites" />
      <Stack.Screen name="messages" />
      <Stack.Screen name="conversation" />
      <Stack.Screen name="notifications" />
      <Stack.Screen name="profile" />
    </Stack>
  );
}
