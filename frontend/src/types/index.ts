export type BookStatus = 'new' | 'progress' | 'finished';

export interface Book {
  id: string;
  createdAt: string;
  updatedAt: string;
  title: string;
  author: string;
  /** `images/<file>`, also the cover's URL. Missing on books without a cover. */
  image?: string;
  status: BookStatus;
  tag: string;
  wiki: string;
  rating?: number;
}

export interface Statistics {
  statistics: Record<string, number>;
}

export interface CreateBookDto {
  title: string;
  author: string;
  tag: string;
  wiki: string;
}

/** Full edit of a book; the cover is uploaded separately (`uploadCover`). */
export interface BookDto {
  title: string;
  author: string;
  tag: string;
  wiki: string;
  status: BookStatus;
  /** Required for `finished`; left out for any other status. */
  rating?: number;
  /** The version being edited (`Book.updatedAt`); the backend answers 412 if the book has changed since. */
  updatedAt?: string;
}

export interface FinishBookDto {
  rating: number;
}

export interface TagStatistics {
  tag: string;
  count: number;
  totalRating: number;
  /** `null` when none of the books has a rating. */
  averageRating: number | null;
  books: {
    author: string;
    title: string;
    rating?: number;
  }[];
}

/** The logged-in user from `/api/auth/me` and `/api/auth/login`. */
export interface CurrentUser {
  username: string;
  roles: string[];
}
