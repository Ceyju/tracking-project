import { Redirect } from 'expo-router';
import { useSession } from '@/providers/session';

export default function EntryScreen() {
  const { user } = useSession();
  if (!user) return <Redirect href="/login" />;
  if (user.approval_status !== 'approved') return <Redirect href="/pending" />;
  return <Redirect href="/(app)" />;
}
