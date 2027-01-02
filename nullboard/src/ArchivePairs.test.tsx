import { fireEvent, render, screen, within } from '@testing-library/react';
import Game from './Game';
import { INITIAL_QUEUE, PAIR_LIMIT, processPair, minimumArchiveMoves, archiveModes, sharedArchiveMode, archiveModeUrl, verifyPaperArchive } from './ArchivePairs';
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

test.each([
  ['warmup', [0,1,0,0,1,0]],
  ['rush', [0,1,0,2,1,0,3,2,1,0]],
] as const)('%s budget is the exact shortest distance', (mode, winningMoves) => {
  const config = archiveModes[mode];
  const seen = new Set<string>([config.queue]);
  let frontier: string[] = [config.queue];
  for (let depth = 0; depth < config.limit; depth++) {
    expect(frontier).not.toContain('');
    const next: string[] = [];
    for (const queue of frontier) {
      for (let i = 0; i < queue.length - 1; i++) {
        const arr = queue.split('');
        if (arr[i] === arr[i+1]) arr.splice(i, 2);
        else [arr[i], arr[i+1]] = [arr[i+1], arr[i]];
        const key = arr.join('');
        if (!seen.has(key)) { seen.add(key); next.push(key); }
      }
    }
    frontier = next;
  }
  expect(frontier).toContain('');
  expect(Array.from(winningMoves as readonly number[]).reduce<string>(processPair, config.queue)).toBe('');
});

test('selecting work does not begin; warmup wins, exit permits rush, restart and invite stay on selected tier', () => {
  render(<Game />);
  fireEvent.click(screen.getByText('工单归档 · 相邻工单互相注销'));
  fireEvent.click(screen.getByRole('radio', { name: '轻量归档 · 6 步' }));
  expect(screen.getByText(/起始顺序：A B A B C D C D/)).toBeInTheDocument();
  expect(screen.queryByRole('region', { name: '工单归档队伍' })).not.toBeInTheDocument();
  fireEvent.click(screen.getByText('邀请朋友玩「工单归档」'));
  const link = screen.getByRole('textbox', { name: '同题链接（手动复制，不会自动发布）' });
  expect(link).toHaveValue(archiveModeUrl('warmup'));
  fireEvent.click(screen.getByRole('button', { name: '开始工单归档' }));
  expect(screen.queryByRole('radio', { name: '硬核归档 · 10 步' })).not.toBeInTheDocument();
  [0,1,0,0,1,0].forEach(i => fireEvent.click(moves()[i]));
  expect(panel().getByRole('status')).toHaveTextContent('6 步归档清空');
  expect((link as HTMLTextAreaElement).value).toContain(archiveModeUrl('warmup'));
  fireEvent.click(panel().getByRole('button', { name: '退出归档' }));
  fireEvent.click(screen.getByRole('radio', { name: '硬核归档 · 10 步' }));
  expect(link).toHaveValue(archiveModeUrl('rush'));
  fireEvent.click(screen.getByRole('button', { name: '开始工单归档' }));
  expect(panel().getByRole('status')).toHaveTextContent('剩 10 步 · 8 张');
  fireEvent.click(moves()[0]);
  fireEvent.click(panel().getByRole('button', { name: '重开归档' }));
  expect(panel().getByRole('status')).toHaveTextContent('剩 10 步 · 8 张');
});

test('rush link selects the exact challenge without starting and does not accept arbitrary or ambiguous variants', () => {
  expect(sharedArchiveMode('?challenge=pairs&queue=rush')).toBe('rush');
  expect(sharedArchiveMode('?queue=warmup')).toBe('warmup');
  expect(sharedArchiveMode('?queue=rush&queue=warmup')).toBe('standard');
  expect(sharedArchiveMode('?queue=custom')).toBe('standard');
  window.history.replaceState({}, '', '/NullBoard/?challenge=pairs&queue=rush');
  try {
    render(<Game />);
    expect(screen.getByRole('radio', {name: '硬核归档 · 10 步'})).toBeChecked();
    expect(screen.queryByRole('region', { name: '工单归档队伍' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '开始工单归档' }));
    [0,1,0,2,1,0,3,2,1,0].forEach(i => fireEvent.click(moves()[i]));
    expect(panel().getByRole('status')).toHaveTextContent('10 步归档清空');
    expect(panel().getByRole('status')).toHaveFocus();
    fireEvent.click(screen.getByText('分享归档回执'));
    expect((screen.getByRole('textbox', {name: '同题链接（手动复制，不会自动发布）'}) as HTMLTextAreaElement).value).toContain(archiveModeUrl('rush'));
  } finally {
    window.history.replaceState({}, '', '/');
  }
});

test('three archive stamps unlock a combined receipt and explicit next tiers, without touching the main game', () => {
  localStorage.removeItem(SAVE_KEY);
  render(<Game />);
  const main = screen.getAllByRole('button', { name: /^第\d行第\d列/ });
  fireEvent.click(main[0]);
  fireEvent.click(screen.getByRole('button', { name: '保存当前局' }));
  const snapshot = main.map(cell => cell.getAttribute('aria-pressed'));
  const saved = localStorage.getItem(SAVE_KEY);
  fireEvent.click(screen.getByText('工单归档 · 相邻工单互相注销'));
  const progress = () => screen.getByLabelText('本次访问归档进度');
  expect(progress()).toHaveTextContent('0 / 3');
  fireEvent.click(screen.getByRole('radio', { name: '轻量归档 · 6 步' }));
  expect(progress()).toHaveTextContent('0 / 3');
  fireEvent.click(screen.getByRole('button', { name: '开始工单归档' }));
  // Exhausting the budget never earns a stamp.
  for (let i = 0; i < 6; i++) fireEvent.click(moves()[0]);
  expect(progress()).toHaveTextContent('0 / 3');
  expect(panel().queryByRole('button', { name: /继续.*归档/ })).not.toBeInTheDocument();
  fireEvent.click(panel().getByRole('button', { name: '重开归档' }));
  [0,1,0,0,1,0].forEach(i => fireEvent.click(moves()[i]));
  expect(progress()).toHaveTextContent('1 / 3');
  expect(panel().getByRole('status')).toHaveFocus();
  expect(panel().getByRole('status')).toHaveTextContent('6 步归档清空');
  expect(screen.queryByText('三档全清 · 零工单归档员证书')).not.toBeInTheDocument();
  // Replaying the final move and restarting the same tier don't duplicate a stamp.
  fireEvent.click(panel().getByRole('button', {name: '撤销归档一步'}));
  expect(progress()).toHaveTextContent('1 / 3');
  fireEvent.click(moves()[0]);
  expect(progress()).toHaveTextContent('1 / 3');
  fireEvent.click(panel().getByRole('button', { name: '继续标准归档 · 8 步 →' }));
  expect(panel().getByRole('status')).toHaveTextContent('剩 8 步 · 8 张');
  expect(moves()[0]).toHaveFocus();
  route.forEach(i => fireEvent.click(moves()[i]));
  expect(progress()).toHaveTextContent('2 / 3');
  fireEvent.click(panel().getByRole('button', { name: '继续硬核归档 · 10 步 →' }));
  expect(panel().getByRole('status')).toHaveTextContent('剩 10 步 · 8 张');
  [0,1,0,2,1,0,3,2,1,0].forEach(i => fireEvent.click(moves()[i]));
  expect(progress()).toHaveTextContent('3 / 3');
  expect(panel().queryByRole('button', { name: /继续.*归档/ })).not.toBeInTheDocument();
  fireEvent.click(screen.getByText('三档全清 · 零工单归档员证书'));
  const certificate = screen.getByRole('textbox', { name: '三档通关回执（手动复制，不会自动发布）' });
  expect(certificate).toHaveAttribute('readonly');
  for (const id of ['warmup','standard','rush'] as const) expect((certificate as HTMLTextAreaElement).value).toContain(archiveModeUrl(id));
  fireEvent.click(panel().getByRole('button', {name: '退出归档'}));
  expect(progress()).toHaveTextContent('3 / 3');
  expect(screen.getByText('三档全清 · 零工单归档员证书')).toBeInTheDocument();
  expect(main.map(cell => cell.getAttribute('aria-pressed'))).toEqual(snapshot);
  expect(localStorage.getItem(SAVE_KEY)).toBe(saved);
  localStorage.removeItem(SAVE_KEY);
});

test('winning a shared hard tier nominates the first missing tier; stamps survive museum but not a new visit', () => {
  window.history.replaceState({}, '', '/NullBoard/?challenge=pairs&queue=rush');
  try {
    const { unmount } = render(<Game />);
    fireEvent.click(screen.getByRole('button', { name: '开始工单归档' }));
    [0,1,0,2,1,0,3,2,1,0].forEach(i => fireEvent.click(moves()[i]));
    expect(screen.getByLabelText('本次访问归档进度')).toHaveTextContent('1 / 3');
    expect(panel().getByRole('button', { name: '继续轻量归档 · 6 步 →' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /参观旧版无用工具博物馆/ }));
    fireEvent.click(screen.getByRole('button', {name: /返回清空待办局/}));
    expect(screen.getByLabelText('本次访问归档进度')).toHaveTextContent('1 / 3');
    expect(screen.getByRole('radio', {name: '硬核归档 · 10 步'})).toBeChecked();
    unmount();
    render(<Game />);
    expect(screen.getByLabelText('本次访问归档进度')).toHaveTextContent('0 / 3');
  } finally {
    window.history.replaceState({}, '', '/');
  }
});

test('minimum moves equals independent reverse BFS for every reachable archive queue', () => {
  const distances = new Map<string, number>([['', 0]]);
  const pending = [''];
  for (let head = 0; head < pending.length; head++) {
    const queue = pending[head];
    const depth = distances.get(queue)!;
    expect(minimumArchiveMoves(queue)).toBe(depth);
    const previous = [];
    for (let i = 0; i + 1 < queue.length; i++) {
      if (queue[i] !== queue[i + 1]) previous.push(queue.slice(0, i) + queue[i + 1] + queue[i] + queue.slice(i + 2));
    }
    for (const label of 'ABCD') {
      if (queue.includes(label)) continue;
      for (let i = 0; i <= queue.length; i++) previous.push(queue.slice(0, i) + label + label + queue.slice(i));
    }
    for (const state of previous) {
      if (!distances.has(state)) { distances.set(state, depth + 1); pending.push(state); }
    }
  }
  expect(distances.size).toBe(2921);
});

test('optional archive feasibility check never reveals a move, never spends a step, and resets after actions', () => {
  render(<Game />);
  fireEvent.click(screen.getByText('工单归档 · 相邻工单互相注销'));
  const checkName = '检查剩余步数（不剧透）';
  expect(screen.queryByRole('button', {name: checkName})).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', {name: '开始工单归档'}));
  const check = () => fireEvent.click(panel().getByRole('button', {name: checkName}));
  const yes = '按当前剩余步数，还有解。';
  const no = '当前剩余步数不足，可撤销后再试。';
  const noFeedback = () => {
    expect(screen.queryByText(yes)).not.toBeInTheDocument();
    expect(screen.queryByText(no)).not.toBeInTheDocument();
  };
  noFeedback();
  check();
  expect(panel().getByText(yes)).toBeInTheDocument();
  expect(panel().getByRole('status')).toHaveTextContent('剩 8 步 · 8 张');
  fireEvent.click(moves()[0]); // optimal first move
  noFeedback();
  check();
  expect(panel().getByText(yes)).toBeInTheDocument();
  fireEvent.click(moves()[0]); // undo by exchanging again wastes two moves
  noFeedback();
  check();
  expect(panel().getByText(no)).toBeInTheDocument();
  expect(panel().getByRole('status')).toHaveTextContent('剩 6 步 · 8 张');
  fireEvent.click(panel().getByRole('button', {name: '撤销归档一步'}));
  noFeedback();
  check();
  expect(panel().getByText(yes)).toBeInTheDocument();
  fireEvent.click(panel().getByRole('button', {name: '重开归档'}));
  noFeedback();
  check();
  fireEvent.click(panel().getByRole('button', {name: '退出归档'}));
  noFeedback();
  fireEvent.click(screen.getByRole('radio', {name: '轻量归档 · 6 步'}));
  fireEvent.click(screen.getByRole('button', {name: '开始工单归档'}));
  noFeedback();
  check();
  expect(panel().getByText(yes)).toBeInTheDocument();
  [0,1,0,0,1,0].forEach(i => fireEvent.click(moves()[i]));
  expect(screen.queryByRole('button', {name: checkName})).not.toBeInTheDocument();
  noFeedback();
  fireEvent.click(panel().getByRole('button', {name: '继续标准归档 · 8 步 →'}));
  noFeedback();
});

test('paper checker accepts legal complete records and refuses invalid or incomplete moves without spoilers', () => {
  expect(verifyPaperArchive('standard', route.map(i => i + 1).join(' '))).toContain('8 步清空');
  expect(verifyPaperArchive('warmup', '1，2,1 1 2 1')).toContain('6 步清空');
  expect(verifyPaperArchive('rush', '1 2 1 3 2 1 4 3 2 1')).toContain('10 步清空');
  expect(verifyPaperArchive('standard', '1 2 7')).toContain('第 3 步无效');
  expect(verifyPaperArchive('warmup', '1')).toContain('还有 8 张');
  expect(verifyPaperArchive('warmup', '1 2 1 1 2 1 1')).toContain('超过 6 步');
  expect(verifyPaperArchive('warmup', '1.2')).toContain('编号');
  expect(verifyPaperArchive('warmup', '')).toContain('请填写');
});

test('paper card is always initial, validates independently and clears stale answers on tier change', () => {
  window.history.replaceState({}, '', '/NullBoard/?challenge=pairs');
  const {unmount} = render(<Game />);
  const progress = screen.getByLabelText('本次访问归档进度');
  fireEvent.click(screen.getByText('抄到纸上 · 归档交接单'));
  const paper = screen.getByRole('textbox', {name: '归档题面（手动复制，不含当前走法）'});
  expect((paper as HTMLTextAreaElement).value).toContain('工单：A B A C D B C D');
  const answer = screen.getByRole('textbox', {name: /核对纸上记录/});
  fireEvent.change(answer, { target: { value: route.map(i => i + 1).join(' ') } });
  fireEvent.click(screen.getByRole('button', {name: '核对纸上归档'}));
  expect(screen.getByText(/核对通过：8 步清空/)).toBeInTheDocument();
  expect(progress).toHaveTextContent('0 / 3');
  expect(screen.queryByRole('region', {name: '工单归档队伍'})).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', {name: '开始工单归档'}));
  fireEvent.click(moves()[0]);
  expect((paper as HTMLTextAreaElement).value).toContain('工单：A B A C D B C D');
  fireEvent.change(answer, {target: { value: '1' }});
  expect(screen.queryByText(/核对通过/)).not.toBeInTheDocument();
  expect(panel().getByRole('status')).toHaveTextContent('剩 7 步');
  fireEvent.click(screen.getByRole('button', {name: '退出归档'}));
  fireEvent.click(screen.getByRole('radio', {name: /轻量归档/}));
  fireEvent.click(screen.getByText('抄到纸上 · 归档交接单'));
  expect(screen.getByRole('textbox', {name: /核对纸上记录/})).toHaveValue('');
  expect((screen.getByRole('textbox', {name: '归档题面（手动复制，不含当前走法）'}) as HTMLTextAreaElement).value).toContain('工单：A B A B C D C D');
  expect(progress).toHaveTextContent('0 / 3');
  unmount();
  window.history.replaceState({}, '', '/');
});
