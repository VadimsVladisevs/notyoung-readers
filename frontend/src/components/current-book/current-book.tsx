import React from 'react';
import { Box, Typography, Container, Button } from '@mui/material';
import { Book } from '../../types';
import { t } from '../../i18n';
import { CURRENT_BOOK_CONSTANTS } from './current-book.constants';
import * as styles from './current-book.styles';
import { coverSrc } from '../../utils/cover';
import EditBookButton from '../edit-book-button';
import ExpandableText from '../expandable-text';

export interface CurrentBookProps {
  book: Book | null;
  /** Omitted when the user may not select a book: the select button is hidden. */
  onSelectClick?: () => void;
  /** Omitted when the user may not edit books: the pencils are hidden. */
  onEdit?: (book: Book) => void;
}

const CurrentBook: React.FC<CurrentBookProps> = ({ book, onSelectClick, onEdit }) => {
  return (
    <Box id={CURRENT_BOOK_CONSTANTS.SECTION_ID} sx={styles.containerStyles}>
      <Container maxWidth="lg">
        {book ? (
          <Box sx={styles.contentBoxStyles}>
            <Box sx={styles.headingContainerStyles}>
              <Typography variant="overline" component="p" sx={styles.labelStyles}>
                {t('sections.currentBook.title')}
              </Typography>
              <Typography variant="h2" component="h1" sx={styles.bookTitleStyles}>
                {book.title}
                {onEdit && <EditBookButton book={book} onEdit={onEdit} sx={styles.editButtonStyles} />}
              </Typography>
              <Typography color="text.secondary" sx={styles.authorStyles}>
                {book.author}
              </Typography>
            </Box>
            <Box sx={styles.textContainerStyles}>
              <ExpandableText
                text={book.wiki}
                lines={CURRENT_BOOK_CONSTANTS.DESCRIPTION_LINES}
                sx={styles.bookDescriptionStyles}
              />
            </Box>
            <Box sx={styles.imageContainerStyles(Boolean(book.image))}>
              <Box
                component="img"
                src={coverSrc(book)}
                alt={book.title}
                fetchPriority="high"
                sx={styles.imageStyles}
              />
            </Box>
          </Box>
        ) : (
          <Box sx={{ textAlign: 'center' }}>
            <Typography variant="overline" component="p" sx={styles.labelStyles}>
              {t('sections.currentBook.title')}
            </Typography>
            <Typography variant="h2" component="h1" sx={styles.placeholderTitleStyles}>
              {t('sections.currentBook.noBook')}
            </Typography>
            {onSelectClick && (
              <Button
                variant="contained"
                color="primary"
                onClick={onSelectClick}
                sx={styles.selectButtonStyles}
              >
                {t('sections.currentBook.selectButton')}
              </Button>
            )}
          </Box>
        )}
      </Container>
    </Box>
  );
};

export default CurrentBook;
