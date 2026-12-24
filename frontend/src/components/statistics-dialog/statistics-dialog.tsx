import React, { lazy, Suspense } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { Book } from '../../types';
import { t } from '../../i18n';
import { useFullScreenDialog } from '../../utils/use-full-screen-dialog';
import { tagLabel, useStatisticsDialog } from './statistics-dialog.hooks';
import * as styles from './statistics-dialog.styles';

// Loads on the first open; the dialog and the table don't wait for it.
const StatisticsChart = lazy(() => import('./statistics-chart'));

export interface StatisticsDialogProps {
  open: boolean;
  onClose: () => void;
  books: Book[];
}

const StatisticsDialog: React.FC<StatisticsDialogProps> = ({
  open,
  onClose,
  books,
}) => {
  const fullScreen = useFullScreenDialog();
  const { sortedStatistics, chartData, chartOptions, toggleMode, modeButtonText } = useStatisticsDialog(books);

  return (
    <Dialog fullScreen={fullScreen} open={open} onClose={onClose} maxWidth="lg" fullWidth>
      <DialogTitle sx={styles.dialogTitleStyles}>
        <Button onClick={toggleMode} sx={styles.modeButtonStyles}>
          {modeButtonText}
        </Button>
        <Box sx={styles.titleTextStyles}>{t('dialogs.statistics.title')}</Box>
        <Button onClick={onClose} aria-label={t('dialogs.statistics.closeButton')} sx={styles.closeButtonStyles}>
          ✕
        </Button>
      </DialogTitle>
      <DialogContent sx={styles.dialogContentStyles}>
        {chartData && chartOptions && (
          <Box sx={styles.chartContainerStyles}>
            <Suspense
              fallback={<Typography role="status" sx={styles.loadingStyles}>{t('dialogs.statistics.loading')}</Typography>}
            >
              <StatisticsChart data={chartData} options={chartOptions} />
            </Suspense>
          </Box>
        )}
        <Typography variant="body2" color="text.secondary" sx={styles.explanationStyles}>
          {t('dialogs.statistics.explanation')}
        </Typography>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>{t('dialogs.addBook.tagLabel')}</TableCell>
              <TableCell align="right">{t('dialogs.statistics.modeCount')}</TableCell>
              <TableCell align="right">{t('dialogs.statistics.averageRating')}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {sortedStatistics.map(({ tag, count, averageRating }) => (
              <TableRow key={tag}>
                <TableCell component="th" scope="row">{tagLabel(tag)}</TableCell>
                <TableCell align="right">{count}</TableCell>
                <TableCell align="right">
                  {averageRating === null ? t('dialogs.statistics.noRatings') : averageRating.toFixed(2)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DialogContent>
      <DialogActions sx={styles.dialogActionsStyles}>
        <Button onClick={onClose} sx={styles.closeTextButtonStyles}>
          {t('dialogs.statistics.closeButton')}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default StatisticsDialog;
