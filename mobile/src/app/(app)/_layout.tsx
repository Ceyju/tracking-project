import { Redirect, Stack } from 'expo-router';
import { useSession } from '@/providers/session';

export default function AppLayout() {
  const { user } = useSession();
  if (!user) return <Redirect href="/login" />;
  if (user.approval_status !== 'approved') return <Redirect href="/pending" />;
  return <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }} />;
}
