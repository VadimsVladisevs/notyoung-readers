import { SxProps, Theme } from '@mui/material';

export const mainContainerStyles: SxProps<Theme> = {
  display: 'flex',
  flexDirection: 'column',
  minHeight: '100vh',
};

export const contentBoxStyles: SxProps<Theme> = {
  flexGrow: 1,
  // Clears the fixed navbar above the first section.
  pt: { xs: 8, md: 10 },
};

/** Stays in view below the fixed navbar: a refresh can fail while the reader is far down the page. */
export const alertsStyles: SxProps<Theme> = {
  position: 'sticky',
  top: { xs: 64, md: 96 },
  zIndex: (theme) => theme.zIndex.appBar - 1,
  mx: 'auto',
  width: 'calc(100% - 32px)',
  maxWidth: 720,
};

export const alertStyles: SxProps<Theme> = {
  mt: 2,
  boxShadow: 2,
};

export const dividerStyles: SxProps<Theme> = {
  my: { xs: '1.5rem', md: '2rem' },
  mx: 'auto',
  width: '80%',
  maxWidth: '1200px',
};

export const backdropStyles: SxProps<Theme> = {
  color: '#fff',
  zIndex: (theme) => theme.zIndex.drawer + 1,
};
