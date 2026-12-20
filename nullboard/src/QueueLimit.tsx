import React, { useLayoutEffect, useRef, useState } from 'react';
import { adjacentCell, SIZE, toggleCopyAll } from './game';
import { fixedChallengeUrls } from './stampShare';

export const QUEUE_BOARD = Array.from({ length: SIZE * SIZE }, (_, i) => Boolean(0x016b & (1 << i)));
export const QUEUE_CAP = 7;
type Mode = 'fast' | 'capped';
const MODE_NAME = { fast: '最快清空', capped: '待办上限 7 项' } as const;
const count = (board: boolean[]) => board.filter(Boolean).length;

export default function QueueLimit({ invited = false }: { invited?: boolean }) {
  const [mode, setMode] = useState<Mode | null>(null);
  const [history, setHistory] = useState<boolean[][]>([QUEUE_BOARD]);
  const [notice, setNotice] = useState('');
  const start = useRef<HTMLButtonElement>(null);
  const result = useRef<HTMLParagraphElement>(null);
  const cells = useRef<(HTMLButtonElement | null)[]>([]);
  const nextFocus = useRef<'entry' | 'board' | 'result' | undefined>(undefined);
  const board = history[history.length - 1];
  const pending = count(board);
  const steps = history.length - 1;
  const peak = history.reduce((max, state) => Math.max(max, count(state)), 0);
  const won = pending === 0;

  useLayoutEffect(() => {
    if (nextFocus.current === 'entry') start.current?.focus();
    if (nextFocus.current === 'board') cells.current[0]?.focus();
    if (nextFocus.current === 'result') result.current?.focus();
    nextFocus.current = undefined;
  }, [history, mode]);

  function begin(next: Mode) {
    nextFocus.current = 'board';
    setMode(next);
    setHistory([QUEUE_BOARD]);
    setNotice('');
  }

  const content = <>
    <p id="queue-limit-rule">同一张全员抄送棋盘。最快清空只需 6 步；若全程最多 7 项待办，最少要 8 步。切换目标会重开小局，不动原局。</p>
    {mode === null ? <div className="practice-actions">
      <button ref={start} onClick={() => begin('fast')}>挑战最快清空</button>
      <button onClick={() => begin('capped')}>挑战待办上限</button>
    </div> : <section className="game-board-panel" aria-label="待办熔断棋盘" aria-describedby="queue-limit-rule">
      <p>当前目标：{MODE_NAME[mode]}</p>
      <div className="task-grid">
        {board.map((on, i) => <button key={i} type="button" ref={cell => { cells.current[i] = cell; }}
          aria-label={`熔断第 ${Math.floor(i / SIZE) + 1} 行第 ${i % SIZE + 1} 列：${on ? '待办' : '空'}`}
          aria-pressed={on} className={on ? 'task-cell task-active' : 'task-cell'} disabled={won}
          onKeyDown={event => {
            if (!event.key.startsWith('Arrow')) return;
            event.preventDefault();
            cells.current[adjacentCell(i, event.key)]?.focus();
          }}
          onClick={() => {
            if (won) return;
            const next = toggleCopyAll(board, i);
            const nextPending = count(next);
            if (mode === 'capped' && nextPending > QUEUE_CAP) {
              setNotice(`这一格会让待办增至 ${nextPending} 项，超过 7 项；不计步。`);
              return;
            }
            setNotice('');
            if (nextPending === 0) nextFocus.current = 'result';
            setHistory([...history, next]);
          }}><span aria-hidden="true">{on ? '▣' : '·'}</span><small>{on ? '待办' : '空'}</small></button>)}
      </div>
      <p className="mini-result" ref={result} role="status" tabIndex={-1}>
        {won ? `已清空，用了 ${steps} 步，峰值 ${peak} 项待办。` :
          `当前 ${pending} 项待办 · 已用 ${steps} 步 · 峰值 ${peak} 项。${notice}`}
      </p>
      <div className="game-controls">
        <button disabled={!steps} onClick={() => {
          if (won || steps === 1) nextFocus.current = 'board';
          setHistory(history.slice(0, -1));
          setNotice('');
        }}>撤销熔断一步</button>
        <button onClick={() => begin(mode)}>重开熔断</button>
        <button onClick={() => begin(mode === 'fast' ? 'capped' : 'fast')}>换目标：{MODE_NAME[mode === 'fast' ? 'capped' : 'fast']}</button>
        <button onClick={() => { nextFocus.current = 'entry'; setMode(null); }}>退出熔断</button>
      </div>
    </section>}
    <details className="game-receipt">
      <summary>邀请朋友玩「待办熔断」</summary>
      <label htmlFor="queue-invite-url">待办熔断同题链接（手动复制）</label>
      <textarea id="queue-invite-url" readOnly rows={2} value={fixedChallengeUrls.queue}
        onFocus={event => event.currentTarget.select()} />
    </details>
  </>;

  return invited ? <section className="game-practice queue-limit" aria-labelledby="queue-invite-title">
    <h2 id="queue-invite-title">同题挑战 · 待办熔断</h2>
    {content}
  </section> : <details className="queue-limit">
    <summary>待办熔断 · 同题双挑战</summary>
    {content}
  </details>;
}
