import React, { useLayoutEffect, useRef, useState } from 'react';

const size = 3;
const indexes = Array.from({ length: size * size }, (_, i) => i);
const row = (i: number) => Math.floor(i / size);
const col = (i: number) => i % size;
const lit = (mask: number, i: number) => (mask & (1 << i)) !== 0;
export const committeeStart = 0x111;
export function committeeMove(board: number, pressed: number) {
  const cross = indexes.reduce((mask, i) => row(i) === row(pressed) || col(i) === col(pressed) ? mask | (1 << i) : mask, 0);
  return board ^ cross;
}

export default function Committee() {
  const [path, setPath] = useState<number[]>([]);
  const open = useRef<HTMLButtonElement>(null);
  const cells = useRef<(HTMLButtonElement | null)[]>([]);
  const result = useRef<HTMLParagraphElement>(null);
  const focus = useRef<'open' | 'board' | 'result' | undefined>(undefined);
  const board = path[path.length - 1];
  const moves = path.length - 1;
  const won = board === 0;

  useLayoutEffect(() => {
    if (focus.current === 'open') open.current?.focus();
    if (focus.current === 'board') cells.current[0]?.focus();
    if (focus.current === 'result') result.current?.focus();
    focus.current = undefined;
  }, [path]);

  function start() {
    focus.current = 'board';
    setPath([committeeStart]);
  }
  function close() {
    focus.current = 'open';
    setPath([]);
  }
  function play(index: number) {
    const next = committeeMove(board, index);
    if (!next) focus.current = 'result';
    setPath([...path, next]);
  }
  return <details className="game-practice game-committee">
    <summary>缩编委员会 · 3×3 全员抄送</summary>
    <p id="committee-rule">九个人也要全员抄送。每次翻转整行和整列，共五格；交点只翻一次。清空全部待办，最少三步。不影响主棋盘。</p>
    {board === undefined ? <div className="practice-actions"><button ref={open} onClick={start}>开始缩编小局</button></div> :
      <section className="game-board-panel" aria-label="缩编小棋盘" aria-describedby="committee-rule">
        <div className="task-grid mini-grid">
          {indexes.map(i => <button type="button" key={i} ref={element => { cells.current[i] = element; }}
            className={lit(board, i) ? 'task-cell task-active' : 'task-cell'}
            aria-pressed={lit(board, i)} aria-label={`小局第 ${row(i) + 1} 行第 ${col(i) + 1} 列：${lit(board, i) ? '待办' : '空'}`}
            disabled={won} onClick={() => play(i)} onKeyDown={event => {
              const shift = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[event.key];
              if (!shift) return;
              event.preventDefault();
              const r = Math.max(0, Math.min(size - 1, row(i) + shift[0]));
              const c = Math.max(0, Math.min(size - 1, col(i) + shift[1]));
              cells.current[r * size + c]?.focus();
            }}>
            <span aria-hidden="true">{lit(board, i) ? '▣' : '·'}</span><small>{lit(board, i) ? '待办' : '空'}</small>
          </button>)}
        </div>
        <p className="mini-result" ref={result} tabIndex={-1} role="status" aria-atomic="true">{won ? `缩编委员会已清空！用时 ${moves} 步。` : `小局走了 ${moves} 步，剩 ${indexes.filter(i => lit(board, i)).length} 项待办。`}</p>
        {won && <details>
          <summary>为什么小棋盘反而有无解局？</summary>
          <p>每一步让每一行翻奇数格：被点的一行翻三格，其余行各一格。所以各行的奇偶性一起变，彼此差异不会消失；列也一样。如果一开始就有一行奇数、一行偶数，再走也清不空。</p>
        </details>}
        <div className="game-controls">
          <button disabled={moves === 0} onClick={() => {
            if (moves === 1) focus.current = 'board';
            setPath(path.slice(0, -1));
          }}>撤销小局一步</button>
          <button onClick={start}>重开缩编小局</button>
          <button onClick={close}>退出缩编小局</button>
        </div>
      </section>}
  </details>;
}
