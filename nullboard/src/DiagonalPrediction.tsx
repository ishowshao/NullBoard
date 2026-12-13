import React, { useState } from 'react';
import { singleRowBoard } from './diagonal';
import { SIZE } from './game';

const boards = [
  { name: 'A', row: '第一行', cells: Array.from({ length: SIZE * SIZE }, (_, i) => i < SIZE) },
  { name: 'B', row: '第二行', cells: singleRowBoard() },
] as const;

export default function DiagonalPrediction({ onStart }: { onStart: () => void }) {
  const [choice, setChoice] = useState<'A' | 'B'>();
  return (
    <details className="game-prediction" aria-labelledby="prediction-title">
      <summary id="prediction-title">哪张能下班？ · 双棋盘判断题</summary>
      <p>两张棋盘各有四项待办，按斜向会签规则，只有一张能清空。你选哪张？</p>
      <div className="prediction-boards">
        {boards.map(({ name, row, cells }) => (
          <div key={name}>
            <div className="prediction-grid" role="img" aria-label={`棋盘 ${name}：${row}四格有待办，其余为空`}>
              {cells.map((on, index) => (
                <span key={index} aria-hidden="true" className={on ? 'prediction-lit' : undefined}>{on ? '■' : '·'}</span>
              ))}
            </div>
            <div className="practice-actions">
              <button type="button" aria-pressed={choice === name} onClick={() => setChoice(name)}>选 {name}</button>
            </div>
          </div>
        ))}
      </div>
      <p role="status">{choice === 'A' ? 'A 无法清空。待办看似不多，但这张单根本销不完。'
        : choice === 'B' ? '答对了，B 可以清空。最少要走 6 步。' : ''}</p>
      {choice && <details aria-labelledby="prediction-proof-title"><summary id="prediction-proof-title">查看理由</summary>
        <p>任意一步要么同时翻转左上角和右下角，要么都不翻。A 开局这两格一亮一灭，永远不可能同时熄灭。B 就是可用六步清空的「只剩一行」。</p>
      </details>}
      {choice === 'B' && <div className="practice-actions">
        <button type="button" onClick={onStart}>试走 B · 开始只剩一行</button>
      </div>}
    </details>
  );
}
