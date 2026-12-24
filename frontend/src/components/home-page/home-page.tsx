import React from 'react';
import { Alert, Box, Button, Divider, CircularProgress, Backdrop } from '@mui/material';
import { t } from '../../i18n';
import MenuAppBar from '../menu-app-bar';
import LibrarySwiper from '../library-swiper';
import CurrentBook from '../current-book';
import FinishedBooks from '../finished-books';
import BookSelectionDialog from '../book-selection-dialog';
import ApprovalDialog from '../approval-dialog';
import LoginDialog from '../login-dialog';
import AddBookDialog from '../add-book-dialog';
import EditBookDialog from '../edit-book-dialog';
import StatisticsDialog from '../statistics-dialog';
import Footer from '../footer';
import BackToTop from '../back-to-top';
import { useHomePage } from './home-page.hooks';
import * as styles from './home-page.styles';

const HomePage: React.FC = () => {
  const {
    allBooks,
    newBooks,
    currentBook,
    finishedBooks,
    loading,
    loaded,
    loadFailed,
    refreshBooks,
    username,
    isAdmin,
    canSelectBook,
    editing,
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
    logoutFailed,
  } = useHomePage();

  return (
    <Box sx={styles.mainContainerStyles}>
      <Backdrop
        sx={styles.backdropStyles}
        open={loading}
      >
        <CircularProgress color="inherit" />
      </Backdrop>
      <MenuAppBar 
        onOpenBookSelection={canSelectBook ? handleOpenSelectionDialog : undefined}
        onOpenAddBook={editing ? handleOpenAddBookDialog : undefined}
        onOpenStatistics={loaded ? handleOpenStatistics : undefined}
        username={username}
        editMode={editMode}
        onToggleEditMode={isAdmin ? handleToggleEditMode : undefined}
        onLogin={handleOpenLoginDialog}
        onLogout={handleLogout}
      />
      
      <Box sx={styles.contentBoxStyles}>
        <Box sx={styles.alertsStyles}>
          {logoutFailed && (
            <Alert
              severity="error"
              sx={styles.alertStyles}
              action={
                <Button color="inherit" size="small" onClick={handleLogout}>
                  {t('sections.logout.retry')}
                </Button>
              }
            >
              {t('sections.logout.failed')}
            </Alert>
          )}
          {loadFailed && (
            <Alert
              severity={loaded ? 'warning' : 'error'}
              sx={styles.alertStyles}
              action={
                <Button color="inherit" size="small" onClick={refreshBooks} disabled={loading}>
                  {t('sections.load.retry')}
                </Button>
              }
            >
              {t(loaded ? 'sections.load.stale' : 'sections.load.failed')}
            </Alert>
          )}
        </Box>

        {loaded && (
          <>
            <CurrentBook
              book={currentBook}
              onSelectClick={canSelectBook ? handleOpenSelectionDialog : undefined}
              onEdit={editing ? handleOpenEditBook : undefined}
            />

            <Divider sx={styles.dividerStyles} />

            <LibrarySwiper books={allBooks} onEdit={editing ? handleOpenEditBook : undefined} />

            <Divider sx={styles.dividerStyles} />

            <FinishedBooks books={finishedBooks} onEdit={editing ? handleOpenEditBook : undefined} />
          </>
        )}
      </Box>

      <Footer />

      <BackToTop />

      <BookSelectionDialog
        open={selectionDialogOpen}
        onClose={handleCloseSelectionDialog}
        books={newBooks}
        onSelectBook={handleSelectBook}
      />

      <StatisticsDialog
        open={statisticsDialogOpen}
        onClose={handleCloseStatistics}
        books={allBooks}
      />

      <ApprovalDialog
        open={approvalDialogOpen}
        onClose={handleCloseApprovalDialog}
        onConfirm={handleApprovalConfirm}
        onRecheck={handleApprovalRecheck}
        currentBook={currentBook}
        newBook={pendingNewBook}
      />

      <LoginDialog
        open={loginDialogOpen}
        onClose={handleCloseLoginDialog}
      />

      <AddBookDialog
        open={addBookDialogOpen}
        onClose={handleCloseAddBookDialog}
        onSubmit={handleAddBook}
        tags={tags}
      />

      <EditBookDialog
        book={editingBook}
        onClose={handleCloseEditBook}
        onSubmit={handleEditBook}
        onDelete={handleDeleteBook}
        tags={tags}
      />
    </Box>
  );
};

export default HomePage;
