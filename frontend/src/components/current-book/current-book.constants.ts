export const CURRENT_BOOK_CONSTANTS = {
  SECTION_ID: 'in-progress',
  /** Height follows from the 2:3 cover ratio. */
  IMAGE_WIDTH: { xs: 96, sm: 140, md: 250 },
  /** The placeholder says nothing, so it takes less room. */
  PLACEHOLDER_WIDTH: { xs: 72, sm: 100, md: 150 },
  /** Description lines shown before «Читать дальше». */
  DESCRIPTION_LINES: { xs: 4, md: 8 },
} as const;
