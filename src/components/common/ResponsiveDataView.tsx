import React from 'react';
import {
  Box,
  Stack,
  Typography,
  CircularProgress,
  TablePagination,
  type TablePaginationProps,
} from '@mui/material';
import { useIsMobile } from '../../hooks/useIsMobile';

export interface ResponsiveDataViewProps<T> {
  items: T[];
  keyExtractor: (item: T) => string;
  desktopTable: React.ReactNode;
  renderMobileCard: (item: T) => React.ReactNode;
  isEmpty?: boolean;
  emptyMessage?: React.ReactNode;
  isLoading?: boolean;
}

/**
 * Renders the desktop table on `sm+` viewports and stacked mobile cards on `xs` (< 600px).
 */
export function ResponsiveDataView<T>({
  items,
  keyExtractor,
  desktopTable,
  renderMobileCard,
  isEmpty,
  emptyMessage = 'No records found.',
  isLoading = false,
}: ResponsiveDataViewProps<T>) {
  const { isMobile } = useIsMobile();

  if (!isMobile) {
    return <>{desktopTable}</>;
  }

  const resolvedEmpty = isEmpty ?? items.length === 0;

  if (isLoading && items.length === 0) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', py: 6, flex: 1 }}>
        <CircularProgress size={32} />
      </Box>
    );
  }

  if (resolvedEmpty) {
    return (
      <Box sx={{ py: 5, px: 2, textAlign: 'center', color: 'text.secondary', flex: 1 }}>
        <Typography variant="body2" color="text.secondary">
          {emptyMessage}
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ flex: 1, overflowY: 'auto', p: 1.25 }}>
      <Stack spacing={1.25}>
        {items.map((item) => (
          <React.Fragment key={keyExtractor(item)}>
            {renderMobileCard(item)}
          </React.Fragment>
        ))}
      </Stack>
    </Box>
  );
}

/**
 * Drop-in replacement for MUI TablePagination that compacts spacing and labels on phones (< 600px)
 * so pagination controls never overflow a 360px screen.
 */
export const MobileTablePagination: React.FC<TablePaginationProps> = ({
  sx,
  labelRowsPerPage,
  ...props
}) => {
  const { isMobile } = useIsMobile();

  return (
    <TablePagination
      labelRowsPerPage={isMobile ? '' : labelRowsPerPage}
      sx={{
        borderTop: 1,
        borderColor: 'divider',
        '& .MuiTablePagination-toolbar': {
          flexWrap: { xs: 'wrap', sm: 'nowrap' },
          justifyContent: { xs: 'space-between', sm: 'flex-end' },
          px: { xs: 1, sm: 2 },
          minHeight: { xs: 48, sm: 52 },
          gap: { xs: 0.5, sm: 0 },
        },
        '& .MuiTablePagination-spacer': {
          display: { xs: 'none', sm: 'block' },
        },
        '& .MuiTablePagination-selectLabel': {
          display: { xs: 'none', sm: 'block' },
        },
        '& .MuiTablePagination-actions': {
          ml: { xs: 0.5, sm: 2.5 },
        },
        ...sx,
      }}
      {...props}
    />
  );
};

export default ResponsiveDataView;
