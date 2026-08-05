import { Stack } from 'expo-router';
import { colors } from '../../src/config/theme';

export default function RouteLayout() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />;
}
