import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import Game from './Game';
import { dailyBoard } from './daily';
import { copyAllRules } from './game';
import { readSave, SAVE_KEY } from './gameSave';

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
afterEach(() => window.localStorage.clear());

test('a receipt follows the claimed archive board, even when browsing or restoring', () => {
  render(<Game />);
  const select = () => screen.getByLabelText<HTMLSelectElement>('派单日期（UTC+8）');
  const day = select().value;
  click(new RegExp(`领取 ${day}`));
  expect(screen.queryByText('分享下班回执')).not.toBeInTheDocument();
  click('← 前一天');
  expect(select().value).not.toBe(day);
  const moves = copyAllRules.solve(dailyBoard(day))!;
  moves.forEach(i => click(new RegExp(`第${Math.floor(i / 4) + 1}行第${i % 4 + 1}列`)));
  expect(screen.getByText('分享下班回执')).toBeInTheDocument();
  const receipt = () => screen.getByLabelText<HTMLTextAreaElement>('下班回执文案');
  expect(receipt()).toHaveValue(`NullBoard · 下班回执\n${day} 全员抄送（UTC+8）｜${moves.length} 步下班，最少 ${moves.length} 步\nhttps://ishowshao.github.io/NullBoard/?daily=${day}`);
  click('保存当前局');
  const raw = JSON.parse(window.localStorage.getItem(SAVE_KEY)!);
  expect(raw.claimedDate).toBe(day);
  expect(readSave(JSON.stringify({ ...raw, claimedDate: '2026-02-30' }))).toBeNull();
  expect(readSave(JSON.stringify({ ...raw, claimedDate: '2099-01-01' }))).toBeNull();
  delete raw.claimedDate;
  expect(readSave(JSON.stringify(raw))).not.toBeNull();
  click('撤销');
  expect(screen.queryByText('分享下班回执')).not.toBeInTheDocument();
  click('读取存档（替换当前局）');
  expect(receipt().value).toContain(day);
  click(/再抽一份全员抄送/);
  expect(screen.queryByText(/本局派单日期/)).not.toBeInTheDocument();
});

test('a shared older puzzle can be played, but only after explicitly claiming it', () => {
  const original = window.location.href;
  const day = '2026-11-18';
  jest.useFakeTimers();
  jest.setSystemTime(new Date('2027-01-01T12:00:00Z'));
  const cell = (i: number) => screen.getByRole('button', { name: new RegExp(`第${Math.floor(i / 4) + 1}行第${i % 4 + 1}列`) });
  const layout = () => Array.from({ length: 16 }, (_, i) => cell(i).getAttribute('aria-pressed') === 'true' ? '1' : '0').join('');
  const { unmount } = render(<Game />);
  const startingLayout = layout();
  unmount();
  try {
    window.history.replaceState(null, '', '/NullBoard/?daily=' + day);
    render(<Game />);
    expect(screen.getByRole('heading', { name: '同题挑战 · ' + day })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /领取同一份/ })).toHaveAccessibleDescription(/最少 6 步/);
    expect(screen.getByText(/第 1 \/ 5 关/)).toBeInTheDocument();
    expect(screen.queryByText(/本局派单日期/)).not.toBeInTheDocument();
    expect(layout()).toBe(startingLayout);
    click(/第1行第1列/);
    expect(layout()).not.toBe(startingLayout);
    expect(screen.queryByText(/本局派单日期/)).not.toBeInTheDocument();
    click('领取同一份待办 →');
    expect(screen.queryByRole('heading', { name: '同题挑战 · ' + day })).not.toBeInTheDocument();
    expect(screen.getByText('本局派单日期：' + day + '（UTC+8）')).toBeInTheDocument();
    expect(screen.getByText(/规则已改变/)).toHaveTextContent('最少 6 步');
    expect(screen.getByRole('button', { name: /第1行第1列/ })).toHaveFocus();
    // Compatibility fixture from the original v1 generator, not today's implementation.
    expect(layout()).toBe('0011100000100110');
  } finally {
    window.history.replaceState(null, '', original);
    jest.useRealTimers();
  }
});

test('paper export stays tied to the original accepted board, without solving, saving or changing the selection', () => {
  const original = window.location.href;
  jest.useFakeTimers();
  jest.setSystemTime(new Date('2026-11-20T12:00:00Z'));
  try {
    window.history.replaceState(null, '', '/NullBoard/?daily=2026-11-18');
    render(<Game />);
    expect(screen.queryByText('抄到纸上')).not.toBeInTheDocument();
    click('领取同一份待办 →');
    fireEvent.click(screen.getByText('抄到纸上'));
    const paper = () => screen.getByLabelText<HTMLTextAreaElement>('纸上棋盘文案');
    const text = paper().value;
    expect(paper()).toHaveAttribute('readonly');
    expect(text).toBe([
      'NullBoard · 全员抄送｜2026-11-18（UTC+8）', '',
      '. . # #', '# . . .', '. . # .', '. # # .', '',
      '# 是待办，. 是空格。', '每次选一格，翻转整行和整列，交点只翻一次。空格也能选。',
      '目标：清空棋盘。', '', 'https://ishowshao.github.io/NullBoard/?daily=2026-11-18',
    ].join('\n'));
    const first = () => screen.getByRole('button', { name: /第1行第1列/ });
    expect(first()).toHaveAttribute('aria-pressed', 'false');
    click(/第1行第1列/);
    expect(first()).toHaveAttribute('aria-pressed', 'true');
    expect(paper()).toHaveValue(text);
    click('撤销');
    expect(first()).toHaveAttribute('aria-pressed', 'false');
    click('重做');
    expect(first()).toHaveAttribute('aria-pressed', 'true');
    click('← 前一天');
    expect(paper()).toHaveValue(text);
    expect(window.localStorage.getItem(SAVE_KEY)).toBeNull();
    click('保存当前局');
    const saved = window.localStorage.getItem(SAVE_KEY);
    expect(saved).not.toBeNull();
    const date = screen.getByLabelText<HTMLSelectElement>('派单日期（UTC+8）');
    const newDay = Array.from(date.options).find(option => option.value !== '2026-11-18')!.value;
    fireEvent.change(date, { target: { value: newDay } });
    click(new RegExp(`领取 ${newDay}`));
    expect(paper().value).toContain(`?daily=${newDay}`);
    expect(paper()).not.toHaveValue(text);
    click('读取存档（替换当前局）');
    expect(paper()).toHaveValue(text);
    expect(first()).toHaveAttribute('aria-pressed', 'true');
    expect(window.localStorage.getItem(SAVE_KEY)).toBe(saved);
    expect(screen.queryByText('分享下班回执')).not.toBeInTheDocument();
  } finally {
    window.history.replaceState(null, '', original);
    jest.useRealTimers();
  }
});
