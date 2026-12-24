import { useState, useCallback, useEffect, useRef } from 'react';
import { useBooksContext } from '../../context/books-context';
import { useAuthContext } from '../../context/auth-context';
import { Book, BookDto, CreateBookDto } from '../../types';
import * as api from '../../services/api';
import { CoverUploadError } from '../../utils/cover';
import { shrinkCover } from '../../utils/shrink-cover';
import { ApprovalOutcome } from '../approval-dialog';

const isSessionGone = (err: unknown) =>
  (err instanceof api.ApiError && err.status === 401) || (err instanceof CoverUploadError && err.sessionExpired);

/** Uploads the cover of a saved book. Any failure becomes `CoverUploadError`: the book itself is saved. */
const uploadCover = async (id: string, cover: File) => {
  try {
    await api.uploadCover(id, await shrinkCover(cover));
  } catch (err) {
    throw new CoverUploadError(isSessionGone(err));
  }
};

export const useHomePage = () => {
  const {
    allBooks,
    newBooks,
    currentBook,
    finishedBooks,
    loading,
    loaded,
    error,
    refreshBooks,
  } = useBooksContext();
  const { user, isAdmin, logout, sessionExpired } = useAuthContext();

  const [selectionDialogOpen, setSelectionDialogOpen] = useState(false);
  const [statisticsDialogOpen, setStatisticsDialogOpen] = useState(false);
  const [approvalDialogOpen, setApprovalDialogOpen] = useState(false);
  const [pendingNewBook, setPendingNewBook] = useState<Book | null>(null);
  /** The current book when `pendingNewBook` was chosen: the one the approval rates. */
  const [replacedBook, setReplacedBook] = useState<Book | null>(null);
  const [loginDialogOpen, setLoginDialogOpen] = useState(false);
  const [addBookDialogOpen, setAddBookDialogOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  /** The version `editingBook` is saved over; moves on when an edit is saved but its cover upload fails. */
  const editedVersion = useRef<string | undefined>(undefined);
  const [editMode, setEditMode] = useState(false);
  const [logoutFailed, setLogoutFailed] = useState(false);

  // Edit mode starts off after every login, including one after an expired session.
  useEffect(() => {
    if (!isAdmin) setEditMode(false);
  }, [isAdmin]);

  const handleToggleEditMode = useCallback(() => {
    setEditMode((prev) => !prev);
  }, []);

  const handleOpenSelectionDialog = useCallback(() => {
    setSelectionDialogOpen(true);
  }, []);

  const handleCloseSelectionDialog = useCallback(() => {
    setSelectionDialogOpen(false);
  }, []);

  // Always goes through the approval dialog (the rating for the current book).
  const handleSelectBook = useCallback(async (book: Book) => {
    setPendingNewBook(book);
    setReplacedBook(currentBook);
    setApprovalDialogOpen(true);
  }, [currentBook]);

  const handleCloseApprovalDialog = useCallback(() => {
    setApprovalDialogOpen(false);
    setPendingNewBook(null);
  }, []);

  const finishApproval = useCallback((): ApprovalOutcome => {
    setApprovalDialogOpen(false);
    setSelectionDialogOpen(false);
    setPendingNewBook(null);
    return 'done';
  }, []);

  // After a failed finish or start: the refreshed books show how far it got.
  const settleApproval = useCallback((books: Book[] | null): ApprovalOutcome => {
    if (!books) return 'unknown';
    const inProgress = books.find((book) => book.status === 'progress');
    const statusOf = (book: Book | null) => books.find((b) => b.id === book?.id)?.status;

    if (statusOf(pendingNewBook) === 'progress') return finishApproval();
    if (statusOf(pendingNewBook) === 'new') {
      if (inProgress?.id === replacedBook?.id) return 'failed';
      if (!inProgress && statusOf(replacedBook) === 'finished') return 'startFailed';
    }
    // The choice was made from outdated data: it has to be made again.
    setSelectionDialogOpen(false);
    return 'changed';
  }, [pendingNewBook, replacedBook, finishApproval]);

  const handleApprovalConfirm = useCallback(async (rating: number | null): Promise<ApprovalOutcome> => {
    if (!pendingNewBook) return 'done';

    try {
      if (currentBook && rating !== null) {
        await api.finishBook(currentBook.id, rating);
      }
      await api.startBook(pendingNewBook.id);
    } catch (err) {
      if (err instanceof api.ApiError && err.status === 401) {
        sessionExpired();
        await refreshBooks();
        throw err;
      }
      return settleApproval(await refreshBooks());
    }
    await refreshBooks();
    return finishApproval();
  }, [currentBook, pendingNewBook, refreshBooks, sessionExpired, settleApproval, finishApproval]);

  const handleApprovalRecheck = useCallback(
    async () => settleApproval(await refreshBooks()),
    [refreshBooks, settleApproval]
  );

  const handleOpenStatistics = useCallback(() => {
    setStatisticsDialogOpen(true);
  }, []);

  const handleCloseStatistics = useCallback(() => {
    setStatisticsDialogOpen(false);
  }, []);

  const handleOpenLoginDialog = useCallback(() => {
    setLoginDialogOpen(true);
  }, []);

  const handleCloseLoginDialog = useCallback(() => {
    setLoginDialogOpen(false);
  }, []);

  const handleOpenAddBookDialog = useCallback(() => {
    setAddBookDialogOpen(true);
  }, []);

  const handleCloseAddBookDialog = useCallback(() => {
    setAddBookDialogOpen(false);
  }, []);

  const handleAddBook = useCallback(async (book: CreateBookDto, cover: File | null) => {
    try {
      const added = await api.addBook(book);
      if (cover) {
        await uploadCover(added.id, cover);
      }
    } catch (err) {
      if (isSessionGone(err)) {
        sessionExpired();
      }
      if (err instanceof CoverUploadError) {
        // The book was added; show it
        await refreshBooks();
      }
      throw err;
    }
    await refreshBooks();
    setAddBookDialogOpen(false);
  }, [refreshBooks, sessionExpired]);

  const handleOpenEditBook = useCallback((book: Book) => {
    editedVersion.current = book.updatedAt;
    setEditingBook(book);
  }, []);

  const handleCloseEditBook = useCallback(() => {
    setEditingBook(null);
  }, []);

  // Runs an edit or delete of the open book, then refreshes and closes; a 401 logs the user out.
  const writeEditingBook = useCallback(async (write: (id: string) => Promise<unknown>) => {
    if (!editingBook) return;
    try {
      await write(editingBook.id);
    } catch (err) {
      if (isSessionGone(err)) {
        sessionExpired();
      }
      if (err instanceof CoverUploadError || (err instanceof api.ApiError && err.status === 412)) {
        // The edit was saved, or someone else changed the book; show the current books
        await refreshBooks();
      }
      throw err;
    }
    await refreshBooks();
    setEditingBook(null);
  }, [editingBook, refreshBooks, sessionExpired]);

  const handleEditBook = useCallback(
    (book: BookDto, cover: File | null) => writeEditingBook(async (id) => {
      const saved = await api.editBook(id, { ...book, updatedAt: editedVersion.current });
      editedVersion.current = saved.updatedAt;
      if (cover) {
        await uploadCover(id, cover);
      }
    }),
    [writeEditingBook]
  );

  const handleDeleteBook = useCallback(
    () => writeEditingBook((id) => api.deleteBook(id)),
    [writeEditingBook]
  );

  // Distinct tags (club members) for the add-book and edit-book suggestions.
  const tags = [...new Set(allBooks.map((book) => book.tag).filter(Boolean))].sort((a, b) => a.localeCompare(b));

  const handleLogout = useCallback(async () => {
    setSelectionDialogOpen(false);
    setAddBookDialogOpen(false);
    setEditingBook(null);
    try {
      await logout();
      setLogoutFailed(false);
    } catch {
      setLogoutFailed(true);
    }
  }, [logout]);

  return {
    allBooks,
    newBooks,
    currentBook,
    finishedBooks,
    loading,
    loaded,
    loadFailed: error !== null,
    refreshBooks,
    username: user?.username ?? null,
    isAdmin,
    /** Not with missing or stale books: the approval would rate the wrong current book. */
    canSelectBook: isAdmin && loaded && error === null,
    /** The pencils and «Добавить книгу» show: the admin turned edit mode on. */
    editing: isAdmin && editMode,
    editMode,
    handleToggleEditMode,
    selectionDialogOpen,
    statisticsDialogOpen,
    approvalDialogOpen,
    pendingNewBook,
    handleOpenSelectionDialog,
    handleCloseSelectionDialog,
    handleSelectBook,
    handleCloseApprovalDialog,
    handleApprovalConfirm,
    handleApprovalRecheck,
    handleOpenStatistics,
    handleCloseStatistics,
    loginDialogOpen,
    handleOpenLoginDialog,
    handleCloseLoginDialog,
    addBookDialogOpen,
    handleOpenAddBookDialog,
    handleCloseAddBookDialog,
    handleAddBook,
    editingBook,
    handleOpenEditBook,
    handleCloseEditBook,
    handleEditBook,
    handleDeleteBook,
    tags,
    handleLogout,
    /** The session may still be alive on the server. */
    logoutFailed: logoutFailed && user !== null,
  };
};
