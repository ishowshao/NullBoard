import React, { useRef, useState } from 'react';

export const challenges = [
  { id: 'diagonal', name: '斜向会签', note: '斜线翻转 · 多道题' },
  { id: 'committee', name: '缩编委员会', note: '3×3 · 三步下班' },
  { id: 'ticket', name: '最后一张工单', note: '一项待办 · 七步' },
  { id: 'queue', name: '待办熔断', note: '控制待办峰值' },
  { id: 'department', name: '分组下班', note: '只清指定的组' },
  { id: 'alternating', name: '轮流签字', note: '两组交替操作' },
  { id: 'ledger', name: '双账核对', note: '同步清掉两本账' },
  { id: 'pairs', name: '工单归档', note: '相邻交换 · 6／8／10 步' },
  { id: 'route', name: '单线审批', note: '5×5 · 一笔走遍部门' },
] as const;

type ChallengeId = typeof challenges[number]['id'];

export function revealChallenge(id: ChallengeId) {
  const panel = document.getElementById(`challenge-${id}`);
  if (!panel) return;
  // Queue is nested under the last-ticket disclosure. Open all its ancestors
  // without clicking their controls or changing any game state.
  for (let node: HTMLElement | null = panel; node; node = node.parentElement) {
    if (node instanceof HTMLDetailsElement) node.open = true;
  }
  const heading = panel.querySelector<HTMLElement>(':scope > summary, :scope > h2');
  heading?.focus();
}

export default function ChallengeDesk() {
  const drawn = useRef<ChallengeId[]>([]);
  const [last, setLast] = useState<ChallengeId>();
  function draw() {
    const remaining = challenges.filter(challenge => !drawn.current.includes(challenge.id));
    // At the cycle boundary avoid immediately drawing the previous cycle's last pick again.
    const pool = remaining.length ? remaining : challenges.filter(challenge => challenge.id !== last);
    if (!remaining.length) drawn.current = [];
    const next = pool[Math.floor(Math.random() * pool.length)];
    drawn.current.push(next.id);
    setLast(next.id);
  }
  const chosen = challenges.find(challenge => challenge.id === last);
  return <details className="game-practice challenge-desk">
    <summary id="challenge-desk-title">番外调度台 · 九种玩法</summary>
    <p>选一种玩法直接跳到规则，或抽一份新派单。只看不接单，不影响任何进行中的棋盘。</p>
    <div className="challenge-draw">
      <button type="button" onClick={draw}>抽一份番外</button>
      {chosen && <><span role="status">派到：{chosen.name}</span>
        <button onClick={() => revealChallenge(chosen.id)}>查看抽中玩法 →</button></>}
    </div>
    <div className="challenge-links" role="group" aria-label="九种番外玩法">
      {challenges.map(challenge => <button type="button" key={challenge.id} onClick={() => revealChallenge(challenge.id)}>
        <strong>{challenge.name}</strong><small>{challenge.note}</small>
      </button>)}
    </div>
  </details>;
}
