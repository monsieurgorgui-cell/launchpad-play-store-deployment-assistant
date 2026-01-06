import { Stack } from 'expo-router';

export default function GPFranceLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="dashboard" />
      <Stack.Screen name="create-annonce" />
      <Stack.Screen name="my-annonces" />
      <Stack.Screen name="messages" />
      <Stack.Screen name="conversation" />
      <Stack.Screen name="payments" />
      <Stack.Screen name="notifications" />
      <Stack.Screen name="profile" />
    </Stack>
  );
}
