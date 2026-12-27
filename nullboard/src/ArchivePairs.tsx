import React, { useLayoutEffect, useRef, useState } from 'react';
import { fixedChallengeUrls } from './stampShare';

export const INITIAL_QUEUE = 'ABACDBCD';
export const PAIR_LIMIT = 8;

/** Adjacent equal slips cancel; different ones exchange places. */
export function processPair(queue: string, i: number): string {
  if (!Number.isInteger(i) || i < 0 || i >= queue.length - 1) return queue;
  const pair = queue[i] === queue[i + 1] ? '' : queue[i + 1] + queue[i];
  return queue.slice(0, i) + pair + queue.slice(i + 2);
}

export default function ArchivePairs({ invited = false }: { invited?: boolean }) {
  const [path, setPath] = useState<number[] | null>(null);
  const entry = useRef<HTMLButtonElement>(null);
  const result = useRef<HTMLParagraphElement>(null);
  const pairs = useRef<(HTMLButtonElement | null)[]>([]);
  const nextFocus = useRef<'entry' | 'result' | number | undefined>(undefined);
  const queue = path?.reduce(processPair, INITIAL_QUEUE) ?? INITIAL_QUEUE;
  const steps = path?.length ?? 0;
  const won = queue.length === 0;
  const stopped = won || steps >= PAIR_LIMIT;
  useLayoutEffect(() => {
    const focus = nextFocus.current;
    if (focus === 'entry') entry.current?.focus();
    else if (focus === 'result') result.current?.focus();
    else if (typeof focus === 'number') pairs.current[focus]?.focus();
    nextFocus.current = undefined;
  }, [path]);
  function begin() {
    nextFocus.current = 0;
    setPath([]);
  }
  const body = <>
    <p id="archive-pairs-rule">同类工单可以互相注销，但必须排在一起。每步选择相邻的两张：相同就注销，不同就交换位置。八步内清空整条队伍。注销也计一步。</p>
    {path === null ? <div className="practice-actions">
      <button ref={entry} type="button" onClick={begin}>开始工单归档</button>
    </div> : <section className="game-board-panel department-board archive-pairs-board" aria-label="工单归档队伍" aria-describedby="archive-pairs-rule">
      <p className="archive-pairs-caption">待办顺序（编号从 1 起）</p>
      {queue.length > 0 ? <ol className="archive-pairs-strip" aria-label="当前工单顺序">
        {Array.from(queue).map((letter, i) => <li key={i} className={`archive-slip archive-slip-${letter}`}>
          <small>{i + 1}</small><strong>{letter}</strong>
        </li>)}
      </ol> : <p className="archive-pairs-empty">∅ · 所有工单已经互相证明不必存在。</p>}
      {queue.length > 0 && <div className="archive-pairs-actions" role="group" aria-label="选择相邻的两张工单">
        {Array.from(queue.slice(0, -1)).map((letter, i) => {
          const cancel = letter === queue[i + 1];
          return <button key={i} type="button" ref={el => { pairs.current[i] = el; }} disabled={stopped}
            className={cancel ? 'archive-pair-cancel' : undefined}
            aria-label={`第 ${i + 1}、${i + 2} 张：${cancel ? '注销' : '交换'} ${letter} 与 ${queue[i + 1]}`}
            onClick={() => {
              if (stopped) return;
              const after = processPair(queue, i);
              nextFocus.current = after.length === 0 || steps === PAIR_LIMIT - 1
                ? 'result' : Math.min(i, after.length - 2);
              setPath([...path, i]);
            }}>
            <small>{i + 1}·{i + 2}</small><strong>{cancel ? '注销' : '交换'} {letter}{cancel ? ' + ' : ' ↔ '}{queue[i + 1]}</strong>
          </button>;
        })}
      </div>}
      <p className="mini-result" role="status" ref={result} tabIndex={-1}>{won
        ? `${steps} 步归档清空！没有留下任何工作，准许下班。`
        : stopped ? `八步用完，还剩 ${queue.length} 张。撤销或重开。`
          : `剩 ${PAIR_LIMIT - steps} 步 · ${queue.length} 张工单。`}</p>
      <details><summary>看提示（不透露顺序）</summary><p>八张工单要注销四次，留给交换的次数只有四次。别为了排得整齐而多交换。</p></details>
      <div className="game-controls">
        <button disabled={steps === 0} onClick={() => {
          nextFocus.current = path[steps - 1];
          setPath(path.slice(0, -1));
        }}>撤销归档一步</button>
        <button onClick={begin}>重开归档</button>
        <button onClick={() => { nextFocus.current = 'entry'; setPath(null); }}>退出归档</button>
      </div>
    </section>}
    <details className="game-receipt game-stamp-invite">
      <summary>{won && path ? '分享归档回执' : '邀请朋友玩「工单归档」'}</summary>
      <label htmlFor="archive-pairs-link">同题链接（手动复制，不会自动发布）</label>
      <textarea id="archive-pairs-link" rows={won && path ? 4 : 2} readOnly
        value={won && path ? `NullBoard · 工单归档\n我用 ${steps} 步注销了八张工单。轮到你下班！\n${fixedChallengeUrls.pairs}` : fixedChallengeUrls.pairs}
        onFocus={event => event.currentTarget.select()} />
    </details>
  </>;
  return invited ? <section className="game-practice department-shift" id="challenge-pairs" aria-labelledby="archive-pairs-invite">
    <h2 id="archive-pairs-invite" tabIndex={-1}>同题挑战 · 工单归档</h2>{body}
  </section> : <details id="challenge-pairs" className="game-practice department-shift">
    <summary>工单归档 · 相邻工单互相注销</summary>{body}
  </details>;
}
