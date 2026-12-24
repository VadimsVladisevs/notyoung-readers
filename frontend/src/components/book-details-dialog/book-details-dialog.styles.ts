import { SxProps, Theme } from '@mui/material';

export const dialogTitleStyles: SxProps<Theme> = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'flex-start',
  gap: 1,
  overflowWrap: 'anywhere',
};

export const headerStyles: SxProps<Theme> = {
  display: 'flex',
  gap: 2,
  mb: 2,
};

export const coverStyles: SxProps<Theme> = {
  width: { xs: 110, sm: 160 },
  aspectRatio: '2 / 3',
  objectFit: 'cover',
  borderRadius: 1,
  flexShrink: 0,
};

export const factsStyles: SxProps<Theme> = {
  m: 0,
  minWidth: 0,
  overflowWrap: 'anywhere',
  '& dt': { color: 'text.secondary', fontSize: '0.875rem' },
  '& dd': { m: 0, mb: 1.5 },
};

export const descriptionStyles: SxProps<Theme> = {
  lineHeight: 1.7,
  overflowWrap: 'anywhere',
};
