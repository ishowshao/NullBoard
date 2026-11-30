import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import Game from './Game';
import { dailyBoard, previousDailyDates } from './daily';
import { copyAllRules } from './game';
import { SAVE_KEY } from './gameSave';

const cell = (i: number) => screen.getByRole('button', { name: new RegExp(`第${Math.floor(i / 4) + 1}行第${i % 4 + 1}列`) });
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const continuation = () => screen.queryByRole('button', { name: /^继续补班/ });
const receipt = () => screen.getByLabelText<HTMLTextAreaElement>('下班回执文案').value;
const layout = () => Array.from({ length: 16 }, (_, i) => cell(i).getAttribute('aria-pressed') === 'true');
const solve = (day: string) => copyAllRules.solve(dailyBoard(day))!.forEach(i => fireEvent.click(cell(i)));
afterEach(() => { jest.useRealTimers(); window.localStorage.clear(); });

test('winning a dated board enables an explicit run through only unfinished recent archives', () => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date('2026-11-30T12:00:00Z'));
  const today = '2026-11-30';
  const days = previousDailyDates(today);
  render(<Game />);
  expect(continuation()).not.toBeInTheDocument();
  click(/领取今日/);
  expect(continuation()).not.toBeInTheDocument();
  // Finish the second-newest archive ahead of time.
  fireEvent.change(screen.getByRole('combobox'), { target: { value: days[1] } });
  click(new RegExp(`领取 ${days[1]}`));
  solve(days[1]);
  click(/领取今日/);
  solve(today);
  expect(layout().some(Boolean)).toBe(false);
  expect(receipt()).toContain(`?daily=${today}`);
  click('保存当前局');
  const save = window.localStorage.getItem(SAVE_KEY);
  expect(save).not.toBeNull();

  for (const day of days.filter(day => day !== days[1])) {
    expect(continuation()).toHaveTextContent(day);
    fireEvent.click(continuation()!);
    expect(screen.getByText(`本局派单日期：${day}（UTC+8）`)).toBeInTheDocument();
    expect(cell(0)).toHaveFocus();
    expect(layout()).toEqual(dailyBoard(day));
    expect(continuation()).not.toBeInTheDocument();
    expect(window.localStorage.getItem(SAVE_KEY)).toBe(save);
    solve(day);
  }
  expect(continuation()).not.toBeInTheDocument();
  expect(screen.getByText(/七份补班档案都已清空/)).toBeInTheDocument();
  click('读取存档（替换当前局）');
  expect(receipt()).toContain(`?daily=${today}`);
});

test('a midnight rollover updates the next date without replacing the solved board', () => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date('2026-11-30T15:59:59Z'));
  render(<Game />);
  click(/领取 2026-11-29/);
  solve('2026-11-29');
  expect(continuation()).toHaveTextContent('2026-11-28');
  act(() => { jest.advanceTimersByTime(30000); });
  expect(continuation()).toHaveTextContent('2026-11-30');
  expect(layout().some(Boolean)).toBe(false);
  expect(receipt()).toContain('?daily=2026-11-29');
});
