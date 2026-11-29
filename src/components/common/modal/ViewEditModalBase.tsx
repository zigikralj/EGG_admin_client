import React from 'react';
import {
  Button,
  Box,
  CircularProgress,
  Tooltip,
  IconButton,
} from '@mui/material';
import { BaseModal, type BaseModalProps } from './BaseModal';
import { EditIcon, SaveIcon, DeleteIcon, HistoryIcon, CheckIcon } from '../../icons';
import { useLanguage } from '../../../context/LanguageContext';
import { useIsMobile } from '../../../hooks/useIsMobile';

export type ModalMode = 'view' | 'edit' | 'create';

export interface ViewEditModalBaseProps
  extends Omit<BaseModalProps, 'title' | 'actions' | 'headerAdornment'> {
  mode: ModalMode;
  onModeChange?: (newMode: ModalMode) => void;
  title: React.ReactNode | ((mode: ModalMode) => React.ReactNode);
  statusChip?: React.ReactNode;
  canEdit?: boolean;
  canDelete?: boolean;
  isSaving?: boolean;
  isSaveDisabled?: boolean;
  onSave?: (e?: any) => void | Promise<void>;
  onDelete?: () => void;
  onCancel?: () => void;

  // Standard Header Actions
  onHistory?: () => void;
  historyLabel?: string;
  onComplete?: () => void | Promise<void>;
  isCompleted?: boolean;
  isCompleting?: boolean;
  completeLabel?: string;

  extraHeaderActions?: React.ReactNode | ((mode: ModalMode) => React.ReactNode);
  extraFooterActions?: React.ReactNode | ((mode: ModalMode) => React.ReactNode);
  showFooterEditButton?: boolean;
  showHeaderEditButton?: boolean;
  saveLabel?: string;
  cancelLabel?: string;
  editLabel?: string;
  closeLabel?: string;
  deleteLabel?: string;
}

export const ViewEditModalBase: React.FC<ViewEditModalBaseProps> = ({
  mode,
  onModeChange,
  title,
  statusChip,
  canEdit = true,
  canDelete = false,
  isSaving = false,
  isSaveDisabled = false,
  onSave,
  onDelete,
  onCancel,
  onHistory,
  historyLabel,
  onComplete,
  isCompleted = false,
  isCompleting = false,
  completeLabel,
  extraHeaderActions,
  extraFooterActions,
  showFooterEditButton = true,
  showHeaderEditButton = false,
  saveLabel,
  cancelLabel,
  editLabel,
  closeLabel,
  deleteLabel,
  onClose,
  ...baseModalProps
}) => {
  const { t } = useLanguage();
  const { isMobile } = useIsMobile();

  const isView = mode === 'view';
  const isEdit = mode === 'edit';

  const resolvedTitle = typeof title === 'function' ? title(mode) : title;
  const resolvedExtraHeaderActions =
    typeof extraHeaderActions === 'function' ? extraHeaderActions(mode) : extraHeaderActions;
  const resolvedExtraFooterActions =
    typeof extraFooterActions === 'function' ? extraFooterActions(mode) : extraFooterActions;

  const handleEditClick = () => {
    if (onModeChange) {
      onModeChange('edit');
    }
  };

  const handleCancelClick = () => {
    if (onCancel) {
      onCancel();
      return;
    }
    if (isEdit && onModeChange) {
      onModeChange('view');
    } else {
      onClose();
    }
  };

  const headerActionsContent = (
    <>
      {/* Complete Action Button */}
      {onComplete && (
        isMobile ? (
          <Tooltip title={completeLabel || t('btnMarkDone')}>
            <span>
              <IconButton
                size="small"
                color="success"
                disabled={isCompleting}
                onClick={onComplete}
                aria-label={completeLabel || t('btnMarkDone')}
                sx={{
                  border: '1px solid',
                  borderColor: 'success.main',
                  bgcolor: isCompleted ? 'success.main' : 'transparent',
                  color: isCompleted ? 'success.contrastText' : 'success.main',
                }}
              >
                {isCompleting ? <CircularProgress size={16} color="inherit" /> : <CheckIcon fontSize="small" />}
              </IconButton>
            </span>
          </Tooltip>
        ) : (
          <Button
            variant={isCompleted ? 'contained' : 'outlined'}
            color="success"
            size="small"
            disabled={isCompleting}
            onClick={onComplete}
            startIcon={
              isCompleting ? (
                <CircularProgress size={16} color="inherit" />
              ) : (
                <CheckIcon fontSize="small" />
              )
            }
            sx={{
              textTransform: 'none',
              fontWeight: 600,
              borderRadius: 1.5,
              px: 1.5,
              height: 32,
              bgcolor: isCompleted ? 'success.main' : 'transparent',
              color: isCompleted ? 'success.contrastText' : 'success.main',
              borderColor: 'success.main',
              '&:hover': {
                bgcolor: isCompleted ? 'success.dark' : 'success.50',
                borderColor: 'success.dark',
              },
            }}
          >
            {completeLabel || t('btnMarkDone')}
          </Button>
        )
      )}

      {/* History Action Button */}
      {onHistory && (
        isMobile ? (
          <Tooltip title={historyLabel || t('btnHistory')}>
            <IconButton
              size="small"
              color="inherit"
              onClick={onHistory}
              aria-label={historyLabel || t('btnHistory')}
              sx={{ border: '1px solid', borderColor: 'divider' }}
            >
              <HistoryIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        ) : (
          <Tooltip title={historyLabel || t('btnHistory')}>
            <Button
              color="inherit"
              variant="outlined"
              size="small"
              onClick={onHistory}
              startIcon={<HistoryIcon />}
              sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 1.5, height: 32 }}
            >
              {historyLabel || t('btnHistory')}
            </Button>
          </Tooltip>
        )
      )}

      {/* Delete Action Button (in view mode) */}
      {isView && canDelete && onDelete && (
        isMobile ? (
          <Tooltip title={deleteLabel || t('btnDelete')}>
            <IconButton
              size="small"
              color="error"
              onClick={onDelete}
              aria-label={deleteLabel || t('btnDelete')}
              sx={{ border: '1px solid', borderColor: 'error.main' }}
            >
              <DeleteIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        ) : (
          <Button
            color="error"
            variant="outlined"
            size="small"
            onClick={onDelete}
            startIcon={<DeleteIcon />}
            sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 1.5, height: 32 }}
          >
            {deleteLabel || t('btnDelete')}
          </Button>
        )
      )}

      {/* Optional Edit Button in Header if enabled */}
      {isView && canEdit && onModeChange && showHeaderEditButton && (
        isMobile ? (
          <Tooltip title={editLabel || t('btnEdit')}>
            <IconButton
              size="small"
              color="primary"
              onClick={handleEditClick}
              aria-label={editLabel || t('btnEdit')}
              sx={{ border: '1px solid', borderColor: 'primary.main' }}
            >
              <EditIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        ) : (
          <Button
            color="primary"
            variant="outlined"
            size="small"
            onClick={handleEditClick}
            startIcon={<EditIcon />}
            sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 1.5, height: 32 }}
          >
            {editLabel || t('btnEdit')}
          </Button>
        )
      )}

      {resolvedExtraHeaderActions}
    </>
  );

  const footerActionsContent = (
    <>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
        {isView && canEdit && onModeChange && showFooterEditButton && (
          <Button
            onClick={handleEditClick}
            variant="outlined"
            color="primary"
            startIcon={<EditIcon />}
            sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 1.5 }}
          >
            {editLabel || t('btnEdit')}
          </Button>
        )}
        {resolvedExtraFooterActions}
      </Box>

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, ml: 'auto' }}>
        {isView ? (
          <Button
            onClick={onClose}
            variant="contained"
            color="inherit"
            sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 1.5 }}
          >
            {closeLabel || t('btnClose')}
          </Button>
        ) : (
          <>
            <Button
              onClick={handleCancelClick}
              variant="outlined"
              color="inherit"
              disabled={isSaving}
              sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 1.5 }}
            >
              {cancelLabel || t('btnCancel')}
            </Button>
            <Button
              type="button"
              onClick={onSave}
              variant="contained"
              color="primary"
              disabled={isSaving || isSaveDisabled}
              startIcon={
                isSaving ? <CircularProgress size={18} color="inherit" /> : <SaveIcon />
              }
              sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 1.5 }}
            >
              {saveLabel || t('btnSave')}
            </Button>
          </>
        )}
      </Box>
    </>
  );

  return (
    <BaseModal
      {...baseModalProps}
      title={resolvedTitle}
      headerAdornment={statusChip}
      headerActions={headerActionsContent}
      actions={footerActionsContent}
      onClose={onClose}
    />
  );
};

export default ViewEditModalBase;
