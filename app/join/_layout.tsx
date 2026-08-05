import { Stack } from 'expo-router';
import { colors } from '../../src/config/theme';

export default function JoinLayout() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />;
}
