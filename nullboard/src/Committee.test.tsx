import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { committeeMove, committeeStart } from './Committee';
import Game from './Game';
import { SAVE_KEY } from './gameSave';

test('the 3x3 cross flips five cells once and the fixed board has exact distance three', () => {
  expect(committeeMove(0, 4)).toBe(0b010111010);
  expect(committeeMove(committeeMove(committeeStart, 4), 4)).toBe(committeeStart);
  const masks = Array.from({ length: 9 }, (_, i) => committeeMove(0, i));
  expect(new Set(masks.reduce<number[]>((states, mask) => states.concat(states.map(s => s ^ mask)), [0])).size).toBe(32);
  expect(masks).not.toContain(committeeStart);
  expect(masks.flatMap(a => masks.map(b => a ^ b))).not.toContain(committeeStart);
  expect([0, 1, 6].reduce(committeeMove, committeeStart)).toBe(0);
});

test('the committee plays independently, with focus, reset and no main-board or save changes', () => {
  render(<Game />);
  const mainBoard = () => screen.getAllByRole('button', { name: /^第\d行第\d列/ });
  fireEvent.click(mainBoard()[0]);
  fireEvent.click(screen.getByRole('button', { name: '撤销' }));
  fireEvent.click(screen.getByRole('button', { name: '保存当前局' }));
  const snapshot = () => mainBoard().map(b => b.getAttribute('aria-pressed'));
  const before = snapshot();
  const saved = localStorage.getItem(SAVE_KEY);
  fireEvent.click(screen.getByText('缩编委员会 · 3×3 全员抄送'));
  fireEvent.click(screen.getByRole('button', { name: '开始缩编小局' }));
  const mini = within(screen.getByRole('region', { name: '缩编小棋盘' }));
  const cell = (i: number) => mini.getByRole('button', { name: new RegExp(`小局第 ${Math.floor(i / 3) + 1} 行第 ${i % 3 + 1} 列`) });
  expect(cell(0)).toHaveFocus();
  fireEvent.keyDown(cell(0), { key: 'ArrowRight' });
  expect(cell(1)).toHaveFocus();
  fireEvent.click(cell(4));
  expect(mini.getByRole('status')).toHaveTextContent('小局走了 1 步');
  fireEvent.click(mini.getByRole('button', { name: '撤销小局一步' }));
  expect(cell(0)).toHaveFocus();
  [0, 1, 6].forEach(i => fireEvent.click(cell(i)));
  expect(mini.getByRole('status')).toHaveTextContent('缩编委员会已清空！用时 3 步。');
  expect(mini.getByRole('status')).toHaveFocus();
  fireEvent.click(mini.getByRole('button', { name: '重开缩编小局' }));
  expect(cell(0)).toHaveFocus();
  fireEvent.click(mini.getByRole('button', { name: '退出缩编小局' }));
  expect(screen.getByRole('button', { name: '开始缩编小局' })).toHaveFocus();
  expect(snapshot()).toEqual(before);
  expect(screen.getByRole('button', { name: '重做' })).toBeEnabled();
  expect(localStorage.getItem(SAVE_KEY)).toBe(saved);
  localStorage.removeItem(SAVE_KEY);
});

function startCommittee() {
  render(<Game />);
  fireEvent.click(screen.getByText('缩编委员会 · 3×3 全员抄送'));
  fireEvent.click(screen.getByRole('button', { name: '开始缩编小局' }));
  const mini = within(screen.getByRole('region', { name: '缩编小棋盘' }));
  const cell = (i: number) => mini.getByRole('button', { name: new RegExp(`小局第 ${Math.floor(i / 3) + 1} 行第 ${i % 3 + 1} 列`) });
  return { mini, cell, play: (moves: number[]) => moves.forEach(i => fireEvent.click(cell(i))) };
}

test('a three-move clear can replay with three different people, without silently starting', () => {
  const { mini, cell, play } = startCommittee();
  play([0, 1, 6]);
  expect(mini.getByRole('status')).toHaveTextContent('已清空');
  fireEvent.click(mini.getByRole('button', { name: '换一批人' }));
  [0, 1, 6].forEach(i => expect(cell(i)).toBeDisabled());
  expect(cell(2)).toHaveFocus();
  fireEvent.keyDown(cell(2), { key: 'ArrowLeft' });
  expect(cell(2)).toHaveFocus();
  play([0, 2, 3, 5]);
  expect(mini.getByRole('status')).toHaveTextContent('三步用完');
  expect(mini.getByRole('status')).toHaveFocus();
  expect(cell(8)).toBeDisabled();
  fireEvent.click(mini.getByRole('button', { name: '撤销小局一步' }));
  expect(cell(8)).toBeEnabled();
  expect(cell(0)).toBeDisabled();
  fireEvent.click(mini.getByRole('button', { name: '重开换人挑战' }));
  expect(cell(2)).toHaveFocus();
  play([3, 4, 7]);
  expect(mini.getByRole('status')).toHaveTextContent('两批人都下班了！用时 3 步。');
  expect(mini.queryByRole('button', { name: '换一批人' })).not.toBeInTheDocument();
  fireEvent.click(mini.getByRole('button', { name: '回到第一轮' }));
  expect(cell(0)).toHaveFocus();
  expect(cell(0)).toBeEnabled();
});

test('a solution without a disjoint second team never offers an impossible replay', () => {
  const { mini, play } = startCommittee();
  play([0, 4, 8]);
  expect(mini.getByRole('status')).toHaveTextContent('已清空');
  expect(mini.queryByRole('button', { name: '换一批人' })).not.toBeInTheDocument();
  expect(mini.getByText(/剩下的人无法三步清空/)).toBeInTheDocument();
});
