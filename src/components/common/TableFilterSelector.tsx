import React, { useState } from 'react';
import {
  Button,
  Popover,
  Drawer,
  Typography,
  Divider,
  Box,
  Badge,
  IconButton,
  Tooltip,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';

import { useLanguage } from '../../context/LanguageContext';
import { useIsMobile } from '../../hooks/useIsMobile';
import { FilterListIcon, FilterListOffIcon } from '../icons';

interface Props {
  activeCount: number;
  onClear: () => void;
  onOpen?: () => void;
  sortingContent?: React.ReactNode;
  dateRangeContent?: React.ReactNode;
  filteringContent?: React.ReactNode;
  children?: React.ReactNode;
}

export const TableFilterSelector: React.FC<Props> = ({
  activeCount,
  onClear,
  onOpen,
  sortingContent,
  dateRangeContent,
  filteringContent,
  children,
}) => {
  const { t } = useLanguage();
  const { isMobile } = useIsMobile();
  const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null);

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    setAnchorEl(event.currentTarget);
    onOpen?.();
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const open = Boolean(anchorEl);
  const id = open ? 'table-filter-popover' : undefined;

  const hasSections = Boolean(sortingContent || dateRangeContent || filteringContent);

  const filterBody = (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      {hasSections ? (
        <>
          {sortingContent && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              <Typography variant="overline" color="primary.main" sx={{ fontWeight: 700, letterSpacing: 0.5, lineHeight: 1 }}>
                {t('lblSortingOptions')}
              </Typography>
              {sortingContent}
            </Box>
          )}
          {sortingContent && (dateRangeContent || filteringContent) && <Divider sx={{ my: 0.5 }} />}
          {dateRangeContent && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              <Typography variant="overline" color="primary.main" sx={{ fontWeight: 700, letterSpacing: 0.5, lineHeight: 1 }}>
                {t('lblDateRange')}
              </Typography>
              {dateRangeContent}
            </Box>
          )}
          {dateRangeContent && filteringContent && <Divider sx={{ my: 0.5 }} />}
          {filteringContent && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', minHeight: 24 }}>
                <Typography variant="overline" color="primary.main" sx={{ fontWeight: 700, letterSpacing: 0.5, lineHeight: 1 }}>
                  {t('lblFilteringOptions')}
                </Typography>
                {activeCount > 0 && !isMobile && (
                  <Button
                    size="small"
                    variant="outlined"
                    color="error"
                    onClick={onClear}
                    startIcon={<FilterListOffIcon fontSize="small" />}
                    sx={{ fontSize: '0.7rem', py: 0.2, px: 1, textTransform: 'none', borderRadius: 1 }}
                  >
                    {t('btnClearFilters')}
                  </Button>
                )}
              </Box>
              {filteringContent}
            </Box>
          )}
          {children && (
            <>
              {(sortingContent || dateRangeContent || filteringContent) && <Divider sx={{ my: 0.5 }} />}
              {children}
            </>
          )}
        </>
      ) : (
        <>
          {activeCount > 0 && !isMobile && (
            <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
              <Button
                size="small"
                variant="outlined"
                color="error"
                onClick={onClear}
                startIcon={<FilterListOffIcon fontSize="small" />}
                sx={{ fontSize: '0.7rem', py: 0.2, px: 1, textTransform: 'none', borderRadius: 1 }}
              >
                {t('btnClearFilters')}
              </Button>
            </Box>
          )}
          {children}
        </>
      )}
    </Box>
  );

  return (
    <>
      <Tooltip title={t('btnFilters')}>
        <Badge
          badgeContent={activeCount}
          color="primary"
          sx={{ '& .MuiBadge-badge': { top: 4, right: 4 } }}
        >
          <IconButton
            aria-describedby={id}
            size="small"
            onClick={handleClick}
            color={activeCount > 0 ? 'primary' : 'inherit'}
            sx={{
              border: 1,
              borderColor: activeCount > 0 ? 'primary.main' : 'divider',
              borderRadius: 2,
              p: 0.7,
              bgcolor: activeCount > 0 ? 'action.selected' : 'transparent',
              '&:hover': {
                borderColor: 'primary.main',
              },
            }}
          >
            <FilterListIcon fontSize="small" />
          </IconButton>
        </Badge>
      </Tooltip>
      {isMobile ? (
        <Drawer
          anchor="bottom"
          open={open}
          onClose={handleClose}
          slotProps={{
            paper: {
              sx: {
                borderRadius: '16px 16px 0 0',
                maxHeight: '85dvh',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
              },
            },
          }}
        >
          <Box sx={{ display: 'flex', justifyContent: 'center', pt: 1, pb: 0.5, flexShrink: 0 }}>
            <Box sx={{ width: 36, height: 4, borderRadius: 2, bgcolor: 'divider' }} />
          </Box>
          <Box
            sx={{
              px: 2,
              py: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderBottom: '1px solid',
              borderColor: 'divider',
              flexShrink: 0,
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <FilterListIcon fontSize="small" color="primary" />
              <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                {t('btnFilters')}
              </Typography>
            </Box>
            <IconButton size="small" onClick={handleClose} aria-label={t('btnClose')}>
              <CloseIcon fontSize="small" />
            </IconButton>
          </Box>
          <Box sx={{ p: 2, overflowY: 'auto', flex: 1 }}>
            {filterBody}
          </Box>
          <Box
            sx={{
              p: 1.5,
              px: 2,
              pb: 'calc(12px + env(safe-area-inset-bottom, 0px))',
              borderTop: '1px solid',
              borderColor: 'divider',
              display: 'flex',
              gap: 1,
              flexShrink: 0,
              bgcolor: 'background.paper',
            }}
          >
            {activeCount > 0 && (
              <Button
                fullWidth
                variant="outlined"
                color="error"
                onClick={onClear}
                startIcon={<FilterListOffIcon fontSize="small" />}
                sx={{ textTransform: 'none', fontWeight: 600 }}
              >
                {t('btnClearFilters')}
              </Button>
            )}
            <Button
              fullWidth
              variant="contained"
              color="primary"
              onClick={handleClose}
              sx={{ textTransform: 'none', fontWeight: 600 }}
            >
              {t('btnClose')}
            </Button>
          </Box>
        </Drawer>
      ) : (
        <Popover
          id={id}
          open={open}
          anchorEl={anchorEl}
          onClose={handleClose}
          disableEnforceFocus
          disableAutoFocus
          anchorOrigin={{
            vertical: 'bottom',
            horizontal: 'right',
          }}
          transformOrigin={{
            vertical: 'top',
            horizontal: 'right',
          }}
          slotProps={{
            paper: { sx: { width: { xs: 300, sm: 320 }, maxHeight: '85vh', overflowY: 'auto', p: 2 } },
          }}
        >
          {filterBody}
        </Popover>
      )}
    </>
  );
};
