import { useColorScheme } from 'react-native';

import { colors } from '@/constants/theme';

export function useAppTheme() {
  const scheme = useColorScheme();
  return scheme === 'dark' ? colors.dark : colors.light;
}
