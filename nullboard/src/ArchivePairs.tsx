import React, { useLayoutEffect, useRef, useState } from 'react';
import { fixedChallengeUrls } from './stampShare';

export const INITIAL_QUEUE = 'ABACDBCD';
export const PAIR_LIMIT = 8;
export const archiveModes = {
  warmup: { label: '轻量归档', queue: 'ABABCDCD', limit: 6, limitText: '六' },
  standard: { label: '标准归档', queue: INITIAL_QUEUE, limit: PAIR_LIMIT, limitText: '八' },
  rush: { label: '硬核归档', queue: 'ABCDABCD', limit: 10, limitText: '十' },
} as const;
export type ArchiveMode = keyof typeof archiveModes;
const modeOrder = Object.keys(archiveModes) as ArchiveMode[];

export function sharedArchiveMode(search: string): ArchiveMode {
  const modes = new URLSearchParams(search).getAll('queue');
  return modes.length === 1 && (modes[0] === 'warmup' || modes[0] === 'rush') ? modes[0] : 'standard';
}

export function archiveModeUrl(mode: ArchiveMode): string {
  return fixedChallengeUrls.pairs + (mode === 'standard' ? '' : '&queue=' + mode);
}

/** Adjacent equal slips cancel; different ones exchange places. */
export function processPair(queue: string, i: number): string {
  if (!Number.isInteger(i) || i < 0 || i >= queue.length - 1) return queue;
  const pair = queue[i] === queue[i + 1] ? '' : queue[i + 1] + queue[i];
  return queue.slice(0, i) + pair + queue.slice(i + 2);
}

/** Valid archive queues contain exactly two of each surviving label.
 * An interleaved pair of labels needs one exchange before either can cancel;
 * nested and disjoint pairs need no exchange. Then cancel each label once.
 */
export function minimumArchiveMoves(queue: string): number {
  const labels = Array.from(new Set(queue));
  let moves = labels.length;
  for (let i = 0; i < labels.length; i++) {
    const a = queue.indexOf(labels[i]);
    const b = queue.lastIndexOf(labels[i]);
    for (let j = i + 1; j < labels.length; j++) {
      const c = queue.indexOf(labels[j]);
      const d = queue.lastIndexOf(labels[j]);
      if ((a < c && c < b && b < d) || (c < a && a < d && d < b)) moves++;
    }
  }
  return moves;
}

/** Paper answers name the left slip in the current queue, using 1-based indices. */
export function verifyPaperArchive(mode: ArchiveMode, answer: string): string {
  const config = archiveModes[mode];
  const cleaned = answer.trim();
  if (!cleaned) return '请填写你的交接记录。';
  if (!/^[1-7](?:[\s,，]+[1-7])*$/.test(cleaned)) return '每步请输入 1–7 的编号，用空格或逗号隔开。';
  const moves = cleaned.split(/[\s,，]+/).map(Number);
  if (moves.length > config.limit) return `超过 ${config.limit} 步限额。`;
  let queue: string = config.queue;
  for (let i = 0; i < moves.length; i++) {
    if (!queue.length) return `第 ${i + 1} 步多余：此前已清空。`;
    if (moves[i] >= queue.length) return `第 ${i + 1} 步无效：该编号右侧没有工单或编号已超界。`;
    queue = processPair(queue, moves[i] - 1);
  }
  return queue.length ? `记录有效，但还有 ${queue.length} 张工单未清空。` : `核对通过：${moves.length} 步清空！纸上归档完成。`;
}

function ArchivePaperCard({ mode }: { mode: ArchiveMode }) {
  const [answer, setAnswer] = useState('');
  const [judgment, setJudgment] = useState('');
  const config = archiveModes[mode];
  const rule = '每步选择相邻两张，相同就注销，不同就交换；每步后从 1 重新编号。';
  const goal = `${config.limit} 步内清空。记下每步左侧工单的编号，不必记录字母。`;
  const slips = Array.from(config.queue).join(' ');
  return <details className="game-receipt game-paper archive-paper">
    <summary>抄到纸上 · 归档交接单</summary>
    <div className="route-paper-card archive-paper-card">
      <h3>NullBoard · {config.label}</h3>
      <div className="archive-paper-strip" aria-label={'起始顺序：' + slips}>
        {Array.from(config.queue).map((letter, i) => <span key={i} aria-hidden="true"><small>{i + 1}</small><strong>{letter}</strong></span>)}
      </div>
      <p>{rule}</p><p>{goal}</p>
      <p className="route-paper-note">纸笔专用 · 截图即可带走</p>
    </div>
    <label htmlFor="archive-paper-text">归档题面（手动复制，不含当前走法）</label>
    <textarea id="archive-paper-text" rows={7} readOnly
      value={['NullBoard · ' + config.label, '编号：1 2 3 4 5 6 7 8', '工单：' + slips, rule, goal, archiveModeUrl(mode)].join('\n')}
      onFocus={event => event.currentTarget.select()} />
    <label htmlFor="archive-paper-answer">核对纸上记录（每步左侧编号，以空格或逗号分隔）</label>
    <textarea id="archive-paper-answer" rows={2} value={answer} onChange={event => { setAnswer(event.target.value); setJudgment(''); }}
      placeholder="例如：2 1（仅格式示例）" />
    <div className="practice-actions"><button type="button" onClick={() => setJudgment(verifyPaperArchive(mode, answer))}>核对纸上归档</button></div>
    <p className="archive-paper-result" aria-live="polite">{judgment}</p>
    <small>独立核对，不替你走棋、盖章或存档。</small>
  </details>;
}

type ArchivePairsProps = {
  invited?: boolean;
  cleared: readonly ArchiveMode[];
  onClear: (mode: ArchiveMode) => void;
};

export default function ArchivePairs({ invited = false, cleared, onClear }: ArchivePairsProps) {
  const [mode, setMode] = useState<ArchiveMode>(() => invited ? sharedArchiveMode(window.location.search) : 'standard');
  const config = archiveModes[mode];
  const link = archiveModeUrl(mode);
  const [path, setPath] = useState<number[] | null>(null);
  const [feasibility, setFeasibility] = useState<boolean | null>(null);
  const entry = useRef<HTMLButtonElement>(null);
  const result = useRef<HTMLParagraphElement>(null);
  const pairs = useRef<(HTMLButtonElement | null)[]>([]);
  const nextFocus = useRef<'entry' | 'result' | number | undefined>(undefined);
  const queue = path?.reduce(processPair, config.queue as string) ?? config.queue;
  const steps = path?.length ?? 0;
  const won = queue.length === 0;
  const stopped = won || steps >= config.limit;
  const nextMode = modeOrder.find(id => !cleared.includes(id));
  const clearedAll = nextMode === undefined;
  useLayoutEffect(() => {
    const focus = nextFocus.current;
    if (focus === 'entry') entry.current?.focus();
    else if (focus === 'result') result.current?.focus();
    else if (typeof focus === 'number') pairs.current[focus]?.focus();
    nextFocus.current = undefined;
  }, [path]);
  function begin() {
    nextFocus.current = 0;
    setFeasibility(null);
    setPath([]);
  }
  function beginNext(id: ArchiveMode) {
    setMode(id);
    begin();
  }
  const body = <>
    <div className="archive-progress" aria-label="本次访问归档进度">
      <p aria-live="polite">归档盖章 · {cleared.length} / {modeOrder.length}</p>
      <ul>
        {modeOrder.map(id => <li key={id} className={cleared.includes(id) ? 'archive-stamped' : undefined}>
          <strong>{archiveModes[id].limit} 步</strong>
          <span>{cleared.includes(id) ? '✓ 已盖章' : '未归档'}</span>
        </li>)}
      </ul>
      <small>本次访问内保留已完成的档位，刷新重置；不写入存档。</small>
    </div>
    <p id="archive-pairs-rule">同类工单可以互相注销，但必须排在一起。每步选择相邻的两张：相同就注销，不同就交换位置。{config.limitText}步内清空整条队伍。注销也计一步。</p>
    {path === null ? <>
      <fieldset className="game-difficulty archive-modes">
        <legend>选择归档工作量</legend>
        {modeOrder.map(id => <label key={id}>
          <input type="radio" name="archive-mode" checked={mode === id} onChange={() => setMode(id)} />
          {archiveModes[id].label} · {archiveModes[id].limit} 步
        </label>)}
        <p>起始顺序：{Array.from(config.queue).join(' ')}。选择只换待领取工单，点开始才接单。</p>
      </fieldset>
      <div className="practice-actions">
        <button ref={entry} type="button" onClick={begin}>开始工单归档</button>
      </div>
    </> : <section className="game-board-panel department-board archive-pairs-board" aria-label="工单归档队伍" aria-describedby="archive-pairs-rule">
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
              nextFocus.current = after.length === 0 || steps === config.limit - 1
                ? 'result' : Math.min(i, after.length - 2);
              setFeasibility(null);
              setPath([...path, i]);
              if (after.length === 0) onClear(mode);
            }}>
            <small>{i + 1}·{i + 2}</small><strong>{cancel ? '注销' : '交换'} {letter}{cancel ? ' + ' : ' ↔ '}{queue[i + 1]}</strong>
          </button>;
        })}
      </div>}
      <p className="mini-result" role="status" ref={result} tabIndex={-1}>{won
        ? `${steps} 步归档清空！没有留下任何工作，准许下班。`
        : stopped ? `${config.limitText}步用完，还剩 ${queue.length} 张。撤销或重开。`
          : `剩 ${config.limit - steps} 步 · ${queue.length} 张工单。`}</p>
      {!won && <div className="archive-feasibility">
        <div className="practice-actions">
          <button type="button" onClick={() => setFeasibility(minimumArchiveMoves(queue) <= config.limit - steps)}>检查剩余步数（不剧透）</button>
        </div>
        <p aria-live="polite" className="archive-feasibility-message">{feasibility === null ? '' : feasibility
          ? '按当前剩余步数，还有解。'
          : '当前剩余步数不足，可撤销后再试。'}</p>
      </div>}
      {won && nextMode && <div className="practice-actions archive-next">
        <button onClick={() => beginNext(nextMode)}>继续{archiveModes[nextMode].label} · {archiveModes[nextMode].limit} 步 →</button>
      </div>}
      <details><summary>看提示（不透露顺序）</summary><p>八张工单要注销四次，留给交换的次数只有 {config.limit - 4} 次。别为了排得整齐而多交换。</p></details>
      <div className="game-controls">
        <button disabled={steps === 0} onClick={() => {
          nextFocus.current = path[steps - 1];
          setFeasibility(null);
          setPath(path.slice(0, -1));
        }}>撤销归档一步</button>
        <button onClick={begin}>重开归档</button>
        <button onClick={() => { nextFocus.current = 'entry'; setFeasibility(null); setPath(null); }}>退出归档</button>
      </div>
    </section>}
    <ArchivePaperCard key={mode} mode={mode} />
    {clearedAll && <details className="game-receipt archive-certificate">
      <summary>三档全清 · 零工单归档员证书</summary>
      <label htmlFor="archive-all-receipt">三档通关回执（手动复制，不会自动发布）</label>
      <textarea id="archive-all-receipt" rows={6} readOnly
        value={`NullBoard · 零工单归档员\n6 / 8 / 10 步三档全清。本次认真注销了 24 张工单。\n轻量：${archiveModeUrl('warmup')}\n标准：${archiveModeUrl('standard')}\n硬核：${archiveModeUrl('rush')}`}
        onFocus={event => event.currentTarget.select()} />
    </details>}
    <details className="game-receipt game-stamp-invite">
      <summary>{won && path ? '分享归档回执' : '邀请朋友玩「工单归档」'}</summary>
      <label htmlFor="archive-pairs-link">同题链接（手动复制，不会自动发布）</label>
      <textarea id="archive-pairs-link" rows={won && path ? 4 : 2} readOnly
        value={won && path ? `NullBoard · 工单归档${mode === 'standard' ? '' : ' · ' + config.label}\n我用 ${steps} 步注销了八张工单。轮到你下班！\n${link}` : link}
        onFocus={event => event.currentTarget.select()} />
    </details>
  </>;
  return invited ? <section className="game-practice department-shift" id="challenge-pairs" aria-labelledby="archive-pairs-invite">
    <h2 id="archive-pairs-invite" tabIndex={-1}>同题挑战 · 工单归档</h2>{body}
  </section> : <details id="challenge-pairs" className="game-practice department-shift">
    <summary>工单归档 · 相邻工单互相注销</summary>{body}
  </details>;
}
