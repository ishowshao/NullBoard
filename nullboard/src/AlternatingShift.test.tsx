import { fireEvent, render, screen, within } from '@testing-library/react';
import Game from './Game';
import { ALTERNATING_BOARD } from './AlternatingShift';
import { departmentOf } from './DepartmentShift';
import { solveCopyAll, toggleCopyAll } from './game';
import { SAVE_KEY } from './gameSave';
import { sharedFixedChallenge } from './stampShare';

const solution = solveCopyAll(ALTERNATING_BOARD)!;
const route = [0, 2, 4, 7, 8, 3, 12, 3];
const getPanel = () => within(screen.getByRole('region', { name: '轮流签字棋盘' }));
const getCells = () => getPanel().getAllByRole('button', { name: /^签字第/ });

test('unique parity solution requires four A signatures and two B, hence at least eight alternating moves', () => {
  expect(ALTERNATING_BOARD.filter(Boolean)).toHaveLength(6);
  expect(solution).toHaveLength(6);
  expect(solution.filter(i => departmentOf(i) === 'A')).toHaveLength(4);
  expect(solution.filter(i => departmentOf(i) === 'B')).toHaveLength(2);
  // Four A moves are mandatory, but seven alternating moves supply only three B moves (odd, not even).
  expect(route.every((i, n) => departmentOf(i) === (n % 2 ? 'B' : 'A'))).toBe(true);
  expect(route.reduce(toggleCopyAll, ALTERNATING_BOARD).some(Boolean)).toBe(false);
  for (let length = 1; length < route.length; length++) {
    expect(route.slice(0, length).reduce(toggleCopyAll, ALTERNATING_BOARD).some(Boolean)).toBe(true);
  }
});

test('turns, refusal, undo, win and exit preserve the original game and stored snapshot', () => {
  localStorage.removeItem(SAVE_KEY);
  render(<Game />);
  const main = screen.getAllByRole('button', { name: /^第\d行第\d列/ });
  fireEvent.click(main[0]);
  fireEvent.click(screen.getByRole('button', { name: '撤销' }));
  fireEvent.click(screen.getByRole('button', { name: '保存当前局' }));
  const saved = localStorage.getItem(SAVE_KEY);
  const before = main.map(cell => cell.getAttribute('aria-pressed'));
  fireEvent.click(screen.getByText('轮流签字 · 八步下班'));
  fireEvent.click(screen.getByRole('button', { name: '开始轮流签字' }));
  const panel = within(screen.getByRole('region', { name: '轮流签字棋盘' }));
  const cells = getCells();
  expect(cells[0]).toHaveFocus();
  expect(cells[2]).toHaveAttribute('aria-disabled', 'true');
  fireEvent.keyDown(cells[0], { key: 'ArrowRight' });
  expect(cells[1]).toHaveFocus();
  fireEvent.click(cells[2]);
  expect(panel.getByRole('status')).toHaveTextContent('本步未签字，不计步。轮到 A 组 · 剩 8 步');
  expect(cells.map(cell => cell.getAttribute('aria-pressed') === 'true')).toEqual(ALTERNATING_BOARD);
  fireEvent.click(cells[0]);
  expect(cells[2]).toHaveFocus();
  expect(panel.getByRole('status')).toHaveTextContent('轮到 B 组 · 剩 7 步');
  fireEvent.click(panel.getByRole('button', { name: '撤销签字一步' }));
  expect(cells[0]).toHaveFocus();
  expect(panel.getByRole('status')).toHaveTextContent('轮到 A 组 · 剩 8 步');
  expect(cells.map(cell => cell.getAttribute('aria-pressed') === 'true')).toEqual(ALTERNATING_BOARD);
  route.forEach(i => fireEvent.click(cells[i]));
  expect(panel.getByRole('status')).toHaveTextContent('双方签完字！8 步清空');
  expect(panel.getByRole('status')).toHaveFocus();
  expect(cells[0]).toBeDisabled();
  fireEvent.click(panel.getByRole('button', { name: '撤销签字一步' }));
  expect(panel.getByRole('status')).toHaveTextContent('轮到 B 组 · 剩 1 步');
  expect(cells[2]).toHaveFocus();
  fireEvent.click(cells[3]);
  expect(panel.getByRole('status')).toHaveTextContent('8 步清空');
  fireEvent.click(panel.getByRole('button', { name: '退出签字' }));
  expect(screen.getByRole('button', { name: '开始轮流签字' })).toHaveFocus();
  expect(main.map(cell => cell.getAttribute('aria-pressed'))).toEqual(before);
  expect(screen.getByRole('button', { name: '重做' })).toBeEnabled();
  expect(localStorage.getItem(SAVE_KEY)).toBe(saved);
  localStorage.removeItem(SAVE_KEY);
});

test('shared link opens explicitly; losing route stops on eight moves, undo and restart recover', () => {
  expect(sharedFixedChallenge('?challenge=alternating')).toBe('alternating');
  expect(sharedFixedChallenge('?challenge=alternating&challenge=queue')).toBeUndefined();
  window.history.replaceState({}, '', '/NullBoard/?challenge=alternating');
  const { unmount } = render(<Game />);
  expect(screen.getByRole('heading', { name: '同题挑战 · 轮流签字' })).toBeInTheDocument();
  expect(screen.queryByRole('region', { name: '轮流签字棋盘' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: '开始公章作废 →' })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: '开始轮流签字' }));
  const cells = getCells();
  const panel = within(screen.getByRole('region', { name: '轮流签字棋盘' }));
  for (let i = 0; i < 8; i++) fireEvent.click(cells[i % 2 === 0 ? 0 : 2]);
  expect(panel.getByRole('status')).toHaveTextContent('八步用完，还剩 6 项待办');
  expect(panel.getByRole('status')).toHaveFocus();
  expect(cells[0]).toBeDisabled();
  fireEvent.click(panel.getByRole('button', { name: '撤销签字一步' }));
  expect(panel.getByRole('status')).toHaveTextContent('轮到 B 组 · 剩 1 步');
  fireEvent.click(panel.getByRole('button', { name: '重开签字' }));
  expect(cells[0]).toHaveFocus();
  expect(cells.map(cell => cell.getAttribute('aria-pressed') === 'true')).toEqual(ALTERNATING_BOARD);
  unmount();
  window.history.replaceState({}, '', '/NullBoard/?daily=2026-12-09&challenge=alternating');
  const { unmount: cleanup } = render(<Game />);
  expect(screen.getByRole('heading', { name: '同题挑战 · 2026-12-09' })).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: '同题挑战 · 轮流签字' })).not.toBeInTheDocument();
  cleanup();
  window.history.replaceState({}, '', '/');
});
