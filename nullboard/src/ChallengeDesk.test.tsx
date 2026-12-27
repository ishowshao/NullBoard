/* eslint-disable testing-library/no-node-access -- Verify the actual disclosure IDs, nesting, and native focus targets. */
import { fireEvent, render, screen, within } from '@testing-library/react';
import Game from './Game';
import { challenges } from './ChallengeDesk';
import { SAVE_KEY } from './gameSave';

function desk() {
  fireEvent.click(screen.getByText('番外调度台 · 八种玩法'));

}

test('all eight shortcuts reveal their existing rules, including nested queue without starting a game', () => {
  render(<Game />);
  desk();
  for (const challenge of challenges) {
    fireEvent.click(within(screen.getByRole('group', {name: '八种番外玩法'})).getByRole('button', { name: new RegExp(challenge.name) }));
    const panel = document.getElementById('challenge-' + challenge.id) as HTMLDetailsElement;
    expect(panel.open).toBe(true);
    expect(panel.querySelector(':scope > summary')).toHaveFocus();
    expect(panel.querySelector('.task-grid button, .archive-pairs-actions button')).not.toBeInTheDocument();
  }
  expect(document.getElementById('challenge-ticket')).toHaveAttribute('open');
  expect(document.getElementById('challenge-queue')).toHaveAttribute('open');
});

test('the draw does not repeat within eight draws or start any puzzle; jumping preserves independent and primary games', () => {
  localStorage.removeItem(SAVE_KEY);
  const random = jest.spyOn(Math, 'random').mockReturnValue(0);
  try {
    render(<Game />);
    const main = screen.getAllByRole('button', { name: /^第\d行第\d列/ });
    fireEvent.click(main[0]);
    fireEvent.click(screen.getByRole('button', { name: '保存当前局' }));
    const saved = localStorage.getItem(SAVE_KEY);
    const before = main.map(cell => cell.getAttribute('aria-pressed'));
    desk();
    const options = new Set<string>();
    for (let i = 0; i < challenges.length; i++) {
      fireEvent.click(screen.getByRole('button', { name: '抽一份番外' }));
      options.add(screen.getByText(/^派到：/).textContent ?? '');
    }
    expect(options.size).toBe(challenges.length);
    const last = screen.getByText(/^派到：/).textContent;
    expect(last).toContain('工单归档');
    fireEvent.click(screen.getByRole('button', { name: '查看抽中玩法 →' }));
    expect(screen.queryByRole('region', { name: '工单归档队伍' })).not.toBeInTheDocument();
    fireEvent.click(within(screen.getByRole('group', {name: '八种番外玩法'})).getByRole('button', {name: /双账核对/}));
    fireEvent.click(screen.getByRole('button', { name: '开始双账核对' }));
    const panel = within(screen.getByRole('region', { name: '双账核对棋盘' }));
    fireEvent.click(panel.getAllByRole('button', { name: /^核对第/ })[0]);
    const local = panel.getByRole('status').textContent;
    fireEvent.click(screen.getByRole('button', { name: '抽一份番外' }));
    expect(screen.getByText(/^派到：/).textContent).not.toBe(last);
    fireEvent.click(screen.getByRole('button', { name: '查看抽中玩法 →' }));
    fireEvent.click(within(screen.getByRole('group', {name: '八种番外玩法'})).getByRole('button', {name: /双账核对/}));
    expect(panel.getByRole('status').textContent).toBe(local);
    expect(main.map(cell => cell.getAttribute('aria-pressed'))).toEqual(before);
    expect(localStorage.getItem(SAVE_KEY)).toBe(saved);
    fireEvent.click(screen.getByRole('button', { name: '返回番外调度台 ↑' }));
    expect(screen.getByText('番外调度台 · 八种玩法')).toHaveFocus();
  } finally {
    random.mockRestore();
    localStorage.removeItem(SAVE_KEY);
  }
});

test('a shortcut to an invited puzzle focuses its unique invitation heading without resetting it', () => {
  window.history.replaceState({}, '', '/NullBoard/?challenge=queue');
  try {
    render(<Game />);
    desk();
    fireEvent.click(within(screen.getByRole('group', {name: '八种番外玩法'})).getByRole('button', {name: /待办熔断/}));
    const heading = screen.getByRole('heading', { name: '同题挑战 · 待办熔断' });
    expect(heading).toHaveFocus();
    expect(document.querySelectorAll('#challenge-queue')).toHaveLength(1);
    expect(document.querySelector('#challenge-queue .task-grid')).not.toBeInTheDocument();
  } finally {
    window.history.replaceState({}, '', '/');
  }
});
