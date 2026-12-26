import React, { useLayoutEffect, useRef, useState } from 'react';
import { adjacentCell, SIZE, toggleCopyAll } from './game';
import { departmentOf } from './DepartmentShift';

export const ALTERNATING_BOARD = Array.from({ length: SIZE * SIZE }, (_, i) => Boolean(0x2259 & (1 << i)));
const LIMIT = 8;

export default function AlternatingShift({ invited = false }: { invited?: boolean }) {
  const [path, setPath] = useState<number[] | null>(null);
  const [refused, setRefused] = useState(false);
  const entry = useRef<HTMLButtonElement>(null);
  const result = useRef<HTMLParagraphElement>(null);
  const cells = useRef<(HTMLButtonElement | null)[]>([]);
  const nextFocus = useRef<'entry' | 'result' | number | undefined>(undefined);
  const steps = path?.length ?? 0;
  const turn = steps % 2 === 0 ? 'A' : 'B';
  const board = path?.reduce(toggleCopyAll, ALTERNATING_BOARD);
  const remaining = board?.filter(Boolean).length;
  const won = remaining === 0;
  const exhausted = steps >= LIMIT;
  const stopped = won || exhausted;

  useLayoutEffect(() => {
    const focus = nextFocus.current;
    if (focus === 'entry') entry.current?.focus();
    else if (focus === 'result') result.current?.focus();
    else if (typeof focus === 'number') cells.current[focus]?.focus();
    nextFocus.current = undefined;
  }, [path]);

  function begin() {
    nextFocus.current = 0;
    setRefused(false);
    setPath([]);
  }

  const content = <>
    <p id="alternating-rule">全员抄送仍翻转整行整列（交点只翻一次）。但 A 组先签字，B 组再签字，双方必须轮流点自己组里的任意一格，空格也能签。八步内清空全局。</p>
    {!board || path === null ? <div className="practice-actions">
      <button ref={entry} onClick={begin}>开始轮流签字</button>
    </div> : <section className="game-board-panel department-board alternating-board" aria-label="轮流签字棋盘" aria-describedby="alternating-rule">
      <div className="department-headings">
        {(['A', 'B'] as const).map(group => <div key={group} className={!stopped && turn === group ? 'department-target' : ''}>
          <strong>{group} 组</strong><span>{stopped ? '结束' : turn === group ? '轮到签字' : '等候'}</span>
        </div>)}
      </div>
      <div className="task-grid">
        {board.map((on, i) => {
          const allowed = departmentOf(i) === turn;
          return <button key={i} ref={cell => { cells.current[i] = cell; }} type="button"
            aria-label={`签字第 ${Math.floor(i / SIZE) + 1} 行第 ${i % SIZE + 1} 列，${departmentOf(i)} 组：${on ? '待办' : '空'}`}
            aria-pressed={on} aria-disabled={!allowed || stopped} disabled={stopped}
            className={`task-cell${on ? ' task-active' : ''}${i % SIZE === 1 ? ' department-divider' : ''}${!allowed && !stopped ? ' shift-wait' : ''}`}
            onKeyDown={event => {
              if (!event.key.startsWith('Arrow')) return;
              event.preventDefault();
              cells.current[adjacentCell(i, event.key)]?.focus();
            }} onClick={() => {
              if (stopped) return;
              if (!allowed) { setRefused(true); return; }
              const next = toggleCopyAll(board, i);
              nextFocus.current = steps === LIMIT - 1 || !next.some(Boolean)
                ? 'result' : Math.floor(i / SIZE) * SIZE + (turn === 'A' ? 2 : 0);
              setRefused(false);
              setPath([...path, i]);
            }}><span aria-hidden="true">{on ? '▣' : '·'}</span><small>{on ? '待办' : '空'}</small></button>;
        })}
      </div>
      <p className="mini-result" role="status" ref={result} tabIndex={-1}>{won
        ? `双方签完字！${steps} 步清空，两组同时下班。`
        : exhausted ? `八步用完，还剩 ${remaining} 项待办。撤销或重开。`
          : `${refused ? '本步未签字，不计步。' : ''}轮到 ${turn} 组 · 剩 ${LIMIT - steps} 步 · ${remaining} 项待办。`}</p>
      <details><summary>看提示（不透露坐标）</summary><p>如果不要求轮流，六步就能清空。但轮流签字可能需要一次额外的往返：同一格点两次，效果抵消。</p></details>
      <div className="game-controls">
        <button disabled={steps === 0} onClick={() => {
          nextFocus.current = turn === 'A' ? 2 : 0;
          setRefused(false);
          setPath(path.slice(0, -1));
        }}>撤销签字一步</button>
        <button onClick={begin}>重开签字</button>
        <button onClick={() => { nextFocus.current = 'entry'; setRefused(false); setPath(null); }}>退出签字</button>
      </div>
    </section>}
  </>;

  return invited ? <section className="game-practice department-shift" id="challenge-alternating" aria-labelledby="alternating-invite">
    <h2 id="alternating-invite" tabIndex={-1}>同题挑战 · 轮流签字</h2>{content}
  </section> : <details id="challenge-alternating" className="game-practice department-shift">
    <summary>轮流签字 · 八步下班</summary>{content}
  </details>;
}
