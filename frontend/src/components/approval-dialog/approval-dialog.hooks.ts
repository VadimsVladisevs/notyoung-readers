import { useState, useCallback, useEffect } from 'react';
import { t } from '../../i18n';
import { ApiError } from '../../services/api';

/**
 * How a confirmed choice went, judged by the refreshed books: nothing was saved (`failed`), only the rating was
 * (`startFailed`), the refresh failed too (`unknown`), or someone else changed the books meanwhile (`changed`).
 */
export type ApprovalOutcome = 'done' | 'failed' | 'startFailed' | 'unknown' | 'changed';

const OUTCOME_ERRORS: Record<Exclude<ApprovalOutcome, 'done'>, string> = {
  failed: 'dialogs.approval.saveFailed',
  startFailed: 'dialogs.approval.startFailed',
  unknown: 'dialogs.approval.unknown',
  changed: 'dialogs.approval.changed',
};

/** The current book's rating as typed (comma or dot), or null unless it's within 1–10. */
export const parseRating = (value: string): number | null => {
  const rating = Number(value.replace(',', '.'));
  return value.trim() !== '' && rating >= 1 && rating <= 10 ? rating : null;
};

export const useApprovalDialog = (
  open: boolean,
  ratingRequired: boolean,
  onConfirm: (rating: number | null) => Promise<ApprovalOutcome>,
  onRecheck: () => Promise<ApprovalOutcome>
) => {
  const [rating, setRating] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<ApprovalOutcome | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setRating('');
    setError(null);
    setOutcome(null);
  }, [open]);

  const handleRatingChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(',', '.');
    // Allow empty, or valid decimal pattern (1-10, with up to 2 decimal places)
    if (value === '' || /^([1-9](\.\d{0,2})?|10(\.0{0,2})?)$/.test(value) || /^[1-9]?\.$/.test(value)) {
      setRating(e.target.value);
    }
  }, []);

  const run = useCallback(async (action: () => Promise<ApprovalOutcome>) => {
    setLoading(true);
    setError(null);

    try {
      const result = await action();
      setOutcome(result);
      if (result !== 'done') setError(t(OUTCOME_ERRORS[result]));
    } catch (err) {
      const sessionExpired = err instanceof ApiError && err.status === 401;
      setError(t(sessionExpired ? 'dialogs.approval.sessionExpired' : 'dialogs.approval.saveFailed'));
    } finally {
      setLoading(false);
    }
  }, []);

  const handleConfirm = useCallback(async () => {
    const ratingValue = parseRating(rating);
    if (ratingRequired && ratingValue === null) {
      setError(t('dialogs.approval.ratingRequired'));
      return;
    }

    await run(() => onConfirm(ratingValue));
  }, [rating, ratingRequired, onConfirm, run]);

  const handleRecheck = useCallback(() => run(onRecheck), [run, onRecheck]);

  const resetForm = useCallback(() => {
    setRating('');
    setError(null);
  }, []);

  return {
    rating,
    error,
    outcome,
    loading,
    handleRatingChange,
    handleConfirm,
    handleRecheck,
    resetForm,
  };
};
