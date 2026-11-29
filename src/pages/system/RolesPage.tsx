import React, { useMemo, useState } from 'react';
import {
  Box,
  Typography,
  Paper,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TableSortLabel,
  IconButton,
  Chip,
  Tooltip,
} from '@mui/material';
import { EditIcon, DeleteIcon, AddIcon } from '../../components/icons';
import { ResponsiveDataView } from '../../components/common/ResponsiveDataView';
import { useRolesQuery, useRoleMutations } from '../../queries';
import { RoleModal } from '../../components/role/RoleModal';
import { type ModalMode } from '../../components/common/modal/ViewEditModalBase';
import { ConfirmDeleteDialog } from '../../components/common/dialogs/ConfirmDeleteDialog';
import { ErrorDialog } from '../../components/common/dialogs/ErrorDialog';
import type { Role } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';

const RolesPage: React.FC = () => {
  const { data: roles, isLoading, error } = useRolesQuery();
  const { createMutation, updateMutation, deleteMutation } = useRoleMutations();
  const { hasPermission, isRealAdmin, roleLevel } = useAuth();
  const { t } = useLanguage();

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<ModalMode>('view');
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [roleToDelete, setRoleToDelete] = useState<Role | null>(null);
  const [errorDialogState, setErrorDialogState] = useState<{ open: boolean; message: string }>({
    open: false,
    message: '',
  });
  const [sortField, setSortField] = useState<'name' | 'level'>('level');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const canCreate = hasPermission('roles', 'create');
  const canEdit = hasPermission('roles', 'edit');
  const canDelete = hasPermission('roles', 'delete');

  const handleSort = (field: 'name' | 'level') => {
    if (sortField === field) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortOrder(field === 'level' ? 'desc' : 'asc');
    }
  };

  const sortedRoles = useMemo(() => {
    if (!roles) return [];
    return [...roles].sort((a, b) => {
      if (sortField === 'level') {
        const diff = (a.level ?? 0) - (b.level ?? 0);
        if (diff !== 0) {
          return sortOrder === 'asc' ? diff : -diff;
        }
        return a.name.localeCompare(b.name);
      }
      const nameDiff = a.name.localeCompare(b.name);
      return sortOrder === 'asc' ? nameDiff : -nameDiff;
    });
  }, [roles, sortField, sortOrder]);

  const maxNonAdminLevel = useMemo(() => {
    if (!roles) return 0;
    return roles
      .filter((r) => !r.isSystemAdmin)
      .reduce((max, r) => Math.max(max, r.level ?? 0), 0);
  }, [roles]);

  if (isLoading) return <Typography>{t('loadingRoles')}</Typography>;
  if (error) return <Typography color="error">{t('errorLoadingRoles')}</Typography>;

  const handleAddClick = () => {
    setEditingRole(null);
    setModalMode('create');
    setModalOpen(true);
  };

  const handleViewClick = (role: Role) => {
    setEditingRole(role);
    setModalMode('view');
    setModalOpen(true);
  };

  const handleEditClick = (role: Role) => {
    setEditingRole(role);
    setModalMode('edit');
    setModalOpen(true);
  };

  const handleDeleteClick = (role: Role) => {
    setRoleToDelete(role);
    setDeleteConfirmOpen(true);
  };

  const handleSaveRole = (name: string, data: Partial<Role>) => {
    if (editingRole) {
      updateMutation.mutate(
        { name, data },
        {
          onSuccess: () => setModalOpen(false),
          onError: (err: any) =>
            setErrorDialogState({ open: true, message: err?.message || 'Failed to update role' }),
        }
      );
    } else {
      createMutation.mutate(data, {
        onSuccess: () => setModalOpen(false),
        onError: (err: any) =>
          setErrorDialogState({ open: true, message: err?.message || 'Failed to create role' }),
      });
    }
  };

  const confirmDelete = () => {
    if (roleToDelete) {
      deleteMutation.mutate(roleToDelete.name, {
        onSuccess: () => setDeleteConfirmOpen(false),
        onError: (err: any) =>
          setErrorDialogState({ open: true, message: err?.message || 'Failed to delete role' }),
      });
    }
  };

  const systemAdminRole = roles?.find((r) => r.isSystemAdmin);
  const canAssignSystemAdmin =
    Boolean(isRealAdmin) && (!systemAdminRole || editingRole?.name === systemAdminRole.name);

  const canModifyRole = (r: Role) => {
    if (isRealAdmin) return true;
    return !r.isSystemAdmin && (r.level ?? 0) < roleLevel;
  };

  const getLevelChipColor = (r: Role): 'error' | 'warning' | 'info' | 'default' => {
    if (r.isSystemAdmin) return 'error';
    const lvl = r.level ?? 0;
    if (maxNonAdminLevel > 0 && lvl >= maxNonAdminLevel) return 'warning';
    if (maxNonAdminLevel > 0 && lvl >= maxNonAdminLevel / 2) return 'info';
    return 'default';
  };

  return (
    <Box sx={{ p: { xs: 1.5, sm: 3 }, maxWidth: 1200, margin: '0 auto', width: '100%' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: { xs: 'stretch', sm: 'center' }, flexDirection: { xs: 'column', sm: 'row' }, gap: 1.5, mb: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 'bold', fontSize: { xs: '1.5rem', sm: '2.125rem' } }}>
          {t('rolesAndPermissions')}
        </Typography>
        {canCreate && (
          <Button variant="contained" startIcon={<AddIcon />} onClick={handleAddClick} sx={{ width: { xs: '100%', sm: 'auto' } }}>
            {t('btnCreateRole')}
          </Button>
        )}
      </Box>

      <ResponsiveDataView
        items={sortedRoles}
        keyExtractor={(role) => role.name}
        isEmpty={sortedRoles.length === 0}
        emptyMessage={t('emptyRoles')}
        renderMobileCard={(role) => {
          const rowCanEdit = canEdit && canModifyRole(role);
          const rowCanDelete = canDelete && !role.isSystemAdmin && canModifyRole(role);
          return (
            <Paper
              variant="outlined"
              onClick={() => handleViewClick(role)}
              sx={{
                p: 1.5,
                borderRadius: 2,
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                gap: 1,
              }}
            >
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 700, wordBreak: 'break-word' }}>
                  {role.name}
                </Typography>
                <Box sx={{ display: 'flex', gap: 0.5, flexShrink: 0 }}>
                  <Chip
                    label={role.level ?? '—'}
                    size="small"
                    variant="outlined"
                    color={getLevelChipColor(role)}
                  />
                  {role.isSystemAdmin ? (
                    <Chip label={t('badgeSystemAdmin')} color="error" size="small" />
                  ) : (
                    <Chip label={t('badgeCustomRole')} color="primary" size="small" variant="outlined" />
                  )}
                </Box>
              </Box>
              {role.description && (
                <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.82rem' }}>
                  {role.description}
                </Typography>
              )}
              {(rowCanEdit || rowCanDelete) && (
                <Box
                  onClick={(e) => e.stopPropagation()}
                  sx={{
                    display: 'flex',
                    justifyContent: 'flex-end',
                    gap: 0.5,
                    pt: 0.75,
                    borderTop: '1px solid',
                    borderColor: 'divider',
                  }}
                >
                  {rowCanEdit && (
                    <IconButton size="small" onClick={() => handleEditClick(role)} color="primary">
                      <EditIcon fontSize="small" />
                    </IconButton>
                  )}
                  {rowCanDelete && (
                    <IconButton size="small" onClick={() => handleDeleteClick(role)} color="error">
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  )}
                </Box>
              )}
            </Paper>
          );
        }}
        desktopTable={
          <TableContainer component={Paper} elevation={2}>
            <Table>
          <TableHead sx={{ bgcolor: 'grey.100' }}>
            <TableRow>
              <TableCell>
                <TableSortLabel
                  active={sortField === 'name'}
                  direction={sortField === 'name' ? sortOrder : 'asc'}
                  onClick={() => handleSort('name')}
                >
                  <strong>{t('colRoleName')}</strong>
                </TableSortLabel>
              </TableCell>
              <TableCell><strong>{t('colDescription')}</strong></TableCell>
              <TableCell align="center">
                <TableSortLabel
                  active={sortField === 'level'}
                  direction={sortField === 'level' ? sortOrder : 'desc'}
                  onClick={() => handleSort('level')}
                >
                  <strong>{t('colRoleLevel') !== 'colRoleLevel' ? t('colRoleLevel') : 'Level'}</strong>
                </TableSortLabel>
              </TableCell>
              <TableCell align="center"><strong>{t('colAccessLevel')}</strong></TableCell>
              <TableCell align="right"><strong>{t('colActions')}</strong></TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {sortedRoles.map((role) => {
              const rowCanEdit = canEdit && canModifyRole(role);
              const rowCanDelete = canDelete && !role.isSystemAdmin && canModifyRole(role);
              return (
                <TableRow
                  key={role.name}
                  hover
                  sx={{ cursor: 'pointer' }}
                  onClick={() => handleViewClick(role)}
                >
                  <TableCell>
                    <Typography sx={{ fontWeight: 500 }}>{role.name}</Typography>
                  </TableCell>
                  <TableCell>{role.description}</TableCell>
                  <TableCell align="center">
                    <Chip
                      label={role.level ?? '—'}
                      size="small"
                      variant="outlined"
                      color={getLevelChipColor(role)}
                    />
                  </TableCell>
                  <TableCell align="center">
                    <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'center', flexWrap: 'wrap' }}>
                      {role.isSystemAdmin ? (
                        <Chip label={t('badgeSystemAdmin')} color="error" size="small" />
                      ) : (
                        <Chip label={t('badgeCustomRole')} color="primary" size="small" variant="outlined" />
                      )}
                    </Box>
                  </TableCell>
                  <TableCell align="right" onClick={(e) => e.stopPropagation()}>
                    {rowCanEdit && (
                      <Tooltip title={t('modalEditRole')}>
                        <IconButton onClick={() => handleEditClick(role)} color="primary">
                          <EditIcon />
                        </IconButton>
                      </Tooltip>
                    )}
                    {rowCanDelete && (
                      <Tooltip title={t('btnDeleteRole')}>
                        <IconButton onClick={() => handleDeleteClick(role)} color="error">
                          <DeleteIcon />
                        </IconButton>
                      </Tooltip>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
            {sortedRoles.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} align="center" sx={{ py: 3 }}>
                  {t('emptyRoles')}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
        }
      />

      <RoleModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveRole}
        role={editingRole}
        mode={modalMode}
        onModeChange={setModalMode}
        canAssignSystemAdmin={canAssignSystemAdmin}
        canEdit={editingRole ? canEdit && canModifyRole(editingRole) : canCreate}
        canDelete={editingRole ? canDelete && !editingRole.isSystemAdmin && canModifyRole(editingRole) : false}
        onDeleteRole={(name) => {
          const r = roles?.find((x) => x.name === name);
          if (r) handleDeleteClick(r);
        }}
      />

      <ConfirmDeleteDialog
        open={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        onConfirm={confirmDelete}
        title={t('btnDeleteRole')}
        message={t('confirmDeleteRoleMessage', { name: roleToDelete?.name || '' })}
      />

      <ErrorDialog
        open={errorDialogState.open}
        message={errorDialogState.message}
        onClose={() => setErrorDialogState({ open: false, message: '' })}
      />
    </Box>
  );
};

export default RolesPage;
