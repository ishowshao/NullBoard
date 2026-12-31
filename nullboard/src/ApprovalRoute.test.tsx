import { fireEvent, render, screen, within } from '@testing-library/react';
import Game from './Game';
import { availableRouteMoves, ROUTE_START, ROUTE_END, ROUTE_TOTAL } from './ApprovalRoute';
import { SAVE_KEY } from './gameSave';
import { sharedFixedChallenge } from './stampShare';

const solution = [22, 23, 18, 19, 14, 13, 8, 3, 2, 7, 6, 1, 0, 5, 10, 11, 16, 21, 20];
const panel = () => within(screen.getByRole('region', { name: '单线审批棋盘' }));
const cells = () => panel().getAllByRole('button', { name: /^审批第/ });

test('the fixed board has exactly one complete route and genuine wrong turns', () => {
  const routes: number[][] = [];
  function visit(path: number[]) {
    if (path.length === ROUTE_TOTAL && path[path.length - 1] === ROUTE_END) routes.push(path);
    else availableRouteMoves(path).forEach(i => visit([...path, i]));
  }
  expect(availableRouteMoves([ROUTE_START])).toEqual([23, 21]);
  visit([ROUTE_START]);
  expect(routes).toEqual([solution]);
});

test('no premature end or illegal moves, dead end recoverable, undo and restart, victory and manual receipt stay independent', () => {
  localStorage.removeItem(SAVE_KEY);
  render(<Game />);
  const main = screen.getAllByRole('button', { name: /^第\d行第\d列/ });
  fireEvent.click(main[0]);
  fireEvent.click(screen.getByRole('button', { name: '撤销' }));
  fireEvent.click(screen.getByRole('button', { name: '保存当前局' }));
  const saved = localStorage.getItem(SAVE_KEY);
  const before = main.map(c => c.getAttribute('aria-pressed'));
  fireEvent.click(screen.getByText('单线审批 · 一笔签完'));
  fireEvent.click(screen.getByRole('button', { name: '开始单线审批' }));
  expect(cells()[22]).toHaveFocus();
  fireEvent.keyDown(cells()[22], { key: 'ArrowLeft' });
  expect(cells()[21]).toHaveFocus();
  fireEvent.click(cells()[21]);
  fireEvent.click(cells()[20]);
  expect(panel().getByRole('status')).toHaveTextContent('未交接');
  expect(panel().getByRole('status')).toHaveTextContent('已签 2 / 19');
  fireEvent.click(cells()[16]);
  fireEvent.click(cells()[11]);
  fireEvent.click(cells()[10]);
  fireEvent.click(cells()[5]);
  fireEvent.click(cells()[0]);
  fireEvent.click(cells()[1]);
  fireEvent.click(cells()[6]);
  fireEvent.click(cells()[7]);
  fireEvent.click(cells()[2]);
  fireEvent.click(cells()[3]);
  fireEvent.click(cells()[8]);
  fireEvent.click(cells()[13]);
  fireEvent.click(cells()[14]);
  fireEvent.click(cells()[19]);
  fireEvent.click(cells()[18]);
  fireEvent.click(cells()[23]);
  expect(panel().getByRole('status')).toHaveTextContent('流程卡住了，剩 1 格');
  expect(panel().getByRole('status')).toHaveFocus();
  fireEvent.click(panel().getByRole('button', { name: '撤销交接一步' }));
  expect(cells()[18]).toHaveFocus();
  fireEvent.click(panel().getByRole('button', { name: '重开审批' }));
  expect(cells()[22]).toHaveFocus();
  solution.slice(1).forEach(i => fireEvent.click(cells()[i]));
  expect(panel().getByRole('status')).toHaveTextContent('全部 19 格签完');
  expect(panel().getByRole('status')).toHaveFocus();
  fireEvent.click(panel().getByText('分享零价值审批回执'));
  expect(panel().getByRole('textbox', {name: /回执文案/})).toHaveValue('NullBoard · 单线审批\n签齐 19 格，每个部门恰好一次。文件终于出局。\nhttps://ishowshao.github.io/NullBoard/?challenge=route');
  fireEvent.click(panel().getByRole('button', {name: '撤销交接一步'}));
  expect(panel().queryByText('分享零价值审批回执')).not.toBeInTheDocument();
  fireEvent.click(cells()[20]);
  expect(panel().getByRole('status')).toHaveTextContent('全部 19 格签完');
  fireEvent.click(panel().getByRole('button', {name: '退出审批'}));
  expect(screen.getByRole('button', {name: '开始单线审批'})).toHaveFocus();
  expect(main.map(c => c.getAttribute('aria-pressed'))).toEqual(before);
  expect(localStorage.getItem(SAVE_KEY)).toBe(saved);
  expect(screen.getByRole('button', {name: '重做'})).toBeEnabled();
  localStorage.removeItem(SAVE_KEY);
});

test('shared URL waits for start, excludes other invitations and supports the desk', () => {
  expect(sharedFixedChallenge('?challenge=route')).toBe('route');
  expect(sharedFixedChallenge('?challenge=route&challenge=route')).toBeUndefined();
  window.history.replaceState({}, '', '/NullBoard/?challenge=route');
  try {
    render(<Game />);
    expect(screen.getByRole('heading', {name: '同题挑战 · 单线审批'})).toBeInTheDocument();
    expect(screen.queryByRole('region', {name: '单线审批棋盘'})).not.toBeInTheDocument();
    expect(screen.queryByRole('button', {name: '开始公章作废 →'})).not.toBeInTheDocument();
    fireEvent.click(screen.getByText('番外调度台 · 九种玩法'));
    fireEvent.click(within(screen.getByRole('group', {name: '九种番外玩法'})).getByRole('button', {name: /单线审批/}));
    expect(screen.getByRole('heading', {name: '同题挑战 · 单线审批'})).toHaveFocus();
    fireEvent.click(screen.getByRole('button', {name: '开始单线审批'}));
    expect(cells()[22]).toHaveFocus();
  } finally {
    window.history.replaceState({}, '', '/');
  }
});

test('paper card is available before start and stays blank during progress, win and exit', () => {
  localStorage.removeItem(SAVE_KEY);
  render(<Game />);
  fireEvent.click(screen.getByRole('button', { name: '保存当前局' }));
  const saved = localStorage.getItem(SAVE_KEY);
  fireEvent.click(screen.getByText('单线审批 · 一笔签完'));
  fireEvent.click(screen.getByText('抄到纸上 · 空白审批单'));
  const paper = screen.getByRole('textbox', { name: /空白题面/ });
  const text = [
    'NullBoard · 单线审批',
    '. . . . X', '. . . . X', '. . X . .', 'X . X . .', 'E . S . X',
    'S 收件、E 发件、X 休假、. 待签。只能上下左右走，不可重复或穿过 X，最后到 E。',
    '从 S 起共签 19 格（18 次交接），请画一条完整路线。',
    'https://ishowshao.github.io/NullBoard/?challenge=route',
  ].join('\n');
  expect(paper).toHaveValue(text);
  expect(paper).toHaveAttribute('readonly');
  expect(screen.queryByRole('region', { name: '单线审批棋盘' })).not.toBeInTheDocument();
  fireEvent.focus(paper);
  expect((paper as HTMLTextAreaElement).selectionEnd).toBe(text.length);
  fireEvent.click(screen.getByRole('button', { name: '开始单线审批' }));
  fireEvent.click(cells()[23]);
  expect(panel().getByRole('status')).toHaveTextContent('已签 2 / 19');
  expect(paper).toHaveValue(text);
  fireEvent.click(screen.getByText('抄到纸上 · 空白审批单'));
  fireEvent.click(screen.getByText('抄到纸上 · 空白审批单'));
  expect(panel().getByRole('status')).toHaveTextContent('已签 2 / 19');
  solution.slice(2).forEach(i => fireEvent.click(cells()[i]));
  expect(panel().getByRole('status')).toHaveTextContent('全部 19 格签完');
  expect(paper).toHaveValue(text);
  fireEvent.click(panel().getByRole('button', {name: '退出审批'}));
  expect(screen.getByRole('button', {name: '开始单线审批'})).toHaveFocus();
  expect(paper).toHaveValue(text);
  expect(localStorage.getItem(SAVE_KEY)).toBe(saved);
  localStorage.removeItem(SAVE_KEY);
});
