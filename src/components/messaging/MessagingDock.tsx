import React, { useState, useRef, useLayoutEffect, useMemo, useCallback } from 'react';
import {
  Box,
  Badge,
  Paper,
  Typography,
  Avatar,
  IconButton,
  Tooltip,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Switch,
  Drawer,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp';
import DoNotDisturbOnOutlinedIcon from '@mui/icons-material/DoNotDisturbOnOutlined';
import NotificationsActiveOutlinedIcon from '@mui/icons-material/NotificationsActiveOutlined';
import NotificationsOffOutlinedIcon from '@mui/icons-material/NotificationsOffOutlined';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz';
import DriveFileRenameOutlineIcon from '@mui/icons-material/DriveFileRenameOutline';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useAuth } from '../../context/AuthContext';
import { useMessaging } from '../../context/MessagingContext';
import { useLanguage } from '../../context/LanguageContext';
import { useIsMobile } from '../../hooks/useIsMobile';
import { useMobileMessagingHistory, type MobileMessagingView } from '../../hooks/useMobileMessagingHistory';
import { MessagingConversationList } from './MessagingConversationList';
import { MessagingWindow } from './MessagingWindow';
import { NewMessagingWindow } from './NewMessagingWindow';

export const MessagingDock: React.FC = () => {
  const { isMobile } = useIsMobile();
  const { currentUser } = useAuth();
  const { t } = useLanguage();
  const {
    activeWindows,
    totalUnreadCount,
    isDndActive,
    setDnd,
    openMessaging,
    closeMessaging,
    toggleMinimize,
    isNewMessageOpen,
    isNewMessageMinimized,
    openNewMessage,
    closeNewMessage,
    toggleMinimizeNewMessage,
    isMainOpen: isOpen,
    setIsMainOpen: setIsOpen,
    notificationPermission,
    notificationPrefs,
    setDesktopNotificationsEnabled,
    setDesktopNotificationsShowPreview,
  } = useMessaging();

  const [optionsMenuAnchor, setOptionsMenuAnchor] = useState<null | HTMLElement>(null);
  const [menuView, setMenuView] = useState<'root' | 'dnd' | 'notifications'>('root');
  const [mobileGroupDetailsConvId, setMobileGroupDetailsConvId] = useState<string | null>(null);

  const isNotificationsActive =
    notificationPermission === 'granted' && notificationPrefs.enabled;

  const notificationStatusText =
    notificationPermission === 'unsupported'
      ? t('messagingNotificationsUnsupported')
      : notificationPermission === 'denied'
        ? t('messagingNotificationsBlocked')
        : isNotificationsActive
          ? t('messagingNotificationsEnabled')
          : t('messagingNotificationsOff');

  const leftGroupRef = useRef<HTMLDivElement>(null);
  const rightGroupRef = useRef<HTMLDivElement>(null);
  const [collapsedWidth, setCollapsedWidth] = useState<number>(280);

  useLayoutEffect(() => {
    const measure = () => {
      if (leftGroupRef.current && rightGroupRef.current) {
        const leftW = Math.max(leftGroupRef.current.scrollWidth, leftGroupRef.current.getBoundingClientRect().width);
        const rightW = Math.max(rightGroupRef.current.scrollWidth, rightGroupRef.current.getBoundingClientRect().width);
        // px: 1.5 is 24px total padding; gap: 1.5 is 12px; border: 2px
        const total = Math.ceil(leftW + rightW + 24 + 12 + 2);
        if (total > 0) {
          setCollapsedWidth(total);
        }
      }
    };

    measure();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(measure);
      if (leftGroupRef.current) ro.observe(leftGroupRef.current);
      if (rightGroupRef.current) ro.observe(rightGroupRef.current);
      return () => ro.disconnect();
    }
  }, [totalUnreadCount, isDndActive, t, currentUser?.name, currentUser?.avatarUrl]);

  const handleApplyDnd = async (durationMinutes?: number, forever?: boolean, off?: boolean) => {
    setOptionsMenuAnchor(null);
    setMenuView('root');
    try {
      await setDnd(durationMinutes, forever, off);
    } catch (err) {
      console.error('Failed to update DND', err);
    }
  };

  const handleCloseMenu = () => {
    setOptionsMenuAnchor(null);
    setMenuView('root');
  };

  const activeWindowsRef = useRef(activeWindows);
  activeWindowsRef.current = activeWindows;

  const activeMobileWindow = useMemo(() => {
    if (!isMobile) return null;
    let best: (typeof activeWindows)[number] | null = null;
    for (const w of activeWindows) {
      if (w.minimized) continue;
      if (!best || (w.activatedAt ?? 0) >= (best.activatedAt ?? 0)) {
        best = w;
      }
    }
    return best;
  }, [isMobile, activeWindows]);

  const showMobileGroupDetails = Boolean(
    activeMobileWindow && mobileGroupDetailsConvId === activeMobileWindow.conversationId
  );

  const isMobileDrawerOpen = isMobile && (isOpen || isNewMessageOpen || Boolean(activeMobileWindow));

  const currentMobileView = useMemo<MobileMessagingView>(() => {
    if (!isMobile) return { kind: 'closed' };
    if (isNewMessageOpen) return { kind: 'new' };
    if (activeMobileWindow) {
      return {
        kind: 'chat',
        conversationId: activeMobileWindow.conversationId,
        title: activeMobileWindow.title,
        groupDetails: showMobileGroupDetails,
      };
    }
    if (isOpen) return { kind: 'list' };
    return { kind: 'closed' };
  }, [isMobile, isNewMessageOpen, activeMobileWindow, showMobileGroupDetails, isOpen]);

  const applyMobileView = useCallback(
    (view: MobileMessagingView) => {
      const minimizeAllExcept = (keepId?: string) => {
        activeWindowsRef.current.forEach((w) => {
          if (!w.minimized && w.conversationId !== keepId) {
            toggleMinimize(w.conversationId);
          }
        });
      };

      if (view.kind === 'closed') {
        setIsOpen(false);
        closeNewMessage();
        setMobileGroupDetailsConvId(null);
        minimizeAllExcept();
        return;
      }

      if (view.kind === 'list') {
        closeNewMessage();
        setMobileGroupDetailsConvId(null);
        minimizeAllExcept();
        setIsOpen(true);
        return;
      }

      if (view.kind === 'new') {
        setMobileGroupDetailsConvId(null);
        openNewMessage();
        return;
      }

      closeNewMessage();
      minimizeAllExcept(view.conversationId);
      openMessaging(view.conversationId, { title: view.title });
      setMobileGroupDetailsConvId(view.groupDetails ? view.conversationId : null);
    },
    [setIsOpen, closeNewMessage, toggleMinimize, openNewMessage, openMessaging]
  );

  const { goBack: handleMobileBack, closeAll: handleCloseMobileDrawer } = useMobileMessagingHistory({
    enabled: isMobile,
    currentView: currentMobileView,
    onApplyView: applyMobileView,
  });

  const optionsMenu = (
    <Menu
      anchorEl={optionsMenuAnchor}
      open={Boolean(optionsMenuAnchor)}
      onClose={handleCloseMenu}
      slotProps={{
        paper: {
          sx: {
            borderRadius: 2,
            minWidth: menuView === 'notifications' ? 270 : 220,
            maxWidth: 300,
          },
        },
      }}
    >
      {menuView === 'root' ? (
        <>
          <Typography
            variant="caption"
            sx={{ px: 2, py: 0.75, display: 'block', color: 'text.secondary', fontWeight: 700 }}
          >
            {t('messagingOptions')}
          </Typography>
          <MenuItem
            onClick={() => setMenuView('dnd')}
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              py: 1,
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
              <ListItemIcon sx={{ minWidth: 28 }}>
                <DoNotDisturbOnOutlinedIcon
                  fontSize="small"
                  sx={{ color: isDndActive ? 'warning.main' : 'text.secondary' }}
                />
              </ListItemIcon>
              <ListItemText
                primary={t('messagingDnd')}
                secondary={isDndActive ? t('messagingDndActive') : undefined}
                slotProps={{
                  primary: { sx: { fontSize: '0.875rem', fontWeight: 500 } },
                  secondary: { sx: { fontSize: '0.725rem', color: 'warning.main', fontWeight: 600 } },
                }}
              />
            </Box>
            <ChevronRightIcon fontSize="small" sx={{ color: 'text.secondary' }} />
          </MenuItem>

          <MenuItem
            onClick={() => setMenuView('notifications')}
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              py: 1,
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
              <ListItemIcon sx={{ minWidth: 28 }}>
                {notificationPermission === 'denied' ? (
                  <NotificationsOffOutlinedIcon fontSize="small" sx={{ color: 'error.main' }} />
                ) : (
                  <NotificationsActiveOutlinedIcon
                    fontSize="small"
                    sx={{ color: isNotificationsActive ? 'primary.main' : 'text.secondary' }}
                  />
                )}
              </ListItemIcon>
              <ListItemText
                primary={t('messagingDesktopNotifications')}
                secondary={notificationStatusText}
                slotProps={{
                  primary: { sx: { fontSize: '0.875rem', fontWeight: 500 } },
                  secondary: {
                    sx: {
                      fontSize: '0.725rem',
                      color:
                        notificationPermission === 'denied'
                          ? 'error.main'
                          : isNotificationsActive
                            ? 'primary.main'
                            : 'text.secondary',
                      fontWeight: 600,
                    },
                  },
                }}
              />
            </Box>
            <ChevronRightIcon fontSize="small" sx={{ color: 'text.secondary' }} />
          </MenuItem>
        </>
      ) : menuView === 'dnd' ? (
        <>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              px: 1,
              py: 0.75,
              borderBottom: 1,
              borderColor: 'divider',
            }}
          >
            <IconButton
              size="small"
              onClick={() => setMenuView('root')}
              sx={{ p: 0.5, mr: 0.5, color: 'text.secondary' }}
            >
              <ArrowBackIcon fontSize="small" />
            </IconButton>
            <Typography variant="subtitle2" sx={{ fontWeight: 700, fontSize: '0.85rem' }}>
              {t('messagingDnd')}
            </Typography>
          </Box>
          {isDndActive && (
            <MenuItem onClick={() => handleApplyDnd(undefined, undefined, true)}>
              <ListItemIcon>
                <NotificationsActiveOutlinedIcon fontSize="small" color="primary" />
              </ListItemIcon>
              <ListItemText primary={t('messagingTurnOffDnd')} secondary={t('messagingResumeNotifications')} />
            </MenuItem>
          )}
          <MenuItem onClick={() => handleApplyDnd(30)}>{t('messagingFor30Min')}</MenuItem>
          <MenuItem onClick={() => handleApplyDnd(60)}>{t('messagingFor1Hour')}</MenuItem>
          <MenuItem onClick={() => handleApplyDnd(240)}>{t('messagingFor4Hours')}</MenuItem>
          <MenuItem onClick={() => handleApplyDnd(1440)}>{t('messagingFor24Hours')}</MenuItem>
          <MenuItem onClick={() => handleApplyDnd(undefined, true)}>{t('messagingUntilTurnOn')}</MenuItem>
        </>
      ) : (
        <>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              px: 1,
              py: 0.75,
              borderBottom: 1,
              borderColor: 'divider',
            }}
          >
            <IconButton
              size="small"
              onClick={() => setMenuView('root')}
              sx={{ p: 0.5, mr: 0.5, color: 'text.secondary' }}
            >
              <ArrowBackIcon fontSize="small" />
            </IconButton>
            <Typography variant="subtitle2" sx={{ fontWeight: 700, fontSize: '0.85rem' }}>
              {t('messagingDesktopNotifications')}
            </Typography>
          </Box>

          {notificationPermission === 'unsupported' ? (
            <Typography
              variant="caption"
              sx={{ px: 2, py: 1.5, display: 'block', color: 'text.secondary' }}
            >
              {t('messagingNotificationsUnsupported')}
            </Typography>
          ) : notificationPermission === 'denied' ? (
            <Box sx={{ px: 2, py: 1.5 }}>
              <Typography
                variant="body2"
                sx={{ fontWeight: 600, color: 'error.main', fontSize: '0.825rem' }}
              >
                {t('messagingNotificationsBlocked')}
              </Typography>
              <Typography
                variant="caption"
                sx={{ display: 'block', color: 'text.secondary', mt: 0.5, lineHeight: 1.35 }}
              >
                {t('messagingNotificationsBlockedHint')}
              </Typography>
            </Box>
          ) : (
            <Box sx={{ py: 0.5 }}>
              <Box
                onClick={() => void setDesktopNotificationsEnabled(!isNotificationsActive)}
                sx={{
                  px: 2,
                  py: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 1.5,
                  cursor: 'pointer',
                  '&:hover': { bgcolor: 'action.hover' },
                }}
              >
                <Typography variant="body2" sx={{ fontWeight: 500, fontSize: '0.85rem' }}>
                  {t('messagingEnableNotifications')}
                </Typography>
                <Switch
                  size="small"
                  checked={isNotificationsActive}
                  onChange={(e) => {
                    e.stopPropagation();
                    void setDesktopNotificationsEnabled(e.target.checked);
                  }}
                  onClick={(e) => e.stopPropagation()}
                />
              </Box>

              <Box
                onClick={() => {
                  if (isNotificationsActive) {
                    setDesktopNotificationsShowPreview(!notificationPrefs.showPreview);
                  }
                }}
                sx={{
                  px: 2,
                  py: 1,
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  gap: 1.5,
                  cursor: isNotificationsActive ? 'pointer' : 'default',
                  opacity: isNotificationsActive ? 1 : 0.6,
                  '&:hover': isNotificationsActive ? { bgcolor: 'action.hover' } : undefined,
                }}
              >
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="body2" sx={{ fontWeight: 500, fontSize: '0.85rem' }}>
                    {t('messagingShowMessagePreview')}
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{ display: 'block', color: 'text.secondary', lineHeight: 1.3, mt: 0.25 }}
                  >
                    {t('messagingShowMessagePreviewHint')}
                  </Typography>
                </Box>
                <Switch
                  size="small"
                  disabled={!isNotificationsActive}
                  checked={notificationPrefs.showPreview}
                  onChange={(e) => {
                    e.stopPropagation();
                    setDesktopNotificationsShowPreview(e.target.checked);
                  }}
                  onClick={(e) => e.stopPropagation()}
                />
              </Box>
            </Box>
          )}
        </>
      )}
    </Menu>
  );

  if (isMobile) {
    return (
      <>
        <Drawer
          anchor="bottom"
          open={isMobileDrawerOpen}
          onClose={handleCloseMobileDrawer}
          sx={{ zIndex: 1350 }}
          slotProps={{
            paper: {
              sx: {
                height: '100dvh',
                maxHeight: '100dvh',
                width: '100%',
                borderRadius: 0,
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
                bgcolor: 'background.paper',
              },
            },
          }}
        >
          {isNewMessageOpen ? (
            <NewMessagingWindow
              minimized={false}
              fullScreenMobile
              onMobileBack={handleMobileBack}
              onConversationStarted={closeNewMessage}
              onClose={handleCloseMobileDrawer}
              onToggleMinimize={() => {}}
            />
          ) : activeMobileWindow ? (
            <MessagingWindow
              key={activeMobileWindow.conversationId}
              conversationId={activeMobileWindow.conversationId}
              minimized={false}
              title={activeMobileWindow.title}
              fullScreenMobile
              onMobileBack={handleMobileBack}
              onClose={handleCloseMobileDrawer}
              onToggleMinimize={() => {}}
              showGroupDetails={showMobileGroupDetails}
              onShowGroupDetailsChange={(show) => {
                if (show) {
                  setMobileGroupDetailsConvId(activeMobileWindow.conversationId);
                } else {
                  handleMobileBack();
                }
              }}
            />
          ) : (
            <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', width: '100%', pb: 'env(safe-area-inset-bottom, 0px)' }}>
              <Box
                sx={{
                  height: 54,
                  minHeight: 54,
                  px: 1.5,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderBottom: 1,
                  borderColor: 'divider',
                  bgcolor: 'background.paper',
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                  <Badge
                    overlap="circular"
                    anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                    variant="dot"
                    sx={{
                      '& .MuiBadge-badge': {
                        bgcolor: isDndActive ? '#f59e0b' : '#22c55e',
                        width: 9,
                        height: 9,
                        minWidth: 9,
                        borderRadius: '50%',
                        border: '1.5px solid white',
                      },
                    }}
                  >
                    <Avatar
                      src={currentUser?.avatarUrl || undefined}
                      sx={{ width: 28, height: 28, fontSize: '0.8rem', fontWeight: 600 }}
                    >
                      {currentUser?.name?.charAt(0)?.toUpperCase() || 'U'}
                    </Avatar>
                  </Badge>
                  <Typography sx={{ fontWeight: 700, fontSize: '1rem' }}>
                    {t('messagingTitle')}
                  </Typography>
                  {isDndActive ? (
                    <DoNotDisturbOnOutlinedIcon sx={{ fontSize: '1.05rem', color: 'warning.main' }} />
                  ) : totalUnreadCount > 0 ? (
                    <Badge
                      badgeContent={totalUnreadCount}
                      color="error"
                      max={99}
                      sx={{
                        '& .MuiBadge-badge': {
                          position: 'static',
                          transform: 'none',
                          height: 18,
                          minWidth: 18,
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          px: 0.5,
                        },
                      }}
                    />
                  ) : null}
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  <IconButton
                    size="small"
                    onClick={(e) => {
                      setOptionsMenuAnchor(e.currentTarget);
                      setMenuView('root');
                    }}
                    sx={{ color: isDndActive ? 'warning.main' : 'text.secondary' }}
                  >
                    <MoreHorizIcon fontSize="small" />
                  </IconButton>
                  <IconButton size="small" onClick={() => openNewMessage()} sx={{ color: 'text.secondary' }}>
                    <DriveFileRenameOutlineIcon fontSize="small" />
                  </IconButton>
                  <IconButton size="small" onClick={handleCloseMobileDrawer} aria-label={t('btnClose')}>
                    <CloseIcon fontSize="small" />
                  </IconButton>
                </Box>
              </Box>
              <MessagingConversationList onClose={handleCloseMobileDrawer} />
            </Box>
          )}
        </Drawer>
        {optionsMenu}
      </>
    );
  }

  return (
    <Box
      sx={{
        position: 'fixed',
        bottom: 0,
        right: 0,
        zIndex: 1300,
        display: 'flex',
        flexDirection: 'row-reverse',
        alignItems: 'flex-end',
        gap: 0,
        pointerEvents: 'none',
      }}
    >
      {/* Main Drawer Container on the right */}
      <Paper
        elevation={8}
        sx={{
          width: isOpen ? 320 : collapsedWidth,
          minWidth: isOpen ? 320 : collapsedWidth,
          height: isOpen ? 600 : 48,
          maxHeight: '82vh',
          borderRadius: '10px 10px 0 0',
          border: 1,
          borderBottom: 0,
          borderColor: 'divider',
          boxShadow: (theme) =>
            theme.palette.mode === 'dark'
              ? '0 -4px 20px rgba(0, 0, 0, 0.5)'
              : '0 -4px 20px rgba(0, 0, 0, 0.1)',
          bgcolor: 'background.paper',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          transition: 'width 0.28s cubic-bezier(0.4, 0, 0.2, 1), height 0.28s cubic-bezier(0.4, 0, 0.2, 1)',
          pointerEvents: 'auto',
        }}
      >
        {/* Header Bar (Transitions upwards as the drawer opens) */}
        <Box
          onClick={() => setIsOpen((prev) => !prev)}
          sx={{
            height: 48,
            minHeight: 48,
            px: 1.5,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 1.5,
            cursor: 'pointer',
            userSelect: 'none',
            borderBottom: isOpen ? 1 : 0,
            borderColor: 'divider',
            bgcolor: 'background.paper',
          }}
        >
          {/* Left: User Avatar + Online status + "Messaging" title + unread badge */}
          <Box
            ref={leftGroupRef}
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1.25,
              flexShrink: 0,
              minWidth: 'max-content',
            }}
          >
            <Badge
              overlap="circular"
              anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
              variant="dot"
              sx={{
                '& .MuiBadge-badge': {
                  bgcolor: isDndActive ? '#f59e0b' : '#22c55e',
                  width: 9,
                  height: 9,
                  minWidth: 9,
                  borderRadius: '50%',
                  border: '1.5px solid white',
                },
              }}
            >
              <Avatar
                src={currentUser?.avatarUrl || undefined}
                sx={{ width: 28, height: 28, fontSize: '0.8rem', fontWeight: 600 }}
              >
                {currentUser?.name?.charAt(0)?.toUpperCase() || 'U'}
              </Avatar>
            </Badge>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, flexShrink: 0, minWidth: 'max-content' }}>
              <Typography
                sx={{
                  fontWeight: 700,
                  fontSize: '0.95rem',
                  color: 'text.primary',
                  letterSpacing: '-0.01em',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                {t('messagingTitle')}
              </Typography>

              {/* Unread badge or DND indicator */}
              {isDndActive ? (
                <Tooltip title={t('messagingDndActive')} arrow>
                  <DoNotDisturbOnOutlinedIcon sx={{ fontSize: '1.05rem', color: 'warning.main' }} />
                </Tooltip>
              ) : totalUnreadCount > 0 ? (
                <Badge
                  badgeContent={totalUnreadCount}
                  color="error"
                  max={99}
                  sx={{
                    '& .MuiBadge-badge': {
                      position: 'static',
                      transform: 'none',
                      height: 18,
                      minWidth: 18,
                      fontSize: '0.7rem',
                      fontWeight: 700,
                      px: 0.5,
                    },
                  }}
                />
              ) : null}
            </Box>
          </Box>

          {/* Right: Three dots (DND), Create new message, Expand/collapse */}
          <Box
            ref={rightGroupRef}
            sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flexShrink: 0, minWidth: 'max-content' }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Three dots - Options Menu */}
            <IconButton
              size="small"
              onClick={(e) => {
                setOptionsMenuAnchor(e.currentTarget);
                setMenuView('root');
              }}
              sx={{
                p: 0.5,
                color: isDndActive ? 'warning.main' : 'text.secondary',
                '&:hover': { color: 'text.primary' },
              }}
            >
              <MoreHorizIcon fontSize="small" />
            </IconButton>

            {/* Create New Message */}
            <Tooltip title={t('messagingNewMessage')} arrow>
              <IconButton
                size="small"
                onClick={() => openNewMessage()}
                sx={{
                  p: 0.5,
                  color: 'text.secondary',
                  '&:hover': { color: 'text.primary' },
                }}
              >
                <DriveFileRenameOutlineIcon fontSize="small" />
              </IconButton>
            </Tooltip>

            {/* Expand / Collapse toggle */}
            <IconButton
              size="small"
              onClick={() => setIsOpen((prev) => !prev)}
              sx={{
                p: 0.5,
                color: 'text.secondary',
                '&:hover': { color: 'text.primary' },
              }}
            >
              {isOpen ? (
                <KeyboardArrowDownIcon fontSize="small" />
              ) : (
                <KeyboardArrowUpIcon fontSize="small" />
              )}
            </IconButton>
          </Box>
        </Box>

        {/* Conversation List Body (renders inside the expanding paper) */}
        {isOpen && <MessagingConversationList onClose={() => setIsOpen(false)} />}
      </Paper>

      {/* Floating New Message Window (Docked to the left of main tray) */}
      {isNewMessageOpen && (
        <Box sx={{ pointerEvents: 'auto' }}>
          <NewMessagingWindow
            minimized={isNewMessageMinimized}
            onClose={closeNewMessage}
            onToggleMinimize={toggleMinimizeNewMessage}
          />
        </Box>
      )}

      {/* Active Floating Messaging Windows (Docked to the left of the new message / tray) */}
      {activeWindows.map((win) => (
        <Box key={win.conversationId} sx={{ pointerEvents: 'auto' }}>
          <MessagingWindow
            conversationId={win.conversationId}
            minimized={win.minimized}
            title={win.title}
            onClose={() => closeMessaging(win.conversationId)}
            onToggleMinimize={() => toggleMinimize(win.conversationId)}
          />
        </Box>
      ))}

      {/* Options Menu with nested DND and Desktop Notifications views */}
      {optionsMenu}
    </Box>
  );
};

