import { fireEvent, render, screen, within } from '@testing-library/react';
import Game from './Game';
import { toggleCopyAll } from './game';
import { SAVE_KEY } from './gameSave';
import { QUEUE_BOARD } from './QueueLimit';

function solve(cap: number) {
  const key = (board: boolean[]) => board.reduce((mask, on, i) => on ? mask | (1 << i) : mask, 0);
  const q = [{ board: QUEUE_BOARD, path: [] as number[] }];
  const seen = new Set([key(QUEUE_BOARD)]);
  for (let pos = 0; pos < q.length; pos++) {
    const { board, path } = q[pos];
    if (!board.some(Boolean)) return path;
    for (let i = 0; i < board.length; i++) {
      const next = toggleCopyAll(board, i);
      const id = key(next);
      if (seen.has(id) || next.filter(Boolean).length > cap) continue;
      seen.add(id);
      q.push({ board: next, path: [...path, i] });
    }
  }
  return null;
}

test('queue-cap fixture offers a real peak-versus-speed tradeoff', () => {
  expect(solve(16)).toHaveLength(6);
  expect(solve(8)).toHaveLength(6);
  expect(solve(7)).toHaveLength(8);
  expect(solve(6)).toBeNull();
});

test('queue limit refuses over-cap presses, allows both routes, and preserves the main save and redo', () => {
  localStorage.removeItem(SAVE_KEY);
  render(<Game />);
  const main = screen.getAllByRole('button', { name: /^第\d行第\d列/ });
  fireEvent.click(main[0]);
  fireEvent.click(screen.getByRole('button', { name: '撤销' }));
  fireEvent.click(screen.getByRole('button', { name: '保存当前局' }));
  const saved = localStorage.getItem(SAVE_KEY);
  const before = main.map(cell => cell.getAttribute('aria-pressed'));
  fireEvent.click(screen.getByText('最后一张工单 · 七步下班'));
  fireEvent.click(screen.getByText('待办熔断 · 同题双挑战'));
  fireEvent.click(screen.getByRole('button', { name: '挑战待办上限' }));
  const panel = within(screen.getByRole('region', { name: '待办熔断棋盘' }));
  const cells = panel.getAllByRole('button', { name: /^熔断第/ });
  const expectStart = () => expect(cells.map(cell => cell.getAttribute('aria-pressed') === 'true')).toEqual(QUEUE_BOARD);
  const status = () => panel.getByRole('status');
  expect(cells[0]).toHaveFocus();
  const blocked = QUEUE_BOARD.findIndex((_, i) => toggleCopyAll(QUEUE_BOARD, i).filter(Boolean).length > 7);
  fireEvent.click(cells[blocked]);
  expectStart();
  expect(status()).toHaveTextContent('已用 0 步');
  expect(status()).toHaveTextContent('不计步');
  expect(panel.getByRole('button', { name: '撤销熔断一步' })).toBeDisabled();
  const capped = solve(7)!;
  fireEvent.click(cells[capped[0]]);
  expect(status()).toHaveTextContent('已用 1 步');
  fireEvent.click(panel.getByRole('button', { name: '撤销熔断一步' }));
  expectStart();
  capped.forEach(i => fireEvent.click(cells[i]));
  expect(status()).toHaveTextContent('用了 8 步，峰值 7 项');
  expect(status()).toHaveFocus();
  fireEvent.click(panel.getByRole('button', { name: '换目标：最快清空' }));
  expectStart();
  solve(8)!.forEach(i => fireEvent.click(cells[i]));
  expect(status()).toHaveTextContent('用了 6 步，峰值 8 项');
  fireEvent.click(panel.getByRole('button', { name: '重开熔断' }));
  expectStart();
  fireEvent.click(panel.getByRole('button', { name: '退出熔断' }));
  expect(screen.getByRole('button', { name: '挑战最快清空' })).toHaveFocus();
  expect(main.map(cell => cell.getAttribute('aria-pressed'))).toEqual(before);
  expect(screen.getByRole('button', { name: '重做' })).toBeEnabled();
  expect(localStorage.getItem(SAVE_KEY)).toBe(saved);
  localStorage.removeItem(SAVE_KEY);
});
