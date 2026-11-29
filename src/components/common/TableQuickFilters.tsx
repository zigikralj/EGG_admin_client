import React from 'react';
import { Box, Chip, FormGroup, FormControlLabel, Checkbox, Typography, type SxProps, type Theme } from '@mui/material';
import CheckIcon from '@mui/icons-material/Check';
import { useIsMobile } from '../../hooks/useIsMobile';

export interface QuickFilterItem {
  key: string;
  label: React.ReactNode;
  color?: 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning' | 'default';
  labelColor?: string;
  hidden?: boolean;
}

interface Props {
  options: QuickFilterItem[];
  selectedKeys: string[];
  onChange: (selectedKeys: string[]) => void;
  sx?: SxProps<Theme>;
}

export const TableQuickFilters: React.FC<Props> = ({ options, selectedKeys, onChange, sx }) => {
  const { isMobile } = useIsMobile();
  const visibleOptions = options.filter((opt) => !opt.hidden);
  if (visibleOptions.length === 0) return null;

  const toggleKey = (key: string, checked: boolean) => {
    const updated = checked
      ? [...selectedKeys, key]
      : selectedKeys.filter((k) => k !== key);
    onChange(updated);
  };

  if (isMobile) {
    return (
      <Box
        className="hide-scrollbar"
        sx={{
          display: 'flex',
          flexWrap: 'nowrap',
          alignItems: 'center',
          gap: 0.75,
          overflowX: 'auto',
          maxWidth: '100%',
          py: 0.25,
          ...sx,
        }}
      >
        {visibleOptions.map((opt) => {
          const isChecked = selectedKeys.includes(opt.key);
          const chipColor = opt.color && opt.color !== 'default' ? opt.color : 'primary';
          return (
            <Chip
              key={opt.key}
              size="small"
              clickable
              icon={isChecked ? <CheckIcon sx={{ fontSize: '15px !important' }} /> : undefined}
              label={opt.label}
              color={isChecked ? chipColor : 'default'}
              variant={isChecked ? 'filled' : 'outlined'}
              onClick={() => toggleKey(opt.key, !isChecked)}
              sx={{
                flexShrink: 0,
                fontWeight: 600,
                fontSize: '0.78rem',
                borderRadius: 2,
                ...( !isChecked && opt.labelColor ? { color: opt.labelColor } : {}),
              }}
            />
          );
        })}
      </Box>
    );
  }

  return (
    <FormGroup row sx={{ gap: 1, alignItems: 'center', ...sx }}>
      {visibleOptions.map((opt) => {
        const isChecked = selectedKeys.includes(opt.key);
        return (
          <FormControlLabel
            key={opt.key}
            control={
              <Checkbox
                size="small"
                checked={isChecked}
                onChange={(e) => toggleKey(opt.key, e.target.checked)}
                color={opt.color || 'primary'}
              />
            }
            label={
              typeof opt.label === 'string' ? (
                <Typography
                  variant="body2"
                  sx={{
                    fontWeight: 600,
                    ...(opt.labelColor ? { color: opt.labelColor } : {}),
                  }}
                >
                  {opt.label}
                </Typography>
              ) : (
                opt.label
              )
            }
          />
        );
      })}
    </FormGroup>
  );
};
