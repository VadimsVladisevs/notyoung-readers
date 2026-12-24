import React, { useState, useMemo, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  TextField,
  InputAdornment,
  Badge,
  ButtonBase,
  IconButton,
  Select,
  MenuItem,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import CloseIcon from '@mui/icons-material/Close';
import { Book } from '../../types';
import { t } from '../../i18n';
import { useFullScreenDialog } from '../../utils/use-full-screen-dialog';
import RandomBookDialog from '../random-book-dialog';
import { useBookSelectionDialog } from './book-selection-dialog.hooks';
import { SEARCH_FILTER_OPTIONS, SearchFilterOption } from './book-selection-dialog.constants';
import * as styles from './book-selection-dialog.styles';
import { coverSrc } from '../../utils/cover';

export interface BookSelectionDialogProps {
  open: boolean;
  onClose: () => void;
  books: Book[];
  onSelectBook: (book: Book) => Promise<void>;
}

const BookSelectionDialog: React.FC<BookSelectionDialogProps> = ({
  open,
  onClose,
  books,
  onSelectBook,
}) => {
  const fullScreen = useFullScreenDialog();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFilter, setSearchFilter] = useState<SearchFilterOption>(SEARCH_FILTER_OPTIONS.TAG);
  
  const {
    randomDialogOpen,
    randomBook,
    selectedBooks,
    handleToggleBookSelection,
    handleClearSelection,
    handleOpenRandomDialog,
    handleCloseRandomDialog,
    handleSetRandomBook,
    handleSelectRandomBook,
  } = useBookSelectionDialog(onSelectBook);

  const filteredBooks = useMemo(() => {
    if (!searchQuery.trim()) return books;
    const query = searchQuery.toLowerCase();
    return books.filter((book) => {
      switch (searchFilter) {
        case SEARCH_FILTER_OPTIONS.TITLE:
          return book.title.toLowerCase().includes(query);
        case SEARCH_FILTER_OPTIONS.AUTHOR:
          return book.author.toLowerCase().includes(query);
        case SEARCH_FILTER_OPTIONS.TAG:
        default:
          return book.tag.toLowerCase().includes(query);
      }
    });
  }, [books, searchQuery, searchFilter]);

  // A selected book can leave the list (it was started, edited or deleted): count and draw only from the list.
  const candidates = books.filter((book) => selectedBooks.has(book.id));

  const draw = (from: Book[]) => {
    handleSetRandomBook(from[Math.floor(Math.random() * from.length)]);
    handleOpenRandomDialog();
  };
  const handleRandomClick = () => draw(books);

  // However it was closed (here, after an approval, on logout), it opens fresh.
  useEffect(() => {
    if (!open) {
      setSearchQuery('');
      setSearchFilter(SEARCH_FILTER_OPTIONS.TAG);
      handleClearSelection();
      handleCloseRandomDialog();
    }
  }, [open, handleClearSelection, handleCloseRandomDialog]);

  return (
    <>
      <Dialog fullScreen={fullScreen} open={open} onClose={onClose} maxWidth="lg" fullWidth>
        <DialogTitle sx={styles.dialogTitleStyles}>
          {t('dialogs.bookSelection.title')}
          <IconButton onClick={onClose} size="small">
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={styles.dialogContentStyles}>
          <TextField
            fullWidth
            placeholder={t('dialogs.bookSelection.searchPlaceholder')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            sx={styles.searchFieldStyles}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <Select
                      value={searchFilter}
                      onChange={(e) => setSearchFilter(e.target.value as SearchFilterOption)}
                      variant="standard"
                      disableUnderline
                      sx={styles.searchFilterSelectStyles}
                    >
                      <MenuItem value={SEARCH_FILTER_OPTIONS.TAG}>
                        {t('dialogs.bookSelection.searchFilters.tag')}
                      </MenuItem>
                      <MenuItem value={SEARCH_FILTER_OPTIONS.TITLE}>
                        {t('dialogs.bookSelection.searchFilters.title')}
                      </MenuItem>
                      <MenuItem value={SEARCH_FILTER_OPTIONS.AUTHOR}>
                        {t('dialogs.bookSelection.searchFilters.author')}
                      </MenuItem>
                    </Select>
                  </InputAdornment>
                ),
              },
            }}
          />
          <Box sx={styles.cardsContainerStyles}>
            {filteredBooks.length === 0 ? (
              <Typography color="text.secondary" sx={styles.noBooksTextStyles}>
                {t('dialogs.bookSelection.noBooks')}
              </Typography>
            ) : (
              filteredBooks.map((book) => (
                <ButtonBase
                  key={book.id}
                  role="checkbox"
                  aria-checked={selectedBooks.has(book.id)}
                  aria-label={`${book.title}, ${book.author}`}
                  sx={styles.getCardStyles(selectedBooks.has(book.id))}
                  onClick={() => handleToggleBookSelection(book)}
                >
                  <Box component="span" sx={styles.cardImageContainerStyles}>
                    <Box
                      component="img"
                      src={coverSrc(book)}
                      alt={book.title}
                      loading="lazy"
                      sx={styles.cardImageStyles}
                    />
                  </Box>
                  <Box component="span" sx={styles.cardBodyStyles}>
                    <Typography component="span" sx={styles.cardTitleStyles}>
                      {book.title}
                    </Typography>
                    <Typography component="span" sx={styles.cardAuthorStyles}>
                      {book.author}
                    </Typography>
                  </Box>
                </ButtonBase>
              ))
            )}
          </Box>
        </DialogContent>
        <DialogActions sx={styles.actionsContainerStyles}>
          <Button
            onClick={handleRandomClick}
            color="error"
            variant="contained"
            disabled={books.length === 0}
            sx={styles.randomButtonStyles}
          >
            {t('dialogs.bookSelection.randomButton')}
          </Button>
          <Box sx={styles.spacerBoxStyles} />
          <Badge 
            badgeContent={candidates.length} 
            color="error"
          >
            <Button
              onClick={() => draw(candidates)}
              color="success"
              variant="contained"
              disabled={candidates.length === 0}
              sx={styles.confirmSelectedButtonStyles}
            >
              {t('dialogs.bookSelection.confirmSelectedButton')}
            </Button>
          </Badge>
        </DialogActions>
      </Dialog>

      <RandomBookDialog
        open={randomDialogOpen}
        onClose={handleCloseRandomDialog}
        book={randomBook}
        onSelectBook={handleSelectRandomBook}
        onGetNewRandom={handleRandomClick}
      />
    </>
  );
};

export default BookSelectionDialog;
