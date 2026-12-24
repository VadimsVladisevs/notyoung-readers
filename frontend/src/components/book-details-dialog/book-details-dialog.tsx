import React from 'react';
import { Box, Dialog, DialogContent, DialogTitle, IconButton, Typography } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { Book, BookStatus } from '../../types';
import { t } from '../../i18n';
import { useFullScreenDialog } from '../../utils/use-full-screen-dialog';
import { coverSrc } from '../../utils/cover';
import * as styles from './book-details-dialog.styles';

const STATUS_LABELS: Record<BookStatus, string> = {
  new: 'dialogs.editBook.statusNew',
  progress: 'dialogs.editBook.statusProgress',
  finished: 'dialogs.editBook.statusFinished',
};

export interface BookDetailsDialogProps {
  /** The book shown; `null` closes the dialog. */
  book: Book | null;
  onClose: () => void;
}

/** Everything about one book, read-only; open to every visitor. */
const BookDetailsDialog: React.FC<BookDetailsDialogProps> = ({ book, onClose }) => {
  const fullScreen = useFullScreenDialog();
  if (!book) return null;

  return (
    <Dialog fullScreen={fullScreen} open onClose={onClose} maxWidth="sm" fullWidth aria-labelledby="book-details-title">
      <DialogTitle component="div" sx={styles.dialogTitleStyles}>
        <Typography id="book-details-title" variant="h5" component="h2">{book.title}</Typography>
        <IconButton onClick={onClose} size="small" aria-label={t('dialogs.statistics.closeButton')}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent>
        <Box sx={styles.headerStyles}>
          <Box component="img" src={coverSrc(book)} alt="" sx={styles.coverStyles} />
          <Box component="dl" sx={styles.factsStyles}>
            <dt>{t('dialogs.addBook.authorLabel')}</dt>
            <dd>{book.author}</dd>
            <dt>{t('dialogs.addBook.tagLabel')}</dt>
            <dd>{book.tag}</dd>
            <dt>{t('dialogs.editBook.statusLabel')}</dt>
            <dd>{t(STATUS_LABELS[book.status])}</dd>
            {book.status === 'finished' && (
              <>
                <dt>{t('dialogs.editBook.ratingLabel')}</dt>
                <dd>{book.rating ?? '-'}</dd>
              </>
            )}
          </Box>
        </Box>
        <Typography sx={styles.descriptionStyles}>{book.wiki}</Typography>
      </DialogContent>
    </Dialog>
  );
};

export default BookDetailsDialog;
