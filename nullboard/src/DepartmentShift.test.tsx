import { fireEvent, render, screen, within } from '@testing-library/react';
import Game from './Game';
import { DEPARTMENT_BOARD, departmentOf } from './DepartmentShift';
import { solveCopyAll, toggleCopyAll } from './game';
import { SAVE_KEY } from './gameSave';
import { sharedFixedChallenge } from './stampShare';

type Group = 'A' | 'B';
const count = (board: boolean[], group: Group) => board.filter((on, i) => on && departmentOf(i) === group).length;

function solutions(group: Group, depth: number) {
  const found: number[][] = [];
  function walk(board: boolean[], path: number[], start: number) {
    if (path.length === depth) {
      if (!count(board, group)) found.push(path);
      return;
    }
    for (let i = start; i < 16; i++) walk(toggleCopyAll(board, i), [...path, i], i + 1);
  }
  walk(DEPARTMENT_BOARD, [], 0);
  return found;
}

test('equal pending counts hide different shortest routes without changing reply-all', () => {
  expect(count(DEPARTMENT_BOARD, 'A')).toBe(4);
  expect(count(DEPARTMENT_BOARD, 'B')).toBe(4);
  expect(solutions('A', 0)).toHaveLength(0);
  expect(solutions('A', 1)).toHaveLength(0);
  expect(solutions('A', 2)).toHaveLength(4);
  expect(solutions('A', 2).every(path => path.every(i => departmentOf(i) === 'B'))).toBe(true);
  for (let n = 0; n <= 3; n++) expect(solutions('B', n)).toHaveLength(0);
  expect(solutions('B', 4)).toHaveLength(1);
  expect(solveCopyAll(DEPARTMENT_BOARD)).toHaveLength(8);
});

test('partial win, other-goal rematch and exit preserve original board, redo and save', () => {
  localStorage.removeItem(SAVE_KEY);
  render(<Game />);
  const main = screen.getAllByRole('button', { name: /^第\d行第\d列/ });
  fireEvent.click(main[0]);
  fireEvent.click(screen.getByRole('button', { name: '撤销' }));
  fireEvent.click(screen.getByRole('button', { name: '保存当前局' }));
  const saved = localStorage.getItem(SAVE_KEY);
  const before = main.map(cell => cell.getAttribute('aria-pressed'));
  fireEvent.click(screen.getByText('分组下班 · 同题双目标'));
  const start = () => screen.getByRole('button', { name: '开始 A 组下班' });
  expect(screen.queryByRole('region', { name: '分组下班棋盘' })).not.toBeInTheDocument();
  fireEvent.click(start());
  const panel = within(screen.getByRole('region', { name: '分组下班棋盘' }));
  const cells = panel.getAllByRole('button', { name: /^分组第/ });
  expect(cells[0]).toHaveFocus();
  fireEvent.keyDown(cells[0], { key: 'ArrowRight' });
  expect(cells[1]).toHaveFocus();
  const path = solutions('A', 2)[0];
  fireEvent.click(cells[path[0]]);
  expect(panel.getByRole('status')).toHaveTextContent('已用 1 步');
  expect(cells[0]).toBeEnabled();
  fireEvent.click(cells[path[1]]);
  expect(panel.getByRole('status')).toHaveTextContent('A 组下班！用了 2 步');
  expect(panel.getByRole('status')).toHaveFocus();
  expect(cells.filter((cell, i) => departmentOf(i) === 'B' && cell.getAttribute('aria-pressed') === 'true').length).toBeGreaterThan(0);
  expect(cells[0]).toBeDisabled();
  fireEvent.click(panel.getByRole('button', { name: '撤销分组一步' }));
  expect(cells[0]).toBeEnabled();
  expect(panel.getByRole('status')).not.toHaveTextContent('A 组下班！');
  fireEvent.click(cells[path[1]]);
  fireEvent.click(panel.getByRole('button', { name: '试试 B 组' }));
  expect(panel.getByRole('status')).toHaveTextContent('目标 B 组 · 已用 0 步 · 目标还剩 4 项');
  expect(cells.map(cell => cell.getAttribute('aria-pressed') === 'true')).toEqual(DEPARTMENT_BOARD);
  solutions('B', 4)[0].forEach(i => fireEvent.click(cells[i]));
  expect(panel.getByRole('status')).toHaveTextContent('B 组下班！用了 4 步');
  fireEvent.click(panel.getByRole('button', { name: '重开分组' }));
  expect(panel.getByRole('status')).toHaveTextContent('已用 0 步');
  fireEvent.click(panel.getByRole('button', { name: '退出分组' }));
  expect(start()).toHaveFocus();
  expect(main.map(cell => cell.getAttribute('aria-pressed'))).toEqual(before);
  expect(screen.getByRole('button', { name: '重做' })).toBeEnabled();
  expect(localStorage.getItem(SAVE_KEY)).toBe(saved);
  localStorage.removeItem(SAVE_KEY);
});

test('direct invitation is explicit, and dates still take precedence', () => {
  expect(sharedFixedChallenge('?challenge=department')).toBe('department');
  expect(sharedFixedChallenge('?challenge=department&challenge=queue')).toBeUndefined();
  window.history.replaceState({}, '', '/NullBoard/?challenge=department');
  const { unmount: unmountFirst } = render(<Game />);
  expect(screen.getByRole('heading', { name: '同题挑战 · 分组下班' })).toBeInTheDocument();
  expect(screen.queryByRole('region', { name: '分组下班棋盘' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: '开始公章作废 →' })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: '开始 B 组下班' }));
  expect(screen.getByRole('region', { name: '分组下班棋盘' })).toBeInTheDocument();
  unmountFirst();
  window.history.replaceState({}, '', '/NullBoard/?daily=2026-12-09&challenge=department');
  const { unmount: unmountSecond } = render(<Game />);
  expect(screen.getByRole('heading', { name: '同题挑战 · 2026-12-09' })).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: '同题挑战 · 分组下班' })).not.toBeInTheDocument();
  unmountSecond();
  window.history.replaceState({}, '', '/');
});
