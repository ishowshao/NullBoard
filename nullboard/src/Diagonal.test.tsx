import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import Game from './Game';
import { dailyBoard, dailyDate } from './daily';
import { auditBoard, busyBoard, diagonalBoard, diagonalRules, singleRowBoard, stampBoard } from './diagonal';
import { copyAllRules } from './game';
import { readSave, SAVE_KEY } from './gameSave';

const cell = (i: number) => screen.getByRole('button', { name: new RegExp(`第${Math.floor(i / 4) + 1}行第${i % 4 + 1}列`) });
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const read = () => Array.from({ length: 16 }, (_, i) => cell(i).getAttribute('aria-pressed') === 'true');
const empty = () => Array<boolean>(16).fill(false);
const lit = (board: boolean[]) => board.flatMap((on, i) => on ? [i] : []);
afterEach(() => window.localStorage.clear());

test('full diagonals include the intersection once, have variable length, and preserve square parity', () => {
  expect(lit(diagonalRules.toggle(empty(), 5))).toEqual([0, 2, 5, 8, 10, 15]);
  expect(lit(diagonalRules.toggle(empty(), 0))).toEqual([0, 5, 10, 15]);
  const changes = diagonalRules.toggle(empty(), 5);
  expect(diagonalRules.toggle(changes, 5)).toEqual(empty());
  expect(diagonalRules.solve(changes)).toHaveLength(1);
  const impossible = empty();
  impossible[0] = true;
  expect(diagonalRules.solve(impossible)).toBeNull();
});

test('the generator draws exact shortest-distance difficulty bands and never repeats its previous board', () => {
  for (const hard of [false, true]) {
    const lengths = new Set<number>();
    let previous: boolean[] | null = null;
    for (let i = 0; i < 100; i++) {
      const board: boolean[] = diagonalBoard(previous, hard, () => i / 100);
      const moves = diagonalRules.solve(board)!;
      lengths.add(moves.length);
      expect(moves.reduce(diagonalRules.toggle, board)).toEqual(empty());
      expect(board).not.toEqual(previous);
      expect(board).not.toEqual(stampBoard());
      expect(board).not.toEqual(auditBoard());
      expect(board).not.toEqual(singleRowBoard());
      previous = board;
    }
    expect(Array.from(lengths).sort()).toEqual(hard ? [5, 6] : [3, 4]);
    const fixed = diagonalBoard(null, hard, () => 0);
    expect(diagonalBoard(fixed, hard, () => 0)).not.toEqual(fixed);
  }
});

test('the diagonal bonus preserves the daily challenge and supports rehearsal, hint, history, save, and same-board restart', () => {
  render(<Game />);
  expect(screen.queryByRole('button', { name: /挑战斜向会签/ })).not.toBeInTheDocument();
  click(/领取今日全员抄送/);
  const day = dailyDate(), today = dailyBoard(day);
  expect(read()).toEqual(today);
  copyAllRules.solve(today)!.forEach(i => fireEvent.click(cell(i)));
  click(/挑战斜向会签/);
  const start = read(), moves = diagonalRules.solve(start)!;
  expect(moves.length).toBeGreaterThanOrEqual(5);
  expect(screen.getByText('番外 · 斜向会签')).toBeInTheDocument();
  expect(screen.queryByText(/本局派单日期/)).not.toBeInTheDocument();
  expect(cell(0)).toHaveFocus();
  click('求助同事');
  expect(cell(moves[0])).toHaveAccessibleName(/建议点击/);
  click('演练模式');
  fireEvent.click(cell(5));
  expect(read()).toEqual(start);
  const preview = Array.from({ length: 16 }, (_, i) => cell(i).getAttribute('aria-label')!.includes('演练后'));
  expect(lit(preview)).toEqual([0, 2, 5, 8, 10, 15]);
  click('执行这一步');
  const changed = diagonalRules.toggle(start, 5);
  expect(read()).toEqual(changed);
  click('撤销'); expect(read()).toEqual(start);
  click('重做'); expect(read()).toEqual(changed);
  click('保存当前局');
  expect(screen.getByText(/已有存档：斜向会签/)).toBeInTheDocument();
  const raw = window.localStorage.getItem(SAVE_KEY)!;
  expect(readSave(raw)?.diagonal).toBe(true);
  expect(JSON.parse(raw).version).toBe(2);
  expect(readSave(JSON.stringify({ ...JSON.parse(raw), version: 1 }))).toBeNull();
  expect(readSave(JSON.stringify({ ...JSON.parse(raw), copyAll: true }))).toBeNull();
  expect(readSave(JSON.stringify({ ...JSON.parse(raw), claimedDate: day }))).toBeNull();
  click(/领取今日全员抄送/); expect(read()).toEqual(today);
  click('读取存档（替换当前局）'); expect(read()).toEqual(changed);
  click('重开本关'); expect(read()).toEqual(start);
  click('演练模式');
  moves.forEach(i => fireEvent.click(cell(i)));
  expect(screen.getByText(/斜向会签已清空/)).toHaveFocus();
  expect(screen.getByText(/完美摸鱼/)).toHaveTextContent(`${moves.length} 步`);
  fireEvent.click(screen.getByRole('radio', { name: /轻松摸鱼/ }));
  click(/再抽一份斜向会签/);
  expect(read()).not.toEqual(start);
  expect([3, 4]).toContain(diagonalRules.solve(read())!.length);
});

test('early diagonal practice warns before switching and preserves an existing save', () => {
  render(<Game />);
  fireEvent.click(cell(0));
  const mainline = read();
  click('保存当前局');
  const originalSave = window.localStorage.getItem(SAVE_KEY);
  const summary = screen.getByText('斜向会签练习 · 无需通关');
  const panel = screen.getByLabelText('斜向会签练习 · 无需通关');
  expect(panel).not.toHaveAttribute('open');
  fireEvent.click(summary);
  expect(panel).toHaveAttribute('open');
  expect(read()).toEqual(mainline);
  fireEvent.click(within(panel).getByRole('button', { name: /先去留档/ }));
  expect(screen.getByRole('heading', { name: '摸鱼留档处' })).toHaveFocus();
  expect(read()).toEqual(mainline);
  expect(window.localStorage.getItem(SAVE_KEY)).toBe(originalSave);
  click(/抽斜线练习/);
  expect(panel).not.toHaveAttribute('open');
  expect(cell(0)).toHaveFocus();
  expect([3, 4]).toContain(diagonalRules.solve(read())!.length);
  expect(window.localStorage.getItem(SAVE_KEY)).toBe(originalSave);
  click('读取存档（替换当前局）');
  expect(read()).toEqual(mainline);
  expect(screen.getByRole('button', { name: '撤销' })).toBeEnabled();
});

test('hard practice can start straight from the first level and be saved as a bonus', () => {
  render(<Game />);
  fireEvent.click(screen.getByText('斜向会签练习 · 无需通关'));
  click(/抽斜线挑战/);
  const hard = read(), moves = diagonalRules.solve(hard)!;
  expect([5, 6]).toContain(moves.length);
  click('保存当前局');
  expect(readSave(window.localStorage.getItem(SAVE_KEY))?.diagonal).toBe(true);
  expect(readSave(window.localStorage.getItem(SAVE_KEY))?.challenging).toBe(true);
  moves.forEach(i => fireEvent.click(cell(i)));
  expect(screen.getByText(/斜向会签已清空/)).toHaveFocus();
  click(/再抽一份斜向会签/);
  expect(read()).not.toEqual(hard);
  expect([5, 6]).toContain(diagonalRules.solve(read())!.length);
  click(/重新入职/);
  expect(screen.getByText(/第 1 \/ 5 关/)).toBeInTheDocument();
});

test('leaving practice restores a dated board and its undo/redo, even after drawing another practice puzzle', () => {
  render(<Game />);
  click(/领取今日全员抄送/);
  fireEvent.click(cell(0));
  click('保存当前局');
  const raw = window.localStorage.getItem(SAVE_KEY);
  const previous = read();
  fireEvent.click(cell(5));
  const afterTwoMoves = read();
  click('撤销');
  const summary = () => fireEvent.click(screen.getByText('斜向会签练习 · 无需通关'));
  summary();
  click(/抽斜线练习/);
  fireEvent.click(cell(2));
  summary();
  click(/抽斜线挑战/);
  click('结束练习，返回原棋盘');
  expect(read()).toEqual(previous);
  expect(cell(0)).toHaveFocus();
  expect(screen.getByText(/本局派单日期/)).toHaveTextContent(dailyDate());
  expect(screen.queryByRole('button', { name: '结束练习，返回原棋盘' })).not.toBeInTheDocument();
  click('重做');
  expect(read()).toEqual(afterTwoMoves);
  click('撤销');
  expect(read()).toEqual(previous);
  expect(window.localStorage.getItem(SAVE_KEY)).toBe(raw);
});

test('explicitly claiming a daily puzzle abandons the practice return point', () => {
  render(<Game />);
  fireEvent.click(screen.getByText('斜向会签练习 · 无需通关'));
  click(/抽斜线练习/);
  expect(screen.getByRole('button', { name: '结束练习，返回原棋盘' })).toBeInTheDocument();
  click(/领取今日全员抄送/);
  expect(screen.queryByRole('button', { name: '结束练习，返回原棋盘' })).not.toBeInTheDocument();
  expect(read()).toEqual(dailyBoard(dailyDate()));
});

test('returning from diagonal practice restores both rehearsal candidates without playing either', () => {
  render(<Game />);
  click(/领取今日全员抄送/);
  fireEvent.click(cell(0));
  const afterMove = read();
  click('撤销');
  const original = read();
  click('保存当前局');
  const saved = window.localStorage.getItem(SAVE_KEY);
  click('演练模式');
  fireEvent.click(screen.getByRole('checkbox', { name: '显示最少还要几步' }));
  fireEvent.click(cell(0));
  click('记为对照步');
  fireEvent.click(cell(5));
  const rehearsal = screen.getByText(/演练第 2 行第 2 列/).textContent;
  expect(rehearsal).toMatch(/最少还需.*对照步（第 1 行第 1 列）/);
  expect(cell(5)).toHaveAccessibleName(/演练起点/);
  fireEvent.click(screen.getByText('斜向会签练习 · 无需通关'));
  click(/抽斜线练习/);
  fireEvent.click(cell(3));
  click('记为对照步');
  fireEvent.click(cell(12));
  fireEvent.click(screen.getByRole('checkbox', { name: '显示最少还要几步' }));
  click('结束练习，返回原棋盘');
  expect(screen.getByText(/演练第 2 行第 2 列/)).toHaveTextContent(rehearsal!);
  expect(cell(5)).toHaveAccessibleName(/演练起点/);
  expect(read()).toEqual(original);
  expect(screen.getByRole('button', { name: '撤销' })).toBeDisabled();
  expect(window.localStorage.getItem(SAVE_KEY)).toBe(saved);
  click('重做');
  expect(read()).toEqual(afterMove);
  expect(screen.queryByText(/对照步（/)).not.toBeInTheDocument();
});

test('manual restore and daily claim never retrieve a suspended rehearsal comparison', () => {
  render(<Game />);
  const takePractice = () => {
    fireEvent.click(cell(0));
    click('记为对照步');
    fireEvent.click(cell(5));
    fireEvent.click(screen.getByText('斜向会签练习 · 无需通关'));
    click(/抽斜线练习/);
  };
  click('演练模式');
  click('保存当前局');
  takePractice();
  click('读取存档（替换当前局）');
  expect(screen.queryByText(/对照步（/)).not.toBeInTheDocument();
  expect(cell(5)).not.toHaveAccessibleName(/演练起点/);
  expect(screen.queryByRole('button', { name: '结束练习，返回原棋盘' })).not.toBeInTheDocument();
  takePractice();
  click(/领取今日全员抄送/);
  expect(screen.queryByText(/对照步（/)).not.toBeInTheDocument();
  expect(cell(5)).not.toHaveAccessibleName(/演练起点/);
  expect(screen.queryByRole('button', { name: '结束练习，返回原棋盘' })).not.toBeInTheDocument();
});

test('the fixed stamp challenge is an exact four-step puzzle and returning does not overwrite the saved original', () => {
  render(<Game />);
  fireEvent.click(cell(0));
  const original = read();
  click('保存当前局');
  const raw = window.localStorage.getItem(SAVE_KEY);
  const open = () => fireEvent.click(screen.getByText('斜向会签练习 · 无需通关'));
  open();
  expect(read()).toEqual(original);
  click('公章作废 · 固定 4 步题');
  const stamp = read();
  expect(lit(stamp)).toEqual([1, 2, 4, 7, 8, 11, 13, 14]);
  expect(screen.getByText('番外 · 公章作废')).toBeInTheDocument();
  expect(cell(0)).toHaveFocus();
  const moves = diagonalRules.solve(stamp)!;
  expect(moves).toHaveLength(4);
  click('求助同事');
  expect(cell(moves[0])).toHaveAccessibleName(/建议点击/);
  fireEvent.click(cell(moves[0]));
  click('重开本关');
  expect(read()).toEqual(stamp);
  moves.forEach(i => fireEvent.click(cell(i)));
  expect(screen.getByText(/公章作废已清空/)).toHaveFocus();
  expect(screen.getByText(/完美摸鱼：4 步/)).toBeInTheDocument();
  click('结束练习，返回原棋盘');
  expect(read()).toEqual(original);
  expect(screen.getByRole('button', { name: '撤销' })).toBeEnabled();
  expect(window.localStorage.getItem(SAVE_KEY)).toBe(raw);
  open();
  click('公章作废 · 固定 4 步题');
  expect(read()).toEqual(stamp);
});

test('a manually saved stamp challenge reloads without changing the save format', () => {
  render(<Game />);
  fireEvent.click(screen.getByText('斜向会签练习 · 无需通关'));
  click('公章作废 · 固定 4 步题');
  fireEvent.click(cell(6));
  const played = read();
  click('保存当前局');
  expect(screen.getByText(/已有存档：公章作废，已操作 1 次/)).toBeInTheDocument();
  expect(JSON.parse(window.localStorage.getItem(SAVE_KEY)!).version).toBe(2);
  click(/重新入职/);
  click('读取存档（替换当前局）');
  expect(read()).toEqual(played);
  expect(screen.getByText('番外 · 公章作废')).toBeInTheDocument();
  click('撤销');
  expect(read()).toEqual(stampBoard());
});

test('full audit has a six-move optimum and does not repeat in hard draws', () => {
  const start = auditBoard();
  const answer = [0, 1, 5, 6, 10, 11];
  expect(start).toEqual(Array(16).fill(true));
  expect(answer.reduce(diagonalRules.toggle, start)).toEqual(empty());
  expect(diagonalRules.solve(start)).toHaveLength(6);
  const every = new Set(Array.from({ length: 2048 }, (_, i) =>
    diagonalBoard(null, true, () => i / 2048).join(',')));
  expect(every.has(start.join(','))).toBe(false);
});

test('full audit is opt-in, has a free strategy clue, and preserves the previous board and stored game', () => {
  render(<Game />);
  fireEvent.click(cell(0));
  const original = read();
  click('保存当前局');
  const saved = window.localStorage.getItem(SAVE_KEY);
  fireEvent.click(screen.getByText(/斜向会签练习 · 无需通关/));
  expect(read()).toEqual(original);
  click('全局审计 · 固定 6 步题');
  expect(read()).toEqual(auditBoard());
  expect(screen.getByText('番外 · 全局审计')).toBeInTheDocument();
  expect(cell(0)).toHaveFocus();
  const clue = screen.getByText('审计思路提示');
  fireEvent.click(clue);
  expect(read()).toEqual(auditBoard());
  fireEvent.click(cell(0));
  click('重开本关');
  expect(read()).toEqual(auditBoard());
  [0, 1, 5, 6, 10, 11].forEach(i => fireEvent.click(cell(i)));
  expect(screen.getByText(/全局审计已清空/)).toHaveFocus();
  expect(screen.getByText(/完美摸鱼：6 步/)).toBeInTheDocument();
  expect(screen.queryByText('分享作废回执')).not.toBeInTheDocument();
  click(/返回原棋盘/);
  expect(read()).toEqual(original);
  expect(window.localStorage.getItem(SAVE_KEY)).toBe(saved);
});

test('optional audit groups track only real moves and never change the puzzle or its save', () => {
  render(<Game />);
  const original = read();
  fireEvent.click(screen.getByText(/斜向会签练习 · 无需通关/));
  click('全局审计 · 固定 6 步题');
  const lens = screen.getByRole('checkbox', { name: '分组审计' });
  expect(lens).not.toBeChecked();
  fireEvent.click(lens);
  expect(cell(0)).toHaveAccessibleName(/A 组/);
  expect(cell(1)).toHaveAccessibleName(/B 组/);
  expect(cell(4)).toHaveAccessibleName(/B 组/);
  expect(read()).toEqual(auditBoard());
  const counts = (a: number, b: number) => expect(screen.getByText(`A 组剩 ${a} 项 · B 组剩 ${b} 项`)).toBeInTheDocument();
  counts(8, 8);
  click('演练模式');
  fireEvent.click(cell(0));
  counts(8, 8);
  click('执行这一步');
  counts(4, 8);
  click('撤销');
  counts(8, 8);
  click('重做');
  counts(4, 8);
  click('重开本关');
  counts(8, 8);
  click('保存当前局');
  expect(window.localStorage.getItem(SAVE_KEY)).not.toContain('auditMarks');
  click(/返回原棋盘/);
  expect(read()).toEqual(original);
  expect(lens).not.toBeInTheDocument();
  click(/读取存档/);
  expect(read()).toEqual(auditBoard());
  expect(screen.getByRole('checkbox', { name: '分组审计' })).not.toBeChecked();
});

test('the single-row board has a six-step optimum and cannot reduce visible tasks on the first move', () => {
  const board = singleRowBoard();
  expect(lit(board)).toEqual([4, 5, 6, 7]);
  expect(diagonalRules.solve(board)).toHaveLength(6);
  const next = board.map((_, i) => diagonalRules.toggle(board, i));
  expect(next.every(state => lit(state).length >= 4)).toBe(true);
  expect(next.some(state => lit(state).length > 4 && diagonalRules.solve(state)?.length === 5)).toBe(true);
  const hardBoards = new Set(Array.from({ length: 2048 }, (_, i) =>
    diagonalBoard(null, true, () => i / 2048).join(',')));
  expect(hardBoards.has(board.join(','))).toBe(false);
});

test('single-row practice starts explicitly, restarts, wins in six moves and can return to the original', () => {
  render(<Game />);
  fireEvent.click(cell(0));
  fireEvent.click(cell(1));
  click('撤销');
  const original = read();
  click('保存当前局');
  const saved = window.localStorage.getItem(SAVE_KEY);
  fireEvent.click(screen.getByText(/斜向会签练习 · 无需通关/));
  expect(read()).toEqual(original);
  click('只剩一行 · 固定 6 步题');
  expect(read()).toEqual(singleRowBoard());
  expect(cell(0)).toHaveFocus();
  fireEvent.click(screen.getByText('只剩一行 · 思路提示'));
  expect(read()).toEqual(singleRowBoard());
  fireEvent.click(screen.getByRole('checkbox', { name: '分组审计' }));
  expect(screen.getByText('A 组剩 2 项 · B 组剩 2 项')).toBeInTheDocument();
  fireEvent.click(cell(0));
  expect(lit(read())).toHaveLength(6);
  click('重开本关');
  expect(read()).toEqual(singleRowBoard());
  diagonalRules.solve(singleRowBoard())!.forEach(i => fireEvent.click(cell(i)));
  expect(screen.getByText(/只剩一行已清空/)).toHaveFocus();
  expect(screen.getByText(/完美摸鱼：6 步/)).toBeInTheDocument();
  expect(screen.queryByText('分享审计回执')).not.toBeInTheDocument();
  click(/返回原棋盘/);
  expect(read()).toEqual(original);
  expect(screen.getByRole('button', { name: '重做' })).toBeEnabled();
  expect(window.localStorage.getItem(SAVE_KEY)).toBe(saved);
});

test('the top row cannot be cleared because every press preserves opposite-corner parity', () => {
  const top = empty().map((_, i) => i < 4);
  expect(diagonalRules.solve(top)).toBeNull();
  expect(diagonalRules.solve(singleRowBoard())).toHaveLength(6);
  for (let i = 0; i < 16; i++) {
    const flipped = diagonalRules.toggle(top, i);
    expect(flipped[0]).not.toBe(flipped[15]);
  }
});

test('the prediction reveals feedback without replacing a daily game or starting the impossible board', () => {
  render(<Game />);
  click(/领取今日全员抄送/);
  fireEvent.click(cell(0));
  fireEvent.click(cell(1));
  click('撤销');
  const original = read();
  click('保存当前局');
  const saved = window.localStorage.getItem(SAVE_KEY);
  fireEvent.click(screen.getByText(/斜向会签练习 · 无需通关/));
  const summary = screen.getByText('哪张能下班？ · 双棋盘判断题');
  const activity = within(screen.getByLabelText('哪张能下班？ · 双棋盘判断题'));
  fireEvent.click(summary);
  expect(activity.getByRole('img', { name: '棋盘 A：第一行四格有待办，其余为空' })).toBeInTheDocument();
  expect(activity.getByRole('img', { name: '棋盘 B：第二行四格有待办，其余为空' })).toBeInTheDocument();
  expect(activity.getByRole('status')).toBeEmptyDOMElement();
  expect(activity.queryByText('查看理由')).not.toBeInTheDocument();
  click('选 A');
  expect(activity.getByRole('status')).toHaveTextContent('A 无法清空');
  expect(activity.queryByRole('button', { name: /试走 B/ })).not.toBeInTheDocument();
  expect(activity.getByLabelText('查看理由')).not.toHaveAttribute('open');
  click('选 B');
  expect(activity.getByRole('status')).toHaveTextContent('B 可以清空');
  expect(read()).toEqual(original);
  expect(screen.getByRole('button', { name: '重做' })).toBeEnabled();
  expect(window.localStorage.getItem(SAVE_KEY)).toBe(saved);
  click(/试走 B/);
  expect(read()).toEqual(singleRowBoard());
  expect(cell(0)).toHaveFocus();
  click(/返回原棋盘/);
  expect(read()).toEqual(original);
  expect(screen.getByRole('button', { name: '重做' })).toBeEnabled();
  expect(window.localStorage.getItem(SAVE_KEY)).toBe(saved);
});

test('the busy board takes two moves only if the first move adds tasks', () => {
  const board = busyBoard();
  expect(lit(board)).toEqual([2, 7, 8, 13]);
  expect(diagonalRules.solve(board)).toHaveLength(2);
  const openings = board.map((_, i) => diagonalRules.toggle(board, i));
  const shortest = openings.filter(next => diagonalRules.solve(next)?.length === 1);
  const reductions = openings.filter(next => lit(next).length < 4);
  expect(shortest.map(next => lit(next).length)).toEqual([6, 6]);
  expect(reductions.map(next => [lit(next).length, diagonalRules.solve(next)?.length])).toEqual(
    Array.from({ length: 4 }, () => [2, 3])
  );
});

test('busy practice can be previewed, won and left without losing a daily game', () => {
  render(<Game />);
  click(/领取今日全员抄送/);
  fireEvent.click(cell(0));
  click('撤销');
  const original = read();
  click('保存当前局');
  const saved = window.localStorage.getItem(SAVE_KEY);
  fireEvent.click(screen.getByText(/斜向会签练习 · 无需通关/));
  expect(read()).toEqual(original);
  click('越忙越快 · 固定 2 步题');
  expect(cell(0)).toHaveFocus();
  expect(read()).toEqual(busyBoard());
  fireEvent.click(screen.getByText('越忙越快 · 思路提示'));
  expect(read()).toEqual(busyBoard());
  const [first, second] = diagonalRules.solve(busyBoard())!;
  fireEvent.click(cell(first));
  expect(lit(read())).toHaveLength(6);
  click('重开本关');
  expect(read()).toEqual(busyBoard());
  fireEvent.click(cell(first));
  fireEvent.click(cell(second));
  expect(screen.getByText(/越忙越快已清空/)).toHaveFocus();
  expect(screen.getByText(/完美摸鱼：2 步/)).toBeInTheDocument();
  click(/返回原棋盘/);
  expect(read()).toEqual(original);
  expect(screen.getByRole('button', { name: '重做' })).toBeEnabled();
  expect(window.localStorage.getItem(SAVE_KEY)).toBe(saved);
});


test('the optional two-move budget stops a failed attempt, refunds undo, and preserves normal practice', () => {
  render(<Game />);
  const original = read();
  fireEvent.click(screen.getByText(/斜向会签练习 · 无需通关/));
  click('越忙越快 · 两步限额');
  expect(screen.getByText(/本轮还可走 2 步/)).toBeInTheDocument();
  fireEvent.click(cell(0));
  expect(screen.getByText(/本轮还可走 1 步/)).toBeInTheDocument();
  fireEvent.click(cell(0));
  const failed = screen.getByText(/两步额度用完了/);
  expect(failed).toHaveFocus();
  expect(read()).toEqual(busyBoard());
  expect(cell(1)).toBeDisabled();
  expect(screen.getByRole('button', { name: '求助同事' })).toBeDisabled();
  fireEvent.click(cell(1));
  expect(read()).toEqual(busyBoard());
  click('撤销');
  expect(screen.getByText(/本轮还可走 1 步/)).toBeInTheDocument();
  click('重做');
  expect(screen.getByText(/两步额度用完了/)).toHaveFocus();
  click('重开本关');
  expect(screen.getByText(/本轮还可走 2 步/)).toBeInTheDocument();
  const [a, b] = diagonalRules.solve(busyBoard())!;
  fireEvent.click(cell(0));
  click('撤销');
  fireEvent.click(cell(a));
  fireEvent.click(cell(b));
  expect(screen.getByText(/完美摸鱼：2 步/)).toBeInTheDocument();
  expect(screen.queryByText(/两步额度用完了/)).not.toBeInTheDocument();
  click(/返回原棋盘/);
  expect(read()).toEqual(original);
  fireEvent.click(screen.getByText(/斜向会签练习 · 无需通关/));
  click('越忙越快 · 固定 2 步题');
  for (let i = 0; i < 3; i++) fireEvent.click(cell(0));
  expect(cell(1)).not.toBeDisabled();
  expect(screen.queryByText(/本轮还可走/)).not.toBeInTheDocument();
});
