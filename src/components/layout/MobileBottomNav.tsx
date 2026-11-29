import React, { useMemo } from 'react';
import {
  Paper,
  BottomNavigation,
  BottomNavigationAction,
  Badge,
} from '@mui/material';
import ChatBubbleOutlinedIcon from '@mui/icons-material/ChatBubbleOutlined';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useMessaging } from '../../context/MessagingContext';
import { useIsMobile } from '../../hooks/useIsMobile';
import { PAGE_ROUTES } from '../../constants';
import {
  FolderIcon,
  UpdateIcon,
  NotificationsActiveIcon,
  ReceiptLongIcon,
} from '../icons';

interface BottomNavTab {
  key: string;
  path?: string;
  label: string;
  icon: React.ReactNode;
}

export const MobileBottomNav: React.FC = () => {
  const { isMobile } = useIsMobile();
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { hasPermission } = useAuth();
  const { totalUnreadCount, isDndActive, toggleMainMessaging, isMainOpen } = useMessaging();

  const isProjectTracker =
    location.pathname === PAGE_ROUTES.PROJECT_TRACKER ||
    location.pathname.startsWith(`${PAGE_ROUTES.PROJECT_TRACKER}/`) ||
    location.pathname === '/';

  const tabs = useMemo<BottomNavTab[]>(() => {
    const items: BottomNavTab[] = [];
    if (hasPermission('tracker_projects', 'view')) {
      items.push({
        key: 'projects',
        path: PAGE_ROUTES.PROJECT_TRACKER_PROJECTS,
        label: t('subTabProjects'),
        icon: <FolderIcon fontSize="small" />,
      });
    }
    if (hasPermission('tracker_updates', 'view')) {
      items.push({
        key: 'updates',
        path: PAGE_ROUTES.PROJECT_TRACKER_UPDATES,
        label: t('subTabUpdates'),
        icon: <UpdateIcon fontSize="small" />,
      });
    }
    if (hasPermission('tracker_reminders', 'view')) {
      items.push({
        key: 'reminders',
        path: PAGE_ROUTES.PROJECT_TRACKER_REMINDERS,
        label: t('subTabReminders'),
        icon: <NotificationsActiveIcon fontSize="small" />,
      });
    }
    if (hasPermission('tracker_invoices', 'view')) {
      items.push({
        key: 'invoices',
        path: PAGE_ROUTES.PROJECT_TRACKER_INVOICES,
        label: t('tabInvoices'),
        icon: <ReceiptLongIcon fontSize="small" />,
      });
    }
    items.push({
      key: 'chat',
      label: t('messagingTitle'),
      icon: (
        <Badge badgeContent={isDndActive ? 0 : totalUnreadCount} color="error" max={99}>
          <ChatBubbleOutlinedIcon fontSize="small" />
        </Badge>
      ),
    });
    return items;
  }, [hasPermission, t, isDndActive, totalUnreadCount]);

  if (!isMobile || !isProjectTracker) {
    return null;
  }

  const activeValue = (() => {
    if (isMainOpen) return 'chat';
    if (
      location.pathname === PAGE_ROUTES.PROJECT_TRACKER ||
      location.pathname === PAGE_ROUTES.PROJECT_TRACKER_PROJECTS ||
      location.pathname === '/'
    ) {
      return 'projects';
    }
    if (location.pathname === PAGE_ROUTES.PROJECT_TRACKER_UPDATES) return 'updates';
    if (location.pathname === PAGE_ROUTES.PROJECT_TRACKER_REMINDERS) return 'reminders';
    if (location.pathname === PAGE_ROUTES.PROJECT_TRACKER_INVOICES) return 'invoices';
    return false;
  })();

  return (
    <Paper
      elevation={8}
      sx={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: (theme) => theme.zIndex.appBar,
        display: { xs: 'block', sm: 'none' },
        borderTop: '1px solid',
        borderColor: 'divider',
        pb: 'env(safe-area-inset-bottom, 0px)',
        bgcolor: 'background.paper',
      }}
    >
      <BottomNavigation
        showLabels
        value={activeValue}
        onChange={(_, newValue: string) => {
          if (newValue === 'chat') {
            toggleMainMessaging();
            return;
          }
          const target = tabs.find((tab) => tab.key === newValue);
          if (target?.path) {
            navigate(target.path);
          }
        }}
        sx={{
          height: 60,
          bgcolor: 'background.paper',
          '& .MuiBottomNavigationAction-root': {
            minWidth: 0,
            px: 0.5,
            py: 0.75,
          },
          '& .MuiBottomNavigationAction-label': {
            fontSize: '0.68rem',
            lineHeight: 1.15,
            mt: 0.25,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            maxWidth: '100%',
            '&.Mui-selected': {
              fontSize: '0.68rem',
              fontWeight: 700,
            },
          },
        }}
      >
        {tabs.map((tab) => (
          <BottomNavigationAction
            key={tab.key}
            value={tab.key}
            label={tab.label}
            icon={tab.icon}
          />
        ))}
      </BottomNavigation>
    </Paper>
  );
};

export default MobileBottomNav;
