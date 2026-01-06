import { Stack } from 'expo-router';

export default function SuperviseurLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="dashboard" />
      <Stack.Screen name="reports" />
      <Stack.Screen name="messages" />
      <Stack.Screen name="conversation" />
      <Stack.Screen name="profile" />
    </Stack>
  );
}
