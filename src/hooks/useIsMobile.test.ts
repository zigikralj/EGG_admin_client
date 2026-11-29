import React from 'react';
import { renderHook } from '@testing-library/react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { useIsMobile } from './useIsMobile';

const theme = createTheme();

const wrapper: React.FC<{ children: React.ReactNode }> = ({ children }) =>
  React.createElement(ThemeProvider, { theme }, children);

function stubMatchMedia(matcher: (query: string) => boolean) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: matcher(query),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

describe('useIsMobile', () => {
  const originalMatchMedia = window.matchMedia;

  afterEach(() => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: originalMatchMedia,
    });
  });

  it('returns false flags on desktop non-touch viewports', () => {
    stubMatchMedia(() => false);

    const { result } = renderHook(() => useIsMobile(), { wrapper });

    expect(result.current).toEqual({
      isMobile: false,
      isTabletOrMobile: false,
      isTouchDevice: false,
    });
  });

  it('returns tabletOrMobile true on small tablets while keeping isMobile false', () => {
    stubMatchMedia((query) => query.includes('899.95'));

    const { result } = renderHook(() => useIsMobile(), { wrapper });

    expect(result.current).toEqual({
      isMobile: false,
      isTabletOrMobile: true,
      isTouchDevice: false,
    });
  });

  it('returns mobile, tabletOrMobile, and touch true on phone touch viewports', () => {
    stubMatchMedia(
      (query) =>
        query.includes('599.95') ||
        query.includes('899.95') ||
        query.includes('pointer: coarse')
    );

    const { result } = renderHook(() => useIsMobile(), { wrapper });

    expect(result.current).toEqual({
      isMobile: true,
      isTabletOrMobile: true,
      isTouchDevice: true,
    });
  });
});
