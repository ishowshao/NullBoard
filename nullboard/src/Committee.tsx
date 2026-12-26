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

export function hasFreshCommitteeSolution(used: readonly number[]) {
  const available = indexes.filter(i => !used.includes(i));
  return available.some((a, ai) => available.some((b, bi) => bi > ai &&
    available.some((c, ci) => ci > bi && [a, b, c].reduce(committeeMove, committeeStart) === 0)));
}

export default function Committee() {
  const [path, setPath] = useState<number[] | null>(null);
  const [firstTeam, setFirstTeam] = useState<number[]>([]);
  const open = useRef<HTMLButtonElement>(null);
  const cells = useRef<(HTMLButtonElement | null)[]>([]);
  const result = useRef<HTMLParagraphElement>(null);
  const focus = useRef<'open' | 'board' | 'result' | undefined>(undefined);
  const board = path?.reduce(committeeMove, committeeStart);
  const moves = path?.length ?? 0;
  const won = board === 0;

  useLayoutEffect(() => {
    if (focus.current === 'open') open.current?.focus();
    if (focus.current === 'board') cells.current[indexes.find(i => !firstTeam.includes(i)) ?? 0]?.focus();
    if (focus.current === 'result') result.current?.focus();
    focus.current = undefined;
  }, [path, firstTeam]);

  function start() {
    focus.current = 'board';
    setPath([]);
  }
  function close() {
    focus.current = 'open';
    setFirstTeam([]);
    setPath(null);
  }
  function play(index: number) {
    if (!path || board === undefined || won || firstTeam.includes(index) || (firstTeam.length && moves >= 3)) return;
    const next = committeeMove(board, index);
    if (!next || (firstTeam.length && moves === 2)) focus.current = 'result';
    setPath([...path, index]);
  }
  const fresh = firstTeam.length > 0;
  const canSwitch = won && !fresh && moves === 3 && !!path && hasFreshCommitteeSolution(path);
  const locked = fresh && moves === 3;
  return <details id="challenge-committee" className="game-practice game-committee">
    <summary>缩编委员会 · 3×3 全员抄送</summary>
    <p id="committee-rule">九个人也要全员抄送。每次翻转整行和整列，共五格；交点只翻一次。清空全部待办，最少三步。不影响主棋盘。</p>
    {board === undefined ? <div className="practice-actions"><button ref={open} onClick={start}>开始缩编小局</button></div> :
      <section className="game-board-panel" aria-label="缩编小棋盘" aria-describedby={fresh ? "committee-rule committee-fresh-rule" : "committee-rule"}>
        {fresh && <p id="committee-fresh-rule">换一批人：上一轮点过的三格不能再点。三步内清空，无须改变翻格规则。</p>}
        <div className="task-grid mini-grid">
          {indexes.map(i => <button type="button" key={i} ref={element => { cells.current[i] = element; }}
            className={lit(board, i) ? 'task-cell task-active' : 'task-cell'}
            aria-pressed={lit(board, i)} aria-label={`小局第 ${row(i) + 1} 行第 ${col(i) + 1} 列：${lit(board, i) ? '待办' : '空'}${firstTeam.includes(i) ? '，上一轮已点' : ''}`}
            disabled={won || locked || firstTeam.includes(i)} onClick={() => play(i)} onKeyDown={event => {
              const shift = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[event.key];
              if (!shift) return;
              event.preventDefault();
              for (let distance = 1; distance < size; distance++) {
                const r = row(i) + shift[0] * distance;
                const c = col(i) + shift[1] * distance;
                if (r < 0 || r >= size || c < 0 || c >= size) break;
                const next = r * size + c;
                if (!firstTeam.includes(next)) {
                  cells.current[next]?.focus();
                  break;
                }
              }
            }}>
            <span aria-hidden="true">{lit(board, i) ? '▣' : '·'}</span><small>{firstTeam.includes(i) ? '已点过' : lit(board, i) ? '待办' : '空'}</small>
          </button>)}
        </div>
        <p className="mini-result" ref={result} tabIndex={-1} role="status" aria-atomic="true">{won ? `${fresh ? '两批人都下班了' : '缩编委员会已清空'}！用时 ${moves} 步。` : locked ? '三步用完，待办还没清空。撤销一步或重开再试。' : `小局走了 ${moves} 步，剩 ${indexes.filter(i => lit(board, i)).length} 项待办。`}</p>
        {canSwitch && <div className="practice-actions"><button onClick={() => {
          if (!path) return;
          setFirstTeam(path);
          start();
        }}>换一批人</button></div>}
        {won && !fresh && moves === 3 && !canSwitch && <p>这次的三格选得太关键了：剩下的人无法三步清空。可以重开，换一种首轮走法。</p>}
        {won && <details>
          <summary>为什么小棋盘反而有无解局？</summary>
          <p>每一步让每一行翻奇数格：被点的一行翻三格，其余行各一格。所以各行的奇偶性一起变，彼此差异不会消失；列也一样。如果一开始就有一行奇数、一行偶数，再走也清不空。</p>
        </details>}
        <div className="game-controls">
          <button disabled={moves === 0} onClick={() => {
            if (moves === 1 || won || locked) focus.current = 'board';
            setPath(path?.slice(0, -1) ?? []);
          }}>撤销小局一步</button>
          <button onClick={start}>{fresh ? '重开换人挑战' : '重开缩编小局'}</button>
          {fresh && <button onClick={() => { setFirstTeam([]); start(); }}>回到第一轮</button>}
          <button onClick={close}>退出缩编小局</button>
        </div>
      </section>}
  </details>;
}
