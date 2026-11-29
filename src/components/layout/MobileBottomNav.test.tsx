import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { MobileBottomNav } from './MobileBottomNav';
import { AuthContext } from '../../context/AuthContext';
import { LanguageContext } from '../../context/LanguageContext';
import { useIsMobile } from '../../hooks/useIsMobile';
import { useMessaging } from '../../context/MessagingContext';
import { PAGE_ROUTES } from '../../constants';

vi.mock('../../hooks/useIsMobile', () => ({
  useIsMobile: vi.fn(),
}));

vi.mock('../../context/MessagingContext', () => ({
  useMessaging: vi.fn(),
}));

const LocationObserver = () => {
  const location = useLocation();
  return <div data-testid="current-path">{location.pathname}</div>;
};

describe('MobileBottomNav', () => {
  const mockToggleMainMessaging = vi.fn();

  const renderBottomNav = ({
    initialPath = PAGE_ROUTES.PROJECT_TRACKER_PROJECTS,
    hasPermission = vi.fn().mockReturnValue(true),
  }: {
    initialPath?: string;
    hasPermission?: (resource: string, action: string) => boolean;
  } = {}) => {
    const authValue = {
      currentUser: { id: 'u1', name: 'Test', role: 'ADMIN', roleLevel: 100, permissions: {} },
      role: 'ADMIN',
      actualRole: 'ADMIN',
      roleLevel: 100,
      hasMinRoleLevel: vi.fn().mockReturnValue(true),
      isRealAdmin: true,
      login: vi.fn(),
      logout: vi.fn(),
      hasPermission,
      canEditProject: vi.fn().mockReturnValue(true),
      canDeleteProject: vi.fn().mockReturnValue(true),
      isRestrictedToOwn: vi.fn().mockReturnValue(false),
      checkAuth: vi.fn(),
      status: 'authenticated' as const,
    };

    const languageValue = {
      language: 'en',
      setLanguage: vi.fn(),
      t: (key: string) => key,
      getServiceLabel: (s: string) => s,
      getErrorMessage: (e: string) => e,
      getResponsibleLabel: (r: string) => r,
      getPermitTypeLabel: (p: string) => p,
    };

    return render(
      <MemoryRouter initialEntries={[initialPath]}>
        <LanguageContext.Provider value={languageValue as any}>
          <AuthContext.Provider value={authValue as any}>
            <MobileBottomNav />
            <LocationObserver />
          </AuthContext.Provider>
        </LanguageContext.Provider>
      </MemoryRouter>
    );
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useIsMobile).mockReturnValue({
      isMobile: true,
      isTabletOrMobile: true,
      isTouchDevice: true,
    });
    vi.mocked(useMessaging).mockReturnValue({
      totalUnreadCount: 5,
      isDndActive: false,
      toggleMainMessaging: mockToggleMainMessaging,
      isMainOpen: false,
    } as any);
  });

  it('renders nothing on desktop viewports', () => {
    vi.mocked(useIsMobile).mockReturnValue({
      isMobile: false,
      isTabletOrMobile: false,
      isTouchDevice: false,
    });

    renderBottomNav();

    expect(screen.queryByText('subTabProjects')).not.toBeInTheDocument();
  });

  it('renders nothing on mobile when outside Project Tracker routes', () => {
    renderBottomNav({ initialPath: PAGE_ROUTES.CLIENTS });

    expect(screen.queryByText('subTabProjects')).not.toBeInTheDocument();
  });

  it('renders permitted Project Tracker tabs + Chat badge and navigates on tap', () => {
    renderBottomNav();

    expect(screen.getByText('subTabProjects')).toBeInTheDocument();
    expect(screen.getByText('subTabUpdates')).toBeInTheDocument();
    expect(screen.getByText('subTabReminders')).toBeInTheDocument();
    expect(screen.getByText('tabInvoices')).toBeInTheDocument();
    expect(screen.getByText('messagingTitle')).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();

    fireEvent.click(screen.getByText('subTabUpdates'));
    expect(screen.getByTestId('current-path')).toHaveTextContent(PAGE_ROUTES.PROJECT_TRACKER_UPDATES);
  });

  it('respects RBAC permissions and toggles messaging when Chat tab is tapped', () => {
    const restrictedPermission = vi.fn((resource: string) => resource !== 'tracker_invoices');
    renderBottomNav({ hasPermission: restrictedPermission });

    expect(screen.queryByText('tabInvoices')).not.toBeInTheDocument();
    expect(screen.getByText('subTabProjects')).toBeInTheDocument();

    fireEvent.click(screen.getByText('messagingTitle'));
    expect(mockToggleMainMessaging).toHaveBeenCalledTimes(1);
  });

  it('hides unread badge count when DND is active', () => {
    vi.mocked(useMessaging).mockReturnValue({
      totalUnreadCount: 7,
      isDndActive: true,
      toggleMainMessaging: mockToggleMainMessaging,
      isMainOpen: false,
    } as any);

    renderBottomNav();

    expect(screen.queryByText('7')).not.toBeInTheDocument();
  });
});
