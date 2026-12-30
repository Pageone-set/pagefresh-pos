import { useWindowDimensions } from 'react-native';
import { breakpoints } from '../theme/tokens';

export function useResponsiveLayout() {
  const { width, height } = useWindowDimensions();
  const isTabletLandscape = width >= breakpoints.tabletLandscape;
  const isLargeTablet = width >= breakpoints.tabletLarge;

  return {
    width,
    height,
    isTabletLandscape,
    isLargeTablet,
    catalogColumns: isLargeTablet ? 4 : isTabletLandscape ? 3 : 2,
    categoryColumns: isTabletLandscape ? 3 : 2,
  };
}
