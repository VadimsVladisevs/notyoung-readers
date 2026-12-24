import React from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  TextField,
  IconButton,
  Alert,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { Book } from '../../types';
import { t } from '../../i18n';
import { ApprovalOutcome, useApprovalDialog } from './approval-dialog.hooks';
import * as styles from './approval-dialog.styles';

export interface ApprovalDialogProps {
  open: boolean;
  onClose: () => void;
  /** Finishes the current book and starts the new one; throws `ApiError` 401 when the session is gone. */
  onConfirm: (rating: number | null) => Promise<ApprovalOutcome>;
  /** Reloads the books after an `unknown` outcome; writes nothing. */
  onRecheck: () => Promise<ApprovalOutcome>;
  currentBook: Book | null;
  newBook: Book | null;
}

const CONFIRM_LABELS = {
  done: 'dialogs.approval.confirmButton',
  failed: 'dialogs.approval.confirmButton',
  startFailed: 'dialogs.approval.startButton',
  unknown: 'dialogs.approval.recheckButton',
};

const ApprovalDialog: React.FC<ApprovalDialogProps> = ({
  open,
  onClose,
  onConfirm,
  onRecheck,
  currentBook,
  newBook,
}) => {
  const {
    rating,
    error,
    outcome,
    loading,
    handleRatingChange,
    handleConfirm,
    handleRecheck,
    resetForm,
  } = useApprovalDialog(open, currentBook !== null, onConfirm, onRecheck);

  const handleClose = () => {
    resetForm();
    onClose();
  };

  if (!newBook) return null;

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={styles.dialogTitleStyles}>
        {t('dialogs.approval.title')}
        <IconButton onClick={handleClose} size="small">
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent>
        <Box sx={styles.contentContainerStyles}>
          {outcome !== 'changed' && (
            <Typography variant="body1">
              {t('dialogs.approval.newBookLabel')} <strong>{newBook.title}. {newBook.author}</strong>
            </Typography>
          )}

          {currentBook && outcome !== 'unknown' && outcome !== 'changed' && (
            <Box>
              <Typography variant="body1" sx={styles.ratingLabelStyles}>
                {t('dialogs.approval.ratingLabel')}{' '}
                <strong>{currentBook.title}. {currentBook.author}</strong>:
              </Typography>
              <TextField
                fullWidth
                value={rating}
                onChange={handleRatingChange}
                size="small"
              />
            </Box>
          )}
          
          {error && (
            <Alert severity="error">
              {error}
              {outcome === 'changed' && currentBook && (
                <> {t('dialogs.approval.currentNow')} <strong>{currentBook.title}. {currentBook.author}</strong></>
              )}
            </Alert>
          )}
        </Box>
      </DialogContent>
      <DialogActions sx={styles.actionsContainerStyles}>
        <Button onClick={handleClose} color="inherit" sx={styles.cancelButtonStyles}>
          {t('dialogs.approval.cancelButton')}
        </Button>
        {outcome !== 'changed' && (
          <Button
            onClick={outcome === 'unknown' ? handleRecheck : handleConfirm}
            variant="contained"
            color="success"
            disabled={loading}
            sx={styles.confirmButtonStyles}
          >
            {t(CONFIRM_LABELS[outcome ?? 'failed'])}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
};

export default ApprovalDialog;
