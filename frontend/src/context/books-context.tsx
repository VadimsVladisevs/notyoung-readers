import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { Book } from '../types';
import * as api from '../services/api';

interface BooksContextType {
  allBooks: Book[];
  newBooks: Book[];
  currentBook: Book | null;
  finishedBooks: Book[];
  loading: boolean;
  /** The books have loaded at least once; before that the empty lists mean nothing. */
  loaded: boolean;
  /** The last load failed; stays set until one succeeds. After a first success the books may be stale. */
  error: string | null;
  /** Resolves to the fresh books, or `null` when loading them failed. */
  refreshBooks: () => Promise<Book[] | null>;
}

const BooksContext = createContext<BooksContextType | undefined>(undefined);

interface BooksProviderProps {
  children: ReactNode;
}

export const BooksProvider: React.FC<BooksProviderProps> = ({ children }) => {
  const [allBooks, setAllBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshBooks = useCallback(async () => {
    try {
      setLoading(true);
      const books = await api.getBooks();
      const sortedBooks = books.sort((a, b) => (b.rating || 0) - (a.rating || 0));
      setAllBooks(sortedBooks);
      setLoaded(true);
      setError(null);
      return sortedBooks;
    } catch (err) {
      setError('Failed to fetch books');
      console.error('Error fetching books:', err);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshBooks();
  }, [refreshBooks]);

  const newBooks = allBooks.filter(book => book.status === 'new');
  const currentBook = allBooks.find(book => book.status === 'progress') || null;
  const finishedBooks = allBooks.filter(book => book.status === 'finished');

  const value: BooksContextType = {
    allBooks,
    newBooks,
    currentBook,
    finishedBooks,
    loading,
    loaded,
    error,
    refreshBooks,
  };

  return (
    <BooksContext.Provider value={value}>
      {children}
    </BooksContext.Provider>
  );
};

export const useBooksContext = (): BooksContextType => {
  const context = useContext(BooksContext);
  if (context === undefined) {
    throw new Error('useBooksContext must be used within a BooksProvider');
  }
  return context;
};

export default BooksContext;
