import { SxProps, Theme } from '@mui/material';

/** One number, or one per breakpoint. */
export type ExpandableTextLines = number | { xs: number; md: number };

export const clampStyles = (lines: ExpandableTextLines): SxProps<Theme> => ({
  display: '-webkit-box',
  WebkitLineClamp: lines,
  WebkitBoxOrient: 'vertical',
  overflow: 'hidden',
});

export const toggleButtonStyles: SxProps<Theme> = {
  px: 0,
  textTransform: 'none',
  fontWeight: 700,
};
