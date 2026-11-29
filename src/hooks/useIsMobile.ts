import { useMediaQuery, useTheme } from '@mui/material';

export interface MobileBreakpointsState {
  /** True on phone viewports (< 600px / xs breakpoint) */
  isMobile: boolean;
  /** True on phone and small tablet viewports (< 900px / below md breakpoint) */
  isTabletOrMobile: boolean;
  /** True on coarse-pointer / hover-none touch devices */
  isTouchDevice: boolean;
}

/**
 * Centralized hook for responsive mobile layout and touch-device detection.
 */
export function useIsMobile(): MobileBreakpointsState {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isTabletOrMobile = useMediaQuery(theme.breakpoints.down('md'));
  const isTouchDevice = useMediaQuery('(hover: none) and (pointer: coarse)');

  return {
    isMobile,
    isTabletOrMobile,
    isTouchDevice,
  };
}

export default useIsMobile;
