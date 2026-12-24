import React from 'react';
import { Box, Typography, Container, IconButton, TextField, InputAdornment, Chip, Button, ButtonBase } from '@mui/material';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import SearchIcon from '@mui/icons-material/Search';
import { Swiper, SwiperSlide } from 'swiper/react';
import { A11y, FreeMode, Keyboard, Navigation } from 'swiper/modules';
import { Book } from '../../types';
import { t } from '../../i18n';
import { LIBRARY_SWIPER_CONSTANTS, LIBRARY_FILTERS } from './library-swiper.constants';
import { useLibrarySwiper } from './library-swiper.hooks';
import * as styles from './library-swiper.styles';

import 'swiper/css';
import 'swiper/css/free-mode';
import 'swiper/css/navigation';
import { coverSrc } from '../../utils/cover';
import EditBookButton from '../edit-book-button';
import BookDetailsDialog from '../book-details-dialog';

export interface LibrarySwiperProps {
  books: Book[];
  /** Omitted when the user may not edit books: the pencils are hidden. */
  onEdit?: (book: Book) => void;
}

/** «Читаем» / «Прочитана · 9» on the cover; nothing for a book on the list. */
const statusLabel = (book: Book): string | null => {
  if (book.status === 'progress') return t('sections.library.statusProgress');
  if (book.status !== 'finished') return null;
  return book.rating == null
    ? t('sections.library.statusFinished')
    : t('sections.library.statusFinishedRating', { rating: book.rating });
};

interface BookCardProps {
  book: Book;
  onOpen: (book: Book, button: HTMLElement) => void;
  onEdit?: (book: Book) => void;
}

const BookCard: React.FC<BookCardProps> = ({ book, onOpen, onEdit }) => {
  const label = statusLabel(book);
  return (
    <Box sx={styles.cardStyles}>
      <ButtonBase
        aria-label={label ? `${book.title}, ${label}` : book.title}
        aria-haspopup="dialog"
        onClick={(e) => onOpen(book, e.currentTarget)}
        sx={styles.openButtonStyles}
      >
        <Box component="span" sx={styles.coverContainerStyles}>
          <Box
            component="img"
            src={coverSrc(book)}
            alt={book.title}
            loading="lazy"
            sx={styles.coverStyles}
          />
          {label && (
            <Chip
              component="span"
              size="small"
              label={label}
              sx={book.status === 'progress' ? styles.progressChipStyles : styles.finishedChipStyles}
            />
          )}
        </Box>
        <Typography variant="subtitle2" component="span" sx={styles.titleTextStyles}>
          {book.title}
        </Typography>
      </ButtonBase>
      <Typography variant="caption" color="text.secondary" sx={styles.authorTextStyles}>
        {book.author}
      </Typography>
      {onEdit && <EditBookButton book={book} onEdit={onEdit} sx={styles.editButtonStyles} />}
    </Box>
  );
};

const LibrarySwiper: React.FC<LibrarySwiperProps> = ({ books, onEdit }) => {
  const {
    query, setQuery, filter, setFilter, filteredBooks, canShowAll, grid, toggleShowAll, resetFilters, countRef,
    openBook, handleOpenBook, handleCloseBook, setSwiper,
  } = useLibrarySwiper(books);

  return (
    <Box id={LIBRARY_SWIPER_CONSTANTS.SECTION_ID} sx={styles.containerStyles}>
      <Container maxWidth="lg">
        <Typography variant="h2" component="h2" sx={styles.titleStyles}>
          {t('sections.library.title')}
        </Typography>

        <Box sx={styles.filterBarStyles}>
          <TextField
            size="small"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            label={t('sections.library.searchLabel')}
            placeholder={t('sections.library.searchHint')}
            sx={styles.searchFieldStyles}
            slotProps={{
              inputLabel: { shrink: true },
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" />
                  </InputAdornment>
                ),
              },
            }}
          />
          <Box role="group" aria-label={t('sections.library.statusFilter')} sx={styles.chipsStyles}>
            {LIBRARY_FILTERS.map(({ value, labelKey }) => (
              <Chip
                key={value}
                label={t(labelKey)}
                clickable
                aria-pressed={filter === value}
                color={filter === value ? 'primary' : 'default'}
                variant={filter === value ? 'filled' : 'outlined'}
                onClick={() => setFilter(value)}
              />
            ))}
          </Box>
        </Box>

        <Box sx={styles.resultsBarStyles}>
          <Typography ref={countRef} role="status" tabIndex={-1} variant="body2" color="text.secondary">
            {t('sections.library.found', { count: filteredBooks.length })}
          </Typography>
          {canShowAll && (
            <Button size="small" aria-expanded={grid} onClick={toggleShowAll} sx={styles.textButtonStyles}>
              {t(grid ? 'sections.library.showCarousel' : 'sections.library.showAll')}
            </Button>
          )}
        </Box>

        {filteredBooks.length === 0 ? (
          <Box sx={styles.notFoundStyles}>
            <Typography color="text.secondary">{t('sections.library.notFound')}</Typography>
            {/* An empty library has nothing to reset. */}
            {books.length > 0 && (
              <Button onClick={resetFilters} sx={styles.textButtonStyles}>
                {t('sections.library.reset')}
              </Button>
            )}
          </Box>
        ) : grid ? (
          <Box component="ul" sx={styles.gridStyles}>
            {filteredBooks.map((book) => (
              <li key={book.id}>
                <BookCard book={book} onOpen={handleOpenBook} onEdit={onEdit} />
              </li>
            ))}
          </Box>
        ) : (
          <Box sx={styles.swiperContainerStyles}>
            <IconButton
              className={LIBRARY_SWIPER_CONSTANTS.PREV_CLASS}
              aria-label={t('sections.library.prev')}
              sx={styles.navButtonStyles}
            >
              <ChevronLeftIcon fontSize="large" />
            </IconButton>
            <Swiper
              // A new filter starts from the first book.
              key={`${filter}|${query}`}
              modules={[A11y, FreeMode, Keyboard, Navigation]}
              onSwiper={setSwiper}
              slidesPerView="auto"
              spaceBetween={LIBRARY_SWIPER_CONSTANTS.SPACE_BETWEEN.MOBILE}
              breakpoints={{
                [LIBRARY_SWIPER_CONSTANTS.DESKTOP_FROM]: { spaceBetween: LIBRARY_SWIPER_CONSTANTS.SPACE_BETWEEN.DESKTOP },
              }}
              freeMode={{ enabled: true, sticky: false }}
              // Page Up / Down keep scrolling the page or the open dialog.
              keyboard={{ enabled: true, pageUpDown: false }}
              // Brings a focused card into view. With the slides' visibility tracked, a visible one doesn't jump.
              watchSlidesProgress
              a11y={{
                prevSlideMessage: t('sections.library.prev'),
                nextSlideMessage: t('sections.library.next'),
                wrapperLiveRegion: false,
              }}
              navigation={{
                prevEl: `.${LIBRARY_SWIPER_CONSTANTS.PREV_CLASS}`,
                nextEl: `.${LIBRARY_SWIPER_CONSTANTS.NEXT_CLASS}`,
              }}
              style={styles.swiperStyles}
            >
              {filteredBooks.map((book) => (
                <SwiperSlide key={book.id}>
                  <BookCard book={book} onOpen={handleOpenBook} onEdit={onEdit} />
                </SwiperSlide>
              ))}
            </Swiper>
            <IconButton
              className={LIBRARY_SWIPER_CONSTANTS.NEXT_CLASS}
              aria-label={t('sections.library.next')}
              sx={styles.navButtonStyles}
            >
              <ChevronRightIcon fontSize="large" />
            </IconButton>
          </Box>
        )}
      </Container>

      <BookDetailsDialog book={openBook} onClose={handleCloseBook} />
    </Box>
  );
};

export default LibrarySwiper;
