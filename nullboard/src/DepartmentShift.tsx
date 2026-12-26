import React, { useLayoutEffect, useRef, useState } from 'react';
import { adjacentCell, SIZE, toggleCopyAll } from './game';

export const DEPARTMENT_BOARD = Array.from({ length: SIZE * SIZE }, (_, i) => Boolean(0x4477 & (1 << i)));
type Department = 'A' | 'B';
export const departmentOf = (index: number): Department => index % SIZE < 2 ? 'A' : 'B';
const pending = (board: boolean[], group: Department) => board.filter((on, i) => on && departmentOf(i) === group).length;
const other = (group: Department): Department => group === 'A' ? 'B' : 'A';

export default function DepartmentShift({ invited = false }: { invited?: boolean }) {
  const [target, setTarget] = useState<Department | null>(null);
  const [history, setHistory] = useState<boolean[][]>([DEPARTMENT_BOARD]);
  const board = history[history.length - 1];
  const steps = history.length - 1;
  const won = target !== null && pending(board, target) === 0;
  const entry = useRef<HTMLButtonElement>(null);
  const cells = useRef<(HTMLButtonElement | null)[]>([]);
  const result = useRef<HTMLParagraphElement>(null);
  const nextFocus = useRef<'entry' | 'board' | 'result' | undefined>(undefined);
  useLayoutEffect(() => {
    if (nextFocus.current === 'entry') entry.current?.focus();
    if (nextFocus.current === 'board') cells.current[0]?.focus();
    if (nextFocus.current === 'result') result.current?.focus();
    nextFocus.current = undefined;
  }, [target, history]);

  function begin(group: Department) {
    nextFocus.current = 'board';
    setTarget(group);
    setHistory([DEPARTMENT_BOARD]);
  }

  const content = <>
    <p id="department-rule">两组各有四份待办。哪组能先下班？选择要清空的一组，点任意格子都翻转整行整列（交点只翻一次）；另一组可以留着待办。</p>
    {!target ? <>
      <div className="department-preview">
        <div className="department-headings"><div>A 组</div><div>B 组</div></div>
        <div className="task-grid" role="img" aria-label="初始棋盘：前三格亮的两行，接着第三格亮的两行">
          {DEPARTMENT_BOARD.map((on, i) => <div key={i} aria-hidden="true"
            className={`task-cell${on ? ' task-active' : ''}${i % SIZE === 1 ? ' department-divider' : ''}`}>
            <span>{on ? '▣' : '·'}</span><small>{on ? '待办' : '空'}</small>
          </div>)}
        </div>
      </div>
      <div className="practice-actions">
      <button ref={entry} onClick={() => begin('A')}>开始 A 组下班</button>
      <button onClick={() => begin('B')}>开始 B 组下班</button>
    </div></> : <section className="game-board-panel department-board" aria-label="分组下班棋盘" aria-describedby="department-rule">
      <div className="department-headings">
        {(['A', 'B'] as const).map(group => <div key={group} className={target === group ? 'department-target' : ''}>
          <strong>{group} 组 {target === group ? '· 目标' : ''}</strong><span>剩 {pending(board, group)} 项</span>
        </div>)}
      </div>
      <div className="task-grid">
        {board.map((on, i) => <button key={i} type="button" ref={cell => { cells.current[i] = cell; }}
          aria-label={`分组第 ${Math.floor(i / SIZE) + 1} 行第 ${i % SIZE + 1} 列，${departmentOf(i)} 组：${on ? '待办' : '空'}`}
          aria-pressed={on} className={`task-cell${on ? ' task-active' : ''}${i % SIZE === 1 ? ' department-divider' : ''}`} disabled={won}
          onKeyDown={event => {
            if (!event.key.startsWith('Arrow')) return;
            event.preventDefault();
            cells.current[adjacentCell(i, event.key)]?.focus();
          }}
          onClick={() => {
            if (won) return;
            const next = toggleCopyAll(board, i);
            if (pending(next, target) === 0) nextFocus.current = 'result';
            setHistory([...history, next]);
          }}><span aria-hidden="true">{on ? '▣' : '·'}</span><small>{on ? '待办' : '空'}</small></button>)}
      </div>
      <p ref={result} className="mini-result" role="status" tabIndex={-1}>
        {won ? `${target} 组下班！用了 ${steps} 步，${other(target)} 组还有 ${pending(board, other(target))} 项待办。` :
          `目标 ${target} 组 · 已用 ${steps} 步 · 目标还剩 ${pending(board, target)} 项。`}
      </p>
      <div className="game-controls">
        <button disabled={!steps} onClick={() => {
          if (won || steps === 1) nextFocus.current = 'board';
          setHistory(history.slice(0, -1));
        }}>撤销分组一步</button>
        <button onClick={() => begin(target)}>重开分组</button>
        {won && <button onClick={() => begin(other(target))}>试试 {other(target)} 组</button>}
        <button onClick={() => { nextFocus.current = 'entry'; setTarget(null); setHistory([DEPARTMENT_BOARD]); }}>退出分组</button>
      </div>
    </section>}
  </>;

  return invited ? <section className="game-practice department-shift" id="challenge-department" aria-labelledby="department-invite">
    <h2 id="department-invite" tabIndex={-1}>同题挑战 · 分组下班</h2>{content}
  </section> : <details id="challenge-department" className="game-practice department-shift">
    <summary>分组下班 · 同题双目标</summary>{content}
  </details>;
}
