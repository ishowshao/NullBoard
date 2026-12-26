import React, { useLayoutEffect, useRef, useState } from 'react';
import { adjacentCell, SIZE, toggle, toggleCopyAll } from './game';

const fromMask = (mask: number) => Array.from({ length: SIZE * SIZE }, (_, i) => Boolean(mask & (1 << i)));
export const LOCAL_LEDGER = fromMask(0x4c48);
export const COPY_LEDGER = fromMask(0x1ac9);
const LIMIT = 5;

export default function DualLedger({ invited = false }: { invited?: boolean }) {
  const [path, setPath] = useState<number[] | null>(null);
  const entry = useRef<HTMLButtonElement>(null);
  const result = useRef<HTMLParagraphElement>(null);
  const cells = useRef<(HTMLButtonElement | null)[]>([]);
  const nextFocus = useRef<'entry' | 'result' | number | undefined>(undefined);
  const steps = path?.length ?? 0;
  const local = path?.reduce(toggle, LOCAL_LEDGER) ?? LOCAL_LEDGER;
  const copy = path?.reduce(toggleCopyAll, COPY_LEDGER) ?? COPY_LEDGER;
  const localCount = local.filter(Boolean).length;
  const copyCount = copy.filter(Boolean).length;
  const won = localCount === 0 && copyCount === 0;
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
    setPath([]);
  }

  const body = <>
    <p id="dual-rule">每格同时有两本账：A 翻转自己和上下左右，B 翻转整行整列（交点只翻一次）。一次点按同时影响两本账。五步内让 A 和 B 都清零，空格也能点。</p>
    {path === null ? <div className="practice-actions">
      <button ref={entry} onClick={begin}>开始双账核对</button>
    </div> : <section className="game-board-panel department-board dual-board" aria-label="双账核对棋盘" aria-describedby="dual-rule">
      <div className="department-headings dual-headings">
        <div><strong>A · 本组</strong><span>{localCount} 项待办</span></div>
        <div><strong>B · 抄送</strong><span>{copyCount} 项待办</span></div>
      </div>
      <div className="task-grid">
        {local.map((on, i) => <button key={i} ref={el => { cells.current[i] = el; }}
          type="button" disabled={stopped} className="dual-cell"
          aria-label={`核对第 ${Math.floor(i / SIZE) + 1} 行第 ${i % SIZE + 1} 列，A：${on ? '待办' : '空'}，B：${copy[i] ? '待办' : '空'}`}
          onKeyDown={event => {
            if (!event.key.startsWith('Arrow')) return;
            event.preventDefault();
            cells.current[adjacentCell(i, event.key)]?.focus();
          }}
          onClick={() => {
            if (stopped) return;
            const cleared = !toggle(local, i).some(Boolean) && !toggleCopyAll(copy, i).some(Boolean);
            nextFocus.current = cleared || steps === LIMIT - 1 ? 'result' : i;
            setPath([...path, i]);
          }}>
          <span aria-hidden="true" className={`dual-a${on ? ' dual-on' : ''}`}>A {on ? '▣' : '·'}</span>
          <span aria-hidden="true" className={`dual-b${copy[i] ? ' dual-on' : ''}`}>B {copy[i] ? '▣' : '·'}</span>
        </button>)}
      </div>
      <p className="mini-result" role="status" ref={result} tabIndex={-1}>{won
        ? `两本账对上了！${steps} 步同时清零，准许下班。`
        : exhausted ? `五步用完，A 剩 ${localCount} 项、B 剩 ${copyCount} 项。撤销或重开。`
          : `剩 ${LIMIT - steps} 步 · A 剩 ${localCount} 项 · B 剩 ${copyCount} 项${localCount === 0 || copyCount === 0 ? '。只清一本账还不能下班！' : '。'}`}</p>
      <details><summary>看提示（不透露坐标）</summary><p>A 单独最快三步，B 单独最快五步。但两本账用的是相同的落点：别急着把 A 清空。</p></details>
      <div className="game-controls">
        <button disabled={steps === 0} onClick={() => {
          nextFocus.current = path[steps - 1];
          setPath(path.slice(0, -1));
        }}>撤销核对一步</button>
        <button onClick={begin}>重开核对</button>
        <button onClick={() => { nextFocus.current = 'entry'; setPath(null); }}>退出核对</button>
      </div>
    </section>}
  </>;

  return invited ? <section className="game-practice department-shift" id="challenge-ledger" aria-labelledby="dual-invite">
    <h2 id="dual-invite" tabIndex={-1}>同题挑战 · 双账核对</h2>{body}
  </section> : <details id="challenge-ledger" className="game-practice department-shift">
    <summary>双账核对 · 两本账同时清零</summary>{body}
  </details>;
}
