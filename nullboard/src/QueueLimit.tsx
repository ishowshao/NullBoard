import React, { useLayoutEffect, useRef, useState } from 'react';
import { adjacentCell, SIZE, toggleCopyAll } from './game';
import { fixedChallengeUrls } from './stampShare';

export const QUEUE_BOARD = Array.from({ length: SIZE * SIZE }, (_, i) => Boolean(0x016b & (1 << i)));
export const QUEUE_CAP = 7;
type Mode = 'fast' | 'capped' | 'balanced';
const MODE_NAME = { fast: '最快清空', capped: '待办上限 7 项', balanced: '六步低峰' } as const;
const BALANCED_CAP = 8;
const BALANCED_STEPS = 6;
const count = (board: boolean[]) => board.filter(Boolean).length;

export default function QueueLimit({ invited = false }: { invited?: boolean }) {
  const [mode, setMode] = useState<Mode | null>(null);
  const [history, setHistory] = useState<boolean[][]>([QUEUE_BOARD]);
  const [notice, setNotice] = useState('');
  const [rehearsing, setRehearsing] = useState(false);
  const [preview, setPreview] = useState<number | null>(null);
  const previewFocus = useRef(false);
  const start = useRef<HTMLButtonElement>(null);
  const result = useRef<HTMLParagraphElement>(null);
  const cells = useRef<(HTMLButtonElement | null)[]>([]);
  const nextFocus = useRef<'entry' | 'board' | 'result' | undefined>(undefined);
  const board = history[history.length - 1];
  const pending = count(board);
  const steps = history.length - 1;
  const peak = history.reduce((max, state) => Math.max(max, count(state)), 0);
  const won = pending === 0;
  const cap = mode === 'capped' ? QUEUE_CAP : mode === 'balanced' ? BALANCED_CAP : null;
  const exhausted = mode === 'balanced' && steps >= BALANCED_STEPS && !won;
  const stopped = won || exhausted;
  const previewBoard = preview === null ? null : toggleCopyAll(board, preview);
  const previewCount = previewBoard && count(previewBoard);
  const previewBlocked = cap !== null && previewCount !== null && previewCount > cap;

  useLayoutEffect(() => {
    if (nextFocus.current === 'entry') start.current?.focus();
    if (nextFocus.current === 'board') cells.current[0]?.focus();
    if (nextFocus.current === 'result') result.current?.focus();
    nextFocus.current = undefined;
  }, [history, mode]);

  useLayoutEffect(() => {
    if (previewFocus.current) result.current?.focus();
    previewFocus.current = false;
  });

  function clearPreview(restoreFocus = false) {
    if (restoreFocus && preview !== null) cells.current[preview]?.focus();
    setPreview(null);
  }

  function play(i: number) {
    if (stopped) return;
    const next = toggleCopyAll(board, i);
    const nextPending = count(next);
    if (cap !== null && nextPending > cap) {
      setNotice(`这一格会让待办增至 ${nextPending} 项，超过 ${cap} 项；不计步。`);
      return;
    }
    clearPreview(true);
    setNotice('');
    if (nextPending === 0 || (mode === 'balanced' && steps + 1 === BALANCED_STEPS)) nextFocus.current = 'result';
    setHistory([...history, next]);
  }

  function begin(next: Mode) {
    nextFocus.current = 'board';
    setMode(next);
    setHistory([QUEUE_BOARD]);
    clearPreview();
    setNotice('');
  }

  const content = <>
    <p id="queue-limit-rule">点任意格，翻转它所在的整行和整列，交点只翻一次；全部变空就下班。最快清空只需 6 步；若全程最多 7 项待办，最少要 8 步；六步低峰挑战同时限制 6 步和最多 8 项待办。切换目标会重开小局，不动原局。</p>
    {mode === null ? <div className="practice-actions">
      <button ref={start} onClick={() => begin('fast')}>挑战最快清空</button>
      <button onClick={() => begin('capped')}>挑战待办上限</button>
      <button onClick={() => begin('balanced')}>挑战六步低峰</button>
    </div> : <section className="game-board-panel" aria-label="待办熔断棋盘" aria-describedby="queue-limit-rule">
      <p>当前目标：{MODE_NAME[mode]}</p>
      <div className="practice-actions queue-rehearsal">
        <button disabled={stopped} aria-pressed={rehearsing} onClick={() => {
          clearPreview(); setNotice(''); setRehearsing(!rehearsing);
        }}>熔断演练</button>
      </div>
      {rehearsing && !stopped && <p>选一格先看会翻哪些格，执行才计步。</p>}
      <div className="task-grid">
        {board.map((on, i) => {
          const flips = previewBoard !== null && on !== previewBoard[i];
          return <button key={i} type="button" ref={cell => { cells.current[i] = cell; }}
            aria-label={`熔断第 ${Math.floor(i / SIZE) + 1} 行第 ${i % SIZE + 1} 列：${on ? '待办' : '空'}${flips ? `，演练后：${on ? '空' : '待办'}` : ''}`}
            aria-pressed={on}
            className={`task-cell${on ? ' task-active' : ''}${flips ? ' task-preview' : ''}${i === preview ? ' task-preview-origin' : ''}`}
            disabled={stopped}
            onKeyDown={event => {
              if (!event.key.startsWith('Arrow')) return;
              event.preventDefault();
              cells.current[adjacentCell(i, event.key)]?.focus();
            }}
            onClick={event => {
              if (!rehearsing) { play(i); return; }
              if (i === preview) {
                if (event.detail === 0) result.current?.focus();
                return;
              }
              previewFocus.current = event.detail === 0;
              setPreview(i); setNotice('');
            }}><span aria-hidden="true">{flips ? (on ? '↓' : '↑') : (on ? '▣' : '·')}</span>
            <small>{flips ? (on ? '变空' : '变待办') : (on ? '待办' : '空')}</small>
          </button>;
        })}
      </div>
      <p className="mini-result" ref={result} role="status" tabIndex={-1}>
        {won ? `已清空，用了 ${steps} 步，峰值 ${peak} 项待办。` :
          `当前 ${pending} 项待办 · 已用 ${steps} 步 · 峰值 ${peak} 项。${notice}`}
        {mode === 'balanced' && !won && (exhausted ? ' 六步额度用完，可以撤销或重开。' : ` 剩余 ${BALANCED_STEPS - steps} 步，上限 ${BALANCED_CAP} 项。`)}
        {won && mode === 'fast' && steps === BALANCED_STEPS && (peak > BALANCED_CAP ? ' 六步已经最快；同样六步，峰值还可以压到 8 项。' : ' 六步清空且峰值最低，通过低峰考核！')}
        {won && mode === 'balanced' && ' 双指标通过，下班批准！'}
        {previewCount !== null && <> 演练：{pending} → {previewCount} 项待办{previewBlocked ? `，超过 ${cap} 项，不能执行。` : '，尚未计步。'}</>}
      </p>
      {preview !== null && <div className="practice-actions queue-rehearsal">
        <button disabled={previewBlocked} onClick={() => play(preview)}>执行熔断这一步</button>
        <button onClick={() => clearPreview(true)}>取消熔断演练</button>
      </div>}
      <div className="game-controls">
        <button disabled={!steps} onClick={() => {
          if (stopped || steps === 1) nextFocus.current = 'board';
          clearPreview();
          setHistory(history.slice(0, -1));
          setNotice('');
        }}>撤销熔断一步</button>
        <button onClick={() => begin(mode)}>重开熔断</button>
        <button onClick={() => begin(mode === 'fast' ? 'capped' : 'fast')}>换目标：{MODE_NAME[mode === 'fast' ? 'capped' : 'fast']}</button>
        {mode !== 'balanced' && <button onClick={() => begin('balanced')}>换目标：六步低峰</button>}
        <button onClick={() => { nextFocus.current = 'entry'; clearPreview(); setRehearsing(false); setMode(null); }}>退出熔断</button>
      </div>
    </section>}
    <details className="game-receipt">
      <summary>邀请朋友玩「待办熔断」</summary>
      <label htmlFor="queue-invite-url">待办熔断同题链接（手动复制）</label>
      <textarea id="queue-invite-url" readOnly rows={2} value={fixedChallengeUrls.queue}
        onFocus={event => event.currentTarget.select()} />
    </details>
  </>;

  return invited ? <section className="game-practice queue-limit" id="challenge-queue" aria-labelledby="queue-invite-title">
    <h2 id="queue-invite-title" tabIndex={-1}>同题挑战 · 待办熔断</h2>
    {content}
  </section> : <details id="challenge-queue" className="queue-limit">
    <summary>待办熔断 · 同题三挑战</summary>
    {content}
  </details>;
}
