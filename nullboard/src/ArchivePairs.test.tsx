import { fireEvent, render, screen, within } from '@testing-library/react';
import Game from './Game';
import { INITIAL_QUEUE, PAIR_LIMIT, processPair } from './ArchivePairs';
import { SAVE_KEY } from './gameSave';
import { sharedFixedChallenge } from './stampShare';

const route = [0, 1, 0, 1, 0, 2, 1, 0];
const panel = () => within(screen.getByRole('region', { name: '工单归档队伍' }));
const moves = () => panel().getAllByRole('button', { name: /^第 \d、/ });

test('the initial queue has no solution in seven moves and an eight-move solution', () => {
  // Breadth first search using an independent array operation.
  const seen = new Set([INITIAL_QUEUE]);
  let frontier = [INITIAL_QUEUE];
  for (let depth = 0; depth < PAIR_LIMIT; depth++) {
    expect(frontier).not.toContain('');
    const next: string[] = [];
    for (const queue of frontier) {
      for (let i = 0; i < queue.length - 1; i++) {
        const arr = queue.split('');
        if (arr[i] === arr[i + 1]) arr.splice(i, 2);
        else [arr[i], arr[i + 1]] = [arr[i + 1], arr[i]];
        const key = arr.join('');
        expect(processPair(queue, i)).toBe(key);
        if (!seen.has(key)) { seen.add(key); next.push(key); }
      }
    }
    frontier = next;
  }
  expect(frontier).toContain('');
  expect(route.reduce(processPair, INITIAL_QUEUE)).toBe('');
  expect(processPair(INITIAL_QUEUE, -1)).toBe(INITIAL_QUEUE);
  expect(processPair(INITIAL_QUEUE, 7)).toBe(INITIAL_QUEUE);
  expect(processPair(INITIAL_QUEUE, 1.5)).toBe(INITIAL_QUEUE);
});

test('adjacent exchange, cancellation, undo, win, receipt and exit preserve main board and save', () => {
  localStorage.removeItem(SAVE_KEY);
  render(<Game />);
  const main = screen.getAllByRole('button', { name: /^第\d行第\d列/ });
  fireEvent.click(main[0]);
  fireEvent.click(screen.getByRole('button', { name: '撤销' }));
  fireEvent.click(screen.getByRole('button', { name: '保存当前局' }));
  const saved = localStorage.getItem(SAVE_KEY);
  const before = main.map(cell => cell.getAttribute('aria-pressed'));
  fireEvent.click(screen.getByText('工单归档 · 相邻工单互相注销'));
  fireEvent.click(screen.getByRole('button', { name: '开始工单归档' }));
  expect(moves()[0]).toHaveFocus();
  fireEvent.click(moves()[0]);
  expect(panel().getByRole('status')).toHaveTextContent('剩 7 步 · 8 张');
  expect(moves()[1]).toHaveAccessibleName('第 2、3 张：注销 A 与 A');
  fireEvent.click(moves()[1]);
  expect(panel().getByRole('status')).toHaveTextContent('剩 6 步 · 6 张');
  expect(moves()).toHaveLength(5);
  expect(moves()[1]).toHaveFocus();
  fireEvent.click(panel().getByRole('button', { name: '撤销归档一步' }));
  expect(moves()).toHaveLength(7);
  expect(moves()[1]).toHaveFocus();
  fireEvent.click(panel().getByRole('button', { name: '重开归档' }));
  route.forEach(i => fireEvent.click(moves()[i]));
  expect(panel().getByRole('status')).toHaveTextContent('8 步归档清空');
  expect(panel().getByRole('status')).toHaveFocus();
  expect(panel().queryByRole('group', { name: '选择相邻的两张工单' })).not.toBeInTheDocument();
  fireEvent.click(screen.getByText('分享归档回执'));
  expect(screen.getByRole('textbox', { name: '同题链接（手动复制，不会自动发布）' })).toHaveValue('NullBoard · 工单归档\n我用 8 步注销了八张工单。轮到你下班！\nhttps://ishowshao.github.io/NullBoard/?challenge=pairs');
  fireEvent.click(panel().getByRole('button', { name: '撤销归档一步' }));
  expect(moves()[0]).toHaveFocus();
  fireEvent.click(moves()[0]);
  expect(panel().getByRole('status')).toHaveTextContent('8 步归档清空');
  fireEvent.click(panel().getByRole('button', { name: '退出归档' }));
  expect(screen.getByRole('button', { name: '开始工单归档' })).toHaveFocus();
  expect(main.map(cell => cell.getAttribute('aria-pressed'))).toEqual(before);
  expect(screen.getByRole('button', { name: '重做' })).toBeEnabled();
  expect(localStorage.getItem(SAVE_KEY)).toBe(saved);
  localStorage.removeItem(SAVE_KEY);
});

test('invitation is explicit; eight wasted swaps exhaust the budget; undo and restart work', () => {
  expect(sharedFixedChallenge('?challenge=pairs')).toBe('pairs');
  expect(sharedFixedChallenge('?challenge=pairs&challenge=ledger')).toBeUndefined();
  window.history.replaceState({}, '', '/NullBoard/?challenge=pairs');
  const { unmount } = render(<Game />);
  expect(screen.getByRole('heading', { name: '同题挑战 · 工单归档' })).toBeInTheDocument();
  expect(screen.queryByRole('region', { name: '工单归档队伍' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: '开始公章作废 →' })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: '开始工单归档' }));
  for (let i = 0; i < 8; i++) fireEvent.click(moves()[0]);
  expect(panel().getByRole('status')).toHaveTextContent('八步用完，还剩 8 张');
  expect(panel().getByRole('status')).toHaveFocus();
  moves().forEach(move => expect(move).toBeDisabled());
  fireEvent.click(panel().getByRole('button', { name: '撤销归档一步' }));
  expect(panel().getByRole('status')).toHaveTextContent('剩 1 步');
  expect(moves()[0]).toBeEnabled();
  fireEvent.click(panel().getByRole('button', { name: '重开归档' }));
  expect(panel().getByRole('status')).toHaveTextContent('剩 8 步 · 8 张');
  unmount();
  window.history.replaceState({}, '', '/NullBoard/?daily=2026-12-09&challenge=pairs');
  const {unmount: cleanup} = render(<Game />);
  expect(screen.getByRole('heading', { name: '同题挑战 · 2026-12-09' })).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: '同题挑战 · 工单归档' })).not.toBeInTheDocument();
  cleanup();
  window.history.replaceState({}, '', '/');
});
