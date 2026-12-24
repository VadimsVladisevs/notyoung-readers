import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Swiper as SwiperClass } from 'swiper';
import { Book, BookStatus } from '../../types';
import { LIBRARY_SWIPER_CONSTANTS } from './library-swiper.constants';

export type LibraryFilter = 'all' | BookStatus;

/** Lower case, «ё» as «е», so «ежик» finds «Ёжик». */
const normalize = (text: string) => text.toLowerCase().replace(/ё/g, 'е');

/** The library's search and status filter with the books that match both, the grid switch and the opened book. */
export const useLibrarySwiper = (books: Book[]) => {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<LibraryFilter>('all');
  const [showAll, setShowAll] = useState(false);
  const [openBook, setOpenBook] = useState<Book | null>(null);
  const [swiper, setSwiper] = useState<SwiperClass | null>(null);
  const countRef = useRef<HTMLElement>(null);

  const filteredBooks = useMemo(() => {
    const words = normalize(query.trim());
    return books.filter((book) =>
      (filter === 'all' || book.status === filter)
      && (!words || [book.title, book.author, book.tag].some((field) => normalize(field ?? '').includes(words))));
  }, [books, query, filter]);

  // Swiper listens on the whole document: arrow keys in the details would move the carousel behind them.
  useEffect(() => {
    if (!swiper || swiper.destroyed) return;
    if (openBook) swiper.keyboard.disable();
    else swiper.keyboard.enable();
  }, [swiper, openBook]);

  const resetFilters = useCallback(() => {
    setQuery('');
    setFilter('all');
    // The reset button disappears; don't lose the keyboard focus with it.
    countRef.current?.focus();
  }, []);

  const handleOpenBook = useCallback((book: Book, button: HTMLElement) => {
    // Safari doesn't focus a clicked button, and the dialog returns the focus to what had it.
    button.focus({ preventScroll: true });
    setOpenBook(book);
  }, []);

  const canShowAll = filteredBooks.length > LIBRARY_SWIPER_CONSTANTS.SHOW_ALL_FROM;

  return {
    query,
    setQuery,
    filter,
    setFilter,
    filteredBooks,
    canShowAll,
    grid: showAll && canShowAll,
    toggleShowAll: () => setShowAll((prev) => !prev),
    resetFilters,
    countRef,
    openBook,
    handleOpenBook,
    handleCloseBook: () => setOpenBook(null),
    setSwiper,
  };
};
