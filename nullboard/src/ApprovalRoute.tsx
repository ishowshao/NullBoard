import React, { useLayoutEffect, useRef, useState } from 'react';
import { fixedChallengeUrls } from './stampShare';

export const ROUTE_SIZE = 5;
export const ROUTE_START = 22;
export const ROUTE_END = 20;
export const ROUTE_BLOCKED = [4, 9, 12, 15, 17, 24] as const;
export const ROUTE_TOTAL = ROUTE_SIZE ** 2 - ROUTE_BLOCKED.length;
const blocked = new Set<number>(ROUTE_BLOCKED);

const paperCells = Array.from({ length: ROUTE_SIZE ** 2 }, (_, i) =>
  i === ROUTE_START ? 'S' : i === ROUTE_END ? 'E' : blocked.has(i) ? 'X' : '.');
const paperRows = Array.from({ length: ROUTE_SIZE }, (_, row) =>
  paperCells.slice(row * ROUTE_SIZE, (row + 1) * ROUTE_SIZE).join(' '));
const paperRule = 'S 收件、E 发件、X 休假、. 待签。只能上下左右走，不可重复或穿过 X，最后到 E。';
const paperGoal = '从 S 起共签 ' + ROUTE_TOTAL + ' 格（' + (ROUTE_TOTAL - 1) + ' 次交接），请画一条完整路线。';

function RoutePaperCard() {
  return <details className="game-receipt game-paper approval-route-paper">
    <summary>抄到纸上 · 空白审批单</summary>
    <div className="route-paper-card">
      <h3>NullBoard · 空白审批单</h3>
      <div className="route-paper-grid" aria-hidden="true">
        {paperCells.map((cell, i) =>
          <span key={i} className={cell === 'X' ? 'paper-blocked' : ''}>{cell}</span>)}
      </div>
      <p>{paperRule}</p>
      <p>{paperGoal}</p>
      <p className="route-paper-note">纸笔专用 · 截图即可带走</p>
    </div>
    <label htmlFor="approval-route-paper-text">空白题面（手动复制到笔记，不含当前路线）</label>
    <textarea id="approval-route-paper-text" readOnly rows={12}
      value={['NullBoard · 单线审批', ...paperRows, paperRule, paperGoal, fixedChallengeUrls.route].join('\n')}
      onFocus={event => event.currentTarget.select()} />
  </details>;
}

export function routeNeighbors(cell: number): number[] {
  const row = Math.floor(cell / ROUTE_SIZE), col = cell % ROUTE_SIZE;
  return [row > 0 ? cell - ROUTE_SIZE : -1, col + 1 < ROUTE_SIZE ? cell + 1 : -1,
    row + 1 < ROUTE_SIZE ? cell + ROUTE_SIZE : -1, col > 0 ? cell - 1 : -1].filter(i => i >= 0);
}

export function availableRouteMoves(path: readonly number[]): number[] {
  if (!path.length || path.length >= ROUTE_TOTAL || path[path.length - 1] === ROUTE_END) return [];
  return routeNeighbors(path[path.length - 1]).filter(i => !blocked.has(i) && !path.includes(i)
    && (i !== ROUTE_END || path.length === ROUTE_TOTAL - 1));
}

export default function ApprovalRoute({ invited = false }: { invited?: boolean }) {
  const [path, setPath] = useState<number[] | null>(null);
  const [refused, setRefused] = useState(false);
  const entry = useRef<HTMLButtonElement>(null);
  const result = useRef<HTMLParagraphElement>(null);
  const cells = useRef<(HTMLButtonElement | null)[]>([]);
  const focus = useRef<'entry' | 'result' | number | undefined>(undefined);
  const current = path?.[path.length - 1];
  const remaining = ROUTE_TOTAL - (path?.length ?? 0);
  const won = path !== null && remaining === 0 && current === ROUTE_END;
  const legal = path ? availableRouteMoves(path) : [];
  const deadEnd = path !== null && !won && legal.length === 0;
  useLayoutEffect(() => {
    const target = focus.current;
    if (target === 'entry') entry.current?.focus();
    else if (target === 'result') result.current?.focus();
    else if (typeof target === 'number') cells.current[target]?.focus();
    focus.current = undefined;
  }, [path]);

  function begin() {
    focus.current = ROUTE_START;
    setRefused(false);
    setPath([ROUTE_START]);
  }

  function move(i: number) {
    if (!path || won || deadEnd) return;
    if (!legal.includes(i)) { setRefused(true); return; }
    const next = [...path, i];
    focus.current = next.length === ROUTE_TOTAL || !availableRouteMoves(next).length ? 'result' : i;
    setRefused(false);
    setPath(next);
  }

  const content = <>
    <p id="approval-route-rule">从「收件」出发，每步把文件交给上下左右的一个新部门。每个白名单部门只能签一次，灰色休假格不能走，最后必须到「发件」。一条线签遍全部 {ROUTE_TOTAL} 格才算下班。</p>
    {path === null ? <div className="practice-actions">
      <button ref={entry} onClick={begin}>开始单线审批</button>
    </div> : <section className="game-board-panel approval-route-board" aria-label="单线审批棋盘" aria-describedby="approval-route-rule">
      <div className="approval-route-grid">
        {Array.from({ length: ROUTE_SIZE ** 2 }, (_, i) => {
          const order = path.indexOf(i);
          const label = blocked.has(i) ? '休假' : i === ROUTE_START ? '收件' : i === ROUTE_END ? '发件' : '部门';
          const status = order >= 0 ? '，第 ' + (order + 1) + ' 次签收' : '';
          const now = current === i;
          return <button type="button" key={i} ref={el => { cells.current[i] = el; }}
            aria-label={'审批第 ' + (Math.floor(i / ROUTE_SIZE) + 1) + ' 行第 ' + (i % ROUTE_SIZE + 1) + ' 列，' + label + status + (now ? '，当前文件' : '')}
            aria-disabled={!legal.includes(i)} aria-current={now ? 'step' : undefined}
            className={'approval-route-cell' + (blocked.has(i) ? ' route-blocked' : '') + (order >= 0 ? ' route-visited' : '') + (now ? ' route-current' : '') + (i === ROUTE_END ? ' route-end' : '')}
            onClick={() => move(i)} onKeyDown={event => {
              const deltas: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -ROUTE_SIZE, ArrowDown: ROUTE_SIZE };
              if (!(event.key in deltas)) return;
              event.preventDefault();
              const neighbor = i + deltas[event.key];
              if (routeNeighbors(i).includes(neighbor)) cells.current[neighbor]?.focus();
            }}>
            <strong aria-hidden="true">{order >= 0 ? order + 1 : blocked.has(i) ? '×' : i === ROUTE_END ? '终' : '·'}</strong>
            <small>{label}</small>
          </button>;
        })}
      </div>
      <p className="mini-result" role="status" ref={result} tabIndex={-1}>{won ? '全部 19 格签完！文件终于出局，流程零价值。'
        : deadEnd ? '流程卡住了，剩 ' + remaining + ' 格未签。撤销一步或重开。'
          : (refused ? '未交接：只能去相邻未签部门，最后才发件。' : '') + '已签 ' + path.length + ' / ' + ROUTE_TOTAL + ' 格 · 剩 ' + remaining + ' 格。'}</p>
      <div className="game-controls">
        <button disabled={path.length <= 1} onClick={() => {
          focus.current = path[path.length - 2]; setRefused(false); setPath(path.slice(0, -1));
        }}>撤销交接一步</button>
        <button onClick={begin}>重开审批</button>
        <button onClick={() => { focus.current = 'entry'; setRefused(false); setPath(null); }}>退出审批</button>
      </div>
      {won && <details className="game-receipt">
        <summary>分享零价值审批回执</summary>
        <label htmlFor="approval-route-receipt">回执文案（手动复制，不透露路线）</label>
        <textarea id="approval-route-receipt" readOnly rows={4}
          value={'NullBoard · 单线审批\n签齐 19 格，每个部门恰好一次。文件终于出局。\n' + fixedChallengeUrls.route}
          onFocus={event => event.currentTarget.select()} />
      </details>}
    </section>}
    <RoutePaperCard />
    <details className="game-receipt">
      <summary>邀请朋友玩「单线审批」</summary>
      <label htmlFor="approval-route-invite">同题链接（手动复制，打开后主动开始）</label>
      <textarea id="approval-route-invite" readOnly rows={2} value={fixedChallengeUrls.route}
        onFocus={event => event.currentTarget.select()} />
    </details>
  </>;

  return invited ? <section className="game-practice" id="challenge-route" aria-labelledby="route-invite">
    <h2 id="route-invite" tabIndex={-1}>同题挑战 · 单线审批</h2>{content}
  </section> : <details className="game-practice" id="challenge-route">
    <summary>单线审批 · 一笔签完</summary>{content}
  </details>;
}
