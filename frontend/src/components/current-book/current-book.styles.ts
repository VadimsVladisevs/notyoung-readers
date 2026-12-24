import { SxProps, Theme } from '@mui/material';
import { CURRENT_BOOK_CONSTANTS } from './current-book.constants';

export const containerStyles: SxProps<Theme> = {
  py: { xs: 2, md: 4 },
  // Anchor scroll lands the heading below the fixed navbar (up to 93px tall on desktop).
  scrollMarginTop: '48px',
};

export const labelStyles: SxProps<Theme> = {
  color: 'text.secondary',
  fontWeight: 700,
  lineHeight: 1.5,
};

/** Phones: a thumbnail beside the title, the description below both. Desktop: the text left, the cover right. */
export const contentBoxStyles: SxProps<Theme> = {
  display: 'grid',
  gridTemplateColumns: { xs: 'auto minmax(0, 1fr)', md: 'minmax(0, 70ch) auto' },
  gridTemplateRows: { md: 'auto 1fr' },
  gridTemplateAreas: {
    xs: '"cover heading" "text text"',
    md: '"heading cover" "text cover"',
  },
  justifyContent: 'center',
  columnGap: { xs: 2, md: 6 },
  rowGap: 2,
};

export const headingContainerStyles: SxProps<Theme> = {
  gridArea: 'heading',
  minWidth: 0,
};

export const imageContainerStyles = (hasCover: boolean): SxProps<Theme> => ({
  gridArea: 'cover',
  width: hasCover ? CURRENT_BOOK_CONSTANTS.IMAGE_WIDTH : CURRENT_BOOK_CONSTANTS.PLACEHOLDER_WIDTH,
  aspectRatio: '2 / 3',
  alignSelf: 'start',
  overflow: 'hidden',
});

export const imageStyles: SxProps<Theme> = {
  width: '100%',
  height: '100%',
  objectFit: 'cover',
};

export const textContainerStyles: SxProps<Theme> = {
  gridArea: 'text',
  minWidth: 0,
};

export const bookTitleStyles: SxProps<Theme> = {
  m: 0,
  fontSize: { xs: '1.625rem', sm: '2.25rem', md: '3rem' },
  fontWeight: 700,
  lineHeight: 1.2,
  overflowWrap: 'anywhere',
  hyphens: 'auto',
};

export const authorStyles: SxProps<Theme> = {
  mt: 1,
  fontSize: { xs: '1rem', md: '1.25rem' },
};

export const bookDescriptionStyles: SxProps<Theme> = {
  textAlign: 'left',
  lineHeight: { xs: 1.7, md: '2rem' },
};

export const placeholderTitleStyles: SxProps<Theme> = {
  m: 0,
  fontSize: { xs: '1.5rem', md: '2.125rem' },
};

export const selectButtonStyles: SxProps<Theme> = {
  mt: 2,
  textTransform: 'none',
};

export const editButtonStyles: SxProps<Theme> = {
  ml: 1,
  verticalAlign: 'middle',
};
