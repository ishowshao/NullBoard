import { fireEvent, render, screen, within } from '@testing-library/react';
import Game from './Game';
import { toggleCopyAll } from './game';
import { SAVE_KEY } from './gameSave';
import { QUEUE_BOARD, QUEUE_CAP } from './QueueLimit';

function solve(cap: number) {
  const key = (board: boolean[]) => board.reduce((mask, on, i) => on ? mask | (1 << i) : mask, 0);
  const q = [{ board: QUEUE_BOARD, path: [] as number[] }];
  const seen = new Set([key(QUEUE_BOARD)]);
  for (let pos = 0; pos < q.length; pos++) {
    const { board, path } = q[pos];
    if (!board.some(Boolean)) return path;
    for (let i = 0; i < board.length; i++) {
      const next = toggleCopyAll(board, i);
      const id = key(next);
      if (seen.has(id) || next.filter(Boolean).length > cap) continue;
      seen.add(id);
      q.push({ board: next, path: [...path, i] });
    }
  }
  return null;
}

test('queue-cap fixture offers a real peak-versus-speed tradeoff', () => {
  expect(solve(16)).toHaveLength(6);
  expect(solve(8)).toHaveLength(6);
  expect(solve(7)).toHaveLength(8);
  expect(solve(6)).toBeNull();
});

test('queue limit refuses over-cap presses, allows both routes, and preserves the main save and redo', () => {
  localStorage.removeItem(SAVE_KEY);
  render(<Game />);
  const main = screen.getAllByRole('button', { name: /^第\d行第\d列/ });
  fireEvent.click(main[0]);
  fireEvent.click(screen.getByRole('button', { name: '撤销' }));
  fireEvent.click(screen.getByRole('button', { name: '保存当前局' }));
  const saved = localStorage.getItem(SAVE_KEY);
  const before = main.map(cell => cell.getAttribute('aria-pressed'));
  fireEvent.click(screen.getByText('最后一张工单 · 七步下班'));
  fireEvent.click(screen.getByText('待办熔断 · 同题三挑战'));
  fireEvent.click(screen.getByRole('button', { name: '挑战待办上限' }));
  const panel = within(screen.getByRole('region', { name: '待办熔断棋盘' }));
  const cells = panel.getAllByRole('button', { name: /^熔断第/ });
  const expectStart = () => expect(cells.map(cell => cell.getAttribute('aria-pressed') === 'true')).toEqual(QUEUE_BOARD);
  const status = () => panel.getByRole('status');
  expect(cells[0]).toHaveFocus();
  const blocked = QUEUE_BOARD.findIndex((_, i) => toggleCopyAll(QUEUE_BOARD, i).filter(Boolean).length > 7);
  fireEvent.click(cells[blocked]);
  expectStart();
  expect(status()).toHaveTextContent('已用 0 步');
  expect(status()).toHaveTextContent('不计步');
  expect(panel.getByRole('button', { name: '撤销熔断一步' })).toBeDisabled();
  const capped = solve(7)!;
  fireEvent.click(cells[capped[0]]);
  expect(status()).toHaveTextContent('已用 1 步');
  fireEvent.click(panel.getByRole('button', { name: '撤销熔断一步' }));
  expectStart();
  capped.forEach(i => fireEvent.click(cells[i]));
  expect(status()).toHaveTextContent('用了 8 步，峰值 7 项');
  expect(status()).toHaveFocus();
  fireEvent.click(panel.getByRole('button', { name: '换目标：最快清空' }));
  expectStart();
  solve(8)!.forEach(i => fireEvent.click(cells[i]));
  expect(status()).toHaveTextContent('用了 6 步，峰值 8 项');
  fireEvent.click(panel.getByRole('button', { name: '重开熔断' }));
  expectStart();
  fireEvent.click(panel.getByRole('button', { name: '退出熔断' }));
  expect(screen.getByRole('button', { name: '挑战最快清空' })).toHaveFocus();
  expect(main.map(cell => cell.getAttribute('aria-pressed'))).toEqual(before);
  expect(screen.getByRole('button', { name: '重做' })).toBeEnabled();
  expect(localStorage.getItem(SAVE_KEY)).toBe(saved);
  localStorage.removeItem(SAVE_KEY);
});

test('invited queue explains its rule and previews cap or move without touching history', () => {
  window.history.replaceState({}, '', '/NullBoard/?challenge=queue');
  try {
    render(<Game />);
    const rule = screen.getByText(/点任意格，翻转它所在的整行和整列/);
    expect(rule).toBeVisible();
    expect(screen.queryByRole('region', { name: '待办熔断棋盘' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '挑战待办上限' }));
    const region = screen.getByRole('region', { name: '待办熔断棋盘' });
    expect(region).toHaveAccessibleDescription(/交点只翻一次/);
    const panel = within(region);
    const button = (name: string) => panel.getByRole('button', { name });
    const cells = panel.getAllByRole('button', { name: /^熔断第/ });
    const board = () => cells.map(cell => cell.getAttribute('aria-pressed') === 'true');
    const peaks = () => panel.getByRole('status');
    const available = QUEUE_BOARD.map((_, i) => toggleCopyAll(QUEUE_BOARD, i).filter(Boolean).length);
    const blocked = available.findIndex(n => n > QUEUE_CAP);
    const allowed = available.findIndex(n => n <= QUEUE_CAP);
    fireEvent.click(button('熔断演练'));
    fireEvent.click(cells[blocked], { detail: 0 });
    expect(peaks()).toHaveFocus();
    expect(peaks()).toHaveTextContent(/已用 0 步.*峰值 6.*超过 7 项/);
    expect(board()).toEqual(QUEUE_BOARD);
    expect(cells.filter(cell => cell.classList.contains('task-preview'))).toHaveLength(7);
    expect(button('执行熔断这一步')).toBeDisabled();
    fireEvent.click(button('取消熔断演练'));
    expect(cells[blocked]).toHaveFocus();
    expect(board()).toEqual(QUEUE_BOARD);
    fireEvent.click(cells[allowed]);
    expect(peaks()).toHaveTextContent(/已用 0 步.*尚未计步/);
    fireEvent.click(button('执行熔断这一步'));
    expect(board()).toEqual(toggleCopyAll(QUEUE_BOARD, allowed));
    expect(cells[allowed]).toHaveFocus();
    expect(peaks()).toHaveTextContent('已用 1 步');
    fireEvent.click(cells[blocked]);
    fireEvent.click(button('撤销熔断一步'));
    expect(board()).toEqual(QUEUE_BOARD);
    expect(peaks()).not.toHaveTextContent('演练：');
    fireEvent.click(cells[blocked]);
    fireEvent.click(button('换目标：最快清空'));
    expect(peaks()).not.toHaveTextContent('演练：');
    fireEvent.click(cells[blocked]);
    expect(button('执行熔断这一步')).toBeEnabled();
    fireEvent.click(button('执行熔断这一步'));
    expect(peaks()).toHaveTextContent(`已用 1 步 · 峰值 ${available[blocked]} 项`);
    fireEvent.click(button('退出熔断'));
    fireEvent.click(screen.getByRole('button', { name: '挑战待办上限' }));
    expect(screen.getByRole('button', { name: '熔断演练' })).toHaveAttribute('aria-pressed', 'false');
  } finally {
    window.history.replaceState({}, '', '/');
  }
});

test('six-step low-peak challenge enforces both limits, recovers through undo, and rewards the optimal route', () => {
  window.history.replaceState({}, '', '/NullBoard/?challenge=queue');
  try {
    render(<Game />);
    fireEvent.click(screen.getByRole('button', { name: '挑战六步低峰' }));
    const panel = within(screen.getByRole('region', { name: '待办熔断棋盘' }));
    const button = (name: string) => panel.getByRole('button', { name });
    const cells = panel.getAllByRole('button', { name: /^熔断第/ });
    const status = panel.getByRole('status');
    const counts = QUEUE_BOARD.map((_, i) => toggleCopyAll(QUEUE_BOARD, i).filter(Boolean).length);
    const allowed = counts.findIndex(n => n <= 8);
    const blocked = counts.findIndex(n => n > 8);
    expect(status).toHaveTextContent('剩余 6 步，上限 8 项');
    fireEvent.click(button('熔断演练'));
    fireEvent.click(cells[blocked]);
    expect(button('执行熔断这一步')).toBeDisabled();
    expect(status).toHaveTextContent('超过 8 项');
    expect(status).toHaveTextContent('已用 0 步');
    fireEvent.click(button('熔断演练'));
    fireEvent.click(cells[blocked]);
    expect(status).toHaveTextContent('不计步');
    for (let i = 0; i < 6; i++) fireEvent.click(cells[allowed]);
    expect(status).toHaveTextContent('六步额度用完');
    expect(status).toHaveFocus();
    expect(cells.every(cell => (cell as HTMLButtonElement).disabled)).toBe(true);
    fireEvent.click(button('撤销熔断一步'));
    expect(status).toHaveTextContent('剩余 1 步');
    expect(cells[0]).toHaveFocus();
    expect(cells[allowed]).toBeEnabled();
    fireEvent.click(button('重开熔断'));
    expect(status).toHaveTextContent('剩余 6 步');
    solve(8)!.forEach(i => fireEvent.click(cells[i]));
    expect(status).toHaveTextContent('用了 6 步，峰值 8 项');
    expect(status).toHaveTextContent('双指标通过');
    expect(status).toHaveFocus();
    fireEvent.click(button('换目标：最快清空'));
    solve(16)!.forEach(i => fireEvent.click(cells[i]));
    expect(status).toHaveTextContent('六步已经最快');
    expect(status).toHaveTextContent('峰值还可以压到 8 项');
    fireEvent.click(button('重开熔断'));
    solve(8)!.forEach(i => fireEvent.click(cells[i]));
    expect(status).toHaveTextContent('通过低峰考核');
    fireEvent.click(button('换目标：六步低峰'));
    expect(status).toHaveTextContent('剩余 6 步，上限 8 项');
    fireEvent.click(button('退出熔断'));
    expect(screen.getByRole('button', { name: '挑战最快清空' })).toHaveFocus();
  } finally {
    window.history.replaceState({}, '', '/');
  }
});
