import React, { useLayoutEffect, useRef, useState } from 'react';
import { adjacentCell, SIZE, toggleCopyAll } from './game';

import QueueLimit from './QueueLimit';

export const LAST_TICKET_CELL = 5;
const BUDGET = 7;
const initial = Array.from({ length: SIZE * SIZE }, (_, i) => i === LAST_TICKET_CELL);

export default function LastTicket({ showQueue = true }: { showQueue?: boolean }) {
  const [path, setPath] = useState<number[] | null>(null);
  const startButton = useRef<HTMLButtonElement>(null);
  const cells = useRef<(HTMLButtonElement | null)[]>([]);
  const result = useRef<HTMLParagraphElement>(null);
  const nextFocus = useRef<'entry' | 'board' | 'result' | undefined>(undefined);
  const board = path?.reduce(toggleCopyAll, initial);
  const pending = board?.filter(Boolean).length;
  const won = pending === 0;
  const left = BUDGET - (path?.length ?? 0);
  const locked = won || left === 0;

  useLayoutEffect(() => {
    if (nextFocus.current === 'entry') startButton.current?.focus();
    if (nextFocus.current === 'board') cells.current[0]?.focus();
    if (nextFocus.current === 'result') result.current?.focus();
    nextFocus.current = undefined;
  }, [path]);

  function begin() {
    nextFocus.current = 'board';
    setPath([]);
  }

  return <details id="challenge-ticket" className="game-practice">
    <summary>最后一张工单 · 七步下班</summary>
    <p id="last-ticket-rule">只剩一项待办，但每次全员抄送会翻转整行整列，交点只翻一次。七步内清空，不影响原局。</p>
    {path === null || !board ? <div className="practice-actions"><button ref={startButton} onClick={begin}>接下最后一张工单</button></div> :
      <section className="game-board-panel" aria-label="最后一张工单棋盘" aria-describedby="last-ticket-rule">
        <div className="task-grid">
          {board.map((on, i) => <button key={i} type="button" ref={cell => { cells.current[i] = cell; }}
            aria-label={`工单第 ${Math.floor(i / SIZE) + 1} 行第 ${i % SIZE + 1} 列：${on ? '待办' : '空'}`}
            aria-pressed={on} className={on ? 'task-cell task-active' : 'task-cell'} disabled={locked}
            onKeyDown={event => {
              if (!event.key.startsWith('Arrow')) return;
              event.preventDefault();
              cells.current[adjacentCell(i, event.key)]?.focus();
            }} onClick={() => {
              if (locked) return;
              if (left === 1 || !toggleCopyAll(board, i).some(Boolean)) nextFocus.current = 'result';
              setPath([...path, i]);
            }}><span aria-hidden="true">{on ? '▣' : '·'}</span><small>{on ? '待办' : '空'}</small></button>)}
        </div>
        <p className="mini-result" ref={result} role="status" tabIndex={-1}>{won ? `最后一张工单已关闭，用了 ${path.length} 步。` :
          left === 0 ? `七步用完，还有 ${pending} 项待办。撤销一步或重开。` : `还有 ${pending} 项待办，剩 ${left} 步。`}</p>
        <details><summary>看提示（不剧透坐标）</summary>
          <p>第一步一定让待办变多；同一格点两次效果抵消，却用掉两步。</p></details>
        <div className="game-controls">
          <button disabled={!path.length} onClick={() => {
            if (locked || path.length === 1) nextFocus.current = 'board';
            setPath(path.slice(0, -1));
          }}>撤销工单一步</button>
          <button onClick={begin}>重开工单</button>
          <button onClick={() => { nextFocus.current = 'entry'; setPath(null); }}>退出工单</button>
        </div>
      </section>}
    {showQueue && <QueueLimit />}
  </details>;
}
