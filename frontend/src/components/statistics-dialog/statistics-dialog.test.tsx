import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import StatisticsDialog from './statistics-dialog';
import { allBooks, newAnna } from '../../test/books';

// jsdom has no canvas: show the chart's labels and values as text instead.
vi.mock('react-chartjs-2', () => ({
  Bar: ({ data }: { data: { labels: string[]; datasets: { data: number[] }[] } }) => (
    <output data-testid="chart">
      {data.labels.map((label, i) => `${label}=${data.datasets[0].data[i]}`).join(';')}
    </output>
  ),
}));

describe('StatisticsDialog', () => {
  it('shows read-book counts per tag, then average ratings after the toggle', async () => {
    const user = userEvent.setup();
    render(<StatisticsDialog open onClose={() => {}} books={allBooks} />);

    expect(screen.getByText('Загружаем статистику…')).toBeInTheDocument();
    // Only progress + finished books count: Борис has the current book and one finished.
    expect(await screen.findByTestId('chart')).toHaveTextContent('Борис=2;Анна=1');

    await user.click(screen.getByRole('button', { name: 'Количество' }));

    expect(screen.getByRole('button', { name: 'Рейтинг' })).toBeInTheDocument();
    expect(screen.getByTestId('chart')).toHaveTextContent('Борис=9;Анна=7.5');
  });

  it('gives the same numbers in a table, including a participant without ratings', async () => {
    const user = userEvent.setup();
    const books = [...allBooks, { ...newAnna, id: 'v1', tag: 'вера', status: 'progress' as const }];
    render(<StatisticsDialog open onClose={() => {}} books={books} />);
    const rows = () => within(screen.getByRole('table')).getAllByRole('row').slice(1).map((row) =>
      [...row.children].map((cell) => cell.textContent));

    expect(rows()).toEqual([['Борис', '2', '9.00'], ['Анна', '1', '7.50'], ['Вера', '1', 'нет оценок']]);

    await user.click(screen.getByRole('button', { name: 'Количество' }));

    expect(await screen.findByTestId('chart')).toHaveTextContent('Борис=9;Анна=7.5');
    expect(rows()[2]).toEqual(['Вера', '1', 'нет оценок']);
  });
});
