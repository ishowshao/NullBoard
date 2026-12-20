import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import Game from './Game';
import { QUEUE_BOARD } from './QueueLimit';
import { auditBoard, stampBoard, diagonalRules } from './diagonal';
import { SAVE_KEY } from './gameSave';
import { fixedChallengeUrls, sharedFixedChallenge } from './stampShare';

const { stamp: stampChallengeUrl, audit: auditChallengeUrl, queue: queueChallengeUrl } = fixedChallengeUrls;

const cell = (i: number) => screen.getByRole('button', { name: new RegExp(`第${Math.floor(i / 4) + 1}行第${i % 4 + 1}列`) });
const read = () => Array.from({ length: 16 }, (_, i) => cell(i).getAttribute('aria-pressed') === 'true');
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
afterEach(() => {
  window.history.replaceState({}, '', '/');
  window.localStorage.clear();
});

test('only a single exact supported query selects the corresponding fixed puzzle', () => {
  expect(sharedFixedChallenge(new URL(stampChallengeUrl).search)).toBe('stamp');
  expect(sharedFixedChallenge(new URL(auditChallengeUrl).search)).toBe('audit');
  expect(sharedFixedChallenge(new URL(queueChallengeUrl).search)).toBe('queue');
  expect(sharedFixedChallenge('?challenge=queue&challenge=queue')).toBeUndefined();
  expect(sharedFixedChallenge('?challenge=queue&challenge=audit')).toBeUndefined();
  for (const query of ['', '?challenge=', '?challenge=STAMP', '?challenge=other', '?challenge=stamp&challenge=stamp', '?challenge=stamp&challenge=other', '?challenge=audit&challenge=stamp', '?challenge=audit&challenge=audit']) {
    expect(sharedFixedChallenge(query)).toBeUndefined();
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
  const field = screen.getByRole<HTMLTextAreaElement>('textbox', { name: '同题链接（手动复制，不用先通关）' });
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

test.each(['stamp', 'audit', 'queue'])('a valid dated invitation takes precedence over %s and keeps its published grid', challenge => {
  const date = '2026-11-12';
  window.history.replaceState({}, '', `/NullBoard/?daily=${date}&challenge=${challenge}`);
  render(<Game />);
  expect(screen.queryByRole('heading', { name: '同题挑战 · 公章作废' })).not.toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: '同题挑战 · 全局审计' })).not.toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: '同题挑战 · 待办熔断' })).not.toBeInTheDocument();
  expect(screen.getByRole('heading', { name: `同题挑战 · ${date}` })).toBeInTheDocument();
  click(/领取同一份待办/);
  const published = 0x64ef; // Row-major, bit zero is top left.
  expect(read()).toEqual(Array.from({ length: 16 }, (_, i) => Boolean(published & (1 << i))));
  fireEvent.click(screen.getByText('抄到纸上'));
  const paper = screen.getByLabelText<HTMLTextAreaElement>('纸上棋盘文案');
  expect(paper.value.split('\n').slice(2, 6)).toEqual(['# # # #', '. # # #', '. . # .', '. # # .']);
});

test('the audit link opens the same six-move puzzle and the receipt follows an actual win', () => {
  const { unmount } = render(<Game />);
  fireEvent.click(cell(0));
  const firstBoard = read();
  fireEvent.click(screen.getByText(/斜向会签练习 ·/));
  fireEvent.click(screen.getByText('邀请朋友玩「全局审计」'));
  const field = screen.getByLabelText<HTMLTextAreaElement>('全局审计同题链接（手动复制）');
  expect(field).toHaveAttribute('readonly');
  fireEvent.focus(field);
  expect(field.value.slice(field.selectionStart, field.selectionEnd)).toBe(auditChallengeUrl);
  expect(read()).toEqual(firstBoard);
  click('全局审计 · 固定 6 步题');
  const localAudit = read();
  unmount();

  window.history.replaceState({}, '', '/NullBoard/' + new URL(field.value).search);
  render(<Game />);
  expect(screen.getByRole('heading', { name: '同题挑战 · 全局审计' })).toBeInTheDocument();
  fireEvent.click(cell(0));
  fireEvent.click(cell(1));
  click('撤销');
  click('保存当前局');
  const before = read();
  const saved = window.localStorage.getItem(SAVE_KEY);
  expect(before).toEqual(firstBoard);
  expect(before).not.toEqual(localAudit);
  click(/开始全局审计/);
  expect(read()).toEqual(localAudit);
  expect(read()).toEqual(Array(16).fill(true));
  expect(cell(0)).toHaveFocus();
  expect(screen.queryByText('分享审计回执')).not.toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: '同题挑战 · 全局审计' })).not.toBeInTheDocument();
  const solution = diagonalRules.solve(auditBoard())!;
  expect(solution).toHaveLength(6);
  solution.forEach(i => fireEvent.click(cell(i)));
  expect(read()).toEqual(Array(16).fill(false));
  fireEvent.click(screen.getByText('分享审计回执'));
  const receipt = screen.getByRole('textbox', { name: /审计回执文案/ });
  expect(receipt).toHaveAttribute('readonly');
  expect(receipt).toHaveValue(`NullBoard · 全局审计\n16 项待办全部销账，用了 6 步，最少 6 步。\n${auditChallengeUrl}`);
  click('结束练习，返回原棋盘');
  expect(read()).toEqual(before);
  expect(screen.getByRole('button', { name: '重做' })).toBeEnabled();
  expect(window.localStorage.getItem(SAVE_KEY)).toBe(saved);
});

test('the queue link waits for a goal, reuses the same grid and leaves progress alone', () => {
  window.history.replaceState({}, '', '/NullBoard/' + new URL(queueChallengeUrl).search);
  render(<Game />);
  expect(screen.getByRole('heading', { name: '同题挑战 · 待办熔断' })).toBeInTheDocument();
  expect(screen.queryByRole('region', { name: '待办熔断棋盘' })).not.toBeInTheDocument();
  fireEvent.click(cell(0));
  fireEvent.click(cell(1));
  click('撤销');
  click('保存当前局');
  const original = read();
  const saved = window.localStorage.getItem(SAVE_KEY);
  click('挑战待办上限');
  const queue = screen.getAllByRole('button', { name: /^熔断第 / });
  expect(queue.map(button => button.getAttribute('aria-pressed') === 'true')).toEqual(QUEUE_BOARD);
  expect(queue[0]).toHaveFocus();
  click('换目标：最快清空');
  expect(screen.getByText('当前目标：最快清空')).toBeInTheDocument();
  click('退出熔断');
  expect(screen.getByRole('button', { name: '挑战最快清空' })).toHaveFocus();
  expect(screen.queryByRole('region', { name: '待办熔断棋盘' })).not.toBeInTheDocument();
  expect(read()).toEqual(original);
  expect(screen.getByRole('button', { name: '重做' })).toBeEnabled();
  expect(window.localStorage.getItem(SAVE_KEY)).toBe(saved);
});

test('the nested queue puzzle exposes a selectable invite without starting it', () => {
  render(<Game />);
  fireEvent.click(screen.getByText('最后一张工单 · 七步下班'));
  fireEvent.click(screen.getByText('待办熔断 · 同题双挑战'));
  fireEvent.click(screen.getByText('邀请朋友玩「待办熔断」'));
  const field = screen.getByRole<HTMLTextAreaElement>('textbox', { name: '待办熔断同题链接（手动复制）' });
  fireEvent.focus(field);
  expect(field).toHaveValue(queueChallengeUrl);
  expect(field).toHaveAttribute('readonly');
  expect(field.selectionEnd).toBe(queueChallengeUrl.length);
  expect(screen.queryByRole('region', { name: '待办熔断棋盘' })).not.toBeInTheDocument();
});
