import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import Game from './Game';
import { stampBoard, diagonalRules } from './diagonal';
import { SAVE_KEY } from './gameSave';
import { isStampInvitation, stampChallengeUrl } from './stampShare';

const cell = (i: number) => screen.getByRole('button', { name: new RegExp(`第${Math.floor(i / 4) + 1}行第${i % 4 + 1}列`) });
const read = () => Array.from({ length: 16 }, (_, i) => cell(i).getAttribute('aria-pressed') === 'true');
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
afterEach(() => {
  window.history.replaceState({}, '', '/');
  window.localStorage.clear();
});

test('only a single exact stamp query selects the invitation', () => {
  expect(isStampInvitation(new URL(stampChallengeUrl).search)).toBe(true);
  for (const query of ['', '?challenge=', '?challenge=STAMP', '?challenge=other', '?challenge=stamp&challenge=stamp', '?challenge=stamp&challenge=other']) {
    expect(isStampInvitation(query)).toBe(false);
  }
});

test('the homepage exposes the exact invitation before playing and does not touch progress', () => {
  const { unmount } = render(<Game />);
  fireEvent.click(cell(0));
  fireEvent.click(cell(1));
  click('撤销');
  click('保存当前局');
  const original = read();
  const saved = window.localStorage.getItem(SAVE_KEY);
  fireEvent.click(screen.getByText(/斜向会签练习 ·/));
  fireEvent.click(screen.getByText('邀请朋友玩「公章作废」'));
  const field = screen.getByRole<HTMLTextAreaElement>('textbox', { name: /同题链接/ });
  expect(field).toHaveAttribute('readonly');
  fireEvent.focus(field);
  expect(field.selectionEnd).toBe(stampChallengeUrl.length);
  expect(field.selectionStart).toBe(0);
  expect(field).toHaveValue(stampChallengeUrl);
  expect(read()).toEqual(original);
  expect(screen.getByRole('button', { name: '重做' })).toBeEnabled();
  expect(window.localStorage.getItem(SAVE_KEY)).toBe(saved);

  click(/公章作废 · 固定 4 步题/);
  const localStamp = read();
  unmount();
  window.localStorage.clear();
  window.history.replaceState({}, '', '/NullBoard/' + new URL(field.value).search);
  render(<Game />);
  expect(screen.getByText(/第 1 \/ 5 关/)).toBeInTheDocument();
  click(/开始公章作废/);
  expect(read()).toEqual(localStamp);
  expect(screen.getByText('番外 · 公章作废')).toBeInTheDocument();
  expect(window.localStorage.getItem(SAVE_KEY)).toBeNull();
});

test('invitation waits for consent, then can share a result and restore the rehearsed original', () => {
  window.history.replaceState({}, '', '/NullBoard/?challenge=stamp');
  render(<Game />);
  expect(screen.getByRole('heading', { name: '同题挑战 · 公章作废' })).toBeInTheDocument();
  expect(screen.getByText(/第 1 \/ 5 关/)).toBeInTheDocument();
  fireEvent.click(cell(0));
  const original = read();
  click('保存当前局');
  const saved = window.localStorage.getItem(SAVE_KEY);
  click('演练模式');
  fireEvent.click(cell(5));
  click('记为对照步');
  fireEvent.click(cell(6));
  const rehearsal = screen.getByText(/演练第 2 行第 3 列/).textContent;
  click(/开始公章作废/);
  expect(read()).toEqual(stampBoard());
  expect(cell(0)).toHaveFocus();
  expect(screen.queryByRole('heading', { name: '同题挑战 · 公章作废' })).not.toBeInTheDocument();
  expect(screen.queryByText('分享作废回执')).not.toBeInTheDocument();
  click('演练模式');
  diagonalRules.solve(stampBoard())!.forEach(i => fireEvent.click(cell(i)));
  fireEvent.click(screen.getByText('分享作废回执'));
  const receipt = screen.getByRole('textbox', { name: '点按或 Tab 选中文字，再手动复制；不会自动发布。' });
  expect(receipt).toHaveAttribute('readonly');
  expect(receipt).toHaveValue(`NullBoard · 公章作废\n我用了 4 步，最少 4 步。轮到你让它作废了。\n${stampChallengeUrl}`);
  click('结束练习，返回原棋盘');
  expect(read()).toEqual(original);
  expect(screen.getByText(/演练第 2 行第 3 列/)).toHaveTextContent(rehearsal!);
  expect(window.localStorage.getItem(SAVE_KEY)).toBe(saved);
});

test('a valid dated invitation keeps precedence and still reproduces its puzzle', () => {
  const date = '2026-11-12';
  window.history.replaceState({}, '', `/NullBoard/?daily=${date}&challenge=stamp`);
  render(<Game />);
  expect(screen.queryByRole('heading', { name: '同题挑战 · 公章作废' })).not.toBeInTheDocument();
  expect(screen.getByRole('heading', { name: `同题挑战 · ${date}` })).toBeInTheDocument();
  click(/领取同一份待办/);
  const published = 0x64ef; // Row-major, bit zero is top left.
  expect(read()).toEqual(Array.from({ length: 16 }, (_, i) => Boolean(published & (1 << i))));
  fireEvent.click(screen.getByText('抄到纸上'));
  const paper = screen.getByLabelText<HTMLTextAreaElement>('纸上棋盘文案');
  expect(paper.value.split('\n').slice(2, 6)).toEqual(['# # # #', '. # # #', '. . # .', '. # # .']);
});
