import { Stack } from 'expo-router';

export default function AdminLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="dashboard" />
      <Stack.Screen name="users" />
      <Stack.Screen name="annonces" />
      <Stack.Screen name="payments" />
      <Stack.Screen name="settings" />
      <Stack.Screen name="signalements" />
      <Stack.Screen name="promotions" />
    </Stack>
  );
}
